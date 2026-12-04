// Punto unico donde se construyen y conectan las piezas (repositorios, estrategias, servicios, observadores).
const environment = require('./config/environment');
const EventBus = require('./events/eventBus');
const CuentaRepository = require('./repositories/CuentaRepository');
const VerificacionRepository = require('./repositories/VerificacionRepository');
const OAuthRepository = require('./repositories/OAuthRepository');
const CorreoService = require('./services/correoService');
const VerificacionService = require('./services/verificacionService');
const RegistroService = require('./services/registroService');
const AuthService = require('./services/authService');
const OAuthService = require('./services/oauthService');
const EstrategiaCorreo = require('./strategies/EstrategiaCorreo');
const EstrategiaGoogle = require('./strategies/EstrategiaGoogle');
const EstrategiaFacebook = require('./strategies/EstrategiaFacebook');

const cuentas = new CuentaRepository();
const verificaciones = new VerificacionRepository();
const oauthRepo = new OAuthRepository();
const eventos = new EventBus();

const baseOAuth = environment.oauth.baseUrl;
const estrategiaCorreo = new EstrategiaCorreo({ cuentas });
const estrategiaGoogle = new EstrategiaGoogle({
  clientId: environment.oauth.google.clientId,
  clientSecret: environment.oauth.google.clientSecret,
  callbackUrl:
    environment.oauth.google.callbackUrl || (baseOAuth ? `${baseOAuth}/api/auth/google/callback` : '')
});
const estrategiaFacebook = new EstrategiaFacebook({
  appId: environment.oauth.facebook.appId,
  appSecret: environment.oauth.facebook.appSecret,
  callbackUrl:
    environment.oauth.facebook.callbackUrl || (baseOAuth ? `${baseOAuth}/api/auth/facebook/callback` : '')
});

const verificacionService = new VerificacionService({ cuentas, verificaciones, correo: new CorreoService() });
const registroService = new RegistroService({ cuentas, eventos });
const authService = new AuthService({ cuentas, estrategiaCorreo });
const oauthService = new OAuthService({
  cuentas,
  oauthRepo,
  verificaciones,
  estrategias: [estrategiaGoogle, estrategiaFacebook]
});

// Observer: al registrarse una cuenta se emite y envia el codigo de verificacion
eventos.suscribir('cuenta.registrada', ({ cuenta }) => verificacionService.emitirCodigo(cuenta));

module.exports = { verificacionService, registroService, authService, oauthService };
