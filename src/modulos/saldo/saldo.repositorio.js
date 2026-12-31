// Libro de caja. Es el único archivo que escribe en la tabla saldo.
// valor: positivo si entra dinero, negativo si sale. saldo: acumulado desde la última liquidación.
const { hoy } = require('../../compartido/fechas');

// Evita que dos movimientos simultáneos lean el mismo saldo. Se suelta al terminar la transacción.
const bloquear = (tx) => tx.query("SELECT pg_advisory_xact_lock(hashtext('saldo'))");

async function registrarMovimiento(tx, { tipo, id, concepto, valor, usuario }) {
    await bloquear(tx);
    const { rows } = await tx.query('SELECT saldo, liquidado FROM saldo ORDER BY id DESC LIMIT 1');
    const anterior = rows[0] && !rows[0].liquidado ? Number(rows[0].saldo) : 0;
    await tx.query(
        `INSERT INTO saldo (id_tipo, concepto, valor, saldo, usuario, fecha, liquidado)
         VALUES ($1, $2, $3, $4, $5, $6, false)`,
        [`${tipo}_${id}`, concepto, valor, anterior + valor, usuario, hoy()],
    );
}

const movimientosSinLiquidar = async (q) => (await q.query(
    'SELECT * FROM saldo WHERE liquidado IS NOT TRUE ORDER BY id')).rows;

module.exports = { bloquear, registrarMovimiento, movimientosSinLiquidar };
