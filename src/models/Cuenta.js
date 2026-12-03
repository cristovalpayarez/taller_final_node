// Clase de dominio Cuenta con campos privados (#). Cada setter valida; asi nunca existe una
// cuenta con datos invalidos. No guarda la contrasenia ni su hash: nunca pueden terminar
// por error en una respuesta. La verificacion NO se asigna desde afuera: solo marcarVerificada().
const { crearError } = require('../utils/helpers');
const { normalizarCorreo, nombreValido, LARGO_MAXIMO_NOMBRE } = require('../utils/reglas');

class Cuenta {
  #id = null;
  #correo = null;
  #nombre = null;
  #verificada = false;

  constructor(id, correo, nombre, verificada = false) {
    if (id != null) this.id = id;
    if (correo != null) this.correo = correo;
    if (nombre != null) this.nombre = nombre;
    this.#verificada = verificada === true;
  }

  get id() {
    return this.#id;
  }

  set id(valor) {
    if (!Number.isInteger(valor) || valor <= 0) {
      throw crearError('El campo id debe ser un entero positivo', 400);
    }
    this.#id = valor;
  }

  get correo() {
    return this.#correo;
  }

  set correo(valor) {
    const correo = normalizarCorreo(valor);
    if (correo === null) {
      throw crearError('El campo correo no es valido', 400, [{ campo: 'correo', mensaje: 'Formato invalido' }]);
    }
    this.#correo = correo;
  }

  get nombre() {
    return this.#nombre;
  }

  set nombre(valor) {
    if (!nombreValido(valor)) {
      throw crearError(`El campo nombre es obligatorio (maximo ${LARGO_MAXIMO_NOMBRE} caracteres)`, 400, [
        { campo: 'nombre', mensaje: 'Invalido' }
      ]);
    }
    this.#nombre = valor.trim();
  }

  get verificada() {
    return this.#verificada;
  }

  marcarVerificada() {
    this.#verificada = true;
  }

  // Solo datos no sensibles
  toJSON() {
    return { id: this.#id, correo: this.#correo, nombre: this.#nombre, verificada: this.#verificada };
  }
}

module.exports = Cuenta;
