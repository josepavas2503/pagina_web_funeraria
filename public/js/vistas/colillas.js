import { api } from '../api.js';
import { html, pesos, fecha, tabla, pestanas, avisar, alEnviar, alHacerClic, intentar, etiquetaEstado } from '../ui.js';
import { pestanaArchivos } from './archivos.js';
import { buscadorPoliza } from './buscador.js';

const COLUMNAS = {
    'N°': (x) => x.id,
    Póliza: (x) => x.socio,
    Desde: (x) => fecha(x.fecha_desde),
    Hasta: (x) => fecha(x.fecha_hasta),
    Valor: (x) => html`<b>${pesos(x.valor)}</b>`,
    Recibió: (x) => x.usuario,
    'Fecha de pago': (x) => fecha(x.fecha),
};

export function tablaColillas(lista, { conPoliza = false } = {}) {
    const columnas = Object.keys(COLUMNAS).filter((c) => conPoliza || c !== 'Póliza');
    return tabla(columnas, lista.map((x) => columnas.map((c) => COLUMNAS[c](x))), 'No hay pagos registrados.');
}

const ficha = (p) => html`<div class="ficha"><div><h3>Póliza ${p.socio} ${etiquetaEstado(p.al_dia)}</h3>
        <p>${p.titular || 'Sin titular asignado'}${p.documento_titular ? ` · ${p.documento_titular}` : ''}</p></div>
    <dl><div><dt>Valor mes</dt><dd>${pesos(p.valor_mes)}</dd></div>
        <div><dt>Paga hasta</dt><dd>${fecha(p.paga_hasta)}</dd></div></dl></div>`;

// ---------- Historial de pagos, por socio o por documento ----------
function consultar(c, irACrear) {
    c.innerHTML = html`<h2>Historial de pagos</h2><div id="buscador"></div><div id="resultado"></div>`;
    const resultado = c.querySelector('#resultado');
    let poliza;

    async function mostrar(socio) {
        const [[resumen], lista] = await Promise.all([api.polizas.buscar('socio', socio), api.colillas.deSocio(socio)]);
        poliza = resumen;
        resultado.innerHTML = html`${ficha(poliza)}${tablaColillas(lista)}
            <div class="acciones"><button class="btn-guardar" data-accion="pagar">Registrar pago</button>
            ${lista.length > 1 ? html`<button class="btn-danger" data-accion="eliminar" data-id="${lista[0].id}">Eliminar último pago</button>` : ''}</div>`;
    }
    buscadorPoliza(c.querySelector('#buscador'), {
        alLimpiar: () => { resultado.innerHTML = ''; },
        alElegir: ({ socio }) => mostrar(socio),
    });
    alHacerClic(resultado, {
        pagar: () => irACrear(poliza),
        eliminar: async ({ id }) => {
            const usuario = prompt(`Se eliminará la colilla ${id} de la póliza ${poliza.socio} y se restará del saldo.\n\nEscriba su usuario para confirmar:`);
            if (!usuario) return;
            const borrada = await api.colillas.eliminarUltima(poliza.socio, { usuario, id_esperado: id });
            await mostrar(poliza.socio);
            avisar(`Colilla ${borrada.id} eliminada. Se restaron ${pesos(borrada.valor)} del saldo.`);
        },
    });
}

// ---------- Crear colilla ----------
function crear(c, polizaElegida) {
    c.innerHTML = html`<h2>Crear colilla</h2><div id="buscador"></div><div id="resultado"></div>`;
    const resultado = c.querySelector('#resultado');
    const elegir = (poliza) => formularioPago(resultado, poliza, () => crear(c));
    buscadorPoliza(c.querySelector('#buscador'), {
        alLimpiar: () => { resultado.innerHTML = ''; },
        alElegir: elegir,
    });
    if (polizaElegida) elegir(polizaElegida);
}

function formularioPago(c, poliza, alTerminar) {
    c.innerHTML = html`${ficha(poliza)}<form class="crud-form pago"><div class="grid-2">
            <label>Meses que paga <input type="number" name="meses" min="1" max="120" value="1" required></label>
            <label>Usuario que recibe <input name="usuario" required></label>
            ${poliza.paga_hasta ? '' : html`<label>Paga desde <input type="date" name="fecha_desde" required></label>`}</div>
        <div class="total" aria-live="polite"></div>
        <button class="btn-guardar" disabled>Registrar pago</button></form>`;
    const form = c.querySelector('form');
    const total = form.querySelector('.total');
    const boton = form.querySelector('.btn-guardar');
    let cobro = null;
    let turno = 0;

    // El valor se calcula en el servidor cada vez que cambian los meses.
    async function calcular() {
        const mio = ++turno;
        cobro = null;
        boton.disabled = true;
        total.innerHTML = '';
        if (!form.meses.value || (form.fecha_desde && !form.fecha_desde.value)) return;
        const datos = { meses: form.meses.value, fecha_desde: form.fecha_desde?.value };
        const resultado = await intentar(null, () => api.colillas.cotizar(poliza.socio, datos));
        if (mio !== turno || !resultado) return; // ya se pidió otro cálculo
        cobro = resultado;
        boton.disabled = false;
        total.innerHTML = html`<span>Total a pagar</span><strong>${pesos(cobro.total)}</strong>
            <span>Del ${fecha(cobro.desde)} al ${fecha(cobro.hasta)}</span>
            ${cobro.valorMesNuevo === cobro.valor_mes ? '' : html`<p class="alerta">Se aplica la suba anual: el mes pasa de
                ${pesos(cobro.valor_mes)} a ${pesos(cobro.valorMesNuevo)}.</p>`}`;
    }
    let espera;
    form.addEventListener('input', (e) => {
        if (e.target.name === 'usuario') return;
        cobro = null;
        boton.disabled = true;
        clearTimeout(espera);
        espera = setTimeout(calcular, 250);
    });
    alEnviar(form, async (datos) => {
        if (!cobro) return;
        const colilla = await api.colillas.crear(poliza.socio, { ...datos, total_esperado: cobro.total });
        alTerminar();
        avisar(`Colilla ${colilla.id} registrada por ${pesos(colilla.valor)}. Paga hasta el ${fecha(colilla.fecha_hasta)}.`);
    });
    return calcular();
}

// ---------- Pagos recientes ----------
async function recientes(c) {
    c.innerHTML = html`<h2>Pagos recientes</h2>
        <form class="buscador"><label class="valor">Últimos meses <input type="number" name="meses" min="1" max="24" value="1" required></label>
        <button class="btn-guardar">Ver</button></form><div id="resultado"></div>`;
    const mostrar = async (meses) => {
        c.querySelector('#resultado').innerHTML = tablaColillas(await api.colillas.recientes(meses), { conPoliza: true });
    };
    alEnviar(c.querySelector('form'), ({ meses }) => mostrar(meses));
    await mostrar(1);
}

export default {
    id: 'colillas',
    titulo: 'Colillas',
    dibujar(c) {
        const abrir = pestanas(c, 'Colillas', [
            { titulo: 'Historial de pagos', dibujar: (panel) => consultar(panel, (poliza) => abrir(1, poliza)) },
            { titulo: 'Crear colilla', dibujar: crear },
            { titulo: 'Pagos recientes', dibujar: recientes },
            pestanaArchivos('colillas'),
        ]);
    },
};
