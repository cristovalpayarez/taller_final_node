// Punto de entrada: arranca el servidor HTTP y verifica la base de datos.
const app = require('./config/app');
const environment = require('./config/environment');
const { verificarConexion } = require('./config/database');

// Sin secreto no se puede firmar ningun token: es mejor no arrancar
if (!environment.jwt.secret) {
  console.error('Falta la variable JWT_SECRET');
  process.exit(1);
}

// Un error en una peticion no puede detener el servicio
process.on('unhandledRejection', error => console.error('Promesa rechazada sin tratar:', error));

const PUERTO = environment.server.port;

app.listen(PUERTO, async () => {
  console.log(`Servicio de autenticacion escuchando en http://localhost:${PUERTO}`);
  await verificarConexion();
});
