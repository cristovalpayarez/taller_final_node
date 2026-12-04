// PATRON REPOSITORY para oauth_state, identidad_oauth y oauth_codigo.
// El state y el codigo de un solo uso se guardan solo como hash y vencen con NOW() de la base.
const { consultar } = require('../config/database');

const SQL = Object.freeze({
  guardarState:
    'INSERT INTO authentication.oauth_state (state_hash, proveedor, expira_en, usado) ' +
    "VALUES (?, ?, NOW() + (?::int * INTERVAL '1 minute'), FALSE)",
  consumirState:
    'UPDATE authentication.oauth_state SET usado = TRUE ' +
    'WHERE state_hash = ? AND proveedor = ? AND usado = FALSE AND expira_en > NOW() ' +
    'RETURNING state_hash',
  buscarIdentidad:
    'SELECT c.id, c.correo, c.nombre, c.verificada ' +
    'FROM authentication.identidad_oauth i ' +
    'JOIN authentication.cuenta c ON c.id = i.cuenta_id ' +
    'WHERE i.proveedor = ? AND i.proveedor_uid = ?',
  buscarIdentidadPorCuenta:
    'SELECT id, proveedor_uid FROM authentication.identidad_oauth ' +
    'WHERE cuenta_id = ? AND proveedor = ?',
  vincularIdentidad:
    'INSERT INTO authentication.identidad_oauth (cuenta_id, proveedor, proveedor_uid) ' +
    'VALUES (?, ?, ?) RETURNING id',
  guardarCodigo:
    'INSERT INTO authentication.oauth_codigo (codigo_hash, cuenta_id, expira_en, usado) ' +
    "VALUES (?, ?, NOW() + (?::int * INTERVAL '1 minute'), FALSE)",
  consumirCodigo:
    'UPDATE authentication.oauth_codigo SET usado = TRUE ' +
    'WHERE codigo_hash = ? AND usado = FALSE AND expira_en > NOW() ' +
    'RETURNING cuenta_id'
});

class OAuthRepository {
  async guardarState(stateHash, proveedor, minutosVigencia) {
    await consultar(SQL.guardarState, [stateHash, proveedor, minutosVigencia]);
  }

  async consumirState(stateHash, proveedor) {
    const [fila] = await consultar(SQL.consumirState, [stateHash, proveedor]);
    return Boolean(fila);
  }

  async buscarIdentidad(proveedor, proveedorUid) {
    const [fila] = await consultar(SQL.buscarIdentidad, [proveedor, proveedorUid]);
    return fila || null;
  }

  async buscarIdentidadPorCuenta(cuentaId, proveedor) {
    const [fila] = await consultar(SQL.buscarIdentidadPorCuenta, [cuentaId, proveedor]);
    return fila || null;
  }

  async vincularIdentidad(cuentaId, proveedor, proveedorUid) {
    const [fila] = await consultar(SQL.vincularIdentidad, [cuentaId, proveedor, proveedorUid]);
    return fila;
  }

  async guardarCodigo(codigoHash, cuentaId, minutosVigencia) {
    await consultar(SQL.guardarCodigo, [codigoHash, cuentaId, minutosVigencia]);
  }

  async consumirCodigo(codigoHash) {
    const [fila] = await consultar(SQL.consumirCodigo, [codigoHash]);
    return fila ? fila.cuenta_id : null;
  }
}

module.exports = OAuthRepository;
