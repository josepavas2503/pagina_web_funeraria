const CAMPOS = ['nombre', 'documento', 'tipo_servicio', 'datos_servicio', 'fecha_fallecimiento', 'lugar', 'telefono'];
const valores = (f) => CAMPOS.map((c) => f[c]);

const crear = async (q, f) => (await q.query(
    `INSERT INTO fallecidos (${CAMPOS.join(', ')}) VALUES (${CAMPOS.map((_, i) => `$${i + 1}`).join(', ')}) RETURNING *`,
    valores(f))).rows[0];

const modificar = async (q, id, f) => (await q.query(
    `UPDATE fallecidos SET ${CAMPOS.map((c, i) => `${c} = $${i + 2}`).join(', ')} WHERE id = $1 RETURNING *`,
    [id, ...valores(f)])).rows[0];

const recientes = async (q) => (await q.query('SELECT * FROM fallecidos ORDER BY fecha_fallecimiento DESC, id DESC LIMIT 100')).rows;
const porDocumento = async (q, documento) => (await q.query(
    'SELECT * FROM fallecidos WHERE documento = $1 ORDER BY id DESC', [documento])).rows;

module.exports = { crear, modificar, recientes, porDocumento };
