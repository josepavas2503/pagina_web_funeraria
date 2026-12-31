// Error que se le puede mostrar al usuario tal cual.
class ErrorNegocio extends Error {
    constructor(mensaje, estado = 400) {
        super(mensaje);
        this.estado = estado;
    }
}

// Envuelve un controlador async para que sus errores lleguen a manejarErrores.
const ruta = (fn) => (req, res, next) => Promise.resolve(fn(req, res)).catch(next);

function manejarErrores(error, req, res, next) {
    if (res.headersSent) return next(error);
    if (error instanceof ErrorNegocio) return res.status(error.estado).json({ error: error.message });
    if (error.type === 'entity.parse.failed') return res.status(400).json({ error: 'Los datos enviados no son válidos.' });
    // El detalle técnico queda en los registros del servidor, no en la pantalla.
    console.error(`${req.method} ${req.path}:`, error);
    return res.status(500).json({ error: 'Ocurrió un error en el servidor. Intente de nuevo.' });
}

module.exports = { ErrorNegocio, ruta, manejarErrores };
