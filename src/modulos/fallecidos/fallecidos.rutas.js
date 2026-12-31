const { Router } = require('express');
const { ruta } = require('../../compartido/errores');
const servicio = require('./fallecidos.servicio');

const r = Router();
r.get('/fallecidos', ruta(async (req, res) => res.json(await servicio.buscar(req.query))));
r.post('/fallecidos', ruta(async (req, res) => res.status(201).json(await servicio.crear(req.body))));
r.put('/fallecidos/:id', ruta(async (req, res) => res.json(await servicio.modificar(req.params.id, req.body))));
module.exports = r;
