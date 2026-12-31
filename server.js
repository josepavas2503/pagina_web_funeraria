const { crearApp } = require('./src/app');
const { env } = require('./src/config/env');
const { migrar } = require('./src/db/migrar');

async function iniciar() {
    if (env.databaseUrl) {
        await migrar();
    } else {
        console.warn('DATABASE_URL no está definida: la página abre, pero sin datos.');
    }
    crearApp().listen(env.puerto, '0.0.0.0', () => {
        console.log(`Servidor ejecutándose en el puerto ${env.puerto}`);
    });
}

iniciar().catch((error) => {
    console.error('No se pudo iniciar el servidor:', error);
    process.exit(1);
});
