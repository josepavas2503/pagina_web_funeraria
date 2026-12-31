const { db, transaccion } = require('../../db/conexion');
const { SUBAS, FECHA_LIMITE_POLIZA_NUEVA } = require('../../config/reglas');
const { ErrorNegocio } = require('../../compartido/errores');
const v = require('../../compartido/validar');
const { hoy } = require('../../compartido/fechas');
const personas = require('../personas/personas.repositorio');
const { validarPersona, modificarEnPoliza } = require('../personas/personas.servicio');
const colillas = require('../colillas/colillas.servicio');
const colillasRepo = require('../colillas/colillas.repositorio');
const { calcularCobro } = require('../colillas/cobro');
const repo = require('./polizas.repositorio');

const TODAS_LAS_SUBAS = Object.fromEntries(SUBAS.map((s) => [s.columna, true]));

// Pago de apertura. Con fecha_desde es una póliza antigua, a la que sí se le cobran las subas.
function calcularApertura(datos, cantidadPersonas) {
    const antigua = !v.vacio(datos.fecha_desde);
    const desde = antigua ? v.fecha(datos.fecha_desde, 'La fecha desde') : hoy();
    const cobro = calcularCobro({
        valorMes: v.dinero(datos.valor_mes, 'El valor del mes'),
        personas: v.entero(cantidadPersonas, 'La cantidad de personas'),
        desde,
        meses: v.entero(datos.meses, 'Los meses', { max: 120 }),
        aplicadas: antigua ? {} : TODAS_LAS_SUBAS,
    });
    if (cobro.hasta >= FECHA_LIMITE_POLIZA_NUEVA) {
        throw new ErrorNegocio(`El pago llega hasta ${cobro.hasta}, y debe terminar antes de ${FECHA_LIMITE_POLIZA_NUEVA}.`);
    }
    return { ...cobro, antigua, desde };
}

const cotizar = async (datos) => calcularApertura(datos, datos.cantidad_personas);

// Crea la póliza, sus personas (la primera es la titular) y el pago de apertura.
async function crear(datos) {
    const poliza = {
        socio: v.entero(datos.socio, 'El número de socio'),
        valor_mes: v.dinero(datos.valor_mes, 'El valor del mes'),
        usuario: v.texto(datos.usuario, 'El usuario'),
        telefono: v.textoOpcional(datos.telefono),
        nota: v.textoOpcional(datos.nota),
    };
    const { antigua, desde, ...cobro } = calcularApertura(datos, v.lista(datos.personas, 'Personas').length);
    const afiliacion = antigua ? (v.fechaOpcional(datos.fecha_afiliacion, 'La fecha de afiliación') || desde) : hoy();
    const lista = datos.personas.map((p, i) => validarPersona({ ...p, titular: i === 0 }, afiliacion));

    return transaccion(async (tx) => {
        await repo.crear(tx, poliza);
        for (const persona of lista) await personas.crear(tx, poliza.socio, persona);
        const colilla = await colillas.registrar(tx, {
            ...cobro, socio: poliza.socio, desde, usuario: poliza.usuario,
            concepto: `Pago inicial (${datos.meses} mes(es)) - Póliza ${poliza.socio}`,
        });
        return { socio: poliza.socio, colilla };
    });
}

async function consultar(socio) {
    const poliza = await repo.obligatoria(db, socio);
    const [gente, pagos] = await Promise.all([
        personas.porSocio(db, poliza.socio), colillasRepo.porSocio(db, poliza.socio),
    ]);
    const ultimo = pagos[0] || null;
    return {
        poliza, personas: gente, ultimo_pago: ultimo,
        al_dia: ultimo?.fecha_hasta ? ultimo.fecha_hasta >= hoy() : null,
    };
}

// Se busca por socio o por documento, nunca por los dos: un mismo número puede ser ambas cosas.
async function buscar({ socio, documento }) {
    const lista = v.vacio(documento)
        ? await repo.buscarPorSocio(db, v.entero(socio, 'El número de socio'))
        : await repo.buscarPorDocumento(db, String(documento).replace(/[.\s]/g, ''));
    return lista.map((p) => ({ ...p, al_dia: p.paga_hasta ? p.paga_hasta >= hoy() : null }));
}

// Recibe solo lo que cambió, para no pisar lo que otra persona haya guardado mientras tanto.
function modificar(socio, datos) {
    return transaccion(async (tx) => {
        const actual = await repo.obligatoria(tx, socio, { bloquear: true });
        if ('valor_mes' in datos && Number(datos.valor_mes_anterior) !== Number(actual.valor_mes || 0)) {
            throw new ErrorNegocio('El valor del mes cambió mientras editaba. Consulte la póliza de nuevo.', 409);
        }
        await repo.modificar(tx, {
            socio: actual.socio,
            valor_mes: 'valor_mes' in datos ? v.dinero(datos.valor_mes, 'El valor del mes') : actual.valor_mes,
            telefono: 'telefono' in datos ? v.textoOpcional(datos.telefono) : actual.telefono,
            nota: 'nota' in datos ? v.textoOpcional(datos.nota) : actual.nota,
        });
        for (const persona of datos.personas || []) await modificarEnPoliza(tx, actual.socio, persona);
        return { socio: actual.socio };
    });
}

module.exports = { cotizar, crear, consultar, buscar, modificar };
