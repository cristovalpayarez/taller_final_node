// Rutas de /api/reportes
const express = require('express');
const router = express.Router();

const requiereAutenticacion = require('../middleware/autenticacion');
const reporteController = require('../controllers/reporteController');

router.get('/personas', requiereAutenticacion, reporteController.descargarPersonasPdf);

module.exports = router;
