// Error "de negocio" con codigo HTTP; el errorHandler lo traduce a la respuesta.
function crearError(mensaje, statusCode = 500, detalles = []) {
  const error = new Error(mensaje);
  error.statusCode = statusCode;
  error.detalles = detalles;
  return error;
}

// Deja en consola donde fallo una operacion (el detalle nunca llega al cliente)
function registrarError(origen, error) {
  console.error(`[${origen}] ${error.message}`);
}

module.exports = { crearError, registrarError };
