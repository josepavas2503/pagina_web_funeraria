import { api } from '../api.js';
import { html, pesos, fecha, tabla, avisar, alEnviar, alHacerClic, descargarCsv, intentar } from '../ui.js';

const descargar = (movimientos) => descargarCsv('liquidacion.csv', ['N°', 'Fecha', 'Concepto', 'Valor', 'Saldo', 'Usuario'],
    movimientos.map((m) => [m.id, fecha(m.fecha), m.concepto, m.valor, m.saldo, m.usuario]));

async function dibujar(c) {
    const { totales: t, movimientos } = await api.liquidacion.consultar();
    c.innerHTML = html`<section class="panel"><h3>Liquidación</h3>
        <div class="info-box"><h4>Saldo sin liquidar: ${pesos(t.saldo)}</h4>
        <p><b>Jefe 1:</b> ${pesos(t.jefe1)} (gastos ${pesos(t.gastos_jefe1)})</p>
        <p><b>Jefe 2:</b> ${pesos(t.jefe2)} (gastos ${pesos(t.gastos_jefe2)})</p>
        <p><b>Gastos de la funeraria:</b> ${pesos(t.gastos_funeraria)}</p></div>
        ${tabla(['N°', 'Fecha', 'Concepto', 'Valor', 'Saldo', 'Usuario'],
        movimientos.map((m) => [m.id, fecha(m.fecha), m.concepto, pesos(m.valor), pesos(m.saldo), m.usuario]), 'No hay movimientos pendientes.')}
        ${movimientos.length ? html`<button class="btn-small" data-accion="csv">Descargar para Excel</button>
        <h4>Cerrar la liquidación</h4><p>Marca todo lo anterior como liquidado y empieza un saldo nuevo en cero. No se puede deshacer.</p>
        <form class="crud-form"><div class="grid-2">
            <label>Clave del jefe 1 <input type="password" name="clave_jefe1" autocomplete="off" required></label>
            <label>Clave del jefe 2 <input type="password" name="clave_jefe2" autocomplete="off" required></label></div>
        <button class="btn-danger">Liquidar</button></form>` : ''}</section>`;
    if (!movimientos.length) return;
    alHacerClic(c, { csv: () => descargar(movimientos) });
    alEnviar(c.querySelector('form'), async (claves) => {
        if (!confirm(`¿Liquidar ${pesos(t.saldo)}? No se puede deshacer.`)) return;
        const hecho = await api.liquidacion.liquidar({ ...claves, ultimo_movimiento: movimientos.at(-1).id });
        descargar(hecho.movimientos);
        avisar(`Liquidado. Jefe 1: ${pesos(hecho.totales.jefe1)}. Jefe 2: ${pesos(hecho.totales.jefe2)}.`);
        const nuevo = c.cloneNode(false);
        c.replaceWith(nuevo);
        await dibujar(nuevo);
    });
}

export default { id: 'liquidacion', titulo: 'Liquidación', dibujar: (c) => intentar(null, () => dibujar(c)) };
