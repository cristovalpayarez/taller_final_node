// Pruebas del flujo de registro, verificacion y login SIN base de datos ni red:
// los repositorios y el correo son dobles en memoria que imitan las reglas de la base.
const test = require('node:test');
const assert = require('node:assert/strict');

const EventBus = require('../src/events/eventBus');
const RegistroService = require('../src/services/registroService');
const VerificacionService = require('../src/services/verificacionService');
const AuthService = require('../src/services/authService');
const { codigoCoincide } = require('../src/utils/codigo');
const { validarRegistro } = require('../src/utils/validators');

class CuentasFalso {
  filas = [];
  async buscarPorCorreo(c) { return this.filas.find(f => f.correo === c) || null; }
  async buscarPorId(id) { return this.filas.find(f => f.id === id) || null; }
  async crear(correo, nombre, hash) {
    const f = { id: this.filas.length + 1, correo, nombre, password_hash: hash, verificada: false };
    this.filas.push(f);
    return { id: f.id, correo, nombre, verificada: false };
  }
  async marcarVerificada(id) { this.filas.find(f => f.id === id).verificada = true; }
}

class VerificacionesFalso {
  filas = [];
  async anularPendientes(cid) { this.filas.filter(v => v.cid === cid && !v.usado).forEach(v => (v.anulado = true)); }
  async crear(cid, hash) { this.filas.push({ id: this.filas.length + 1, cid, hash, intentos: 0, usado: false, anulado: false }); }
  async registrarIntento(cid, max) {
    const v = [...this.filas].reverse().find(x => x.cid === cid && !x.usado && !x.anulado && x.intentos < max);
    if (!v) return null;
    v.intentos++;
    return { id: v.id, token_hash: v.hash };
  }
  async consumir(id) { const v = this.filas.find(x => x.id === id); if (v.usado) return false; v.usado = true; return true; }
}

function armar({ correoFalla = false } = {}) {
  const cuentas = new CuentasFalso();
  const verificaciones = new VerificacionesFalso();
  const enviados = [];
  const correo = { async enviarCodigoVerificacion(d) { if (correoFalla) throw new Error('EmailJS caido'); enviados.push(d); } };
  const eventos = new EventBus();
  const verificacion = new VerificacionService({ cuentas, verificaciones, correo, config: { minutosVigencia: 15, maximoIntentos: 5 } });
  eventos.suscribir('cuenta.registrada', ({ cuenta }) => verificacion.emitirCodigo(cuenta));
  return {
    cuentas, verificaciones, enviados, verificacion,
    registro: new RegistroService({ cuentas, eventos }),
    auth: new AuthService({ cuentas })
  };
}
const datos = { correo: '  Ana@Test.COM ', password: 'Clave1234', nombre: 'Ana' };

test('registro: normaliza correo, queda sin verificar, no guarda la clave en claro y envia el codigo', async () => {
  const s = armar();
  const { cuenta, correoEnviado } = await s.registro.registrar(datos);
  assert.equal(cuenta.correo, 'ana@test.com');
  assert.equal(cuenta.verificada, false);
  assert.equal(correoEnviado, true);
  assert.match(s.enviados[0].codigo, /^\d{6}$/);
  assert.ok(!s.cuentas.filas[0].password_hash.includes('Clave1234'));
  assert.ok(s.cuentas.filas[0].password_hash.startsWith('scrypt$'));
  assert.ok(!JSON.stringify(cuenta).includes('hash'));
  // solo se guarda el hash del codigo, nunca el codigo
  assert.ok(codigoCoincide(s.enviados[0].codigo, 1, s.verificaciones.filas[0].hash));
  assert.notEqual(s.verificaciones.filas[0].hash, s.enviados[0].codigo);
});

test('registro duplicado -> 409', async () => {
  const s = armar();
  await s.registro.registrar(datos);
  await assert.rejects(s.registro.registrar(datos), e => e.statusCode === 409);
});

test('si falla el correo el registro continua y lo informa', async () => {
  const s = armar({ correoFalla: true });
  const r = await s.registro.registrar(datos);
  assert.equal(r.correoEnviado, false);
  assert.equal(s.cuentas.filas.length, 1);
});

test('login: 403 sin verificar, 401 con clave mala o correo inexistente (mismo mensaje)', async () => {
  const s = armar();
  await s.registro.registrar(datos);
  await assert.rejects(s.auth.autenticar('ana@test.com', 'Clave1234'), e => e.statusCode === 403);
  const a = await s.auth.autenticar('ana@test.com', 'mala').catch(e => e);
  const b = await s.auth.autenticar('nadie@test.com', 'Clave1234').catch(e => e);
  assert.equal(a.statusCode, 401);
  assert.equal(b.statusCode, 401);
  assert.equal(a.message, b.message);
});

test('verificar con el codigo correcto habilita el login; el codigo no sirve dos veces', async () => {
  const s = armar();
  await s.registro.registrar(datos);
  const codigo = s.enviados[0].codigo;
  const cuenta = await s.verificacion.verificar('ana@test.com', codigo);
  assert.equal(cuenta.verificada, true);
  const ok = await s.auth.autenticar('ana@test.com', 'Clave1234');
  assert.equal(ok.correo, 'ana@test.com');
  await assert.rejects(s.verificacion.verificar('ana@test.com', codigo), e => e.statusCode === 400);
});

test('maximo 5 intentos: despues ni el codigo correcto sirve', async () => {
  const s = armar();
  await s.registro.registrar(datos);
  const bueno = s.enviados[0].codigo;
  const malo = bueno === '000000' ? '111111' : '000000';
  for (let i = 0; i < 5; i++) {
    await assert.rejects(s.verificacion.verificar('ana@test.com', malo), e => e.statusCode === 400);
  }
  await assert.rejects(s.verificacion.verificar('ana@test.com', bueno), e => e.statusCode === 400);
});

test('reenviar anula el codigo anterior', async () => {
  const s = armar();
  await s.registro.registrar(datos);
  const viejo = s.enviados[0].codigo;
  await s.verificacion.reenviar('ana@test.com');
  const nuevo = s.enviados[1].codigo;
  assert.equal(s.verificaciones.filas[0].anulado, true);
  if (viejo !== nuevo) await assert.rejects(s.verificacion.verificar('ana@test.com', viejo), e => e.statusCode === 400);
  assert.equal((await s.verificacion.verificar('ana@test.com', nuevo)).verificada, true);
});

test('reenviar con correo caido -> 502; cuenta inexistente no lanza error', async () => {
  const s = armar({ correoFalla: true });
  await s.registro.registrar(datos);
  await assert.rejects(s.verificacion.reenviar('ana@test.com'), e => e.statusCode === 502);
  await s.verificacion.reenviar('nadie@test.com');
});

test('validacion: indica que campo falla', () => {
  const campos = validarRegistro({ correo: 'x', password: 'corta', nombre: '' }).map(e => e.campo);
  assert.deepEqual(campos, ['correo', 'password', 'nombre']);
  assert.deepEqual(validarRegistro(datos), []);
});
