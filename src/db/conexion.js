const { Pool, types } = require('pg');
const { env } = require('../config/env');
const { ErrorNegocio } = require('../compartido/errores');

types.setTypeParser(1082, (v) => v); // DATE llega como 'AAAA-MM-DD'
types.setTypeParser(1700, Number);   // NUMERIC llega como número

const pool = env.databaseUrl
    ? new Pool({ connectionString: env.databaseUrl, ssl: env.databaseSsl ? { rejectUnauthorized: false } : false })
    : null;

// Sin esto, una conexión inactiva que se corta tumba el servidor.
if (pool) pool.on('error', (error) => console.error('Conexión perdida con la base de datos:', error.message));

function exigirPool() {
    if (!pool) throw new ErrorNegocio('La base de datos no está configurada (falta DATABASE_URL).', 503);
    return pool;
}

const db = { query: (sql, valores) => exigirPool().query(sql, valores) };

// Todo lo que haga fn se guarda completo, o no se guarda nada.
async function transaccion(fn) {
    const cliente = await exigirPool().connect();
    try {
        await cliente.query('BEGIN');
        const resultado = await fn(cliente);
        await cliente.query('COMMIT');
        return resultado;
    } catch (error) {
        await cliente.query('ROLLBACK').catch(() => {});
        throw error;
    } finally {
        cliente.release();
    }
}

const cerrar = () => (pool ? pool.end() : Promise.resolve());

module.exports = { db, transaccion, cerrar };
