// Aplicacion Express: middlewares globales, rutas y manejo de errores. No inicia el servidor.
const express = require('express');
const cors = require('cors');
const environment = require('./environment');
const rutas = require('../routes');
const errorHandler = require('../middleware/errorHandler');

const app = express();

// Render/Vercel actuan como proxy inverso HTTPS; esto permite detectar el protocolo real en req.protocol
app.set('trust proxy', 1);

app.use(cors(environment.cors.origenes.length ? { origin: environment.cors.origenes } : {}));
app.use(express.json());

// Confirma que el servicio esta activo
app.get('/', (req, res) => {
  res.json({ mensaje: 'Microservicio de autenticacion activo' });
});

app.use('/api', rutas);

app.use((req, res) => {
  res.status(404).json({ error: 'Recurso no encontrado', detalles: [] });
});

app.use(errorHandler);

module.exports = app;
