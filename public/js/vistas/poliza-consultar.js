// Consultar y modificar una póliza en la misma pantalla.
// Lo que se puede cambiar es una casilla; lo demás se muestra como texto.
import { api } from '../api.js';
import { html, pesos, fecha, avisar, alEnviar, alHacerClic, abrirDialogo, etiquetaEstado } from '../ui.js';
import { buscadorPoliza } from './buscador.js';
import { tablaColillas } from './colillas.js';

const cambio = (i) => (i.type === 'checkbox' ? i.checked !== i.defaultChecked : i.value !== i.defaultValue);
const valorDe = (i) => (i.type === 'checkbox' ? i.checked : i.value);

export function consultarPoliza(c) {
    c.innerHTML = html`<h2>Consultar y modificar</h2><div id="buscador"></div><div id="resultado"></div>`;
    const resultado = c.querySelector('#resultado');
    let actual;

    const casillas = (dentro) => [...dentro.querySelectorAll('[data-campo]')];
    const hayCambios = () => casillas(resultado).some(cambio);

    async function abrir(socio) {
        actual = await api.polizas.consultar(socio);
        resultado.innerHTML = pantalla(actual);
        alEnviar(resultado.querySelector('form'), guardar);
    }
    async function recargar(mensaje) {
        await abrir(actual.poliza.socio);
        avisar(mensaje);
    }
    // Agregar, eliminar o cambiar titular vuelve a cargar la póliza y se perdería lo escrito.
    function exigirGuardado() {
        if (hayCambios()) throw new Error('Primero guarde o descarte los cambios que hizo.');
    }
    const persona = (id) => actual.personas.find((p) => p.id === Number(id));

    async function guardar() {
        const soloCambios = (dentro) => Object.fromEntries(casillas(dentro).filter(cambio).map((i) => [i.dataset.campo, valorDe(i)]));
        const datos = soloCambios(resultado.querySelector('.datos-poliza'));
        if ('valor_mes' in datos) datos.valor_mes_anterior = actual.poliza.valor_mes || 0;
        datos.personas = [...resultado.querySelectorAll('.persona')]
            .map((f) => ({ id: f.dataset.id, ...soloCambios(f) })).filter((p) => Object.keys(p).length > 1);
        await api.polizas.modificar(actual.poliza.socio, datos);
        await recargar('Cambios guardados.');
    }

    buscadorPoliza(c.querySelector('#buscador'), {
        puedeLimpiar: () => !hayCambios() || confirm('Hay cambios sin guardar. ¿Quiere descartarlos?'),
        alLimpiar: () => { resultado.innerHTML = ''; },
        alElegir: ({ socio }) => abrir(socio),
    });

    resultado.addEventListener('input', (e) => {
        if (e.target.dataset.campo === 'fallecio') {
            e.target.closest('.persona').querySelector('.fallecimiento').hidden = !e.target.checked;
        }
        resultado.querySelector('.barra-guardar').hidden = !hayCambios();
    });

    alHacerClic(resultado, {
        descartar: () => abrir(actual.poliza.socio),
        historial: async () => {
            const lista = await api.colillas.deSocio(actual.poliza.socio);
            abrirDialogo(html`<h2>Pagos de la póliza ${actual.poliza.socio}</h2>${tablaColillas(lista)}`);
        },
        agregar: () => {
            exigirGuardado();
            abrirDialogo(html`<h2>Agregar persona</h2>
                <label>Nombre completo <input name="nombre" required></label>
                <div class="grid-2"><label>Documento <input name="documento" inputmode="numeric"></label>
                <label>Nacimiento <input type="date" name="fecha_nacimiento" required></label></div>
                ${campoNuevoValor(actual.poliza)}`, async (datos) => {
                await api.personas.agregar(actual.poliza.socio, datos);
                await recargar(`${datos.nombre} ya está en la póliza.`);
            }, 'Agregar persona');
        },
        titular: ({ id }) => {
            exigirGuardado();
            const nuevo = persona(id);
            const anterior = actual.personas.find((p) => p.titular);
            abrirDialogo(html`<h2>Cambiar titular</h2><p><b>${nuevo.nombre}</b> será el titular de la póliza ${actual.poliza.socio}.
                ${anterior ? html`<b>${anterior.nombre}</b> seguirá en la póliza como beneficiario.` : ''}</p>`, async () => {
                await api.polizas.cambiarTitular(actual.poliza.socio, id);
                await recargar(`${nuevo.nombre} es el nuevo titular.`);
            }, 'Cambiar titular');
        },
        eliminar: ({ id }) => {
            exigirGuardado();
            const p = persona(id);
            const candidatos = actual.personas.filter((x) => x.id !== p.id && !x.fallecio);
            if (p.titular && !candidatos.length) throw new Error('No se puede eliminar: no hay otra persona que pueda ser titular.');
            abrirDialogo(html`<h2>Eliminar a ${p.nombre}</h2>
                <p>Saldrá de la póliza ${actual.poliza.socio} y sus datos se borrarán. No se puede deshacer.</p>
                ${p.titular ? html`<label>Es el titular. ¿Quién será el nuevo? <select name="nuevo_titular_id" required>
                    <option value="">Elija una persona</option>
                    ${candidatos.map((x) => html`<option value="${x.id}">${x.nombre}</option>`)}</select></label>` : ''}
                ${campoNuevoValor(actual.poliza)}`, async (datos) => {
                await api.personas.eliminar(actual.poliza.socio, id, datos);
                await recargar(`${p.nombre} ya no está en la póliza.`);
            }, 'Eliminar persona');
        },
    });
}

const campoNuevoValor = (poliza) => html`<label>Nuevo valor mensual de la póliza
    <input type="number" name="valor_mes" min="1" step="1" required>
    <small>Hoy paga ${pesos(poliza.valor_mes)}. Si no cambia, escriba el mismo valor.</small></label>`;

function pantalla({ poliza, personas, ultimo_pago: pago, al_dia: alDia }) {
    const titular = personas.find((p) => p.titular);
    return html`<form class="crud-form ancho" novalidate>
        <div class="ficha"><div><h3>Póliza ${poliza.socio} ${etiquetaEstado(alDia)}</h3>
            <p>${pago ? `Último pago: ${pesos(pago.valor)} el ${fecha(pago.fecha)}` : 'No tiene pagos registrados'}</p></div>
            <dl><div><dt>Paga desde</dt><dd>${fecha(pago?.fecha_desde)}</dd></div>
            <div><dt>Paga hasta</dt><dd>${fecha(pago?.fecha_hasta)}</dd></div></dl>
            <button type="button" class="btn-small" data-accion="historial">Ver pagos</button></div>
        <div class="datos-poliza"><div class="grid-2">
            <label>Valor mes <input type="number" data-campo="valor_mes" value="${poliza.valor_mes}"></label>
            <label>Celular <input data-campo="telefono" inputmode="tel" value="${poliza.telefono}"></label></div>
            <label>Nota <textarea data-campo="nota" rows="2">${poliza.nota}</textarea></label></div>
        <div class="encabezado"><h3>Personas (${personas.length})</h3>
            <button type="button" class="btn-small" data-accion="agregar">+ Agregar persona</button></div>
        ${titular && !titular.fallecio ? '' : html`<p class="alerta">${titular ? 'El titular falleció.' : 'Esta póliza no tiene titular.'}
            Use «Hacer titular» en la persona que corresponda.</p>`}
        <div>${personas.map((p) => filaPersona(p, personas.length))}</div>
        <div class="barra-guardar" hidden><span>Hay cambios sin guardar</span>
            <button type="button" class="btn-small" data-accion="descartar">Descartar</button>
            <button class="btn-guardar">Guardar cambios</button></div></form>`;
}

function filaPersona(p, cantidad) {
    const edad = p.mayor_70 ? ' · Tenía 70 años o más al afiliarse' : p.mayor_65 ? ' · Tenía 65 años o más al afiliarse' : '';
    return html`<fieldset class="persona" data-id="${p.id}"><legend>${p.titular ? '★ Titular' : 'Beneficiario'}</legend>
        <div class="grid-3"><label>Nombre completo <input data-campo="nombre" value="${p.nombre}"></label>
        <label>Documento <input data-campo="documento" inputmode="numeric" value="${p.documento}"></label>
        <label>Nacimiento <input type="date" data-campo="fecha_nacimiento" value="${p.fecha_nacimiento}"></label></div>
        <div class="pie"><div><p>Afiliación: ${fecha(p.fecha_afiliacion)}${edad}</p>
            <div class="acciones"><label class="casilla"><input type="checkbox" data-campo="fallecio" ${p.fallecio ? html`checked` : ''}> Falleció</label>
            <label class="casilla fallecimiento" ${p.fallecio ? '' : html`hidden`}>el <input type="date" data-campo="fecha_fallecimiento"
                aria-label="Fecha de fallecimiento" value="${p.fecha_fallecimiento}"></label></div></div>
        <div class="acciones">${p.titular || p.fallecio ? '' : html`<button type="button" class="btn-small" data-accion="titular" data-id="${p.id}">Hacer titular</button>`}
            ${cantidad > 1 ? html`<button type="button" class="btn-danger" data-accion="eliminar" data-id="${p.id}">Eliminar</button>` : ''}</div></div></fieldset>`;
}
