// PATRON ADAPTER. Convierte las respuestas heterogeneas de Google y Facebook
// a un formato uniforme de perfil para OAuthService:
// { proveedor, proveedorUid, correo, nombre, correoVerificado }.
const { normalizarCorreo, LARGO_MAXIMO_NOMBRE } = require('../utils/reglas');
const { crearError } = require('../utils/helpers');

function normalizarNombre(bruto, respaldo) {
  const limpio = typeof bruto === 'string' ? bruto.trim() : '';
  const base = limpio || respaldo;
  return base.slice(0, LARGO_MAXIMO_NOMBRE);
}

class GooglePerfilAdapter {
  adaptar(datos) {
    if (!datos || !datos.sub) {
      throw crearError('Google no devolvio un identificador de usuario valido', 502);
    }
    const correo = normalizarCorreo(datos.email);
    const respaldo = correo ? correo.split('@')[0] : 'Usuario Google';
    return {
      proveedor: 'google',
      proveedorUid: String(datos.sub),
      correo,
      nombre: normalizarNombre(datos.name || datos.given_name, respaldo),
      correoVerificado: datos.email_verified !== false
    };
  }
}

class FacebookPerfilAdapter {
  adaptar(datos) {
    if (!datos || !datos.id) {
      throw crearError('Facebook no devolvio un identificador de usuario valido', 502);
    }
    const correo = normalizarCorreo(datos.email);
    const respaldo = correo ? correo.split('@')[0] : 'Usuario Facebook';
    return {
      proveedor: 'facebook',
      proveedorUid: String(datos.id),
      correo,
      nombre: normalizarNombre(datos.name, respaldo),
      // Facebook puede omitir el correo si el usuario no lo autoriza o solo usa telefono
      correoVerificado: Boolean(correo)
    };
  }
}

module.exports = { GooglePerfilAdapter, FacebookPerfilAdapter };
