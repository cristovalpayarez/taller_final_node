// Validacion de los datos que entran por el body. Devuelve [{ campo, mensaje }]; vacio = valido.
const { normalizarCorreo, passwordValida, nombreValido, LARGO_MAXIMO_NOMBRE } = require('./reglas');

function errorCampo(campo, mensaje) {
  return { campo, mensaje };
}

function validarRegistro(d) {
  const errores = [];
  if (normalizarCorreo(d.correo) === null) errores.push(errorCampo('correo', 'Debe ser un correo electronico valido'));
  if (!passwordValida(d.password)) {
    errores.push(errorCampo('password', 'Minimo 8 caracteres, con mayuscula, minuscula y numero'));
  }
  if (!nombreValido(d.nombre)) {
    errores.push(errorCampo('nombre', `Obligatorio, maximo ${LARGO_MAXIMO_NOMBRE} caracteres`));
  }
  return errores;
}

function validarLogin(d) {
  const errores = [];
  if (normalizarCorreo(d.correo) === null) errores.push(errorCampo('correo', 'Debe ser un correo electronico valido'));
  // La contrasenia no se recorta ni se le exigen reglas: solo que venga
  if (typeof d.password !== 'string' || d.password.length === 0) errores.push(errorCampo('password', 'Obligatoria'));
  return errores;
}

function validarCorreo(d) {
  return normalizarCorreo(d.correo) === null ? [errorCampo('correo', 'Debe ser un correo electronico valido')] : [];
}

function validarVerificacion(d) {
  const errores = validarCorreo(d);
  if (typeof d.codigo !== 'string' || !/^\d{6}$/.test(d.codigo.trim())) {
    errores.push(errorCampo('codigo', 'Debe ser un codigo de 6 digitos'));
  }
  return errores;
}

function validarCodigoOAuth(d) {
  if (typeof d.codigo !== 'string' || d.codigo.trim().length < 16) {
    return [errorCampo('codigo', 'Debe enviar el codigo OAuth valido')];
  }
  return [];
}

module.exports = { validarRegistro, validarLogin, validarCorreo, validarVerificacion, validarCodigoOAuth };
