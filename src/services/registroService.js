// Registro de cuentas. Crea la cuenta (sin verificar) y publica el evento "cuenta.registrada";
// el envio del correo lo hace un observador (ver container.js), no este servicio.
const Cuenta = require('../models/Cuenta');
const { generarHash } = require('../utils/password');
const { passwordValida } = require('../utils/reglas');
const { crearError, registrarError } = require('../utils/helpers');

class RegistroService {
  #cuentas;
  #eventos;

  constructor({ cuentas, eventos }) {
    this.#cuentas = cuentas;
    this.#eventos = eventos;
  }

  async registrar({ correo, password, nombre }) {
    try {
      // El modelo valida y normaliza (correo en minusculas y sin espacios)
      const nueva = new Cuenta(null, correo, nombre);
      if (!passwordValida(password)) {
        throw crearError('La contrasena no cumple las reglas', 400, [
          { campo: 'password', mensaje: 'Minimo 8 caracteres, con mayuscula, minuscula y numero' }
        ]);
      }

      if (await this.#cuentas.buscarPorCorreo(nueva.correo)) {
        throw crearError('Ya existe una cuenta con ese correo', 409);
      }

      // "verificada" nunca se toma del cliente: siempre nace en falso
      const fila = await this.#cuentas.crear(nueva.correo, nueva.nombre, await generarHash(password));
      const cuenta = new Cuenta(fila.id, fila.correo, fila.nombre, false);

      // Observer: los suscritos (envio del correo) reaccionan; su fallo no cancela el registro
      const [resultado] = await this.#eventos.emitir('cuenta.registrada', { cuenta });
      const correoEnviado = resultado?.status === 'fulfilled' && resultado.value?.enviado === true;

      return { cuenta, correoEnviado };
    } catch (error) {
      registrarError('RegistroService.registrar', error);
      throw error;
    }
  }
}

module.exports = RegistroService;
