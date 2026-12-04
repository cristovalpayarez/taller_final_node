// Manejador de errores centralizado. Traduce errores de negocio y de PostgreSQL a codigos HTTP.
// El cliente nunca recibe la traza ni el SQL: el detalle solo se registra en el servidor.
// Formato uniforme en los tres servicios: { error, detalles: [] }
function errorHandler(err, req, res, next) {
  console.error('Error capturado:', err.message);

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'El cuerpo de la peticion no es un JSON valido', detalles: [] });
  }

  // Errores de negocio lanzados por los services (ya traen su statusCode)
  if (err.statusCode) {
    return res.status(err.statusCode).json({ error: err.message, detalles: err.detalles || [] });
  }

  switch (err.code) {
    case '23505': // unique_violation
      return res.status(409).json({ error: 'El registro ya existe (llave duplicada)', detalles: [] });

    case '23503': {
      // foreign_key_violation: al insertar/actualizar es referencia inexistente (400);
      // al borrar es un registro todavia usado por otros (409)
      const alBorrar = /^update or delete/i.test(err.message || '');
      return alBorrar
        ? res.status(409).json({ error: 'No se puede eliminar: el registro esta relacionado con otros datos', detalles: [] })
        : res.status(400).json({ error: 'La referencia indicada no existe (llave foranea invalida)', detalles: [] });
    }

    case '22P02': // texto con formato invalido para el tipo
    case '22007':
    case '22008':
      return res.status(400).json({ error: 'Datos invalidos', detalles: [] });

    default:
      return res.status(500).json({ error: 'Error interno del servidor', detalles: [] });
  }
}

module.exports = errorHandler;
