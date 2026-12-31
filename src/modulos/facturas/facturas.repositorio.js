const { hoy } = require('../../compartido/fechas');

const CON_UNIDADES = `SELECT f.*, COALESCE((SELECT json_agg(json_build_object(
        'descripcion', u.descripcion, 'valor_unidad', u.valor_unidad, 'cantidad', u.cantidad) ORDER BY u.id)
    FROM unidades_factura u WHERE u.factura_id = f.id), '[]') AS unidades FROM facturas f`;

const cartera = async (q) => (await q.query(`${CON_UNIDADES} WHERE f.restante > 0 ORDER BY f.id`)).rows;
const porDocumento = async (q, documento) => (await q.query(
    `${CON_UNIDADES} WHERE f.documento = $1 ORDER BY f.id DESC`, [documento])).rows;
const porId = async (q, id) => (await q.query('SELECT * FROM facturas WHERE id = $1 FOR UPDATE', [id])).rows[0];
const abonos = async (q, id) => (await q.query(
    'SELECT * FROM abonos_factura WHERE factura_id = $1 ORDER BY id', [id])).rows;

async function crear(q, f) {
    const { rows } = await q.query(
        `INSERT INTO facturas (nombre, documento, telefono, lugar, nota, valor_total, restante, fecha, usuario)
         VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8) RETURNING *`,
        [f.nombre, f.documento, f.telefono, f.lugar, f.nota, f.valor_total, hoy(), f.usuario]);
    for (const u of f.unidades) {
        await q.query('INSERT INTO unidades_factura (factura_id, descripcion, valor_unidad, cantidad) VALUES ($1, $2, $3, $4)',
            [rows[0].id, u.descripcion, u.valor_unidad, u.cantidad]);
    }
    return rows[0];
}

async function abonar(q, facturaId, valor, usuario) {
    await q.query('UPDATE facturas SET restante = restante - $2 WHERE id = $1', [facturaId, valor]);
    return (await q.query(
        'INSERT INTO abonos_factura (factura_id, valor, fecha, usuario) VALUES ($1, $2, $3, $4) RETURNING *',
        [facturaId, valor, hoy(), usuario])).rows[0];
}

const eliminar = (q, id) => q.query('DELETE FROM facturas WHERE id = $1', [id]);

module.exports = { cartera, porDocumento, porId, abonos, crear, abonar, eliminar };
