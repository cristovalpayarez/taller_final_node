// PATRON STRATEGY: estrategia de autenticacion con Google (OAuth 2.0 Authorization Code).
const EstrategiaOAuthBase = require('./EstrategiaOAuthBase');
const { GooglePerfilAdapter } = require('../adapters/perfilOAuthAdapter');
const { crearError } = require('../utils/helpers');

class EstrategiaGoogle extends EstrategiaOAuthBase {
  constructor({ clientId, clientSecret, callbackUrl = '', httpFetch = fetch }) {
    super({
      nombre: 'google',
      clientId,
      clientSecret,
      callbackUrl,
      urlAutorizacion: 'https://accounts.google.com/o/oauth2/v2/auth',
      scopes: 'openid email profile',
      parametrosExtra: { prompt: 'select_account' },
      adaptador: new GooglePerfilAdapter(),
      httpFetch
    });
  }

  async intercambiarCodigo(code, redirectUri) {
    const datos = await this.solicitarJson('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: this.clientId,
        client_secret: this.clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code'
      })
    });
    if (!datos.access_token) {
      throw crearError('Google no devolvio el token de acceso', 502);
    }
    return datos.access_token;
  }

  async obtenerUsuario(accessToken) {
    return this.solicitarJson('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` }
    });
  }
}

module.exports = EstrategiaGoogle;
