/**
 * Cliente mínimo para la API de chat de Ollama (local, sin claves).
 * Devuelve el texto del modelo y las llamadas a herramientas que propone.
 * Las llamadas propuestas NO se ejecutan aquí: las valida y ejecuta el agente.
 */
export class ErrorLLM extends Error {
  constructor(mensaje, causa) {
    super(mensaje);
    this.name = 'ErrorLLM';
    this.causa = causa;
  }
}

export class ClienteOllama {
  constructor({ host, modelo, timeoutMs, maxTokens = 600 }) {
    this.host = host.replace(/\/$/, '');
    this.modelo = modelo;
    this.timeoutMs = timeoutMs;
    this.maxTokens = maxTokens;
  }

  /** @returns {Promise<{ contenido: string, llamadas: {nombre: string, argumentos: object}[], duracionMs: number }>} */
  async chat({ mensajes, herramientas = [] }) {
    const inicio = Date.now();
    let respuesta;
    try {
      respuesta = await fetch(`${this.host}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: this.modelo,
          stream: false,
          options: { temperature: 0, num_predict: this.maxTokens },
          messages: mensajes,
          tools: herramientas,
        }),
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (error) {
      throw new ErrorLLM(`No se pudo contactar a Ollama en ${this.host}: ${error.message}`, error);
    }
    if (!respuesta.ok) {
      throw new ErrorLLM(`Ollama respondió HTTP ${respuesta.status}: ${(await respuesta.text()).slice(0, 200)}`);
    }
    const cuerpo = await respuesta.json();
    const mensaje = cuerpo.message ?? {};
    return {
      contenido: mensaje.content ?? '',
      llamadas: (mensaje.tool_calls ?? []).map((llamada) => ({
        nombre: llamada.function?.name ?? '',
        argumentos: normalizarArgumentos(llamada.function?.arguments),
      })),
      duracionMs: Date.now() - inicio,
    };
  }
}

/** Algunos modelos devuelven los argumentos como texto JSON en lugar de objeto. */
function normalizarArgumentos(argumentos) {
  if (argumentos && typeof argumentos === 'object') return argumentos;
  if (typeof argumentos === 'string') {
    try { return JSON.parse(argumentos); } catch { return {}; }
  }
  return {};
}
