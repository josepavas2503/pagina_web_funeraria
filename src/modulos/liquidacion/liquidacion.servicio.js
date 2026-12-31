const crypto = require('crypto');
const { db, transaccion } = require('../../db/conexion');
const { env } = require('../../config/env');
const { ErrorNegocio } = require('../../compartido/errores');
const v = require('../../compartido/validar');
const saldo = require('../saldo/saldo.repositorio');
const gastos = require('../gastos/gastos.repositorio');
const { calcularTotales } = require('./totales');

const TABLAS = ['colillas', 'abonos_factura', 'gastos', 'saldo'];

async function pendiente(q) {
    const movimientos = await saldo.movimientosSinLiquidar(q);
    return { totales: calcularTotales(movimientos, await gastos.sinLiquidar(q)), movimientos };
}

const consultar = () => pendiente(db);

const huella = (texto) => crypto.createHash('sha256').update(String(texto ?? '')).digest();
const igual = (a, b) => crypto.timingSafeEqual(huella(a), huella(b));

function revisarClaves(claves) {
    const [jefe1, jefe2] = env.clavesLiquidacion;
    if (!jefe1 || !jefe2) {
        throw new ErrorNegocio('Falta configurar CLAVE_LIQUIDACION_JEFE1 y CLAVE_LIQUIDACION_JEFE2 en Railway.', 503);
    }
    const bien1 = igual(claves.clave_jefe1, jefe1);
    const bien2 = igual(claves.clave_jefe2, jefe2);
    if (!bien1 || !bien2) throw new ErrorNegocio('Las claves de los jefes no son correctas.', 403);
}

function liquidar(datos) {
    revisarClaves(datos);
    return transaccion(async (tx) => {
        await saldo.bloquear(tx); // nadie registra dinero mientras se liquida
        const resultado = await pendiente(tx);
        if (resultado.movimientos.length === 0) throw new ErrorNegocio('No hay nada pendiente por liquidar.', 409);
        // Solo se liquida lo que los jefes vieron en pantalla.
        const ultimo = resultado.movimientos[resultado.movimientos.length - 1].id;
        if (v.entero(datos.ultimo_movimiento, 'El último movimiento') !== ultimo) {
            throw new ErrorNegocio('Hay movimientos nuevos. Consulte de nuevo antes de liquidar.', 409);
        }
        for (const tabla of TABLAS) {
            await tx.query(`UPDATE ${tabla} SET liquidado = true WHERE liquidado IS NOT TRUE`);
        }
        return resultado;
    });
}

module.exports = { consultar, liquidar };
