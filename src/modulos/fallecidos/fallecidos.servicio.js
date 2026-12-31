const { db } = require('../../db/conexion');
const { ErrorNegocio } = require('../../compartido/errores');
const v = require('../../compartido/validar');
const { hoy } = require('../../compartido/fechas');
const repo = require('./fallecidos.repositorio');

const limpiarDocumento = (d) => (v.vacio(d) ? null : String(d).replace(/[.\s]/g, ''));

function validar(datos) {
    const fecha = v.fecha(datos.fecha_fallecimiento, 'La fecha de fallecimiento');
    if (fecha > hoy()) throw new ErrorNegocio('La fecha de fallecimiento no puede ser futura.');
    return {
        nombre: v.texto(datos.nombre, 'El nombre'),
        documento: limpiarDocumento(datos.documento),
        tipo_servicio: v.textoOpcional(datos.tipo_servicio),
        datos_servicio: v.textoOpcional(datos.datos_servicio),
        fecha_fallecimiento: fecha,
        lugar: v.textoOpcional(datos.lugar),
        telefono: v.textoOpcional(datos.telefono),
    };
}

const crear = async (datos) => repo.crear(db, validar(datos));

async function modificar(id, datos) {
    const fallecido = await repo.modificar(db, v.entero(id, 'El número del fallecido'), validar(datos));
    if (!fallecido) throw new ErrorNegocio('No existe ese registro.', 404);
    return fallecido;
}

// Con documento busca a esa persona; sin él devuelve los 100 más recientes.
const buscar = ({ documento }) => (v.vacio(documento)
    ? repo.recientes(db) : repo.porDocumento(db, limpiarDocumento(documento)));

module.exports = { crear, modificar, buscar };
