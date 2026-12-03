// Middleware "fabrica": aplica una funcion validadora sobre req.body y responde 400 con el campo que falla.
function validarCon(funcionValidadora) {
  return (req, res, next) => {
    const errores = funcionValidadora(req.body || {});
    if (errores.length > 0) {
      return res.status(400).json({ error: 'Datos invalidos', detalles: errores });
    }
    next();
  };
}

module.exports = { validarCon };
