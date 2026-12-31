import { api } from '../api.js';
import { html, pesos, fecha, tabla, pestanas, avisar, alEnviar, alHacerClic, abrirDialogo } from '../ui.js';
import { pestanaArchivos } from './archivos.js';
import { tablaColillas } from './colillas.js';

// ---------- Consultar y modificar ----------
function consultar(c) {
    c.innerHTML = html`<h3>Consultar Póliza</h3>
        <form class="form-group"><input name="texto" placeholder="N° de Socio o Documento" aria-label="N° de Socio o Documento" required>
        <button class="btn-guardar">Buscar</button></form><div id="resultado"></div>`;
    const resultado = c.querySelector('#resultado');
    let actual;

    async function abrir(socio) {
        actual = await api.polizas.consultar(socio);
        resultado.innerHTML = detalle(actual);
    }
    const recargar = async (mensaje) => { await abrir(actual.poliza.socio); avisar(mensaje); };

    alEnviar(c.querySelector('form'), async ({ texto }) => {
        resultado.innerHTML = '';
        const lista = await api.polizas.buscar(texto.trim());
        if (!lista.length) throw new Error('No se encontraron pólizas con ese socio o documento.');
        if (lista.length === 1) return abrir(lista[0].socio);
        resultado.innerHTML = html`<p>Hay ${lista.length} pólizas. Elija una:</p>
            <div class="opciones">${lista.map((p) => html`<button class="btn-small" data-accion="abrir" data-socio="${p.socio}">
                Póliza N° ${p.socio} · ${p.titular || 'sin titular'}</button>`)}</div>`;
    });

    alHacerClic(resultado, {
        abrir: ({ socio }) => abrir(socio),
        editarPoliza: () => abrirDialogo(camposPoliza(actual.poliza), async (datos) => {
            await api.polizas.modificar(actual.poliza.socio, datos);
            await recargar('Póliza modificada.');
        }),
        agregar: () => dialogoPersona(null, actual.poliza, async (datos) => {
            await api.personas.agregar(actual.poliza.socio, datos);
            await recargar('Persona agregada.');
        }),
        editar: ({ id }) => dialogoPersona(actual.personas.find((p) => p.id === Number(id)), actual.poliza, async (datos) => {
            await api.personas.modificar(id, datos);
            await recargar('Persona modificada.');
        }),
        borrar: async ({ id }) => {
            const p = actual.personas.find((x) => x.id === Number(id));
            if (!confirm(`¿Eliminar a ${p.nombre} de la póliza ${actual.poliza.socio}?`)) return;
            await api.personas.eliminar(id);
            await recargar('Persona eliminada.');
        },
        historial: async () => {
            const lista = await api.colillas.deSocio(actual.poliza.socio);
            abrirDialogo(html`<h3>Pagos de la póliza ${actual.poliza.socio}</h3>${tablaColillas(lista)}`);
        },
    });
}

function detalle({ poliza, personas, ultimo_pago: pago, al_dia: alDia }) {
    return html`<div class="info-box">
        <h4>Póliza N° ${poliza.socio}
            ${alDia === null ? '' : html`<span class="etiqueta ${alDia ? 'bien' : 'mal'}">${alDia ? 'Al día' : 'Vencida'}</span>`}</h4>
        <p><b>Teléfono:</b> ${poliza.telefono || '—'} | <b>Valor mes:</b> ${pesos(poliza.valor_mes)}</p>
        <p><b>Nota:</b> ${poliza.nota || 'Sin notas'}</p>
        <p><b>Último pago:</b> ${pago
        ? html`${pesos(pago.valor)} el ${fecha(pago.fecha)}, paga hasta el ${fecha(pago.fecha_hasta)}` : 'No hay pagos registrados.'}</p>
        <div class="acciones"><button class="btn-small" data-accion="editarPoliza">Modificar póliza</button>
        <button class="btn-small" data-accion="historial">Ver historial de pagos</button></div></div>
        ${personas.some((p) => p.titular) ? '' : html`<p class="alerta">Esta póliza no tiene titular. Edite a la persona que corresponde y márquela como titular.</p>`}
        <h4>Personas</h4>
        ${tabla(['Nombre', 'Documento', 'Nacimiento', 'Afiliación', 'Titular', 'Falleció', 'Acciones'], personas.map((p) => [
        html`${p.nombre}${p.mayor_70 ? html`<br><small>Afiliado con 70 o más</small>` : p.mayor_65 ? html`<br><small>Afiliado con 65 o más</small>` : ''}`,
        p.documento || '—', fecha(p.fecha_nacimiento), fecha(p.fecha_afiliacion), p.titular ? '★ Sí' : 'No',
        p.fallecio ? `Sí, ${fecha(p.fecha_fallecimiento)}` : 'No',
        html`<div class="acciones"><button class="btn-small" data-accion="editar" data-id="${p.id}">Editar</button>
            ${p.titular ? '' : html`<button class="btn-danger" data-accion="borrar" data-id="${p.id}">Borrar</button>`}</div>`,
    ]))}
        <button class="btn-success" data-accion="agregar">+ Agregar persona</button>`;
}

const camposPoliza = (p) => html`<h3>Modificar póliza ${p.socio}</h3>
    <label>Valor mes <input type="number" name="valor_mes" min="1" step="1" value="${p.valor_mes}" required></label>
    <label>Teléfono <input name="telefono" value="${p.telefono}"></label>
    <label>Nota <textarea name="nota">${p.nota}</textarea></label>`;

function dialogoPersona(p, poliza, guardar) {
    const marcado = (si) => (si ? html`checked` : '');
    const d = abrirDialogo(html`<h3>${p ? 'Modificar persona' : 'Agregar persona'}</h3>
        <label>Nombre completo <input name="nombre" value="${p?.nombre}" required></label>
        <label>Documento <input name="documento" value="${p?.documento}"></label>
        <label>Nacimiento <input type="date" name="fecha_nacimiento" value="${p?.fecha_nacimiento}"></label>
        ${p ? '' : html`<label>Valor mes de la póliza <input type="number" name="valor_mes" min="1" step="1" value="${poliza.valor_mes}"></label>`}
        <label class="casilla"><input type="checkbox" name="titular" ${marcado(p?.titular)}> Es titular</label>
        <label class="casilla"><input type="checkbox" name="fallecio" ${marcado(p?.fallecio)}> Falleció</label>
        <label id="cuando">Fecha de fallecimiento <input type="date" name="fecha_fallecimiento" value="${p?.fecha_fallecimiento}"></label>`,
    (datos, form) => guardar({ ...datos, titular: form.titular.checked, fallecio: form.fallecio.checked }));
    const casilla = d.querySelector('[name=fallecio]');
    const ajustar = () => { d.querySelector('#cuando').hidden = !casilla.checked; };
    casilla.onchange = ajustar;
    ajustar();
}

// ---------- Crear ----------
const filaPersona = (primera) => html`<fieldset class="persona"><legend>${primera ? 'Titular' : 'Beneficiario'}</legend>
    <div class="grid-3"><label>Nombre completo <input data-campo="nombre" required></label>
    <label>Documento <input data-campo="documento" ${primera ? html`required` : ''}></label>
    <label>Nacimiento <input type="date" data-campo="fecha_nacimiento" ${primera ? html`required` : ''}></label></div>
    ${primera ? '' : html`<button type="button" class="btn-danger" data-accion="quitar">Quitar</button>`}</fieldset>`;

function crear(c) {
    c.innerHTML = html`<h3>Crear Póliza y Pago de Apertura</h3>
        <form class="crud-form ancho"><div class="grid-2">
            <label>N° de socio <input type="number" name="socio" min="1" required></label>
            <label>Valor mes <input type="number" name="valor_mes" min="1" step="1" required></label>
            <label>Teléfono <input name="telefono"></label>
            <label>Meses que paga <input type="number" name="meses" min="1" required></label>
            <label>Usuario que registra <input name="usuario" required></label></div>
        <div id="personas">${filaPersona(true)}</div>
        <button type="button" class="btn-small" data-accion="otra">+ Agregar beneficiario</button>
        <details><summary>Es una póliza antigua</summary><p>Llene estas fechas solo si la póliza ya existía. Se le cobran las subas anuales.</p>
            <div class="grid-2"><label>Paga desde <input type="date" name="fecha_desde"></label>
            <label>Fecha de afiliación <input type="date" name="fecha_afiliacion"></label></div></details>
        <label>Nota <textarea name="nota"></textarea></label>
        <button class="btn-guardar">Registrar póliza y pago</button></form>`;
    const form = c.querySelector('form');
    alHacerClic(form, {
        otra: () => form.querySelector('#personas').insertAdjacentHTML('beforeend', filaPersona(false)),
        quitar: (_, boton) => boton.closest('fieldset').remove(),
    });
    alEnviar(form, async (datos) => {
        const personas = [...form.querySelectorAll('.persona')].map((f) => Object.fromEntries(
            [...f.querySelectorAll('[data-campo]')].map((i) => [i.dataset.campo, i.value])));
        const { socio, colilla } = await api.polizas.crear({ ...datos, personas });
        crear(c);
        avisar(`Póliza ${socio} creada. Pago de ${pesos(colilla.valor)}, hasta el ${fecha(colilla.fecha_hasta)}.`);
    });
}

export default {
    id: 'polizas',
    titulo: 'Pólizas',
    dibujar: (c) => pestanas(c, [
        { titulo: 'Consultar y modificar', dibujar: consultar },
        { titulo: 'Crear póliza', dibujar: crear },
        pestanaArchivos('polizas'),
    ]),
};
