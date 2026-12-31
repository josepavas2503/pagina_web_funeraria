// Crear una póliza, nueva o antigua, con sus personas y el pago de apertura.
import { api } from '../api.js';
import { html, pesos, fecha, avisar, alEnviar, alHacerClic, selector } from '../ui.js';

const filaPersona = (primera) => html`<fieldset class="persona"><legend>${primera ? 'Titular' : 'Beneficiario'}</legend>
    <div class="grid-3"><label>Nombre completo <input data-campo="nombre" required></label>
    <label>Documento <input data-campo="documento" inputmode="numeric" ${primera ? html`required` : ''}></label>
    <label>Nacimiento <input type="date" data-campo="fecha_nacimiento" ${primera ? html`required` : ''}></label></div>
    ${primera ? '' : html`<button type="button" class="btn-danger" data-accion="quitar">Quitar</button>`}</fieldset>`;

export function crearPoliza(c) {
    c.innerHTML = html`<h2>Crear póliza</h2><form class="crud-form ancho">
        ${selector('tipo', '¿Qué póliza va a crear?', { nueva: 'Nueva', antigua: 'Antigua' })}
        <div id="fechas" class="info-box" hidden><p>La póliza ya existía antes de este registro. Se le cobran las subas anuales que correspondan.</p>
            <div class="grid-2"><label>Paga desde <input type="date" name="fecha_desde" required disabled></label>
            <label>Fecha de afiliación <input type="date" name="fecha_afiliacion" required disabled></label></div></div>
        <div class="grid-3 iguales"><label>N° de socio <input type="number" name="socio" min="1" required></label>
            <label>Valor mes <input type="number" name="valor_mes" min="1" step="1" required></label>
            <label>Meses que paga <input type="number" name="meses" min="1" max="120" required></label>
            <label>Celular <input name="telefono" inputmode="tel"></label>
            <label>Usuario que registra <input name="usuario" required></label></div>
        <div id="personas">${filaPersona(true)}</div>
        <button type="button" class="btn-small" data-accion="otra">+ Agregar beneficiario</button>
        <label>Nota <textarea name="nota"></textarea></label>
        <div class="total" aria-live="polite"></div>
        <button class="btn-guardar">Registrar póliza y pago</button></form>`;
    const form = c.querySelector('form');
    const total = form.querySelector('.total');
    const cuantas = () => form.querySelectorAll('.persona').length;

    // Muestra cuánto se va a cobrar antes de registrar.
    let espera;
    let turno = 0;
    function calcular() {
        clearTimeout(espera);
        const mio = ++turno;
        total.innerHTML = '';
        const { tipo, valor_mes, meses, fecha_desde } = Object.fromEntries(new FormData(form));
        if (!valor_mes || !meses || (tipo === 'antigua' && !fecha_desde)) return;
        espera = setTimeout(async () => {
            let contenido;
            try {
                const x = await api.polizas.cotizar({ valor_mes, meses, fecha_desde, cantidad_personas: cuantas() });
                contenido = html`<span>Total a pagar</span><strong>${pesos(x.total)}</strong>
                    <span>Del ${fecha(x.desde)} al ${fecha(x.hasta)}</span>${x.valorMesNuevo === Number(valor_mes) ? ''
        : html`<p class="alerta">Con las subas anuales, el mes queda en ${pesos(x.valorMesNuevo)}.</p>`}`;
            } catch (error) {
                contenido = html`<p class="alerta">${error.message}</p>`;
            }
            if (mio === turno) total.innerHTML = contenido;
        }, 300);
    }
    form.addEventListener('input', (e) => {
        if (['tipo', 'valor_mes', 'meses', 'fecha_desde'].includes(e.target.name)) calcular();
    });
    form.addEventListener('change', (e) => {
        if (e.target.name !== 'tipo') return;
        const fechas = form.querySelector('#fechas');
        fechas.hidden = e.target.value !== 'antigua';
        fechas.querySelectorAll('input').forEach((i) => { i.disabled = fechas.hidden; }); // apagadas no se envían
        calcular();
    });
    alHacerClic(form, {
        otra: () => {
            form.querySelector('#personas').insertAdjacentHTML('beforeend', filaPersona(false));
            form.querySelector('.persona:last-child input').focus();
            calcular();
        },
        quitar: (_, boton) => { boton.closest('fieldset').remove(); calcular(); },
    });
    alEnviar(form, async (datos) => {
        const personas = [...form.querySelectorAll('.persona')].map((f) => Object.fromEntries(
            [...f.querySelectorAll('[data-campo]')].map((i) => [i.dataset.campo, i.value])));
        const { socio, colilla } = await api.polizas.crear({ ...datos, personas });
        crearPolizaDeNuevo(c);
        avisar(`Póliza ${socio} creada. Pago de ${pesos(colilla.valor)}, hasta el ${fecha(colilla.fecha_hasta)}.`);
    });
}

const crearPolizaDeNuevo = (c) => { crearPoliza(c); c.scrollIntoView({ block: 'start' }); };
