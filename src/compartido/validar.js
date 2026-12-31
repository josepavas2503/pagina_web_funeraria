const { ErrorNegocio } = require('./errores');
const { esFecha } = require('./fechas');

const vacio = (v) => v === undefined || v === null || String(v).trim() === '';

function entero(valor, nombre, { min = 1, max = 2147483647 } = {}) {
    const texto = String(valor ?? '').trim();
    const numero = Number(texto);
    if (!/^\d+$/.test(texto) || numero < min || numero > max) {
        throw new ErrorNegocio(`${nombre} debe ser un número entero entre ${min} y ${max}.`);
    }
    return numero;
}

// Pesos, sin centavos.
const dinero = (valor, nombre, { min = 1 } = {}) => entero(valor, nombre, { min, max: 999999999 });

function texto(valor, nombre) {
    if (vacio(valor)) throw new ErrorNegocio(`${nombre} es obligatorio.`);
    return String(valor).trim();
}

const textoOpcional = (valor) => (vacio(valor) ? null : String(valor).trim());

function fecha(valor, nombre) {
    if (!esFecha(valor)) throw new ErrorNegocio(`${nombre} no es una fecha válida.`);
    return valor;
}

const fechaOpcional = (valor, nombre) => (vacio(valor) ? null : fecha(valor, nombre));

function lista(valor, nombre) {
    if (!Array.isArray(valor) || valor.length === 0) throw new ErrorNegocio(`${nombre}: agregue al menos uno.`);
    return valor;
}

module.exports = { vacio, entero, dinero, texto, textoOpcional, fecha, fechaOpcional, lista };
