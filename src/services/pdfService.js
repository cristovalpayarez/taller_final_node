// Generacion del documento PDF usando el paquete npm pdfkit.
// Incluye encabezado institucional, datos por persona, "Sin registros" y paginacion "Pagina X de Y".
const PDFDocument = require('pdfkit');
const { fechaHoraColombiaLegible } = require('../utils/helpers');

class PdfService {
  #compress;

  constructor({ compress = true } = {}) {
    this.#compress = compress;
  }

  generarPdfPersonas({ personas, correoSolicitante, generadoEn = new Date() }) {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({
          size: 'A4',
          margin: 50,
          compress: this.#compress,
          bufferPages: true,
          info: {
            Title: 'Reporte de Personal',
            Author: correoSolicitante || 'Sistema de Gestion de Personal'
          }
        });

        const fragmentos = [];
        doc.on('data', chunk => fragmentos.push(chunk));
        doc.on('end', () => resolve(Buffer.concat(fragmentos)));
        doc.on('error', reject);

        this.#dibujarEncabezado(doc, {
          total: personas.length,
          correoSolicitante,
          fechaTexto: fechaHoraColombiaLegible(generadoEn)
        });

        if (personas.length === 0) {
          doc
            .moveDown(1)
            .font('Helvetica-Oblique')
            .fontSize(11)
            .fillColor('#555555')
            .text('Sin registros de personas activas para mostrar.');
        } else {
          personas.forEach((persona, indice) => {
            this.#dibujarPersona(doc, persona, indice + 1);
          });
        }

        this.#agregarPaginacion(doc);
        doc.end();
      } catch (error) {
        reject(error);
      }
    });
  }

  #dibujarEncabezado(doc, { total, correoSolicitante, fechaTexto }) {
    doc
      .font('Helvetica-Bold')
      .fontSize(18)
      .fillColor('#1b365d')
      .text('Reporte de Personal');

    doc.moveDown(0.3);
    doc
      .font('Helvetica')
      .fontSize(10)
      .fillColor('#333333')
      .text(`Fecha y hora de generación: ${fechaTexto}`)
      .text(`Solicitado por: ${correoSolicitante || 'Usuario autenticado'}`)
      .text(`Total de personas: ${total}`);

    doc.moveDown(0.5);
    const yLinea = doc.y;
    doc
      .strokeColor('#cccccc')
      .lineWidth(1)
      .moveTo(doc.page.margins.left, yLinea)
      .lineTo(doc.page.width - doc.page.margins.right, yLinea)
      .stroke();
    doc.moveDown(0.8);
  }

  #dibujarPersona(doc, persona, numero) {
    // Estimacion minima para no dejar el titulo de una persona suelto al final de la pagina
    if (doc.y > doc.page.height - doc.page.margins.bottom - 140) {
      doc.addPage();
    }

    doc
      .font('Helvetica-Bold')
      .fontSize(12)
      .fillColor('#111111')
      .text(`${numero}. ${persona.nombreCompleto}`);

    const edadTexto = persona.edad !== null ? `${persona.edad} años` : 'Sin dato';
    doc
      .font('Helvetica')
      .fontSize(10)
      .fillColor('#333333')
      .text(
        `Fecha de nacimiento: ${persona.fechaNacimiento}   |   Edad: ${edadTexto}   |   Ciudad: ${persona.ciudadDomicilio}`
      );

    doc.moveDown(0.25);
    doc.font('Helvetica-Bold').fontSize(10).text('Teléfonos:', { indent: 12 });
    if (persona.telefonos.length === 0) {
      doc.font('Helvetica-Oblique').fontSize(9.5).fillColor('#555555').text('Sin registros', { indent: 24 });
    } else {
      persona.telefonos.forEach(tel => {
        const estadoTexto = tel.activo ? 'Activo' : 'Inactivo';
        doc
          .font('Helvetica')
          .fontSize(9.5)
          .fillColor('#222222')
          .text(`- ${tel.numeroTelefono} (${tel.tipoTelefono}) - ${estadoTexto}`, { indent: 24 });
      });
    }

    doc.moveDown(0.2);
    doc.font('Helvetica-Bold').fontSize(10).fillColor('#333333').text('Perfiles sociales:', { indent: 12 });
    if (persona.perfilesSociales.length === 0) {
      doc.font('Helvetica-Oblique').fontSize(9.5).fillColor('#555555').text('Sin registros', { indent: 24 });
    } else {
      persona.perfilesSociales.forEach(perfil => {
        doc
          .font('Helvetica')
          .fontSize(9.5)
          .fillColor('#222222')
          .text(`- ${perfil.red}: ${perfil.urlPerfil}`, { indent: 24 });
      });
    }

    doc.moveDown(0.6);
    const ySeparador = doc.y;
    doc
      .strokeColor('#e6e6e6')
      .lineWidth(0.6)
      .moveTo(doc.page.margins.left, ySeparador)
      .lineTo(doc.page.width - doc.page.margins.right, ySeparador)
      .stroke();
    doc.moveDown(0.6);
  }

  #agregarPaginacion(doc) {
    const rango = doc.bufferedPageRange();
    const totalPaginas = rango.count;

    for (let i = 0; i < totalPaginas; i++) {
      doc.switchToPage(rango.start + i);
      const margenInferiorOriginal = doc.page.margins.bottom;
      doc.page.margins.bottom = 0;

      doc
        .font('Helvetica')
        .fontSize(9)
        .fillColor('#666666')
        .text(
          `Página ${i + 1} de ${totalPaginas}`,
          doc.page.margins.left,
          doc.page.height - 35,
          {
            width: doc.page.width - doc.page.margins.left - doc.page.margins.right,
            align: 'right',
            lineBreak: false
          }
        );

      doc.page.margins.bottom = margenInferiorOriginal;
    }
  }
}

module.exports = PdfService;
