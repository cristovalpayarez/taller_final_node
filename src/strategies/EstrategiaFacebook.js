// PATRON STRATEGY: estrategia de autenticacion con Facebook (OAuth 2.0 Authorization Code).
const EstrategiaOAuthBase = require('./EstrategiaOAuthBase');
const { FacebookPerfilAdapter } = require('../adapters/perfilOAuthAdapter');
const { crearError } = require('../utils/helpers');

class EstrategiaFacebook extends EstrategiaOAuthBase {
  constructor({ appId, appSecret, callbackUrl = '', httpFetch = fetch }) {
    super({
      nombre: 'facebook',
      clientId: appId,
      clientSecret: appSecret,
      callbackUrl,
      urlAutorizacion: 'https://www.facebook.com/v21.0/dialog/oauth',
      scopes: 'public_profile,email',
      adaptador: new FacebookPerfilAdapter(),
      httpFetch
    });
  }

  async intercambiarCodigo(code, redirectUri) {
    const params = new URLSearchParams({
      client_id: this.clientId,
      client_secret: this.clientSecret,
      redirect_uri: redirectUri,
      code
    });
    const datos = await this.solicitarJson(`https://graph.facebook.com/v21.0/oauth/access_token?${params.toString()}`);
    if (!datos.access_token) {
      throw crearError('Facebook no devolvio el token de acceso', 502);
    }
    return datos.access_token;
  }

  async obtenerUsuario(accessToken) {
    const params = new URLSearchParams({
      fields: 'id,name,email',
      access_token: accessToken
    });
    return this.solicitarJson(`https://graph.facebook.com/v21.0/me?${params.toString()}`);
  }
}

module.exports = EstrategiaFacebook;
