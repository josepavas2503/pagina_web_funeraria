const { Router } = require('express');
const { ruta } = require('../../compartido/errores');
const servicio = require('./polizas.servicio');

const r = Router();
r.get('/polizas', ruta(async (req, res) => res.json(await servicio.buscar(req.query.buscar))));
r.post('/polizas', ruta(async (req, res) => res.status(201).json(await servicio.crear(req.body))));
r.get('/polizas/:socio', ruta(async (req, res) => res.json(await servicio.consultar(req.params.socio))));
r.put('/polizas/:socio', ruta(async (req, res) => res.json(await servicio.modificar(req.params.socio, req.body))));
module.exports = r;
