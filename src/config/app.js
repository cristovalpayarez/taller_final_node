// Aplicacion Express de reportes: CORS, rutas, 404 y manejador de errores centralizado.
const express = require('express');
const cors = require('cors');
const environment = require('./environment');
const rutas = require('../routes');
const errorHandler = require('../middleware/errorHandler');

const app = express();
app.set('trust proxy', 1);

app.use(cors(environment.cors.origenes.length ? { origin: environment.cors.origenes } : {}));
app.use(express.json());

// Confirma que el servicio esta activo
app.get('/', (req, res) => {
  res.json({ mensaje: 'Microservicio de reportes activo' });
});

app.use('/api', rutas);

app.use((req, res) => {
  res.status(404).json({ error: 'Recurso no encontrado', detalles: [] });
});

app.use(errorHandler);

module.exports = app;
