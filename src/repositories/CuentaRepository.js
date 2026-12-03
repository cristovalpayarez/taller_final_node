// PATRON REPOSITORY. Aisla todo el SQL de la tabla cuenta: los services no conocen SQL.
const { consultar } = require('../config/database');

const SQL = Object.freeze({
  buscarPorCorreo:
    'SELECT id, correo, nombre, password_hash, verificada FROM authentication.cuenta WHERE correo = ?',
  buscarPorId: 'SELECT id, correo, nombre, verificada FROM authentication.cuenta WHERE id = ?',
  crear:
    'INSERT INTO authentication.cuenta (correo, nombre, password_hash, verificada) VALUES (?, ?, ?, FALSE) ' +
    'RETURNING id, correo, nombre, verificada',
  marcarVerificada: 'UPDATE authentication.cuenta SET verificada = TRUE WHERE id = ?'
});

class CuentaRepository {
  // Devuelve la fila (incluye password_hash, solo para validar el login) o null
  async buscarPorCorreo(correo) {
    const [fila] = await consultar(SQL.buscarPorCorreo, [correo]);
    return fila || null;
  }

  async buscarPorId(id) {
    const [fila] = await consultar(SQL.buscarPorId, [id]);
    return fila || null;
  }

  async crear(correo, nombre, passwordHash) {
    const [fila] = await consultar(SQL.crear, [correo, nombre, passwordHash]);
    return fila;
  }

  async marcarVerificada(id) {
    await consultar(SQL.marcarVerificada, [id]);
  }
}

module.exports = CuentaRepository;
