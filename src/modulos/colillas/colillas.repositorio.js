const { hoy } = require('../../compartido/fechas');

const porSocio = async (q, socio) => (await q.query(
    'SELECT * FROM colillas WHERE socio = $1 ORDER BY fecha_hasta DESC NULLS LAST, id DESC', [socio])).rows;

const recientes = async (q, desde) => (await q.query(
    'SELECT * FROM colillas WHERE fecha >= $1 ORDER BY fecha DESC, id DESC', [desde])).rows;

const crear = async (q, c) => (await q.query(
    `INSERT INTO colillas (socio, valor, fecha, fecha_desde, fecha_hasta, usuario, liquidado)
     VALUES ($1, $2, $3, $4, $5, $6, false) RETURNING *`,
    [c.socio, c.valor, hoy(), c.desde, c.hasta, c.usuario])).rows[0];

const eliminar = (q, id) => q.query('DELETE FROM colillas WHERE id = $1', [id]);

module.exports = { porSocio, recientes, crear, eliminar };
