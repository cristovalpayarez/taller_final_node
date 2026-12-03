// Verificacion del correo: emite codigos (aleatorios, un solo uso, solo su hash en la base,
// vencen a los 15 min, maximo 5 intentos) y los valida. Los repositorios y el servicio de
// correo se reciben por el constructor (inyeccion de dependencias).
const Cuenta = require('../models/Cuenta');
const { generarCodigo, hashCodigo, codigoCoincide } = require('../utils/codigo');
const { crearError, registrarError } = require('../utils/helpers');
const environment = require('../config/environment');

// Mismo mensaje para cualquier fallo: no revela si el correo existe ni que paso con el codigo
const CODIGO_INVALIDO = 'Codigo invalido, vencido o ya utilizado';

class VerificacionService {
  #cuentas;
  #verificaciones;
  #correo;
  #config;

  constructor({ cuentas, verificaciones, correo, config = environment.verificacion }) {
    this.#cuentas = cuentas;
    this.#verificaciones = verificaciones;
    this.#correo = correo;
    this.#config = config;
  }

  // Anula los codigos pendientes, crea uno nuevo y lo envia. Si el envio falla NO lanza:
  // devuelve { enviado: false } para que quien llama informe el error y la persona pida el reenvio.
  async emitirCodigo(cuenta) {
    try {
      await this.#verificaciones.anularPendientes(cuenta.id);
      const codigo = generarCodigo();
      await this.#verificaciones.crear(cuenta.id, hashCodigo(codigo, cuenta.id), this.#config.minutosVigencia);
      await this.#correo.enviarCodigoVerificacion({ correo: cuenta.correo, nombre: cuenta.nombre, codigo });
      return { enviado: true };
    } catch (error) {
      registrarError('VerificacionService.emitirCodigo', error);
      return { enviado: false };
    }
  }

  async verificar(correo, codigo) {
    try {
      const fila = await this.#cuentas.buscarPorCorreo(correo);
      if (!fila) throw crearError(CODIGO_INVALIDO, 400);

      // El intento se cuenta antes de comparar; null = no hay codigo vigente o ya agoto sus intentos
      const vigente = await this.#verificaciones.registrarIntento(fila.id, this.#config.maximoIntentos);
      if (!vigente) throw crearError(CODIGO_INVALIDO, 400);

      if (!codigoCoincide(String(codigo).trim(), fila.id, vigente.token_hash)) {
        throw crearError(CODIGO_INVALIDO, 400);
      }

      // Un solo uso: si otra peticion lo consumio primero, esta falla
      if (!(await this.#verificaciones.consumir(vigente.id))) throw crearError(CODIGO_INVALIDO, 400);

      await this.#cuentas.marcarVerificada(fila.id);
      return new Cuenta(fila.id, fila.correo, fila.nombre, true);
    } catch (error) {
      registrarError('VerificacionService.verificar', error);
      throw error;
    }
  }

  // Reenvio: anula el codigo anterior y emite uno nuevo. Responde igual exista o no la cuenta
  // (no revela cuentas), y solo lanza 502 si la cuenta existia y el correo fallo.
  async reenviar(correo) {
    const fila = await this.#cuentas.buscarPorCorreo(correo);
    if (!fila || fila.verificada) return;

    const resultado = await this.emitirCodigo(new Cuenta(fila.id, fila.correo, fila.nombre, false));
    if (!resultado.enviado) {
      throw crearError('No se pudo enviar el correo de verificacion. Intente de nuevo en unos minutos', 502);
    }
  }
}

module.exports = VerificacionService;
