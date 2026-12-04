// Flujo OAuth 2.0 (Authorization Code) con PATRON STRATEGY por proveedor (Google, Facebook).
// Guarda state y codigo temporal en base de datos (solo como hash), vincula cuentas por correo
// y anula la contrasena previa si la cuenta existente no estaba verificada.
const Cuenta = require('../models/Cuenta');
const { generarTokenAleatorio, hashSha256 } = require('../utils/codigo');
const { crearError, registrarError } = require('../utils/helpers');
const environment = require('../config/environment');

function agregarParametrosUrl(urlBase, parametros) {
  const query = new URLSearchParams(parametros).toString();
  const separador = urlBase.includes('?') ? '&' : '?';
  return `${urlBase}${separador}${query}`;
}

class OAuthService {
  #cuentas;
  #oauthRepo;
  #verificaciones;
  #estrategias;
  #config;

  constructor({ cuentas, oauthRepo, verificaciones = null, estrategias = [], config = environment.oauth }) {
    this.#cuentas = cuentas;
    this.#oauthRepo = oauthRepo;
    this.#verificaciones = verificaciones;
    this.#estrategias = new Map(estrategias.map(e => [e.nombre, e]));
    this.#config = config;
  }

  #obtenerEstrategia(proveedor) {
    const estrategia = this.#estrategias.get(proveedor);
    if (!estrategia) {
      throw crearError(`Proveedor OAuth no soportado: ${proveedor}`, 400);
    }
    return estrategia;
  }

  async iniciarFlujo(proveedor, callbackAlternativo = '') {
    try {
      const estrategia = this.#obtenerEstrategia(proveedor);
      if (!estrategia.estaConfigurada(callbackAlternativo)) {
        throw crearError(`El inicio de sesion con ${proveedor} no esta configurado`, 503);
      }

      const state = generarTokenAleatorio(32);
      await this.#oauthRepo.guardarState(hashSha256(state), proveedor, this.#config.minutosVigenciaState);
      return estrategia.construirUrlAutorizacion(state, callbackAlternativo);
    } catch (error) {
      registrarError('OAuthService.iniciarFlujo', error);
      throw error;
    }
  }

  async procesarCallback(proveedor, { code, state, error, error_description: errorDescription } = {}, callbackAlternativo = '') {
    try {
      const estrategia = this.#obtenerEstrategia(proveedor);

      if (error) {
        const mensaje = errorDescription || `Autenticacion con ${proveedor} cancelada por el usuario`;
        return {
          redirigirA: agregarParametrosUrl(this.#config.appRedirectUrl, { error: String(error), mensaje })
        };
      }

      if (!code || !state) {
        throw crearError('Faltan parametros de autorizacion (code y state)', 400, [
          { campo: 'code', mensaje: 'Obligatorio junto con state' }
        ]);
      }

      const stateValido = await this.#oauthRepo.consumirState(hashSha256(String(state)), proveedor);
      if (!stateValido) {
        throw crearError('El parametro state OAuth es invalido, vencio o ya fue utilizado', 400);
      }

      const perfil = await estrategia.autenticar({ code: String(code), callbackAlternativo });

      if (!perfil.correo) {
        throw crearError(
          `El proveedor ${proveedor} no entrego un correo electronico. Autorice el permiso de correo o use otro metodo de ingreso`,
          400,
          [{ campo: 'correo', mensaje: 'No entregado por el proveedor' }]
        );
      }

      if (!perfil.correoVerificado) {
        throw crearError(`El correo asociado en ${proveedor} no esta verificado`, 403);
      }

      const cuenta = await this.#resolverCuenta(perfil);
      const codigo = generarTokenAleatorio(32);
      await this.#oauthRepo.guardarCodigo(hashSha256(codigo), cuenta.id, this.#config.minutosVigenciaCodigo);

      return {
        redirigirA: agregarParametrosUrl(this.#config.appRedirectUrl, { codigo }),
        cuenta
      };
    } catch (errorCapturado) {
      registrarError('OAuthService.procesarCallback', errorCapturado);
      throw errorCapturado;
    }
  }

  async #resolverCuenta(perfil) {
    const porIdentidad = await this.#oauthRepo.buscarIdentidad(perfil.proveedor, perfil.proveedorUid);
    if (porIdentidad) {
      if (!porIdentidad.verificada) {
        await this.#cuentas.activarYAnularPassword(porIdentidad.id);
      }
      return new Cuenta(porIdentidad.id, porIdentidad.correo, porIdentidad.nombre, true);
    }

    const porCorreo = await this.#cuentas.buscarPorCorreo(perfil.correo);
    if (porCorreo) {
      const previa = await this.#oauthRepo.buscarIdentidadPorCuenta(porCorreo.id, perfil.proveedor);
      if (previa && previa.proveedor_uid !== perfil.proveedorUid) {
        throw crearError(`La cuenta ya esta vinculada a otro usuario de ${perfil.proveedor}`, 409);
      }

      // Si existia sin verificar, se activa y se anula su contrasena para evitar acceso con clave no validada
      if (!porCorreo.verificada) {
        await this.#cuentas.activarYAnularPassword(porCorreo.id);
        if (this.#verificaciones) {
          await this.#verificaciones.anularPendientes(porCorreo.id);
        }
      }

      if (!previa) {
        await this.#oauthRepo.vincularIdentidad(porCorreo.id, perfil.proveedor, perfil.proveedorUid);
      }
      return new Cuenta(porCorreo.id, porCorreo.correo, porCorreo.nombre, true);
    }

    const creada = await this.#cuentas.crearOAuth(perfil.correo, perfil.nombre);
    await this.#oauthRepo.vincularIdentidad(creada.id, perfil.proveedor, perfil.proveedorUid);
    return new Cuenta(creada.id, creada.correo, creada.nombre, true);
  }

  async canjearCodigo(codigo) {
    try {
      const cuentaId = await this.#oauthRepo.consumirCodigo(hashSha256(String(codigo).trim()));
      if (!cuentaId) {
        throw crearError('Codigo OAuth invalido, vencido o ya utilizado', 400);
      }

      const fila = await this.#cuentas.buscarPorId(cuentaId);
      if (!fila) {
        throw crearError('Cuenta no encontrada', 404);
      }

      return new Cuenta(fila.id, fila.correo, fila.nombre, fila.verificada);
    } catch (error) {
      registrarError('OAuthService.canjearCodigo', error);
      throw error;
    }
  }
}

module.exports = OAuthService;
