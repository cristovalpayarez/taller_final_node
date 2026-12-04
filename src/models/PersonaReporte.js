// Modelo encapsulado para una persona en el reporte. Usa campos privados (#) y setters que validan.
const { crearError } = require('../utils/helpers');

class PersonaReporte {
  #id = null;
  #nombreCompleto = '';
  #fechaNacimiento = '';
  #edad = null;
  #ciudadDomicilio = '';
  #telefonos = [];
  #perfilesSociales = [];

  constructor(datos = {}) {
    if (!datos || typeof datos !== 'object') {
      throw crearError('Datos invalidos de persona recibidos desde gestion', 502);
    }
    this.id = datos.id;
    const nombreArmado = [
      datos.primerNombre,
      datos.segundoNombre,
      datos.primerApellido,
      datos.segundoApellido
    ]
      .filter(Boolean)
      .join(' ');
    this.nombreCompleto = datos.nombreCompleto || nombreArmado;
    this.fechaNacimiento = datos.fechaNacimiento;
    this.edad = datos.edad;
    this.ciudadDomicilio = datos.ciudadDomicilio;
    this.telefonos = datos.telefonos;
    this.perfilesSociales = datos.perfilesSociales;
  }

  get id() {
    return this.#id;
  }

  set id(valor) {
    const numero = Number(valor);
    if (!Number.isInteger(numero) || numero <= 0) {
      throw crearError('El identificador de la persona debe ser un entero positivo', 502);
    }
    this.#id = numero;
  }

  get nombreCompleto() {
    return this.#nombreCompleto;
  }

  set nombreCompleto(valor) {
    if (typeof valor !== 'string' || !valor.trim()) {
      throw crearError('El nombre completo de la persona es obligatorio', 502);
    }
    this.#nombreCompleto = valor.trim();
  }

  get fechaNacimiento() {
    return this.#fechaNacimiento;
  }

  set fechaNacimiento(valor) {
    const texto = typeof valor === 'string' ? valor.trim() : '';
    this.#fechaNacimiento = texto ? texto.slice(0, 10) : 'Sin dato';
  }

  get edad() {
    return this.#edad;
  }

  set edad(valor) {
    if (valor === null || valor === undefined) {
      this.#edad = null;
      return;
    }
    const numero = Number(valor);
    if (!Number.isFinite(numero) || numero < 0) {
      throw crearError('La edad recibida no es valida', 502);
    }
    this.#edad = numero;
  }

  get ciudadDomicilio() {
    return this.#ciudadDomicilio;
  }

  set ciudadDomicilio(valor) {
    this.#ciudadDomicilio = typeof valor === 'string' && valor.trim() ? valor.trim() : 'Sin dato';
  }

  get telefonos() {
    return this.#telefonos.map(t => ({ ...t }));
  }

  set telefonos(lista) {
    if (lista != null && !Array.isArray(lista)) {
      throw crearError('El listado de telefonos debe ser un arreglo', 502);
    }
    this.#telefonos = (lista || []).map(t => ({
      numeroTelefono: String(t?.numeroTelefono || 'Sin dato'),
      tipoTelefono: String(t?.tipoTelefono || 'Otro'),
      activo: Number(t?.activo) === 1
    }));
  }

  get perfilesSociales() {
    return this.#perfilesSociales.map(p => ({ ...p }));
  }

  set perfilesSociales(lista) {
    if (lista != null && !Array.isArray(lista)) {
      throw crearError('El listado de perfiles sociales debe ser un arreglo', 502);
    }
    this.#perfilesSociales = (lista || []).map(p => ({
      red: String(p?.redSocial?.nombre || (p?.redSocialId ? `Red #${p.redSocialId}` : 'Red social')),
      urlPerfil: String(p?.urlPerfil || 'Sin URL')
    }));
  }
}

module.exports = PersonaReporte;
