import { api } from '../api.js';
import { html, pesos, fecha, tabla, pestanas, avisar, alEnviar, alHacerClic } from '../ui.js';
import { pestanaArchivos } from './archivos.js';

export const tablaColillas = (lista) => tabla(['N°', 'Póliza', 'Fecha de pago', 'Valor', 'Período', 'Usuario'],
    lista.map((x) => [x.id, x.socio, fecha(x.fecha), pesos(x.valor), `${fecha(x.fecha_desde)} a ${fecha(x.fecha_hasta)}`, x.usuario]),
    'No hay pagos registrados.');

function crear(c) {
    c.innerHTML = html`<h3>Registrar Pago</h3>
        <form class="crud-form"><div class="grid-2">
            <label>N° de socio <input type="number" name="socio" min="1" required></label>
            <label>Meses que paga <input type="number" name="meses" min="1" value="1" required></label></div>
        <label>Paga desde (solo si la póliza no tiene pagos) <input type="date" name="fecha_desde"></label>
        <button class="btn-small">Calcular valor</button></form><div id="cobro"></div>`;
    const caja = c.querySelector('#cobro');
    const form = c.querySelector('form');
    form.addEventListener('input', () => { caja.innerHTML = ''; }); // lo calculado ya no corresponde

    alEnviar(form, async (datos) => {
        const cobro = await api.colillas.cotizar(datos.socio, datos);
        caja.innerHTML = html`<div class="info-box"><h4>Póliza N° ${cobro.socio}: ${pesos(cobro.total)}</h4>
            <p>Del ${fecha(cobro.desde)} al ${fecha(cobro.hasta)} (${cobro.meses} mes(es)).</p>
            ${cobro.valorMesNuevo === cobro.valor_mes ? '' : html`<p class="alerta">Se aplica la suba anual: el mes pasa de
                ${pesos(cobro.valor_mes)} a ${pesos(cobro.valorMesNuevo)}.</p>`}
            <form class="form-group"><input name="usuario" placeholder="Usuario que recibe" aria-label="Usuario que recibe" required>
            <button class="btn-guardar">Registrar pago</button></form></div>`;
        alEnviar(caja.querySelector('form'), async ({ usuario }) => {
            const colilla = await api.colillas.crear(datos.socio, { ...datos, usuario, total_esperado: cobro.total });
            crear(c);
            avisar(`Colilla ${colilla.id} registrada por ${pesos(colilla.valor)}.`);
        });
    });
}

function consultar(c) {
    c.innerHTML = html`<h3>Consultar Colillas por Socio</h3>
        <form class="form-group"><input type="number" name="socio" min="1" placeholder="N° de Socio" aria-label="N° de Socio" required>
        <button class="btn-guardar">Buscar historial</button></form><div id="resultado"></div>`;
    const resultado = c.querySelector('#resultado');
    const mostrar = async (socio) => {
        resultado.innerHTML = '';
        const lista = await api.colillas.deSocio(socio);
        resultado.innerHTML = html`${tablaColillas(lista)}${lista.length > 1
            ? html`<button class="btn-danger" data-accion="eliminar" data-socio="${socio}" data-id="${lista[0].id}">Eliminar último pago</button>` : ''}`;
    };
    alEnviar(c.querySelector('form'), ({ socio }) => mostrar(socio));
    alHacerClic(resultado, {
        eliminar: async ({ socio, id }) => {
            const usuario = prompt(`Se eliminará la colilla ${id} de la póliza ${socio} y se restará del saldo.\n\nEscriba su usuario para confirmar:`);
            if (!usuario) return;
            const borrada = await api.colillas.eliminarUltima(socio, { usuario, id_esperado: id });
            await mostrar(socio);
            avisar(`Colilla ${borrada.id} eliminada. Se restaron ${pesos(borrada.valor)} del saldo.`);
        },
    });
}

function recientes(c) {
    c.innerHTML = html`<h3>Pagos Recientes</h3>
        <form class="form-group"><label>Últimos meses <input type="number" name="meses" min="1" max="24" value="1" required></label>
        <button class="btn-guardar">Ver</button></form><div id="resultado"></div>`;
    alEnviar(c.querySelector('form'), async ({ meses }) => {
        c.querySelector('#resultado').innerHTML = tablaColillas(await api.colillas.recientes(meses));
    });
}

export default {
    id: 'colillas',
    titulo: 'Colillas',
    dibujar: (c) => pestanas(c, [
        { titulo: 'Registrar pago', dibujar: crear },
        { titulo: 'Consultar y eliminar', dibujar: consultar },
        { titulo: 'Pagos recientes', dibujar: recientes },
        pestanaArchivos('colillas'),
    ]),
};
