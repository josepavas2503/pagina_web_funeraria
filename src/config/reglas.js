// REGLAS DEL NEGOCIO: precios, fechas y valores que cambian con el tiempo.

module.exports = {
    ZONA_HORARIA: 'America/Bogota',
    CIUDAD: 'La Unión',

    // Subas anuales, de la más antigua a la más nueva.
    //   columna:         casilla de la tabla polizas que indica si ya se aplicó
    //   aplicaDesde:     se aplica cuando el pago llega hasta esta fecha o más allá
    //   cobraDespuesDe:  se cobra en los meses que empiezan después de esta fecha
    //   valorPorPersona: aumento mensual por cada persona de la póliza
    // Para la suba 2027: agregar aquí una línea y crear la columna suba_2027 con una migración.
    SUBAS: [
        { columna: 'suba_2025', aplicaDesde: '2025-01-10', cobraDespuesDe: '2024-12-10', valorPorPersona: 500 },
        { columna: 'suba_2026', aplicaDesde: '2026-01-10', cobraDespuesDe: '2025-12-10', valorPorPersona: 500 },
    ],

    // Una póliza nueva no puede quedar paga hasta esta fecha o más allá,
    // porque todavía no se conoce el precio del año siguiente.
    FECHA_LIMITE_POLIZA_NUEVA: '2027-02-01',

    RESPONSABLES_GASTO: ['funeraria', 'jefe1', 'jefe2'],
};
