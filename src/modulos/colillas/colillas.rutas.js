const { Router } = require('express');
const { ruta } = require('../../compartido/errores');
const servicio = require('./colillas.servicio');

const r = Router();
r.get('/colillas', ruta(async (req, res) => res.json(await servicio.recientes(req.query.meses))));
r.get('/polizas/:socio/colillas', ruta(async (req, res) => res.json(await servicio.porSocio(req.params.socio))));
r.post('/polizas/:socio/colillas/cotizar', ruta(async (req, res) => res.json(await servicio.cotizar(req.params.socio, req.body))));
r.post('/polizas/:socio/colillas', ruta(async (req, res) => res.status(201).json(await servicio.crear(req.params.socio, req.body))));
r.delete('/polizas/:socio/colillas/ultima', ruta(async (req, res) => res.json(await servicio.eliminarUltima(req.params.socio, req.body))));
module.exports = r;
