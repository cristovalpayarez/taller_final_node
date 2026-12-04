// Punto de entrada de srv-reportes: valida configuracion minima y arranca el servidor HTTP.
const app = require('./config/app');
const environment = require('./config/environment');

if (!environment.jwt.secret) {
  console.error('Falta la variable JWT_SECRET');
  process.exit(1);
}

if (!environment.gestion.baseUrl) {
  console.warn('Advertencia: GESTION_BASE_URL no esta configurada');
}

process.on('unhandledRejection', error => console.error('Promesa rechazada sin tratar:', error));

const PUERTO = environment.server.port;

app.listen(PUERTO, () => {
  console.log(`Servicio de reportes escuchando en http://localhost:${PUERTO}`);
});
