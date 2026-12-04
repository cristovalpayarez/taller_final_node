// Utilidades comunes para errores controlados y fechas en zona horaria de Colombia.
function crearError(mensaje, statusCode = 500, detalles = []) {
  const error = new Error(mensaje);
  error.statusCode = statusCode;
  error.detalles = detalles;
  return error;
}

function registrarError(origen, error) {
  console.error(`[${origen}] ${error.message}`);
}

// Fecha AAAA-MM-DD en hora de Colombia para el nombre del archivo PDF
function fechaColombiaIso(fecha = new Date()) {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Bogota',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(fecha);

  const mapa = Object.fromEntries(partes.map(p => [p.type, p.value]));
  return `${mapa.year}-${mapa.month}-${mapa.day}`;
}

function fechaHoraColombiaLegible(fecha = new Date()) {
  return new Intl.DateTimeFormat('es-CO', {
    timeZone: 'America/Bogota',
    dateStyle: 'medium',
    timeStyle: 'medium'
  }).format(fecha);
}

module.exports = { crearError, registrarError, fechaColombiaIso, fechaHoraColombiaLegible };
