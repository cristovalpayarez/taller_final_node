// Hash de contrasenias con crypto.scrypt (viene con Node, con sal aleatoria y costo configurable).
// Formato guardado: "scrypt$<sal hex>$<hash hex>". Para validar se recalcula y se compara
// en tiempo constante (timingSafeEqual).
const crypto = require('crypto');
const { promisify } = require('util');

const scrypt = promisify(crypto.scrypt);
const LARGO_HASH = 64;

async function generarHash(password) {
  const sal = crypto.randomBytes(16);
  const hash = await scrypt(password, sal, LARGO_HASH);
  return `scrypt$${sal.toString('hex')}$${hash.toString('hex')}`;
}

async function verificarPassword(password, almacenado) {
  const [algoritmo, salHex, hashHex] = String(almacenado).split('$');
  if (algoritmo !== 'scrypt' || !salHex || !hashHex) return false;

  const esperado = Buffer.from(hashHex, 'hex');
  const calculado = await scrypt(password, Buffer.from(salHex, 'hex'), esperado.length);
  return esperado.length === calculado.length && crypto.timingSafeEqual(esperado, calculado);
}

module.exports = { generarHash, verificarPassword };
