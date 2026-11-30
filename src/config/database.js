// Pool de conexiones a PostgreSQL (Supabase) con el paquete pg.
// Las consultas del proyecto se escriben con "?" (como en la clase 11) y aqui se convierten
// a $1, $2... de PostgreSQL. Los valores SIEMPRE viajan como parametros, nunca concatenados.
const { Pool } = require('pg');
const environment = require('./environment');

const pool = new Pool({
  connectionString: environment.db.url,
  ssl: { rejectUnauthorized: false }, // conexion cifrada con el pooler de Supabase
  max: 5,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000
});

// Un error en una conexion inactiva no debe tumbar el servicio
pool.on('error', error => console.error('Error en el pool de PostgreSQL:', error.message));

function aParametrosPg(sql) {
  let n = 0;
  return sql.replace(/\?/g, () => `$${++n}`);
}

// Ejecuta una consulta parametrizada y devuelve el arreglo de filas
async function consultar(sql, parametros = []) {
  const resultado = await pool.query(aParametrosPg(sql), parametros);
  return resultado.rows;
}

async function verificarConexion() {
  try {
    await pool.query('SELECT 1');
    console.log('Conexion a PostgreSQL (Supabase) exitosa');
  } catch (error) {
    console.error('No fue posible conectar a la base de datos:', error.message);
  }
}

module.exports = { pool, consultar, verificarConexion };
