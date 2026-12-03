// Emite el JWT (HS256) que verifican los otros servicios con el mismo secreto.
// Contenido: identificador de la cuenta (sub), correo y vencimiento (exp).
const jwt = require('jsonwebtoken');
const environment = require('../config/environment');

function firmarToken(cuenta) {
  return jwt.sign({ correo: cuenta.correo }, environment.jwt.secret, {
    algorithm: 'HS256',
    subject: String(cuenta.id),
    expiresIn: environment.jwt.expiresIn
  });
}

module.exports = { firmarToken };
