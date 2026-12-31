const { Router } = require('express');
const { ruta } = require('../../compartido/errores');
const servicio = require('./liquidacion.servicio');

const r = Router();
r.get('/liquidacion', ruta(async (req, res) => res.json(await servicio.consultar())));
r.post('/liquidacion', ruta(async (req, res) => res.json(await servicio.liquidar(req.body))));
module.exports = r;
