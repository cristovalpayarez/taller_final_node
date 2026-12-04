// Cliente HTTP/HTTPS hacia srv-gestion. Reenvia el Bearer token del usuario y tolera
// tiempos de espera largos por el arranque en frio de Render (plan gratuito).
const environment = require('../config/environment');
const { crearError, registrarError } = require('../utils/helpers');

class GestionClienteService {
  #baseUrl;
  #timeoutMs;
  #httpFetch;

  constructor({
    baseUrl = environment.gestion.baseUrl,
    timeoutMs = environment.gestion.timeoutMs,
    httpFetch = fetch
  } = {}) {
    this.#baseUrl = String(baseUrl || '').replace(/\/+$/, '');
    this.#timeoutMs = timeoutMs;
    this.#httpFetch = httpFetch;
  }

  async obtenerPersonasCompletas(tokenBearer) {
    if (!this.#baseUrl) {
      throw crearError('El servicio de gestion no esta configurado (GESTION_BASE_URL)', 503);
    }

    const url = `${this.#baseUrl}/api/usuarios/completo`;
    let respuesta;

    try {
      respuesta = await this.#httpFetch(url, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${tokenBearer}`,
          Accept: 'application/json'
        },
        signal: AbortSignal.timeout(this.#timeoutMs)
      });
    } catch (error) {
      registrarError('GestionClienteService.obtenerPersonasCompletas', error);
      throw crearError('El servicio de gestion no responde o excedio el tiempo de espera', 503);
    }

    if (respuesta.status === 401 || respuesta.status === 403) {
      throw crearError('La sesion no fue autorizada por el servicio de gestion', 401);
    }

    if (!respuesta.ok) {
      throw crearError(`El servicio de gestion respondio con error (${respuesta.status})`, 502);
    }

    try {
      const datos = await respuesta.json();
      if (!Array.isArray(datos)) {
        throw crearError('Formato inesperado recibido desde el servicio de gestion', 502);
      }
      return datos;
    } catch (error) {
      if (error.statusCode) throw error;
      registrarError('GestionClienteService.obtenerPersonasCompletas', error);
      throw crearError('El servicio de gestion devolvio una respuesta invalida', 502);
    }
  }
}

module.exports = GestionClienteService;
