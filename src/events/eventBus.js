// PATRON OBSERVER. Un "bus" de eventos propio: quien ocurre algo (el registro) publica un
// evento y los observadores suscritos reaccionan, sin que el publicador los conozca.
// emitir() espera a todos y devuelve el resultado de cada uno (allSettled), de modo que el
// fallo de un observador (por ejemplo, el correo) no tumba al publicador.
class EventBus {
  #observadores = new Map();

  suscribir(evento, observador) {
    if (!this.#observadores.has(evento)) this.#observadores.set(evento, []);
    this.#observadores.get(evento).push(observador);
  }

  async emitir(evento, datos) {
    const lista = this.#observadores.get(evento) || [];
    return Promise.allSettled(lista.map(observador => observador(datos)));
  }
}

module.exports = EventBus;
