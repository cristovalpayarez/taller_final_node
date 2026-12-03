// Inicio de sesion con correo y contrasena, y consulta del perfil.
const Cuenta = require('../models/Cuenta');
const { generarHash, verificarPassword } = require('../utils/password');
const { crearError, registrarError } = require('../utils/helpers');

class AuthService {
  #cuentas;
  #senuelo = null;

  constructor({ cuentas }) {
    this.#cuentas = cuentas;
  }

  // Con un correo inexistente se compara contra un hash senuelo, para que la respuesta
  // tarde lo mismo y no revele que correos existen.
  async #obtenerSenuelo() {
    if (!this.#senuelo) this.#senuelo = await generarHash('cuenta-inexistente');
    return this.#senuelo;
  }

  // Devuelve la Cuenta (sin datos sensibles). 401 si correo o clave fallan (mismo mensaje);
  // 403 si la clave es correcta pero la cuenta no esta verificada.
  async autenticar(correo, password) {
    try {
      const fila = await this.#cuentas.buscarPorCorreo(correo);
      const hash = fila?.password_hash || (await this.#obtenerSenuelo());
      const coincide = await verificarPassword(password, hash);

      if (!fila || !fila.password_hash || !coincide) {
        throw crearError('Correo o contrasena incorrectos', 401);
      }
      if (!fila.verificada) {
        throw crearError('La cuenta aun no esta verificada. Revise su correo', 403);
      }
      return new Cuenta(fila.id, fila.correo, fila.nombre, true);
    } catch (error) {
      registrarError('AuthService.autenticar', error);
      throw error;
    }
  }

  async obtenerPerfil(id) {
    try {
      const fila = await this.#cuentas.buscarPorId(Number(id));
      if (!fila) throw crearError('Cuenta no encontrada', 404);
      return new Cuenta(fila.id, fila.correo, fila.nombre, fila.verificada);
    } catch (error) {
      registrarError('AuthService.obtenerPerfil', error);
      throw error;
    }
  }
}

module.exports = AuthService;
