// PATRON STRATEGY: estrategia de autenticacion con correo electronico y contrasena.
const Cuenta = require('../models/Cuenta');
const { generarHash, verificarPassword } = require('../utils/password');
const { crearError } = require('../utils/helpers');

class EstrategiaCorreo {
  #cuentas;
  #senuelo = null;

  constructor({ cuentas }) {
    this.#cuentas = cuentas;
  }

  get nombre() {
    return 'correo';
  }

  // Con un correo inexistente se compara contra un hash senuelo, para que la respuesta
  // tarde lo mismo y no revele que correos existen.
  async #obtenerSenuelo() {
    if (!this.#senuelo) this.#senuelo = await generarHash('cuenta-inexistente');
    return this.#senuelo;
  }

  async autenticar({ correo, password }) {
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
  }
}

module.exports = EstrategiaCorreo;
