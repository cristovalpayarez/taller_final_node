// Controlador de reportes: delega en la Facade y responde el binario PDF con sus encabezados.
const { reporteFacade } = require('../container');

async function descargarPersonasPdf(req, res, next) {
  try {
    const { buffer, nombreArchivo } = await reporteFacade.generarReporte({
      token: req.tokenBearer,
      correoSolicitante: req.cuenta?.correo || ''
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${nombreArchivo}"`);
    res.setHeader('Content-Length', buffer.length);
    res.status(200).send(buffer);
  } catch (error) {
    next(error);
  }
}

module.exports = { descargarPersonasPdf };
