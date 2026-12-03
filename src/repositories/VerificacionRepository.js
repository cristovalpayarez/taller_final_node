// PATRON REPOSITORY para la tabla verificacion_correo.
// Los vencimientos se calculan con NOW() de la base de datos, no con la hora del servidor:
// asi no dependen de la zona horaria de Render/Vercel ni de varias instancias.
const { consultar } = require('../config/database');

const SQL = Object.freeze({
  // El reenvio anula las verificaciones pendientes anteriores
  anularPendientes:
    'UPDATE authentication.verificacion_correo SET anulado = TRUE ' +
    "WHERE cuenta_id = ? AND tipo = 'codigo' AND usado = FALSE AND anulado = FALSE",
  crear:
    'INSERT INTO authentication.verificacion_correo (cuenta_id, tipo, token_hash, expira_en) ' +
    "VALUES (?, 'codigo', ?, NOW() + (?::int * INTERVAL '1 minute')) RETURNING id",
  // Cuenta el intento ANTES de comparar (atomico): asi no se puede adivinar el codigo
  // lanzando muchas peticiones a la vez. Solo cuenta si el codigo sigue vigente.
  registrarIntento:
    'UPDATE authentication.verificacion_correo SET intentos = intentos + 1 WHERE id = (' +
    'SELECT id FROM authentication.verificacion_correo ' +
    "WHERE cuenta_id = ? AND tipo = 'codigo' AND usado = FALSE AND anulado = FALSE " +
    'AND expira_en > NOW() AND intentos < ? ORDER BY id DESC LIMIT 1) ' +
    'RETURNING id, token_hash',
  // Un solo uso: solo el primero que lo consume lo logra
  consumir:
    'UPDATE authentication.verificacion_correo SET usado = TRUE WHERE id = ? AND usado = FALSE RETURNING id'
});

class VerificacionRepository {
  async anularPendientes(cuentaId) {
    await consultar(SQL.anularPendientes, [cuentaId]);
  }

  async crear(cuentaId, tokenHash, minutosVigencia) {
    const [fila] = await consultar(SQL.crear, [cuentaId, tokenHash, minutosVigencia]);
    return fila.id;
  }

  // Devuelve { id, token_hash } del codigo vigente, o null si no hay (vencido, usado o sin intentos)
  async registrarIntento(cuentaId, maximoIntentos) {
    const [fila] = await consultar(SQL.registrarIntento, [cuentaId, maximoIntentos]);
    return fila || null;
  }

  async consumir(id) {
    const [fila] = await consultar(SQL.consumir, [id]);
    return Boolean(fila);
  }
}

module.exports = VerificacionRepository;
