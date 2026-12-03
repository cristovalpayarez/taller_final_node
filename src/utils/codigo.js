// Codigos de verificacion: aleatorios (crypto), de un solo uso y guardados SOLO como hash.
const crypto = require('crypto');

// 6 digitos con ceros a la izquierda
function generarCodigo() {
  return String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
}

// El hash depende tambien de la cuenta: el mismo codigo da hashes distintos en cuentas distintas
function hashCodigo(codigo, cuentaId) {
  return crypto.createHash('sha256').update(`${cuentaId}:${codigo}`, 'utf8').digest('hex');
}

function codigoCoincide(codigo, cuentaId, hashGuardado) {
  const calculado = Buffer.from(hashCodigo(codigo, cuentaId), 'hex');
  const esperado = Buffer.from(String(hashGuardado), 'hex');
  return calculado.length === esperado.length && crypto.timingSafeEqual(calculado, esperado);
}

module.exports = { generarCodigo, hashCodigo, codigoCoincide };
