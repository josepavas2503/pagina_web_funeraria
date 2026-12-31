// Piezas que comparten todas las vistas.

class Seguro { constructor(texto) { this.texto = texto; } toString() { return this.texto; } }
const escapar = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const aTexto = (v) => (Array.isArray(v) ? v.map(aTexto).join('') : v instanceof Seguro ? v.texto : escapar(v));

// Plantilla que escapa cada dato, para que un nombre con < o " no dañe la página.
export const html = (partes, ...valores) => new Seguro(
    partes.reduce((todo, parte, i) => todo + aTexto(valores[i - 1]) + parte));

export const pesos = (v) => `${v < 0 ? '-' : ''}$${Math.abs(Number(v || 0)).toLocaleString('es-CO')}`;
export const fecha = (f) => (f ? f.split('-').reverse().join('/') : '—');

let reloj;
export function avisar(texto, tipo = 'ok') {
    const caja = document.getElementById('aviso');
    caja.textContent = texto;
    caja.className = tipo;
    // Se cierra y se abre para que quede encima de cualquier diálogo.
    if (caja.matches(':popover-open')) caja.hidePopover();
    caja.showPopover();
    clearTimeout(reloj);
    reloj = setTimeout(() => caja.hidePopover(), 6000);
}

// Ejecuta una acción, muestra el error si falla y evita el doble clic.
export async function intentar(boton, accion) {
    if (boton) boton.disabled = true;
    try {
        return await accion();
    } catch (error) {
        avisar(error.message, 'error');
    } finally {
        if (boton) boton.disabled = false;
    }
}

export const datosDe = (form) => Object.fromEntries(new FormData(form));

export function alEnviar(form, accion) {
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        intentar(e.submitter, () => accion(datosDe(form), form));
    });
}

// Un clic en <button data-accion="x"> llama a acciones.x(dataset, boton).
export function alHacerClic(contenedor, acciones) {
    contenedor.addEventListener('click', (e) => {
        const boton = e.target.closest('button[data-accion]');
        if (boton && acciones[boton.dataset.accion]) {
            intentar(boton, () => acciones[boton.dataset.accion](boton.dataset, boton));
        }
    });
}

export function tabla(columnas, filas, vacio = 'No hay registros.') {
    return html`<div class="tabla-scroll"><table class="data-table">
        <thead><tr>${columnas.map((c) => html`<th>${c}</th>`)}</tr></thead>
        <tbody>${filas.length ? filas.map((f) => html`<tr>${f.map((c, i) => html`<td data-titulo="${columnas[i]}">${c}</td>`)}</tr>`)
        : html`<tr><td colspan="${columnas.length}">${vacio}</td></tr>`}</tbody></table></div>`;
}

// Botones para elegir una opción: { valor: 'Texto' }. La primera queda marcada.
export const selector = (nombre, titulo, opciones) => html`<fieldset class="selector"><legend>${titulo}</legend>
    ${Object.entries(opciones).map(([valor, texto], i) => html`<label><input type="radio" name="${nombre}" value="${valor}"
        ${i === 0 ? html`checked` : ''}><span>${texto}</span></label>`)}</fieldset>`;

// Abre un formulario encima de la página. guardar recibe los datos; si falla, queda abierto.
export function abrirDialogo(contenido, guardar, textoBoton = 'Guardar') {
    const d = document.getElementById('dialogo');
    d.innerHTML = html`<form class="crud-form">${contenido}
        <div class="acciones">${guardar ? html`<button class="btn-success">${textoBoton}</button>` : ''}
        <button type="button" class="btn-small" data-cerrar>${guardar ? 'Cancelar' : 'Cerrar'}</button></div></form>`;
    d.querySelector('[data-cerrar]').onclick = () => d.close();
    alEnviar(d.querySelector('form'), async (datos, form) => { await guardar?.(datos, form); d.close(); });
    d.showModal();
    return d;
}

export const etiquetaEstado = (alDia) => (alDia === null
    ? html`<span class="etiqueta">Sin pagos</span>`
    : html`<span class="etiqueta ${alDia ? 'bien' : 'mal'}">${alDia ? 'Al día' : 'Vencida'}</span>`);

// Pestañas internas de una vista: { titulo, dibujar(contenedor) }
export function pestanas(contenedor, titulo, lista) {
    contenedor.innerHTML = html`<h1>${titulo}</h1><div class="sub-nav">${lista.map((p, i) => html`<button data-i="${i}">${p.titulo}</button>`)}</div>
        <section class="panel"></section>`;
    const abrir = (i, ...datos) => {
        contenedor.querySelectorAll('.sub-nav button').forEach((b, n) => b.classList.toggle('active', n === i));
        const panel = document.createElement('section'); // nuevo, para no acumular eventos
        panel.className = 'panel';
        contenedor.querySelector('.panel').replaceWith(panel);
        intentar(null, () => lista[i].dibujar(panel, ...datos));
    };
    contenedor.querySelector('.sub-nav').addEventListener('click', (e) => {
        if (e.target.dataset.i) abrir(Number(e.target.dataset.i));
    });
    abrir(0);
    return abrir;
}

export function descargarCsv(nombre, columnas, filas) {
    // El apóstrofo evita que Excel ejecute como fórmula un texto que empiece por = + - @
    const celda = (v) => {
        const t = typeof v === 'string' && /^[=+\-@]/.test(v) ? `'${v}` : String(v ?? '');
        return `"${t.replace(/"/g, '""')}"`;
    };
    const texto = [columnas, ...filas].map((f) => f.map(celda).join(';')).join('\r\n');
    const enlace = document.createElement('a');
    enlace.href = URL.createObjectURL(new Blob(['\ufeff', texto], { type: 'text/csv;charset=utf-8' }));
    enlace.download = nombre;
    enlace.click();
    setTimeout(() => URL.revokeObjectURL(enlace.href), 1000);
}
