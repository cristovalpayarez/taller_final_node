// Controlador OAuth 2.0: inicia redireccion, atiende callbacks y canjea el codigo por JWT.
const { oauthService } = require('../container');
const { firmarToken } = require('../utils/token');

function callbackDesdeRequest(req, proveedor) {
  return `${req.protocol}://${req.get('host')}/api/auth/${proveedor}/callback`;
}

function iniciarProveedor(proveedor) {
  return async (req, res, next) => {
    try {
      const url = await oauthService.iniciarFlujo(proveedor, callbackDesdeRequest(req, proveedor));
      res.redirect(302, url);
    } catch (error) {
      next(error);
    }
  };
}

function atenderCallback(proveedor) {
  return async (req, res, next) => {
    try {
      const { redirigirA } = await oauthService.procesarCallback(
        proveedor,
        req.query,
        callbackDesdeRequest(req, proveedor)
      );
      res.redirect(302, redirigirA);
    } catch (error) {
      next(error);
    }
  };
}

// POST /api/auth/oauth/token { codigo }
async function canjearToken(req, res, next) {
  try {
    const cuenta = await oauthService.canjearCodigo(req.body.codigo);
    res.status(200).json({ token: firmarToken(cuenta), cuenta });
  } catch (error) {
    next(error);
  }
}

// GET /api/auth/oauth/resultado (destino por defecto de APP_REDIRECT_URL en la entrega)
function mostrarResultado(req, res) {
  if (req.query.error) {
    return res.status(400).json({
      error: req.query.mensaje ? String(req.query.mensaje) : 'Autenticacion OAuth cancelada o rechazada',
      detalles: [{ campo: 'oauth', mensaje: String(req.query.error) }]
    });
  }

  if (req.query.codigo) {
    return res.status(200).json({
      mensaje: 'Autenticacion OAuth exitosa. Cambie este codigo por su JWT en POST /api/auth/oauth/token',
      codigo: String(req.query.codigo)
    });
  }

  return res.status(400).json({
    error: 'No se recibio un codigo OAuth',
    detalles: []
  });
}

module.exports = { iniciarProveedor, atenderCallback, canjearToken, mostrarResultado };
