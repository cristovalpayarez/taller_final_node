// Manejador de errores centralizado. Formato uniforme en los tres servicios: { error, detalles: [] }.
function errorHandler(err, req, res, next) {
  console.error('Error capturado:', err.message);

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'El cuerpo de la peticion no es un JSON valido', detalles: [] });
  }

  if (err.statusCode) {
    return res.status(err.statusCode).json({ error: err.message, detalles: err.detalles || [] });
  }

  return res.status(500).json({ error: 'Error interno del servidor', detalles: [] });
}

module.exports = errorHandler;
