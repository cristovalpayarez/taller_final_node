// Variables de entorno centralizadas. Nunca se escriben secretos en el codigo.
require('dotenv').config();

const environment = {
  server: {
    port: Number(process.env.PORT || process.env.SERVER_PORT) || 3002
  },
  jwt: {
    secret: process.env.JWT_SECRET || ''
  },
  gestion: {
    baseUrl: (process.env.GESTION_BASE_URL || '').replace(/\/+$/, ''),
    timeoutMs: Number(process.env.GESTION_TIMEOUT_MS) || 60000
  },
  cors: {
    origenes: (process.env.CORS_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean)
  }
};

module.exports = environment;
