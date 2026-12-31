const { db, transaccion } = require('../../db/conexion');
const { RESPONSABLES_GASTO } = require('../../config/reglas');
const { ErrorNegocio } = require('../../compartido/errores');
const v = require('../../compartido/validar');
const saldo = require('../saldo/saldo.repositorio');
const repo = require('./gastos.repositorio');

// Una sola función para los gastos de la funeraria, del jefe 1 y del jefe 2.
function crear(datos) {
    const gasto = {
        concepto: v.texto(datos.concepto, 'El concepto'),
        valor: v.dinero(datos.valor, 'El valor'),
        usuario: v.texto(datos.usuario, 'El usuario'),
        responsable: datos.responsable,
    };
    if (!RESPONSABLES_GASTO.includes(gasto.responsable)) {
        throw new ErrorNegocio(`El responsable debe ser: ${RESPONSABLES_GASTO.join(', ')}.`);
    }
    return transaccion(async (tx) => {
        const creado = await repo.crear(tx, gasto);
        await saldo.registrarMovimiento(tx, {
            tipo: 'GASTO', id: creado.id, valor: -gasto.valor, usuario: gasto.usuario,
            concepto: `Gasto ${gasto.responsable}: ${gasto.concepto}`,
        });
        return creado;
    });
}

async function revisar(id) {
    const gasto = await repo.revisar(db, v.entero(id, 'El número del gasto'));
    if (!gasto) throw new ErrorNegocio('No existe ese gasto.', 404);
    return gasto;
}

const sinRevisar = () => repo.sinRevisar(db);

module.exports = { crear, revisar, sinRevisar };
