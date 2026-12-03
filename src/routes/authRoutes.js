// Rutas de /api/auth
const express = require('express');
const router = express.Router();

const authController = require('../controllers/authController');
const { validarCon } = require('../middleware/validateInput');
const requiereAutenticacion = require('../middleware/autenticacion');
const { validarRegistro, validarLogin, validarCorreo, validarVerificacion } = require('../utils/validators');

router.post('/registro', validarCon(validarRegistro), authController.registrar);
router.post('/verificar', validarCon(validarVerificacion), authController.verificar);
router.post('/reenviar-verificacion', validarCon(validarCorreo), authController.reenviarVerificacion);
router.post('/login', validarCon(validarLogin), authController.iniciarSesion);
router.get('/perfil', requiereAutenticacion, authController.perfil);

module.exports = router;
