// Envio de correos con EmailJS desde el BACKEND (paquete @emailjs/nodejs). La app nunca lo
// llama: el codigo de verificacion quedaria expuesto. Las claves vienen de variables de entorno.
// Variables que debe tener la plantilla de EmailJS: {{to_email}} (campo To Email), {{nombre}}, {{codigo}}, {{minutos}}.
const environment = require('../config/environment');
const { crearError } = require('../utils/helpers');

class CorreoService {
  #config;
  #cliente;

  // "cliente" permite inyectar un doble en las pruebas; por defecto se carga @emailjs/nodejs
  constructor(config = environment.emailjs, cliente = null) {
    this.#config = config;
    this.#cliente = cliente;
  }

  async enviarCodigoVerificacion({ correo, nombre, codigo }) {
    const { serviceId, templateId, publicKey, privateKey } = this.#config;
    if (!serviceId || !templateId || !publicKey || !privateKey) {
      throw crearError('El servicio de correo no esta configurado', 502);
    }

    try {
      const cliente = this.#cliente || require('@emailjs/nodejs');
      await cliente.send(
        serviceId,
        templateId,
        { to_email: correo, nombre, codigo, minutos: environment.verificacion.minutosVigencia },
        { publicKey, privateKey }
      );
    } catch (error) {
      // EmailJS responde { status, text }; el detalle queda en el log, no en la respuesta
      throw crearError(`No se pudo enviar el correo (${error.status || ''} ${error.text || error.message})`.trim(), 502);
    }
  }
}

module.exports = CorreoService;
