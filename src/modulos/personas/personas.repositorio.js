const CAMPOS = ['nombre', 'documento', 'fecha_nacimiento', 'fecha_afiliacion', 'mayor_65', 'mayor_70',
    'titular', 'fallecio', 'fecha_fallecimiento'];
const valores = (p) => CAMPOS.map((c) => p[c]);

const porSocio = async (q, socio) => (await q.query(
    'SELECT * FROM personas WHERE socio = $1 ORDER BY titular DESC NULLS LAST, id', [socio])).rows;

const contarVivas = async (q, socio) => (await q.query(
    'SELECT count(*)::int AS n FROM personas WHERE socio = $1 AND fallecio IS NOT TRUE', [socio])).rows[0].n;

const crear = async (q, socio, p) => (await q.query(
    `INSERT INTO personas (socio, ${CAMPOS.join(', ')})
     VALUES ($1, ${CAMPOS.map((_, i) => `$${i + 2}`).join(', ')}) RETURNING *`, [socio, ...valores(p)])).rows[0];

const modificar = async (q, id, p) => (await q.query(
    `UPDATE personas SET ${CAMPOS.map((c, i) => `${c} = $${i + 2}`).join(', ')} WHERE id = $1 RETURNING *`,
    [id, ...valores(p)])).rows[0];

const quitarTitular = (q, socio) => q.query('UPDATE personas SET titular = false WHERE socio = $1 AND titular', [socio]);
const hacerTitular = (q, id) => q.query('UPDATE personas SET titular = true WHERE id = $1', [id]);
const eliminar = (q, id) => q.query('DELETE FROM personas WHERE id = $1', [id]);

module.exports = { porSocio, contarVivas, crear, modificar, quitarTitular, hacerTitular, eliminar };
