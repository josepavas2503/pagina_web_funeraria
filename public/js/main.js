import { html } from './ui.js';
import inicio from './vistas/inicio.js';
import polizas from './vistas/polizas.js';
import colillas from './vistas/colillas.js';
import facturas from './vistas/facturas.js';
import gastos from './vistas/gastos.js';
import liquidacion from './vistas/liquidacion.js';

// Para agregar una sección: crear su archivo en vistas/ y sumarla aquí.
const VISTAS = [inicio, polizas, colillas, facturas, gastos, liquidacion];

const menu = document.getElementById('menu');
menu.innerHTML = html`${VISTAS.map((v) => html`<a href="#${v.id}">${v.titulo}</a>`)}`;

function abrir() {
    const vista = VISTAS.find((v) => v.id === location.hash.slice(1)) || inicio;
    menu.querySelectorAll('a').forEach((a) => a.classList.toggle('active', a.hash === `#${vista.id}`));
    const contenedor = document.createElement('div');
    contenedor.className = 'view';
    document.getElementById('contenido').replaceChildren(contenedor);
    vista.dibujar(contenedor);
}

window.addEventListener('hashchange', abrir);
abrir();
