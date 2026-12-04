// Punto unico donde se conectan el cliente de gestion, el generador PDF y la Facade.
const GestionClienteService = require('./services/gestionClienteService');
const PdfService = require('./services/pdfService');
const ReporteFacade = require('./services/reporteFacade');

const gestionCliente = new GestionClienteService();
const pdfService = new PdfService();
const reporteFacade = new ReporteFacade({ gestionCliente, pdfService });

module.exports = { gestionCliente, pdfService, reporteFacade };
