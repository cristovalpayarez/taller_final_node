// Reglas de validacion compartidas por el modelo y los validadores de entrada.
const REGEX_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const LARGO_MAXIMO_CORREO = 255; // columna VARCHAR(255)
const LARGO_MAXIMO_NOMBRE = 100; // columna VARCHAR(100)

// Devuelve el correo sin espacios y en minusculas, o null si no es valido
function normalizarCorreo(valor) {
  if (typeof valor !== 'string') return null;
  const correo = valor.trim().toLowerCase();
  return correo.length <= LARGO_MAXIMO_CORREO && REGEX_CORREO.test(correo) ? correo : null;
}

// Minimo 8 caracteres, con mayuscula, minuscula y numero
function passwordValida(valor) {
  return typeof valor === 'string' && valor.length >= 8 && /[A-Z]/.test(valor) && /[a-z]/.test(valor) && /\d/.test(valor);
}

function nombreValido(valor) {
  return typeof valor === 'string' && valor.trim().length > 0 && valor.trim().length <= LARGO_MAXIMO_NOMBRE;
}

module.exports = { normalizarCorreo, passwordValida, nombreValido, LARGO_MAXIMO_NOMBRE };
