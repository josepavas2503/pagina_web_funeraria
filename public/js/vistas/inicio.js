import { html } from '../ui.js';

export default {
    id: 'inicio',
    titulo: 'Inicio',
    dibujar(c) {
        c.innerHTML = html`<section class="panel"><h2>Panel Administrativo</h2>
            <p>Seleccione una opción del menú para administrar pólizas, registrar pagos, facturar o asentar gastos.</p></section>`;
    },
};
