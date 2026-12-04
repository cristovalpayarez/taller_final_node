// Agrupa las rutas bajo un router; app.js lo monta en /api.
const express = require('express');
const router = express.Router();

router.use('/reportes', require('./reporteRoutes'));

module.exports = router;
