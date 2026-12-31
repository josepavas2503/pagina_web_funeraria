const { SUBAS } = require('../../config/reglas');
const { ErrorNegocio } = require('../../compartido/errores');
const v = require('../../compartido/validar');

const COLUMNAS_SUBA = SUBAS.map((s) => s.columna); // vienen de reglas.js, nunca del usuario

async function obligatoria(q, socio, { bloquear = false } = {}) {
    const numero = v.entero(socio, 'El número de socio');
    const { rows } = await q.query(`SELECT * FROM polizas WHERE socio = $1 ${bloquear ? 'FOR UPDATE' : ''}`, [numero]);
    if (!rows[0]) throw new ErrorNegocio(`No existe la póliza ${numero}.`, 404);
    return rows[0];
}

// Busca por número de socio o por el documento de cualquiera de sus personas.
const buscar = async (q, texto) => (await q.query(
    `SELECT po.*, t.nombre AS titular
     FROM polizas po
     LEFT JOIN LATERAL (SELECT nombre FROM personas WHERE socio = po.socio AND titular LIMIT 1) t ON true
     WHERE po.socio::text = $1
        OR EXISTS (SELECT 1 FROM personas pe WHERE pe.socio = po.socio AND pe.documento = $1)
     ORDER BY po.socio`, [texto])).rows;

async function crear(q, p) {
    const columnas = ['socio', 'valor_mes', 'usuario', 'telefono', 'nota', ...COLUMNAS_SUBA];
    const valores = [p.socio, p.valor_mes, p.usuario, p.telefono, p.nota, ...COLUMNAS_SUBA.map(() => false)];
    const { rowCount } = await q.query(
        `INSERT INTO polizas (${columnas.join(', ')}) VALUES (${valores.map((_, i) => `$${i + 1}`).join(', ')})
         ON CONFLICT (socio) DO NOTHING`, valores);
    if (rowCount === 0) throw new ErrorNegocio(`Ya existe la póliza ${p.socio}.`, 409);
}

const modificar = async (q, p) => (await q.query(
    'UPDATE polizas SET valor_mes = $2, telefono = $3, nota = $4 WHERE socio = $1 RETURNING *',
    [p.socio, p.valor_mes, p.telefono, p.nota])).rows[0];

const cambiarValorMes = (q, socio, valor) => q.query('UPDATE polizas SET valor_mes = $2 WHERE socio = $1', [socio, valor]);

function actualizarPrecio(q, socio, valorMes, aplicadas) {
    const cambios = COLUMNAS_SUBA.map((c, i) => `, ${c} = $${i + 3}`).join('');
    return q.query(`UPDATE polizas SET valor_mes = $2${cambios} WHERE socio = $1`,
        [socio, valorMes, ...COLUMNAS_SUBA.map((c) => Boolean(aplicadas[c]))]);
}

module.exports = { obligatoria, buscar, crear, modificar, cambiarValorMes, actualizarPrecio };
