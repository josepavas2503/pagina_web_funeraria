import { api } from '../api.js';
import { html, pesos, fecha, tabla, pestanas, avisar, alEnviar, alHacerClic, abrirDialogo } from '../ui.js';

const filaUnidad = html`<div class="unidad"><label>Descripción <input data-campo="descripcion" required></label>
    <label>Valor unitario <input type="number" min="1" step="1" data-campo="valor_unidad" required></label>
    <label>Cantidad <input type="number" min="1" step="1" value="1" data-campo="cantidad" required></label>
    <button type="button" class="btn-danger" data-accion="quitar">Quitar</button></div>`;

function crear(c) {
    c.innerHTML = html`<h2>Crear factura</h2><form class="crud-form ancho"><div class="grid-2">
            <label>Nombre del comprador <input name="nombre" required></label>
            <label>Documento <input name="documento" inputmode="numeric" required></label>
            <label>Teléfono <input name="telefono"></label>
            <label>Usuario que vende <input name="usuario" required></label></div>
        <div id="unidades">${filaUnidad}</div>
        <button type="button" class="btn-small" data-accion="otra">+ Agregar producto</button>
        <p><b>Total: <span id="total">$0</span></b></p>
        <label>Abono inicial <input type="number" name="abono" min="0" step="1" value="0"></label>
        <label>Nota <textarea name="nota"></textarea></label>
        <button class="btn-guardar">Crear factura</button></form>`;
    const form = c.querySelector('form');
    const unidades = () => [...form.querySelectorAll('.unidad')].map((f) => Object.fromEntries(
        [...f.querySelectorAll('[data-campo]')].map((i) => [i.dataset.campo, i.value])));
    const sumar = () => {
        form.querySelector('#total').textContent = pesos(unidades().reduce((t, x) => t + x.valor_unidad * x.cantidad, 0));
    };
    form.addEventListener('input', sumar);
    alHacerClic(form, {
        otra: () => form.querySelector('#unidades').insertAdjacentHTML('beforeend', filaUnidad),
        quitar: (_, boton) => { boton.closest('.unidad').remove(); sumar(); },
    });
    alEnviar(form, async (datos) => {
        const f = await api.facturas.crear({ ...datos, unidades: unidades() });
        crear(c);
        avisar(`Factura ${f.id} creada por ${pesos(f.valor_total)}. Debe ${pesos(f.restante)}.`);
    });
}

async function cartera(c) {
    c.innerHTML = html`<h2>Cartera y abonos</h2>
        <form class="form-group"><input name="documento" placeholder="Documento (vacío: todas las deudas)" aria-label="Documento">
        <button class="btn-guardar">Buscar</button></form><div id="resultado"></div>`;
    const resultado = c.querySelector('#resultado');
    let documento = '';
    const mostrar = async () => {
        const lista = documento ? await api.facturas.deDocumento(documento) : await api.facturas.cartera();
        resultado.innerHTML = html`<p><b>Deuda total: ${pesos(lista.reduce((t, f) => t + f.restante, 0))}</b></p>
            ${tabla(['N°', 'Fecha', 'Comprador', 'Productos', 'Total', 'Debe', 'Acciones'], lista.map((f) => [
        f.id, fecha(f.fecha), html`${f.nombre}<br><small>${f.documento}</small>`,
        f.unidades.map((x) => `${x.cantidad} × ${x.descripcion}`).join(', '), pesos(f.valor_total), pesos(f.restante),
        html`<div class="acciones">${f.restante > 0 ? html`<button class="btn-success" data-accion="abonar" data-id="${f.id}" data-restante="${f.restante}">Abonar</button>` : ''}
            <button class="btn-small" data-accion="abonos" data-id="${f.id}">Ver abonos</button>
            ${f.restante === f.valor_total ? html`<button class="btn-danger" data-accion="eliminar" data-id="${f.id}">Eliminar</button>` : ''}</div>`,
    ]), 'No hay facturas.')}`;
    };
    alEnviar(c.querySelector('form'), async (datos) => { documento = datos.documento.trim(); await mostrar(); });
    alHacerClic(resultado, {
        abonar: ({ id, restante }) => abrirDialogo(html`<h3>Abonar a la factura ${id}</h3><p>Debe ${pesos(restante)}</p>
            <label>Valor <input type="number" name="valor" min="1" max="${restante}" step="1" required></label>
            <label>Usuario que recibe <input name="usuario" required></label>`, async (datos) => {
            await api.facturas.abonar(id, datos);
            await mostrar();
            avisar('Abono registrado.');
        }),
        abonos: async ({ id }) => {
            const lista = await api.facturas.abonos(id);
            abrirDialogo(html`<h3>Abonos de la factura ${id}</h3>${tabla(['N°', 'Fecha', 'Valor', 'Usuario'],
        lista.map((a) => [a.id, fecha(a.fecha), pesos(a.valor), a.usuario]), 'No tiene abonos.')}`);
        },
        eliminar: async ({ id }) => {
            if (!confirm(`¿Eliminar la factura ${id}?`)) return;
            await api.facturas.eliminar(id);
            await mostrar();
            avisar('Factura eliminada.');
        },
    });
    await mostrar();
}

export default {
    id: 'facturas',
    titulo: 'Facturas',
    dibujar: (c) => pestanas(c, 'Facturas de caja', [
        { titulo: 'Cartera y abonos', dibujar: cartera },
        { titulo: 'Crear factura', dibujar: crear },
    ]),
};
