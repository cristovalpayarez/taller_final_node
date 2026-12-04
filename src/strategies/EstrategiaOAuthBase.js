// PATRON STRATEGY (base compartida para proveedores OAuth 2.0 Authorization Code).
// Centraliza las peticiones HTTP con timeout y el contrato comun construirUrlAutorizacion/autenticar.
const { crearError } = require('../utils/helpers');

class EstrategiaOAuthBase {
  #nombre;
  #clientId;
  #clientSecret;
  #callbackUrl;
  #urlAutorizacion;
  #scopes;
  #parametrosExtra;
  #adaptador;
  #httpFetch;

  constructor({
    nombre,
    clientId,
    clientSecret,
    callbackUrl = '',
    urlAutorizacion,
    scopes,
    parametrosExtra = {},
    adaptador,
    httpFetch = fetch
  }) {
    this.#nombre = nombre;
    this.#clientId = clientId;
    this.#clientSecret = clientSecret;
    this.#callbackUrl = callbackUrl;
    this.#urlAutorizacion = urlAutorizacion;
    this.#scopes = scopes;
    this.#parametrosExtra = parametrosExtra;
    this.#adaptador = adaptador;
    this.#httpFetch = httpFetch;
  }

  get nombre() {
    return this.#nombre;
  }

  get clientId() {
    return this.#clientId;
  }

  get clientSecret() {
    return this.#clientSecret;
  }

  resolverCallback(callbackAlternativo = '') {
    return this.#callbackUrl || callbackAlternativo;
  }

  estaConfigurada(callbackAlternativo = '') {
    return Boolean(this.#clientId && this.#clientSecret && this.resolverCallback(callbackAlternativo));
  }

  construirUrlAutorizacion(state, callbackAlternativo = '') {
    const redirectUri = this.resolverCallback(callbackAlternativo);
    if (!this.estaConfigurada(callbackAlternativo)) {
      throw crearError(`El inicio de sesion con ${this.#nombre} no esta configurado`, 503);
    }

    const params = new URLSearchParams({
      client_id: this.#clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: this.#scopes,
      state,
      ...this.#parametrosExtra
    });
    return `${this.#urlAutorizacion}?${params.toString()}`;
  }

  async solicitarJson(url, opciones = {}) {
    try {
      const respuesta = await this.#httpFetch(url, {
        ...opciones,
        signal: AbortSignal.timeout(10000)
      });
      const cuerpo = await respuesta.json().catch(() => ({}));
      if (!respuesta.ok || cuerpo.error) {
        const detalle = cuerpo.error_description || cuerpo.error?.message || cuerpo.error || respuesta.status;
        throw crearError(`El proveedor ${this.#nombre} rechazo la operacion (${detalle})`, 502);
      }
      return cuerpo;
    } catch (error) {
      if (error.statusCode) throw error;
      throw crearError(`No fue posible comunicarse con ${this.#nombre}: ${error.message}`, 502);
    }
  }

  async autenticar({ code, callbackAlternativo = '' }) {
    const redirectUri = this.resolverCallback(callbackAlternativo);
    if (!this.estaConfigurada(callbackAlternativo)) {
      throw crearError(`El inicio de sesion con ${this.#nombre} no esta configurado`, 503);
    }
    const accessToken = await this.intercambiarCodigo(code, redirectUri);
    const perfilBruto = await this.obtenerUsuario(accessToken);
    return this.#adaptador.adaptar(perfilBruto);
  }
}

module.exports = EstrategiaOAuthBase;
