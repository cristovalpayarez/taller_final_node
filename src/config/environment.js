// Carga las variables de entorno (.env en local; panel de Render/Vercel en la nube)
// y las expone de forma centralizada. Nunca se escriben secretos en el codigo.
require('dotenv').config();

const environment = {
  db: {
    // Cadena del pooler de Supabase (ventana Connect). Render: modo session, puerto 5432.
    // Vercel: modo transaction, puerto 6543.
    url: process.env.DATABASE_URL || '',
    schema: process.env.DB_SCHEMA || 'personal_management'
  },
  server: {
    // Render y Vercel entregan el puerto en PORT; SERVER_PORT queda para el entorno local
    port: Number(process.env.PORT || process.env.SERVER_PORT) || 3000
  },
  jwt: {
    // Mismo secreto del servicio de autenticacion; sin valor por defecto a proposito
    secret: process.env.JWT_SECRET || ''
  },
  cors: {
    // Lista separada por comas; vacio = cualquier origen
    origenes: (process.env.CORS_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean)
  }
};

module.exports = environment;
