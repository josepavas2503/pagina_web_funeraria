// Visor de los PDF guardados en el bucket. Lo usan pólizas y colillas.
import { api } from '../api.js';
import { html } from '../ui.js';

export const pestanaArchivos = (carpeta) => ({
    titulo: 'Archivos PDF',
    async dibujar(c) {
        c.innerHTML = html`<p>Cargando documentos...</p>`;
        let lista;
        try {
            lista = await api.archivos.listar(carpeta);
        } catch (error) {
            c.innerHTML = html`<p>No se pudieron cargar los documentos.</p>`;
            throw error;
        }
        if (!lista.length) { c.innerHTML = html`<p>No hay documentos guardados.</p>`; return; }
        c.innerHTML = html`<select aria-label="Documento"><option value="">-- Seleccione un documento PDF --</option>
            ${lista.map((d) => html`<option value="${d.url}">${d.nombre}</option>`)}</select>
            <iframe class="pdf-viewer" title="Documento PDF" hidden></iframe>`;
        c.querySelector('select').addEventListener('change', (e) => {
            const visor = c.querySelector('iframe');
            visor.hidden = !e.target.value;
            if (e.target.value) visor.src = e.target.value;
        });
    },
});
