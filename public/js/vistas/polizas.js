import { pestanas } from '../ui.js';
import { pestanaArchivos } from './archivos.js';
import { crearPoliza } from './poliza-crear.js';
import { consultarPoliza } from './poliza-consultar.js';

export default {
    id: 'polizas',
    titulo: 'Pólizas',
    dibujar: (c) => pestanas(c, 'Pólizas', [
        { titulo: 'Consultar y modificar', dibujar: consultarPoliza },
        { titulo: 'Crear póliza', dibujar: crearPoliza },
        pestanaArchivos('polizas'),
    ]),
};
