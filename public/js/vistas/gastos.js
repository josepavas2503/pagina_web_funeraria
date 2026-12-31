import { api } from '../api.js';
import { html, pesos, fecha, tabla, pestanas, avisar, alEnviar, alHacerClic } from '../ui.js';

const RESPONSABLES = { funeraria: 'Funeraria', jefe1: 'Jefe 1', jefe2: 'Jefe 2' };

function crear(c) {
    c.innerHTML = html`<h2>Asentar gasto</h2><form class="crud-form">
        <label>Concepto <input name="concepto" required></label>
        <label>Valor <input type="number" name="valor" min="1" step="1" required></label>
        <label>¿De quién es el gasto? <select name="responsable">
            ${Object.entries(RESPONSABLES).map(([id, nombre]) => html`<option value="${id}">${nombre}</option>`)}</select></label>
        <label>Usuario que registra <input name="usuario" required></label>
        <button class="btn-guardar">Asentar gasto</button></form>`;
    alEnviar(c.querySelector('form'), async (datos, form) => {
        const g = await api.gastos.crear(datos);
        form.reset();
        avisar(`Gasto de ${pesos(g.valor)} asentado.`);
    });
}

async function revisar(c) {
    c.innerHTML = html`<h2>Gastos sin revisar</h2><div id="lista"></div>`;
    const caja = c.querySelector('#lista');
    const mostrar = async () => {
        const lista = await api.gastos.sinRevisar();
        caja.innerHTML = tabla(['N°', 'Fecha', 'Concepto', 'Valor', 'De', 'Usuario', ''], lista.map((g) => [
            g.id, fecha(g.fecha), g.concepto, pesos(g.valor), RESPONSABLES[g.responsable] || g.responsable, g.usuario,
            html`<button class="btn-success" data-accion="revisar" data-id="${g.id}">Marcar revisado</button>`,
        ]), 'No hay gastos por revisar.');
    };
    alHacerClic(caja, { revisar: async ({ id }) => { await api.gastos.revisar(id); await mostrar(); } });
    await mostrar();
}

export default {
    id: 'gastos',
    titulo: 'Gastos',
    dibujar: (c) => pestanas(c, 'Gastos', [
        { titulo: 'Asentar gasto', dibujar: crear },
        { titulo: 'Revisar gastos', dibujar: revisar },
    ]),
};
