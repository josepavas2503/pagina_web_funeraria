// REGLAS DEL NEGOCIO: precios, fechas y valores que cambian con el tiempo.

module.exports = {
    ZONA_HORARIA: 'America/Bogota',
    CIUDAD: 'La Unión',

    // Subas anuales, de la más antigua a la más nueva.
    //   anio:            el año que se escribe en la columna suba de la póliza, p. ej. '2025,2026'
    //   aplicaDesde:     se aplica cuando el pago llega hasta esta fecha o más allá
    //   cobraDespuesDe:  se cobra en los meses que empiezan después de esta fecha
    //   valorPorPersona: aumento mensual por cada persona de la póliza
    // Para la suba 2027: agregar aquí una línea y mover FECHA_LIMITE_POLIZA_NUEVA. La base no cambia.
    SUBAS: [
        { anio: '2025', aplicaDesde: '2025-01-10', cobraDespuesDe: '2024-12-10', valorPorPersona: 500 },
        { anio: '2026', aplicaDesde: '2026-01-10', cobraDespuesDe: '2025-12-10', valorPorPersona: 500 },
    ],

    // Una póliza nueva no puede quedar paga hasta esta fecha o más allá,
    // porque todavía no se conoce el precio del año siguiente.
    FECHA_LIMITE_POLIZA_NUEVA: '2027-02-01',

    RESPONSABLES_GASTO: ['funeraria', 'jefe1', 'jefe2'],
};
