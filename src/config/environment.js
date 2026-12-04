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
  oauth: {
    baseUrl: (process.env.OAUTH_BASE_URL || '').replace(/\/+$/, ''),
    appRedirectUrl: process.env.APP_REDIRECT_URL || '/api/auth/oauth/resultado',
    minutosVigenciaState: 10,
    minutosVigenciaCodigo: 5,
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID || '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
      callbackUrl: process.env.GOOGLE_CALLBACK_URL || ''
    },
    facebook: {
      appId: process.env.FACEBOOK_APP_ID || '',
      appSecret: process.env.FACEBOOK_APP_SECRET || '',
      callbackUrl: process.env.FACEBOOK_CALLBACK_URL || ''
    }
  },
  cors: {
    origenes: (process.env.CORS_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean)
  }
};

module.exports = environment;
