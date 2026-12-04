// Rutas de /api/auth
const express = require('express');
const router = express.Router();

const authController = require('../controllers/authController');
const oauthController = require('../controllers/oauthController');
const { validarCon } = require('../middleware/validateInput');
const requiereAutenticacion = require('../middleware/autenticacion');
const {
  validarRegistro,
  validarLogin,
  validarCorreo,
  validarVerificacion,
  validarCodigoOAuth
} = require('../utils/validators');

router.post('/registro', validarCon(validarRegistro), authController.registrar);
router.post('/verificar', validarCon(validarVerificacion), authController.verificar);
router.post('/reenviar-verificacion', validarCon(validarCorreo), authController.reenviarVerificacion);
router.post('/login', validarCon(validarLogin), authController.iniciarSesion);
router.get('/perfil', requiereAutenticacion, authController.perfil);

// Rutas OAuth 2.0 (Google, Facebook y canje de codigo por JWT)
router.get('/google', oauthController.iniciarProveedor('google'));
router.get('/google/callback', oauthController.atenderCallback('google'));
router.get('/facebook', oauthController.iniciarProveedor('facebook'));
router.get('/facebook/callback', oauthController.atenderCallback('facebook'));
router.post('/oauth/token', validarCon(validarCodigoOAuth), oauthController.canjearToken);
router.get('/oauth/resultado', oauthController.mostrarResultado);

module.exports = router;
