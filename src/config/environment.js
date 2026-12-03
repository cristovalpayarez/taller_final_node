// Variables de entorno centralizadas. Nunca se escriben secretos en el codigo.
require('dotenv').config();

const environment = {
  db: {
    url: process.env.DATABASE_URL || '',
    schema: process.env.DB_SCHEMA || 'authentication'
  },
  server: {
    port: Number(process.env.PORT || process.env.SERVER_PORT) || 3001
  },
  jwt: {
    secret: process.env.JWT_SECRET || '',
    expiresIn: process.env.JWT_EXPIRES_IN || '1h'
  },
  emailjs: {
    serviceId: process.env.EMAILJS_SERVICE_ID || '',
    templateId: process.env.EMAILJS_TEMPLATE_ID || '',
    publicKey: process.env.EMAILJS_PUBLIC_KEY || '',
    privateKey: process.env.EMAILJS_PRIVATE_KEY || ''
  },
  verificacion: {
    minutosVigencia: 15, // vencimiento del codigo
    maximoIntentos: 5
  },
  cors: {
    origenes: (process.env.CORS_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean)
  }
};

module.exports = environment;
