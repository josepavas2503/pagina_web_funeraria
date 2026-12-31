// Única puerta de la página hacia el servidor.
async function pedir(metodo, ruta, datos) {
    let respuesta;
    try {
        respuesta = await fetch(`/api${ruta}`, {
            method: metodo,
            headers: datos ? { 'Content-Type': 'application/json' } : undefined,
            body: datos ? JSON.stringify(datos) : undefined,
        });
    } catch {
        throw new Error('No hay conexión con el servidor.');
    }
    const cuerpo = await respuesta.json().catch(() => null);
    if (!respuesta.ok) throw new Error(cuerpo?.error || 'Ocurrió un error en el servidor.');
    return cuerpo;
}

const u = encodeURIComponent;

export const api = {
    polizas: {
        buscar: (por, valor) => pedir('GET', `/polizas?${por}=${u(valor)}`),
        consultar: (socio) => pedir('GET', `/polizas/${u(socio)}`),
        crear: (datos) => pedir('POST', '/polizas', datos),
        cotizar: (datos) => pedir('POST', '/polizas/cotizar', datos),
        modificar: (socio, datos) => pedir('PUT', `/polizas/${u(socio)}`, datos),
        cambiarTitular: (socio, id) => pedir('PUT', `/polizas/${u(socio)}/titular`, { persona_id: id }),
    },
    personas: {
        agregar: (socio, datos) => pedir('POST', `/polizas/${u(socio)}/personas`, datos),
        eliminar: (socio, id, datos) => pedir('DELETE', `/polizas/${u(socio)}/personas/${u(id)}`, datos),
    },
    colillas: {
        deSocio: (socio) => pedir('GET', `/polizas/${u(socio)}/colillas`),
        recientes: (meses) => pedir('GET', `/colillas?meses=${u(meses)}`),
        cotizar: (socio, datos) => pedir('POST', `/polizas/${u(socio)}/colillas/cotizar`, datos),
        crear: (socio, datos) => pedir('POST', `/polizas/${u(socio)}/colillas`, datos),
        eliminarUltima: (socio, datos) => pedir('DELETE', `/polizas/${u(socio)}/colillas/ultima`, datos),
    },
    facturas: {
        cartera: () => pedir('GET', '/facturas'),
        deDocumento: (documento) => pedir('GET', `/facturas?documento=${u(documento)}`),
        crear: (datos) => pedir('POST', '/facturas', datos),
        abonos: (id) => pedir('GET', `/facturas/${u(id)}/abonos`),
        abonar: (id, datos) => pedir('POST', `/facturas/${u(id)}/abonos`, datos),
        eliminar: (id) => pedir('DELETE', `/facturas/${u(id)}`),
    },
    gastos: {
        sinRevisar: () => pedir('GET', '/gastos/sin-revisar'),
        crear: (datos) => pedir('POST', '/gastos', datos),
        revisar: (id) => pedir('PUT', `/gastos/${u(id)}/revisar`),
    },
    liquidacion: {
        consultar: () => pedir('GET', '/liquidacion'),
        liquidar: (datos) => pedir('POST', '/liquidacion', datos),
    },
    archivos: { listar: (carpeta) => pedir('GET', `/archivos/${u(carpeta)}`) },
};
