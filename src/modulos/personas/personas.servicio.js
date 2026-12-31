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

// Al agregar una persona se puede cambiar el valor del mes en el mismo paso.
function agregar(socio, datos) {
    const persona = validarPersona(datos, hoy());
    return transaccion(async (tx) => {
        const poliza = await polizas.obligatoria(tx, socio, { bloquear: true });
        if (persona.titular) await repo.quitarTitular(tx, poliza.socio);
        if (!v.vacio(datos.valor_mes)) {
            await polizas.cambiarValorMes(tx, poliza.socio, v.dinero(datos.valor_mes, 'El valor del mes'));
        }
        return repo.crear(tx, poliza.socio, persona);
    });
}

async function obligatoria(tx, id) {
    const numero = v.entero(id, 'El número de la persona');
    const encontrada = await repo.porId(tx, numero);
    if (!encontrada) throw new ErrorNegocio('No existe esa persona.', 404);
    await polizas.obligatoria(tx, encontrada.socio, { bloquear: true });
    return repo.porId(tx, numero); // se relee con la póliza ya bloqueada
}

function modificar(id, datos) {
    return transaccion(async (tx) => {
        const actual = await obligatoria(tx, id);
        const persona = validarPersona(datos, actual.fecha_afiliacion);
        if (actual.titular && !persona.titular) {
            throw new ErrorNegocio('La póliza no puede quedar sin titular. Marque como titular a la otra persona.', 409);
        }
        if (persona.titular && !actual.titular) await repo.quitarTitular(tx, actual.socio);
        return repo.modificar(tx, actual.id, persona);
    });
}

function eliminar(id) {
    return transaccion(async (tx) => {
        const actual = await obligatoria(tx, id);
        if (actual.titular) throw new ErrorNegocio('No se puede eliminar al titular. Primero asigne otro.', 409);
        await repo.eliminar(tx, actual.id);
        return actual;
    });
}

module.exports = { validarPersona, agregar, modificar, eliminar };
