const test = require('node:test');
const assert = require('node:assert/strict');
const { calcularCobro } = require('../src/modulos/colillas/cobro');
const { sumarMeses, calcularEdad, esFecha } = require('../src/compartido/fechas');
const { calcularTotales } = require('../src/modulos/liquidacion/totales');

// Las ramas de crear_colilla_socio (colillas.py), copiadas para comparar.
function original({ valorMes, personas, desde, meses, suba25, suba26 }) {
    const hasta = sumarMeses(desde, meses);
    const con = (aumento, corte) => {
        const nuevo = valorMes + personas * aumento;
        let total = 0;
        for (let i = 0; i < meses; i++) total += sumarMeses(desde, i) <= corte ? valorMes : nuevo;
        return { total, nuevo };
    };
    const igual = { total: valorMes * meses, nuevo: valorMes };
    if (hasta < '2026-01-10') return hasta < '2025-01-10' || suba25 ? igual : con(500, '2024-12-10');
    if (suba26) return igual;
    return suba25 ? con(500, '2025-12-10') : con(1000, '2024-12-10');
}

test('el cobro coincide con las funciones originales', () => {
    let casos = 0;
    for (const [suba25, suba26] of [[false, false], [true, false], [true, true]]) {
        for (let m = 0; m < 40; m++) {
            for (const dia of ['01', '09', '10', '11', '31']) {
                const mes = sumarMeses('2023-10-01', m).slice(0, 7);
                const desde = `${mes}-${dia}`;
                if (!esFecha(desde)) continue;
                for (const meses of [1, 2, 6, 12, 30]) {
                    const base = { valorMes: 20000, personas: 4, desde, meses };
                    const esperado = original({ ...base, suba25, suba26 });
                    const real = calcularCobro({ ...base, suba: [suba25 && '2025', suba26 && '2026'].filter(Boolean).join(',') });
                    assert.deepEqual([real.total, real.valorMesNuevo], [esperado.total, esperado.nuevo], JSON.stringify({ desde, meses, suba25, suba26 }));
                    casos++;
                }
            }
        }
    }
    assert.ok(casos > 2000);
});

test('la suba guarda los años aplicados', () => {
    const cobrar = (desde, suba) => calcularCobro({ valorMes: 20000, personas: 1, desde, meses: 1, suba }).suba;
    assert.equal(cobrar('2024-06-01', ''), '');
    assert.equal(cobrar('2025-06-01', null), '2025');
    assert.equal(cobrar('2026-06-01', '2025'), '2025,2026');
    assert.equal(cobrar('2026-06-01', ' 2025, 2026 '), '2025,2026');
});

test('fechas: fin de mes, edad y validación', () => {
    assert.equal(sumarMeses('2026-01-31', 1), '2026-02-28');
    assert.equal(sumarMeses('2026-12-31', 2), '2027-02-28');
    assert.equal(sumarMeses('2027-01-15', -1), '2026-12-15');
    assert.equal(calcularEdad('1956-12-31', '2026-12-30'), 69);
    assert.equal(calcularEdad('1956-12-31', '2026-12-31'), 70);
    assert.equal(esFecha('2026-02-30'), false);
});

test('liquidación: cada jefe paga sus gastos y la mitad de los comunes', () => {
    // Entran 100.000; gastos: funeraria 20.000, jefe 1 10.000.
    const t = calcularTotales([{ valor: 100000 }, { valor: -20000 }, { valor: -10000 }],
        [{ responsable: 'funeraria', valor: 20000 }, { responsable: 'jefe1', valor: 10000 }]);
    assert.deepEqual([t.saldo, t.jefe1, t.jefe2], [70000, 30000, 40000]);
});
