// Aplica, en orden y una sola vez, los archivos .sql de la carpeta migraciones.
const fs = require('fs');
const path = require('path');
const { transaccion, cerrar } = require('./conexion');

const CARPETA = path.join(__dirname, 'migraciones');

async function migrar() {
    await transaccion(async (tx) => {
        await tx.query('SELECT pg_advisory_xact_lock(20261231)');
        await tx.query(`CREATE TABLE IF NOT EXISTS migraciones (
            nombre text PRIMARY KEY, aplicada timestamptz NOT NULL DEFAULT now())`);
        const { rows } = await tx.query('SELECT nombre FROM migraciones');
        const aplicadas = new Set(rows.map((f) => f.nombre));

        for (const archivo of fs.readdirSync(CARPETA).filter((n) => n.endsWith('.sql')).sort()) {
            if (aplicadas.has(archivo)) continue;
            await tx.query(fs.readFileSync(path.join(CARPETA, archivo), 'utf8'));
            await tx.query('INSERT INTO migraciones (nombre) VALUES ($1)', [archivo]);
            console.log(`Migración aplicada: ${archivo}`);
        }
    });
}

if (require.main === module) {
    migrar().then(cerrar).catch((error) => {
        console.error('Falló la migración, no se cambió nada:', error);
        process.exit(1);
    });
}

module.exports = { migrar };
