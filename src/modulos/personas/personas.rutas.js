const { Router } = require('express');
const { ruta } = require('../../compartido/errores');
const servicio = require('./personas.servicio');

const r = Router();
r.post('/polizas/:socio/personas', ruta(async (req, res) => res.status(201).json(await servicio.agregar(req.params.socio, req.body))));
r.put('/personas/:id', ruta(async (req, res) => res.json(await servicio.modificar(req.params.id, req.body))));
r.delete('/personas/:id', ruta(async (req, res) => res.json(await servicio.eliminar(req.params.id))));
module.exports = r;
