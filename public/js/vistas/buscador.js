// Buscador de pólizas por socio o por documento. Lo usan pólizas y colillas.
// Si el documento está en varias pólizas, abre una ventana para elegir una.
import { api } from '../api.js';
import { html, fecha, alEnviar, alHacerClic, abrirDialogo, etiquetaEstado } from '../ui.js';

const MODOS = {
    socio: { titulo: 'Socio', campo: 'Número de socio', nada: 'No existe una póliza con ese número de socio.' },
    documento: { titulo: 'Documento', campo: 'Número de documento', nada: 'Ese documento no está en ninguna póliza.' },
};

// alElegir recibe el resumen de la póliza; alLimpiar se llama cuando empieza otra búsqueda.
export function buscadorPoliza(contenedor, { alElegir, alLimpiar }) {
    contenedor.innerHTML = html`<form class="buscador">
        <fieldset class="selector"><legend>Buscar por</legend>${Object.entries(MODOS).map(([id, m], i) => html`
            <label><input type="radio" name="por" value="${id}" ${i === 0 ? html`checked` : ''}><span>${m.titulo}</span></label>`)}</fieldset>
        <label class="valor"><span></span><input name="valor" inputmode="numeric" autocomplete="off" required></label>
        <button class="btn-guardar">Buscar</button></form>`;
    const form = contenedor.querySelector('form');
    const ajustar = () => { form.querySelector('.valor span').textContent = MODOS[form.por.value].campo; };
    ajustar();
    form.addEventListener('change', (e) => {
        if (e.target.name !== 'por') return;
        ajustar();
        form.valor.value = '';
        form.valor.focus();
        alLimpiar();
    });
    alEnviar(form, async ({ por, valor }) => {
        alLimpiar();
        const lista = await api.polizas.buscar(por, valor.trim());
        if (!lista.length) throw new Error(MODOS[por].nada);
        if (lista.length === 1) return alElegir(lista[0]);
        elegir(lista, valor.trim(), alElegir);
    });
}

function elegir(lista, documento, alElegir) {
    const d = abrirDialogo(html`<h2>Elija una póliza</h2>
        <p>El documento ${documento} está en ${lista.length} pólizas.</p>
        <div class="opciones">${lista.map((p, i) => html`<button type="button" class="opcion" data-accion="elegir" data-i="${i}">
            <strong>Póliza ${p.socio}</strong>${etiquetaEstado(p.al_dia)}
            <span>Titular: ${p.titular || 'sin asignar'}</span>
            <span>${p.paga_hasta ? `Paga hasta el ${fecha(p.paga_hasta)}` : 'No tiene pagos registrados'}</span></button>`)}</div>`);
    alHacerClic(d.querySelector('form'), {
        elegir: async ({ i }) => { d.close(); await alElegir(lista[i]); },
    });
}
