const { Router } = require('express');
const { ruta } = require('../../compartido/errores');
const servicio = require('./personas.servicio');

const r = Router();
r.post('/polizas/:socio/personas', ruta(async (req, res) => res.status(201).json(await servicio.agregar(req.params.socio, req.body))));
r.put('/polizas/:socio/titular', ruta(async (req, res) => res.json(await servicio.cambiarTitular(req.params.socio, req.body))));
r.delete('/polizas/:socio/personas/:id', ruta(async (req, res) => res.json(
    await servicio.eliminar(req.params.socio, req.params.id, req.body))));
module.exports = r;
