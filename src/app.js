const express = require('express');
const path = require('path');
const { manejarErrores, ErrorNegocio } = require('./compartido/errores');

// Para agregar un módulo: crear su carpeta en src/modulos y sumarlo a esta lista.
const MODULOS = [
    require('./modulos/polizas/polizas.rutas'),
    require('./modulos/personas/personas.rutas'),
    require('./modulos/colillas/colillas.rutas'),
    require('./modulos/facturas/facturas.rutas'),
    require('./modulos/gastos/gastos.rutas'),
    require('./modulos/liquidacion/liquidacion.rutas'),
    require('./modulos/fallecidos/fallecidos.rutas'),
    require('./modulos/archivos/archivos.rutas'),
];

function crearApp() {
    const app = express();
    app.use(express.json());
    app.get('/salud', (req, res) => res.json({ ok: true }));
    app.use(express.static(path.join(__dirname, '..', 'public')));

    MODULOS.forEach((rutas) => app.use('/api', rutas));

    app.use('/api', (req, res, next) => next(new ErrorNegocio('Esa ruta no existe.', 404)));
    app.use(manejarErrores);
    return app;
}

module.exports = { crearApp };
