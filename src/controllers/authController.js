// Controlador: interpreta la peticion HTTP y delega en los services. Sin SQL ni logica de negocio.
const { verificacionService, registroService, authService } = require('../container');
const { firmarToken } = require('../utils/token');
const { normalizarCorreo } = require('../utils/reglas');

// POST /api/auth/registro { correo, password, nombre }
async function registrar(req, res, next) {
  try {
    const { cuenta, correoEnviado } = await registroService.registrar(req.body);
    const respuesta = { mensaje: 'Cuenta creada. Revise su correo para verificarla', cuenta, correoEnviado };
    if (!correoEnviado) {
      respuesta.aviso = 'No se pudo enviar el correo de verificacion. Solicite el reenvio en /api/auth/reenviar-verificacion';
    }
    res.status(201).json(respuesta);
  } catch (error) {
    next(error);
  }
}

// POST /api/auth/verificar { correo, codigo }
async function verificar(req, res, next) {
  try {
    const cuenta = await verificacionService.verificar(normalizarCorreo(req.body.correo), req.body.codigo);
    res.status(200).json({ mensaje: 'Correo verificado. Ya puede iniciar sesion', cuenta });
  } catch (error) {
    next(error);
  }
}

// POST /api/auth/reenviar-verificacion { correo }
async function reenviarVerificacion(req, res, next) {
  try {
    await verificacionService.reenviar(normalizarCorreo(req.body.correo));
    res.status(200).json({ mensaje: 'Si la cuenta existe y esta pendiente de verificacion, se envio un nuevo codigo' });
  } catch (error) {
    next(error);
  }
}

// POST /api/auth/login { correo, password }
async function iniciarSesion(req, res, next) {
  try {
    const cuenta = await authService.autenticar(normalizarCorreo(req.body.correo), req.body.password);
    res.status(200).json({ token: firmarToken(cuenta), cuenta });
  } catch (error) {
    next(error);
  }
}

// GET /api/auth/perfil (con token)
async function perfil(req, res, next) {
  try {
    const cuenta = await authService.obtenerPerfil(req.cuenta.sub);
    res.status(200).json(cuenta);
  } catch (error) {
    next(error);
  }
}

module.exports = { registrar, verificar, reenviarVerificacion, iniciarSesion, perfil };
