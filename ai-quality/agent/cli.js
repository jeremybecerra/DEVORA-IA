#!/usr/bin/env node
/**
 * Ejecuta el agente de verificación sobre una pregunta y guarda la traza y el informe.
 *
 *   node cli.js "¿Qué evidencia demuestra que no se duplican pedidos?"
 *   node cli.js --rag ./otro-rag.js "pregunta"      (módulo RAG alternativo)
 *   node cli.js --no-guardar "pregunta"
 */
import path from 'node:path';
import { config } from './src/config.js';
import { ClienteOllama } from './src/llm/ollama.js';
import { crearMcp, crearRag } from './src/herramientas.js';
import { Agente } from './src/agente.js';
import { generarInforme } from './src/informe.js';

const args = process.argv.slice(2);
const opcion = (nombre) => {
  const i = args.indexOf(nombre);
  if (i === -1) return undefined;
  const valor = args[i + 1];
  args.splice(i, 2);
  return valor;
};
const bandera = (nombre) => {
  const i = args.indexOf(nombre);
  if (i === -1) return false;
  args.splice(i, 1);
  return true;
};

const ragModulo = path.resolve(opcion('--rag') ?? config.ragModulo);
const noGuardar = bandera('--no-guardar');
const pregunta = args.join(' ').trim();
if (!pregunta) {
  console.error('Uso: node cli.js [--rag <modulo>] [--no-guardar] "pregunta"');
  process.exit(2);
}

const agente = new Agente({
  llm: new ClienteOllama({ host: config.ollamaHost, modelo: config.ollamaModelo, timeoutMs: config.ollamaTimeoutMs, maxTokens: config.ollamaMaxTokens }),
  buscarRequisitos: crearRag({ modulo: ragModulo }),
  consultarResultadoPrueba: crearMcp(),
  maxPasos: config.maxPasos,
  k: config.fragmentosPorConsulta,
  modelo: `${config.ollamaModelo} (Ollama local)`,
});

const { resultado, traza } = await agente.responder({ pregunta });
const { rutaJson } = traza.rutas(config.evidenciasDir);
const informe = generarInforme({ pregunta, resultado, traza, rutaTraza: noGuardar ? null : path.relative(process.cwd(), rutaJson) });

console.log(informe);
if (!noGuardar) {
  const rutas = await traza.guardar({ directorio: config.evidenciasDir, resultado, informe });
  console.log(`Traza: ${rutas.rutaJson}\nInforme: ${rutas.rutaMd}`);
}
