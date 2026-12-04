// Pruebas del flujo OAuth 2.0 (Google y Facebook), Adapter, Strategy y vinculacion de cuentas
// SIN base de datos ni red: usa dobles en memoria y un fetch simulado.
const test = require('node:test');
const assert = require('node:assert/strict');

const OAuthService = require('../src/services/oauthService');
const EstrategiaGoogle = require('../src/strategies/EstrategiaGoogle');
const EstrategiaFacebook = require('../src/strategies/EstrategiaFacebook');
const { GooglePerfilAdapter, FacebookPerfilAdapter } = require('../src/adapters/perfilOAuthAdapter');
const { hashSha256 } = require('../src/utils/codigo');
const { validarCodigoOAuth } = require('../src/utils/validators');

class CuentasOAuthFalso {
  filas = [];
  async buscarPorCorreo(c) { return this.filas.find(f => f.correo === c) || null; }
  async buscarPorId(id) { return this.filas.find(f => f.id === id) || null; }
  async crear(correo, nombre, hash) {
    const f = { id: this.filas.length + 1, correo, nombre, password_hash: hash, verificada: false };
    this.filas.push(f);
    return { id: f.id, correo, nombre, verificada: false };
  }
  async crearOAuth(correo, nombre) {
    const f = { id: this.filas.length + 1, correo, nombre, password_hash: null, verificada: true };
    this.filas.push(f);
    return { id: f.id, correo, nombre, verificada: true };
  }
  async activarYAnularPassword(id) {
    const f = this.filas.find(x => x.id === id);
    if (!f) return null;
    f.verificada = true;
    f.password_hash = null;
    return { id: f.id, correo: f.correo, nombre: f.nombre, verificada: true };
  }
}

class OAuthRepoFalso {
  states = [];
  identidades = [];
  codigos = [];

  async guardarState(stateHash, proveedor) {
    this.states.push({ stateHash, proveedor, usado: false });
  }
  async consumirState(stateHash, proveedor) {
    const s = this.states.find(x => x.stateHash === stateHash && x.proveedor === proveedor && !x.usado);
    if (!s) return false;
    s.usado = true;
    return true;
  }
  async buscarIdentidad(proveedor, proveedorUid) {
    const i = this.identidades.find(x => x.proveedor === proveedor && x.proveedorUid === proveedorUid);
    if (!i) return null;
    return this.cuentas.filas.find(c => c.id === i.cuentaId) || null;
  }
  async buscarIdentidadPorCuenta(cuentaId, proveedor) {
    const i = this.identidades.find(x => x.cuentaId === cuentaId && x.proveedor === proveedor);
    return i ? { id: i.id, proveedor_uid: i.proveedorUid } : null;
  }
  async vincularIdentidad(cuentaId, proveedor, proveedorUid) {
    const i = { id: this.identidades.length + 1, cuentaId, proveedor, proveedorUid };
    this.identidades.push(i);
    return i;
  }
  async guardarCodigo(codigoHash, cuentaId) {
    this.codigos.push({ codigoHash, cuentaId, usado: false });
  }
  async consumirCodigo(codigoHash) {
    const c = this.codigos.find(x => x.codigoHash === codigoHash && !x.usado);
    if (!c) return null;
    c.usado = true;
    return c.cuentaId;
  }
}

function fetchSimulado(respuestas) {
  let i = 0;
  return async () => {
    const r = respuestas[i++];
    return {
      ok: r.ok !== false,
      status: r.status || 200,
      async json() { return r.body; }
    };
  };
}

function armarOAuth({ googleRespuestas = [], facebookRespuestas = [] } = {}) {
  const cuentas = new CuentasOAuthFalso();
  const oauthRepo = new OAuthRepoFalso();
  oauthRepo.cuentas = cuentas;
  const anuladas = [];
  const verificaciones = { async anularPendientes(id) { anuladas.push(id); } };

  const google = new EstrategiaGoogle({
    clientId: 'g-id',
    clientSecret: 'g-sec',
    callbackUrl: 'https://auth.ejemplo/api/auth/google/callback',
    httpFetch: fetchSimulado(googleRespuestas)
  });
  const facebook = new EstrategiaFacebook({
    appId: 'fb-id',
    appSecret: 'fb-sec',
    callbackUrl: 'https://auth.ejemplo/api/auth/facebook/callback',
    httpFetch: fetchSimulado(facebookRespuestas)
  });

  const oauth = new OAuthService({
    cuentas,
    oauthRepo,
    verificaciones,
    estrategias: [google, facebook],
    config: { appRedirectUrl: '/api/auth/oauth/resultado', minutosVigenciaState: 10, minutosVigenciaCodigo: 5 }
  });

  return { cuentas, oauthRepo, anuladas, oauth };
}

test('adapters normalizan perfiles heterogeneos de Google y Facebook', () => {
  const g = new GooglePerfilAdapter().adaptar({
    sub: '112233',
    email: '  Ana@Gmail.COM ',
    email_verified: true,
    name: '  Ana Perez  '
  });
  assert.deepEqual(g, {
    proveedor: 'google',
    proveedorUid: '112233',
    correo: 'ana@gmail.com',
    nombre: 'Ana Perez',
    correoVerificado: true
  });

  const fbSinCorreo = new FacebookPerfilAdapter().adaptar({ id: '9988', name: 'Carlos' });
  assert.deepEqual(fbSinCorreo, {
    proveedor: 'facebook',
    proveedorUid: '9988',
    correo: null,
    nombre: 'Carlos',
    correoVerificado: false
  });
});

test('flujo Google: guarda state como hash, crea cuenta verificada, redirige con codigo (sin JWT) y canjea una sola vez', async () => {
  const s = armarOAuth({
    googleRespuestas: [
      { body: { access_token: 'tok-g' } },
      { body: { sub: 'g-uid-1', email: 'Nuevo@Gmail.com', email_verified: true, name: 'Usuario Google' } }
    ]
  });

  const urlAuth = await s.oauth.iniciarFlujo('google');
  const state = new URL(urlAuth).searchParams.get('state');
  assert.ok(state);
  assert.equal(s.oauthRepo.states[0].stateHash, hashSha256(state));
  assert.notEqual(s.oauthRepo.states[0].stateHash, state);

  const { redirigirA } = await s.oauth.procesarCallback('google', { code: 'auth-code', state });
  assert.ok(redirigirA.startsWith('/api/auth/oauth/resultado?codigo='));
  assert.ok(!redirigirA.includes('eyJ')); // el JWT nunca viaja en la URL

  const codigo = new URL(redirigirA, 'https://auth.ejemplo').searchParams.get('codigo');
  assert.deepEqual(validarCodigoOAuth({ codigo }), []);

  // El state no se puede reutilizar
  await assert.rejects(
    s.oauth.procesarCallback('google', { code: 'auth-code', state }),
    e => e.statusCode === 400
  );

  // El codigo se canjea una sola vez
  const cuenta = await s.oauth.canjearCodigo(codigo);
  assert.equal(cuenta.correo, 'nuevo@gmail.com');
  assert.equal(cuenta.verificada, true);
  assert.equal(s.cuentas.filas[0].password_hash, null);
  await assert.rejects(s.oauth.canjearCodigo(codigo), e => e.statusCode === 400);
});

test('vinculacion con cuenta no verificada previa: anula su password y marca verificada', async () => {
  const s = armarOAuth({
    googleRespuestas: [
      { body: { access_token: 'tok-g' } },
      { body: { sub: 'g-uid-2', email: 'pendiente@test.com', email_verified: true, name: 'Pendiente' } }
    ]
  });
  await s.cuentas.crear('pendiente@test.com', 'Pendiente', 'scrypt$sal$hash');

  const urlAuth = await s.oauth.iniciarFlujo('google');
  const state = new URL(urlAuth).searchParams.get('state');
  await s.oauth.procesarCallback('google', { code: 'c1', state });

  assert.equal(s.cuentas.filas[0].verificada, true);
  assert.equal(s.cuentas.filas[0].password_hash, null);
  assert.deepEqual(s.anuladas, [1]);
  assert.equal(s.oauthRepo.identidades.length, 1);
});

test('vinculacion con cuenta ya verificada conserva su password y vincula identidad', async () => {
  const s = armarOAuth({
    facebookRespuestas: [
      { body: { access_token: 'tok-fb' } },
      { body: { id: 'fb-uid-1', email: 'activa@test.com', name: 'Activa' } }
    ]
  });
  const c = await s.cuentas.crear('activa@test.com', 'Activa', 'scrypt$sal$hash');
  s.cuentas.filas[0].verificada = true;

  const urlAuth = await s.oauth.iniciarFlujo('facebook');
  const state = new URL(urlAuth).searchParams.get('state');
  await s.oauth.procesarCallback('facebook', { code: 'c2', state });

  assert.equal(s.cuentas.filas[0].password_hash, 'scrypt$sal$hash');
  assert.equal(s.oauthRepo.identidades[0].cuentaId, c.id);
  assert.equal(s.oauthRepo.identidades[0].proveedor, 'facebook');
});

test('Facebook sin correo devuelve 400 controlado y no crea cuenta', async () => {
  const s = armarOAuth({
    facebookRespuestas: [
      { body: { access_token: 'tok-fb' } },
      { body: { id: 'fb-sin-mail', name: 'Sin Correo' } }
    ]
  });

  const urlAuth = await s.oauth.iniciarFlujo('facebook');
  const state = new URL(urlAuth).searchParams.get('state');

  await assert.rejects(
    s.oauth.procesarCallback('facebook', { code: 'c3', state }),
    e => e.statusCode === 400
  );
  assert.equal(s.cuentas.filas.length, 0);
});

test('cancelacion en el proveedor redirige a APP_REDIRECT_URL con error', async () => {
  const s = armarOAuth();
  const r = await s.oauth.procesarCallback('google', { error: 'access_denied' });
  assert.ok(r.redirigirA.startsWith('/api/auth/oauth/resultado?error=access_denied'));
});
