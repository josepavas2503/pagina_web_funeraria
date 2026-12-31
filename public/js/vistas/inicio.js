import { html } from '../ui.js';

const ACCESOS = [
    ['#colillas', 'Colillas', 'Registrar un pago o ver el historial'],
    ['#polizas', 'Pólizas', 'Consultar, modificar o crear'],
    ['#facturas', 'Facturas de caja', 'Cartera, abonos y ventas'],
    ['#gastos', 'Gastos', 'Asentar y revisar'],
];

// Amanecer entre montañas: el sol del logo de La Ascensión.
const PAISAJE = html`<svg viewBox="0 0 1200 380" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs><linearGradient id="cielo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a0f1e"/><stop offset=".6" stop-color="#b0455a"/><stop offset="1" stop-color="#f0b9a6"/></linearGradient>
    <linearGradient id="sol" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3dc"/><stop offset="1" stop-color="#f7cf9d"/></linearGradient></defs>
    <path fill="url(#cielo)" d="M0 0h1200v380H0z"/>
    <g fill="#ffe9cf" opacity=".13">${[-75, -55, -35, -15, 5, 25, 45, 65].map((g) => html`<path d="M750 232 725-160h50z" transform="rotate(${g} 750 232)"/>`)}</g>
    <circle cx="750" cy="232" r="62" fill="url(#sol)"/>
    <path fill="#c9697a" d="M0 262c120-34 210-66 330-40 100 22 170 48 280 20 120-30 190-62 310-34 110 26 190 30 280 2v170H0z"/>
    <path fill="#94344a" d="M0 300c140-46 240-40 360-14 130 28 220 24 350-10 150-40 300-22 490 24v80H0z"/>
    <path fill="#5f1526" d="M0 344c160-34 300-36 470-14 190 24 330 10 470-10 100-14 180-8 260 8v52H0z"/>
    <path fill="#3d0a15" d="M0 366c200-22 420-20 640-6 220 12 400 6 560-10v30H0z"/></svg>`;

export default {
    id: 'inicio',
    titulo: 'Inicio',
    dibujar(c) {
        c.innerHTML = html`<section class="portada">${PAISAJE}<div><h1>Funeraria<br>La Ascensión</h1><p>Administración de pagos preexequiales</p></div></section>
            <nav class="accesos" aria-label="Accesos rápidos">${ACCESOS.map(([ruta, titulo, texto]) => html`
                <a href="${ruta}"><strong>${titulo}</strong><span>${texto}</span></a>`)}</nav>`;
    },
};
