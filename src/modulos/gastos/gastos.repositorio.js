const { hoy } = require('../../compartido/fechas');

const crear = async (q, g) => (await q.query(
    `INSERT INTO gastos (concepto, valor, usuario, fecha, responsable, revisado, liquidado)
     VALUES ($1, $2, $3, $4, $5, false, false) RETURNING *`,
    [g.concepto, g.valor, g.usuario, hoy(), g.responsable])).rows[0];

const sinLiquidar = async (q) => (await q.query('SELECT * FROM gastos WHERE liquidado IS NOT TRUE ORDER BY id')).rows;
const sinRevisar = async (q) => (await q.query(
    'SELECT * FROM gastos WHERE NOT revisado AND liquidado IS NOT TRUE ORDER BY id')).rows;
const revisar = async (q, id) => (await q.query('UPDATE gastos SET revisado = true WHERE id = $1 RETURNING *', [id])).rows[0];

module.exports = { crear, sinLiquidar, sinRevisar, revisar };
