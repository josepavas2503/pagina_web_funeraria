const { Router } = require('express');
const { ruta } = require('../../compartido/errores');
const servicio = require('./gastos.servicio');

const r = Router();
r.get('/gastos/sin-revisar', ruta(async (req, res) => res.json(await servicio.sinRevisar())));
r.post('/gastos', ruta(async (req, res) => res.status(201).json(await servicio.crear(req.body))));
r.put('/gastos/:id/revisar', ruta(async (req, res) => res.json(await servicio.revisar(req.params.id))));
module.exports = r;
