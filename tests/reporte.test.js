// Pruebas unitarias de srv-reportes SIN red: simula srv-gestion y valida Facade, modelo, PDF y errores.
const test = require('node:test');
const assert = require('node:assert/strict');

const PersonaReporte = require('../src/models/PersonaReporte');
const GestionClienteService = require('../src/services/gestionClienteService');
const PdfService = require('../src/services/pdfService');
const ReporteFacade = require('../src/services/reporteFacade');

// pdfkit escribe los glifos WinAnsi en hex <...> y separa pares con kerning ([<hex> 20 <hex>] TJ)
function extraerTextoPdf(buffer) {
  const sinKerning = buffer.toString('latin1').replace(/>\s*-?\d+(?:\.\d+)?\s*</g, '');
  return sinKerning.replace(/<([0-9a-fA-F]+)>/g, (_, hex) => Buffer.from(hex, 'hex').toString('latin1'));
}

const PERSONAS_MUESTRA = [
  {
    id: 1,
    nombreCompleto: 'Laura Marcela Gómez Ruiz',
    fechaNacimiento: '1995-03-14',
    edad: 31,
    ciudadDomicilio: 'Medellín',
    telefonos: [{ numeroTelefono: '+573001234567', tipoTelefono: 'Celular', activo: 1 }],
    perfilesSociales: [
      { urlPerfil: 'https://instagram.com/laura.gomez', redSocial: { nombre: 'Instagram' } }
    ]
  },
  {
    id: 4,
    nombreCompleto: 'Julián Restrepo',
    fechaNacimiento: '1992-01-30',
    edad: 34,
    ciudadDomicilio: 'Bello',
    telefonos: [],
    perfilesSociales: []
  }
];

test('PersonaReporte encapsula y valida sus campos', () => {
  const persona = new PersonaReporte(PERSONAS_MUESTRA[0]);
  assert.equal(persona.nombreCompleto, 'Laura Marcela Gómez Ruiz');
  assert.equal(persona.telefonos[0].activo, true);
  assert.equal(persona.perfilesSociales[0].red, 'Instagram');
  assert.throws(() => new PersonaReporte({ id: -1, nombreCompleto: 'Ana' }), e => e.statusCode === 502);
});

test('ReporteFacade genera PDF valido con nombre correcto, datos, Sin registros y paginacion', async () => {
  const clienteSimulado = {
    async obtenerPersonasCompletas(token) {
      assert.equal(token, 'jwt-demo');
      return PERSONAS_MUESTRA;
    }
  };
  const facade = new ReporteFacade({
    gestionCliente: clienteSimulado,
    pdfService: new PdfService({ compress: false })
  });

  const fecha = new Date('2026-12-03T15:30:00-05:00');
  const resultado = await facade.generarReporte({
    token: 'jwt-demo',
    correoSolicitante: 'cristobalpayares910@gmail.com',
    generadoEn: fecha
  });

  assert.equal(resultado.nombreArchivo, 'reporte_personas_2026-12-03.pdf');
  assert.equal(resultado.total, 2);
  assert.ok(Buffer.isBuffer(resultado.buffer));
  assert.equal(resultado.buffer.subarray(0, 5).toString('ascii'), '%PDF-');

  const contenidoPdf = extraerTextoPdf(resultado.buffer);
  assert.ok(contenidoPdf.includes('Reporte de Personal'));
  assert.ok(contenidoPdf.includes('cristobalpayares910@gmail.com'));
  assert.ok(contenidoPdf.includes('Total de personas: 2'));
  assert.ok(contenidoPdf.includes('Laura Marcela Gómez Ruiz'));
  assert.ok(contenidoPdf.includes('Julián Restrepo'));
  assert.ok(contenidoPdf.includes('Instagram: https://instagram.com/laura.gomez'));
  assert.ok(contenidoPdf.includes('Sin registros'));
  assert.ok(contenidoPdf.includes('Página 1 de 1'));
});

test('ReporteFacade maneja lista vacia mostrando Sin registros', async () => {
  const facade = new ReporteFacade({
    gestionCliente: { async obtenerPersonasCompletas() { return []; } },
    pdfService: new PdfService({ compress: false })
  });

  const resultado = await facade.generarReporte({
    token: 'jwt-demo',
    correoSolicitante: 'admin@sena.edu.co'
  });

  assert.equal(resultado.total, 0);
  const contenidoPdf = extraerTextoPdf(resultado.buffer);
  assert.ok(contenidoPdf.includes('Total de personas: 0'));
  assert.ok(contenidoPdf.includes('Sin registros'));
});

test('GestionClienteService reenvia Authorization Bearer y devuelve 503/502 si gestion falla', async () => {
  let headerEnviado = null;
  const okCliente = new GestionClienteService({
    baseUrl: 'https://gestion.ejemplo',
    httpFetch: async (url, opciones) => {
      assert.equal(url, 'https://gestion.ejemplo/api/usuarios/completo');
      headerEnviado = opciones.headers.Authorization;
      return { ok: true, status: 200, async json() { return []; } };
    }
  });
  await okCliente.obtenerPersonasCompletas('mi-token');
  assert.equal(headerEnviado, 'Bearer mi-token');

  const caidoCliente = new GestionClienteService({
    baseUrl: 'https://gestion.ejemplo',
    httpFetch: async () => { throw new Error('connect ECONNREFUSED'); }
  });
  await assert.rejects(caidoCliente.obtenerPersonasCompletas('mi-token'), e => e.statusCode === 503);

  const errorUpstream = new GestionClienteService({
    baseUrl: 'https://gestion.ejemplo',
    httpFetch: async () => ({ ok: false, status: 500 })
  });
  await assert.rejects(errorUpstream.obtenerPersonasCompletas('mi-token'), e => e.statusCode === 502);
});
