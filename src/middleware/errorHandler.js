// Manejador de errores centralizado. El cliente nunca recibe la traza, el SQL ni datos internos.
// Formato uniforme en los tres servicios: { error, detalles: [] }
function errorHandler(err, req, res, next) {
  console.error('Error capturado:', err.message);

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'El cuerpo de la peticion no es un JSON valido', detalles: [] });
  }

  if (err.statusCode) {
    return res.status(err.statusCode).json({ error: err.message, detalles: err.detalles || [] });
  }

  switch (err.code) {
    case '23505': // unique_violation
      return res.status(409).json({ error: 'El registro ya existe', detalles: [] });
    case '23503': {
      const alBorrar = /^update or delete/i.test(err.message || '');
      return alBorrar
        ? res.status(409).json({ error: 'No se puede eliminar: el registro esta relacionado con otros datos', detalles: [] })
        : res.status(400).json({ error: 'La referencia indicada no existe', detalles: [] });
    }
    case '22P02':
      return res.status(400).json({ error: 'Datos invalidos', detalles: [] });
    default:
      return res.status(500).json({ error: 'Error interno del servidor', detalles: [] });
  }
}

module.exports = errorHandler;
