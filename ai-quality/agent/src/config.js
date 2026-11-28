import { fileURLToPath } from 'node:url';
import path from 'node:path';

const AQUI = path.dirname(fileURLToPath(import.meta.url));

/** Lee un entero positivo de una variable de entorno o usa el valor por defecto. */
function entero(nombre, porDefecto) {
  const valor = Number.parseInt(process.env[nombre] ?? '', 10);
  return Number.isInteger(valor) && valor > 0 ? valor : porDefecto;
}

/** Configuración del agente. Todo se puede cambiar por variables de entorno; no hay secretos. */
export const config = Object.freeze({
  ollamaHost: process.env.OLLAMA_HOST || 'http://127.0.0.1:11434',
  ollamaModelo: process.env.OLLAMA_MODEL || 'qwen2.5:3b',
  ollamaTimeoutMs: entero('OLLAMA_TIMEOUT_MS', 180_000),
  ollamaMaxTokens: entero('OLLAMA_MAX_TOKENS', 600),
  maxPasos: entero('AGENTE_MAX_PASOS', 6),
  fragmentosPorConsulta: entero('AGENTE_K', 3),
  ragModulo: process.env.RAG_MODULO || path.resolve(AQUI, 'rag-python.js'),
  evidenciasDir: process.env.EVIDENCIAS_DIR || path.resolve(AQUI, '../../evidencias/agente'),
});
