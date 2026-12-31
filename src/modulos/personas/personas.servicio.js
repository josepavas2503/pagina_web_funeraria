const { transaccion } = require('../../db/conexion');
const { ErrorNegocio } = require('../../compartido/errores');
const v = require('../../compartido/validar');
const { hoy, calcularEdad } = require('../../compartido/fechas');
const polizas = require('../polizas/polizas.repositorio');
const repo = require('./personas.repositorio');

// Revisa los datos y calcula si al afiliarse tenía 65 o 70 años.
function validarPersona(datos, fechaAfiliacion) {
    const nacimiento = v.fechaOpcional(datos.fecha_nacimiento, 'La fecha de nacimiento');
    const edad = nacimiento && fechaAfiliacion ? calcularEdad(nacimiento, fechaAfiliacion) : null;
    const fallecio = datos.fallecio === true;
    return {
        nombre: v.texto(datos.nombre, 'El nombre'),
        documento: v.textoOpcional(datos.documento),
        fecha_nacimiento: nacimiento,
        fecha_afiliacion: fechaAfiliacion,
        mayor_65: edad !== null && edad >= 65,
        mayor_70: edad !== null && edad >= 70,
        titular: datos.titular === true,
        fallecio,
        fecha_fallecimiento: fallecio ? v.fechaOpcional(datos.fecha_fallecimiento, 'La fecha de fallecimiento') : null,
    };
}

// Al agregar o eliminar una persona siempre se indica el nuevo valor mensual de la póliza.
const nuevoValor = (datos) => v.dinero(datos.valor_mes, 'El nuevo valor mensual');

function agregar(socio, datos) {
    const persona = validarPersona(datos, hoy());
    const valorMes = nuevoValor(datos);
    return transaccion(async (tx) => {
        const poliza = await polizas.obligatoria(tx, socio, { bloquear: true });
        await polizas.cambiarValorMes(tx, poliza.socio, valorMes);
        return repo.crear(tx, poliza.socio, { ...persona, titular: false });
    });
}

// Solo se pueden cambiar estos datos. La afiliación nunca, y los 65/70 se recalculan
// únicamente si se corrige la fecha de nacimiento.
const EDITABLES = ['nombre', 'documento', 'fecha_nacimiento', 'fallecio', 'fecha_fallecimiento'];

async function modificarEnPoliza(tx, socio, cambios) {
    const actual = (await repo.porSocio(tx, socio)).find((p) => p.id === Number(cambios.id));
    if (!actual) throw new ErrorNegocio('Esa persona ya no está en la póliza. Consulte de nuevo.', 409);
    const permitidos = Object.fromEntries(EDITABLES.filter((c) => c in cambios).map((c) => [c, cambios[c]]));
    const persona = validarPersona({ ...actual, ...permitidos }, actual.fecha_afiliacion);
    if (persona.fecha_nacimiento === actual.fecha_nacimiento || !actual.fecha_afiliacion) {
        persona.mayor_65 = actual.mayor_65;
        persona.mayor_70 = actual.mayor_70;
    }
    return repo.modificar(tx, actual.id, persona);
}

async function asignarTitular(tx, socio, id) {
    const elegida = (await repo.porSocio(tx, socio)).find((p) => p.id === v.entero(id, 'El nuevo titular'));
    if (!elegida) throw new ErrorNegocio('El nuevo titular debe ser una persona de la misma póliza.');
    if (elegida.fallecio) throw new ErrorNegocio('Una persona fallecida no puede ser titular.', 409);
    await repo.quitarTitular(tx, socio);
    await repo.hacerTitular(tx, elegida.id);
}

function cambiarTitular(socio, datos) {
    return transaccion(async (tx) => {
        const poliza = await polizas.obligatoria(tx, socio, { bloquear: true });
        await asignarTitular(tx, poliza.socio, datos.persona_id);
        return { socio: poliza.socio };
    });
}

function eliminar(socio, id, datos) {
    const valorMes = nuevoValor(datos);
    return transaccion(async (tx) => {
        const poliza = await polizas.obligatoria(tx, socio, { bloquear: true });
        const gente = await repo.porSocio(tx, poliza.socio);
        const persona = gente.find((p) => p.id === v.entero(id, 'El número de la persona'));
        if (!persona) throw new ErrorNegocio('Esa persona ya no está en la póliza.', 404);
        if (gente.length === 1) throw new ErrorNegocio('No se puede eliminar a la única persona de la póliza.', 409);
        if (persona.titular) {
            if (v.vacio(datos.nuevo_titular_id)) throw new ErrorNegocio('Elija quién será el nuevo titular.', 409);
            if (Number(datos.nuevo_titular_id) === persona.id) throw new ErrorNegocio('El nuevo titular debe ser otra persona.');
            await asignarTitular(tx, poliza.socio, datos.nuevo_titular_id);
        }
        await repo.eliminar(tx, persona.id);
        await polizas.cambiarValorMes(tx, poliza.socio, valorMes);
        return persona;
    });
}

module.exports = { validarPersona, agregar, modificarEnPoliza, cambiarTitular, eliminar };
