const { db, transaccion } = require('../../db/conexion');
const { ErrorNegocio } = require('../../compartido/errores');
const v = require('../../compartido/validar');
const { hoy, sumarMeses } = require('../../compartido/fechas');
const polizas = require('../polizas/polizas.repositorio');
const personas = require('../personas/personas.repositorio');
const saldo = require('../saldo/saldo.repositorio');
const repo = require('./colillas.repositorio');
const { calcularCobro } = require('./cobro');

async function prepararCobro(q, socio, datos, { bloquear = false } = {}) {
    const meses = v.entero(datos.meses, 'Los meses', { max: 120 });
    const poliza = await polizas.obligatoria(q, socio, { bloquear });
    const [ultima] = await repo.porSocio(q, poliza.socio);
    // El período nuevo empieza donde terminó el último pago.
    let desde = ultima?.fecha_hasta;
    if (!desde) {
        if (v.vacio(datos.fecha_desde)) {
            throw new ErrorNegocio('Esta póliza no tiene pagos registrados: indique desde qué fecha paga.');
        }
        desde = v.fecha(datos.fecha_desde, 'La fecha desde');
    }
    const cantidad = await personas.contarVivas(q, poliza.socio);
    if (cantidad === 0) throw new ErrorNegocio('La póliza no tiene personas registradas.');
    if (!poliza.valor_mes) throw new ErrorNegocio('La póliza no tiene valor mensual. Modifíquela antes de cobrar.');
    const cobro = calcularCobro({
        valorMes: Number(poliza.valor_mes), personas: cantidad, desde, meses, aplicadas: poliza,
    });
    return { socio: poliza.socio, meses, desde, valor_mes: Number(poliza.valor_mes), ...cobro };
}

const cotizar = (socio, datos) => prepararCobro(db, socio, datos);

function crear(socio, datos) {
    const usuario = v.texto(datos.usuario, 'El usuario');
    return transaccion(async (tx) => {
        const cobro = await prepararCobro(tx, socio, datos, { bloquear: true });
        // Si alguien pagó mientras tanto, lo que se vio en pantalla ya no es lo que se cobra.
        if (!v.vacio(datos.total_esperado) && Number(datos.total_esperado) !== cobro.total) {
            throw new ErrorNegocio('El valor cambió desde que lo calculó. Calcule de nuevo.', 409);
        }
        return registrar(tx, { ...cobro, usuario, concepto: `Pago de ${cobro.meses} mes(es) - Póliza ${cobro.socio}` });
    });
}

// Guarda la colilla, el movimiento de saldo y las subas. También la usa la creación de pólizas.
async function registrar(tx, { socio, desde, hasta, total, valorMesNuevo, aplicadas, usuario, concepto }) {
    const colilla = await repo.crear(tx, { socio, valor: total, desde, hasta, usuario });
    await saldo.registrarMovimiento(tx, { tipo: 'COLILLA', id: colilla.id, concepto, valor: total, usuario });
    await polizas.actualizarPrecio(tx, socio, valorMesNuevo, aplicadas);
    return colilla;
}

async function porSocio(socio) {
    const poliza = await polizas.obligatoria(db, socio);
    return repo.porSocio(db, poliza.socio);
}

function recientes(meses) {
    return repo.recientes(db, sumarMeses(hoy(), -v.entero(meses ?? 1, 'Los meses', { max: 24 })));
}

// Borra la última colilla y deja la devolución escrita en el saldo.
function eliminarUltima(socio, datos) {
    const usuario = v.texto(datos.usuario, 'El usuario');
    return transaccion(async (tx) => {
        const poliza = await polizas.obligatoria(tx, socio, { bloquear: true });
        const [ultima, penultima] = await repo.porSocio(tx, poliza.socio);
        if (!ultima) throw new ErrorNegocio('La póliza no tiene pagos.', 404);
        if (!penultima) throw new ErrorNegocio('No se puede eliminar el único pago de la póliza.', 409);
        if (!v.vacio(datos.id_esperado) && Number(datos.id_esperado) !== ultima.id) {
            throw new ErrorNegocio('Ya hay otra última colilla. Consulte el historial de nuevo.', 409);
        }
        await repo.eliminar(tx, ultima.id);
        await saldo.registrarMovimiento(tx, {
            tipo: 'ANULACION_COLILLA', id: ultima.id, valor: -Number(ultima.valor), usuario,
            concepto: `Error creación de colilla ${ultima.id} - Póliza ${poliza.socio} (${ultima.fecha_desde} a ${ultima.fecha_hasta})`,
        });
        return ultima;
    });
}

module.exports = { cotizar, crear, registrar, porSocio, recientes, eliminarUltima };
