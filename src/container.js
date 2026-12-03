// Punto unico donde se construyen y conectan las piezas (repositorios, servicios, observadores).
const EventBus = require('./events/eventBus');
const CuentaRepository = require('./repositories/CuentaRepository');
const VerificacionRepository = require('./repositories/VerificacionRepository');
const CorreoService = require('./services/correoService');
const VerificacionService = require('./services/verificacionService');
const RegistroService = require('./services/registroService');
const AuthService = require('./services/authService');

const cuentas = new CuentaRepository();
const verificaciones = new VerificacionRepository();
const eventos = new EventBus();

const verificacionService = new VerificacionService({ cuentas, verificaciones, correo: new CorreoService() });
const registroService = new RegistroService({ cuentas, eventos });
const authService = new AuthService({ cuentas });

// Observer: al registrarse una cuenta se emite y envia el codigo de verificacion
eventos.suscribir('cuenta.registrada', ({ cuenta }) => verificacionService.emitirCodigo(cuenta));

module.exports = { verificacionService, registroService, authService };
