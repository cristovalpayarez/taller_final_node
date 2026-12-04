// PATRON FACADE. Expone una unica operacion simple (generarReporte) que coordina:
// 1. la consulta HTTPS autenticada hacia srv-gestion
// 2. la validacion y encapsulamiento en PersonaReporte
// 3. la construccion del PDF con pdfkit y su nombre de archivo
const PersonaReporte = require('../models/PersonaReporte');
const { fechaColombiaIso, registrarError } = require('../utils/helpers');

class ReporteFacade {
  #gestionCliente;
  #pdfService;

  constructor({ gestionCliente, pdfService }) {
    this.#gestionCliente = gestionCliente;
    this.#pdfService = pdfService;
  }

  async generarReporte({ token, correoSolicitante, generadoEn = new Date() }) {
    try {
      const filas = await this.#gestionCliente.obtenerPersonasCompletas(token);
      const personas = filas.map(fila => new PersonaReporte(fila));
      const buffer = await this.#pdfService.generarPdfPersonas({
        personas,
        correoSolicitante,
        generadoEn
      });
      const nombreArchivo = `reporte_personas_${fechaColombiaIso(generadoEn)}.pdf`;
      return { buffer, nombreArchivo, total: personas.length };
    } catch (error) {
      registrarError('ReporteFacade.generarReporte', error);
      throw error;
    }
  }
}

module.exports = ReporteFacade;
