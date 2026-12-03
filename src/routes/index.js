// Agrupa las rutas bajo un router; app.js lo monta en /api.
const express = require('express');
const router = express.Router();

router.use('/auth', require('./authRoutes'));

module.exports = router;
