const { Router } = require('express');
const { ruta } = require('../../compartido/errores');
const servicio = require('./facturas.servicio');

const r = Router();
// Sin documento devuelve la cartera: todas las facturas con deuda.
r.get('/facturas', ruta(async (req, res) => res.json(
    req.query.documento ? await servicio.porDocumento(req.query.documento) : await servicio.cartera())));
r.post('/facturas', ruta(async (req, res) => res.status(201).json(await servicio.crear(req.body))));
r.delete('/facturas/:id', ruta(async (req, res) => res.json(await servicio.eliminar(req.params.id))));
r.get('/facturas/:id/abonos', ruta(async (req, res) => res.json(await servicio.abonos(req.params.id))));
r.post('/facturas/:id/abonos', ruta(async (req, res) => res.status(201).json(await servicio.abonar(req.params.id, req.body))));
module.exports = r;
