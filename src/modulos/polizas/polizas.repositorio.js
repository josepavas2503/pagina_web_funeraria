const { ErrorNegocio } = require('../../compartido/errores');
const v = require('../../compartido/validar');

async function obligatoria(q, socio, { bloquear = false } = {}) {
    const numero = v.entero(socio, 'El número de socio');
    const { rows } = await q.query(`SELECT * FROM polizas WHERE socio = $1 ${bloquear ? 'FOR UPDATE' : ''}`, [numero]);
    if (!rows[0]) throw new ErrorNegocio(`No existe la póliza ${numero}.`, 404);
    return rows[0];
}

// Resumen de cada póliza para elegirla: titular, quién coincide con el documento y hasta cuándo está paga.
const RESUMEN = `
    SELECT po.socio, po.valor_mes, po.telefono, t.nombre AS titular, t.documento AS documento_titular,
           u.fecha_hasta AS paga_hasta
    FROM polizas po
    LEFT JOIN LATERAL (SELECT nombre, documento FROM personas WHERE socio = po.socio AND titular LIMIT 1) t ON true
    LEFT JOIN LATERAL (SELECT max(fecha_hasta) AS fecha_hasta FROM colillas WHERE socio = po.socio) u ON true`;

const buscarPorSocio = async (q, socio) => (await q.query(`${RESUMEN} WHERE po.socio = $1`, [socio])).rows;

// Una persona puede estar en varias pólizas: devuelve todas.
const buscarPorDocumento = async (q, documento) => (await q.query(
    `${RESUMEN} WHERE EXISTS (SELECT 1 FROM personas pe WHERE pe.socio = po.socio AND pe.documento = $1)
     ORDER BY po.socio`, [documento])).rows;

async function crear(q, p) {
    const { rowCount } = await q.query(
        `INSERT INTO polizas (socio, valor_mes, usuario, telefono, nota) VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (socio) DO NOTHING`, [p.socio, p.valor_mes, p.usuario, p.telefono, p.nota]);
    if (rowCount === 0) throw new ErrorNegocio(`Ya existe la póliza ${p.socio}.`, 409);
}

const modificar = async (q, p) => (await q.query(
    'UPDATE polizas SET valor_mes = $2, telefono = $3, nota = $4 WHERE socio = $1 RETURNING *',
    [p.socio, p.valor_mes, p.telefono, p.nota])).rows[0];

const cambiarValorMes = (q, socio, valor) => q.query('UPDATE polizas SET valor_mes = $2 WHERE socio = $1', [socio, valor]);

// suba: los años ya aplicados, p. ej. '2025,2026'.
const actualizarPrecio = (q, socio, valorMes, suba) => q.query(
    'UPDATE polizas SET valor_mes = $2, suba = $3 WHERE socio = $1', [socio, valorMes, suba]);

module.exports = { obligatoria, buscarPorSocio, buscarPorDocumento, crear, modificar, cambiarValorMes, actualizarPrecio };
