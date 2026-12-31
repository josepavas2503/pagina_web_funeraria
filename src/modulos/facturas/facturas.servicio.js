const { db, transaccion } = require('../../db/conexion');
const { CIUDAD } = require('../../config/reglas');
const { ErrorNegocio } = require('../../compartido/errores');
const v = require('../../compartido/validar');
const saldo = require('../saldo/saldo.repositorio');
const repo = require('./facturas.repositorio');

function crear(datos) {
    const unidades = v.lista(datos.unidades, 'Productos').map((u) => ({
        descripcion: v.texto(u.descripcion, 'La descripción'),
        valor_unidad: v.dinero(u.valor_unidad, 'El valor unitario'),
        cantidad: v.entero(u.cantidad ?? 1, 'La cantidad', { max: 10000 }),
    }));
    const factura = {
        nombre: v.texto(datos.nombre, 'El nombre'),
        documento: String(v.entero(datos.documento, 'El documento', { max: Number.MAX_SAFE_INTEGER })),
        telefono: v.textoOpcional(datos.telefono),
        lugar: v.textoOpcional(datos.lugar) || CIUDAD,
        nota: v.textoOpcional(datos.nota),
        usuario: v.texto(datos.usuario, 'El usuario'),
        unidades,
        valor_total: unidades.reduce((suma, u) => suma + u.valor_unidad * u.cantidad, 0),
    };
    const abono = v.vacio(datos.abono) ? 0 : v.dinero(datos.abono, 'El abono', { min: 0 });
    if (abono > factura.valor_total) throw new ErrorNegocio('El abono es mayor que el total de la factura.');

    return transaccion(async (tx) => {
        const creada = await repo.crear(tx, factura);
        if (abono > 0) await registrarAbono(tx, creada, abono, factura.usuario);
        return { ...creada, restante: factura.valor_total - abono };
    });
}

async function registrarAbono(tx, factura, valor, usuario) {
    const abono = await repo.abonar(tx, factura.id, valor, usuario);
    await saldo.registrarMovimiento(tx, {
        tipo: 'ABONO', id: abono.id, valor, usuario, concepto: `Abono a la factura ${factura.id} - ${factura.nombre}`,
    });
    return abono;
}

async function obligatoria(tx, id) {
    const factura = await repo.porId(tx, v.entero(id, 'El número de factura'));
    if (!factura) throw new ErrorNegocio('No existe esa factura.', 404);
    return factura;
}

function abonar(id, datos) {
    const valor = v.dinero(datos.valor, 'El abono');
    const usuario = v.texto(datos.usuario, 'El usuario');
    return transaccion(async (tx) => {
        const factura = await obligatoria(tx, id);
        if (valor > factura.restante) throw new ErrorNegocio(`La factura solo debe ${factura.restante}.`);
        return registrarAbono(tx, factura, valor, usuario);
    });
}

function eliminar(id) {
    return transaccion(async (tx) => {
        const factura = await obligatoria(tx, id);
        // Borrarla dejaría dinero en el saldo sin explicación.
        if ((await repo.abonos(tx, factura.id)).length > 0) {
            throw new ErrorNegocio('La factura tiene abonos y no se puede eliminar.', 409);
        }
        await repo.eliminar(tx, factura.id);
        return factura;
    });
}

const cartera = () => repo.cartera(db);
const porDocumento = (documento) => repo.porDocumento(db, v.texto(documento, 'El documento'));
const abonos = (id) => repo.abonos(db, v.entero(id, 'El número de factura'));

module.exports = { crear, abonar, eliminar, cartera, porDocumento, abonos };
