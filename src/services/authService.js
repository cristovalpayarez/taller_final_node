// Contexto del PATRON STRATEGY para el inicio de sesion por credenciales y consulta de perfil.
const Cuenta = require('../models/Cuenta');
const EstrategiaCorreo = require('../strategies/EstrategiaCorreo');
const { crearError, registrarError } = require('../utils/helpers');

class AuthService {
  #cuentas;
  #estrategias;

  constructor({ cuentas, estrategiaCorreo = new EstrategiaCorreo({ cuentas }) }) {
    this.#cuentas = cuentas;
    this.#estrategias = new Map([[estrategiaCorreo.nombre, estrategiaCorreo]]);
  }

  // Autentica usando la estrategia registrada (por defecto "correo")
  async autenticar(correo, password, metodo = 'correo') {
    try {
      const estrategia = this.#estrategias.get(metodo);
      if (!estrategia) throw crearError('Metodo de autenticacion no soportado', 400);
      return await estrategia.autenticar({ correo, password });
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
