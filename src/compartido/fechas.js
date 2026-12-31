// Las fechas se manejan siempre como texto 'AAAA-MM-DD', sin horas ni zonas horarias.
const { ZONA_HORARIA } = require('../config/reglas');

const hoy = () => new Intl.DateTimeFormat('en-CA', {
    timeZone: ZONA_HORARIA, year: 'numeric', month: '2-digit', day: '2-digit',
}).format(new Date());

const diasDelMes = (anio, mes) => new Date(Date.UTC(anio, mes, 0)).getUTCDate();

// Suma meses sin pasarse del último día: 31 de enero + 1 mes = 28 (o 29) de febrero.
function sumarMeses(fecha, meses) {
    const [anio, mes, dia] = fecha.split('-').map(Number);
    const total = anio * 12 + (mes - 1) + meses;
    const nuevoAnio = Math.floor(total / 12);
    const nuevoMes = (total % 12) + 1;
    const nuevoDia = Math.min(dia, diasDelMes(nuevoAnio, nuevoMes));
    return [String(nuevoAnio).padStart(4, '0'), String(nuevoMes).padStart(2, '0'), String(nuevoDia).padStart(2, '0')].join('-');
}

function calcularEdad(nacimiento, enFecha) {
    const edad = Number(enFecha.slice(0, 4)) - Number(nacimiento.slice(0, 4));
    return enFecha.slice(5) < nacimiento.slice(5) ? edad - 1 : edad;
}

function esFecha(texto) {
    if (typeof texto !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(texto)) return false;
    const [anio, mes, dia] = texto.split('-').map(Number);
    return anio >= 1900 && mes >= 1 && mes <= 12 && dia >= 1 && dia <= diasDelMes(anio, mes);
}

module.exports = { hoy, sumarMeses, calcularEdad, esFecha };
