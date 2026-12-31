// Cálculo del cobro de una póliza. Sin base de datos, para probarlo fácil.
const { SUBAS } = require('../../config/reglas');
const { sumarMeses } = require('../../compartido/fechas');

/**
 * @param valorMes     valor mensual actual de la póliza
 * @param personas     cuántas personas pagan la suba
 * @param desde        inicio del período ('AAAA-MM-DD')
 * @param meses        meses que se pagan
 * @param suba         años que la póliza ya tiene aplicados, p. ej. '2025,2026'
 * @returns { hasta, total, valorMesNuevo, suba }
 *
 * Igual que las funciones originales: si hay varias subas pendientes se suman
 * y se cobran juntas desde la fecha de la más antigua.
 */
function calcularCobro({ valorMes, personas, desde, meses, suba = '', subas = SUBAS }) {
    const hasta = sumarMeses(desde, meses);
    const aplicadas = String(suba || '').split(',').map((a) => a.trim()).filter(Boolean);
    // Una suba ya aplicada da por aplicadas las anteriores.
    const ultimaAplicada = subas.reduce((ultima, s, i) => (aplicadas.includes(s.anio) ? i : ultima), -1);
    const porAplicar = subas.slice(ultimaAplicada + 1).filter((s) => hasta >= s.aplicaDesde);

    const aumento = porAplicar.reduce((suma, s) => suma + s.valorPorPersona, 0) * personas;
    const valorMesNuevo = valorMes + aumento;

    let total = 0;
    for (let i = 0; i < meses; i++) {
        const conSuba = porAplicar.length > 0 && sumarMeses(desde, i) > porAplicar[0].cobraDespuesDe;
        total += conSuba ? valorMesNuevo : valorMes;
    }

    const anteriores = subas.slice(0, ultimaAplicada + 1);
    const anios = new Set([...aplicadas, ...[...anteriores, ...porAplicar].map((s) => s.anio)]);
    return { hasta, total, valorMesNuevo, suba: [...anios].sort().join(',') };
}

module.exports = { calcularCobro };
