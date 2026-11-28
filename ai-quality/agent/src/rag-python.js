import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Adaptador del RAG del equipo (Python, ai-quality/rag, Alejandra) al contrato
 * que usa el agente: buscar({ pregunta, k }) → { fragmentos, sin_resultados }.
 * No modifica el RAG: ejecuta rag_puente.py y traduce sus campos.
 */

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const PUENTE = path.join(AQUI, 'rag_puente.py');
const VENV = path.resolve(AQUI, '../../.venv');
const TIEMPO_MAX_MS = Number(process.env.RAG_TIMEOUT_MS) || 60_000;

/** Python a usar: RAG_PYTHON, luego el entorno ai-quality/.venv del README del RAG, luego "python". */
export function rutaPython() {
  if (process.env.RAG_PYTHON) return process.env.RAG_PYTHON;
  for (const candidato of [path.join(VENV, 'Scripts', 'python.exe'), path.join(VENV, 'bin', 'python')]) {
    if (existsSync(candidato)) return candidato;
  }
  return 'python';
}

/** Convierte un fragmento del RAG de Python al formato del agente. */
export function traducirFragmento(f) {
  const lineas = f.linea_inicio != null ? ` (líneas ${f.linea_inicio}-${f.linea_fin})` : '';
  return {
    id: f.id,
    fuente: { documento: f.fuente, seccion: `${f.seccion ?? ''}${lineas}`, version: f.version },
    texto: f.contenido,
    puntaje: f.puntuacion_final,
  };
}

/** Convierte la respuesta completa; un estado desconocido se trata como error. */
export function traducirResultado(r) {
  if (!r || !['ok', 'sin_evidencia'].includes(r.estado)) {
    throw new Error(`respuesta del RAG con estado inesperado: ${JSON.stringify(r?.estado)}`);
  }
  const fragmentos = (r.fragmentos ?? []).map(traducirFragmento);
  return { pregunta: r.consulta, fragmentos, sin_resultados: r.estado === 'sin_evidencia' || fragmentos.length === 0 };
}

function ejecutarPuente(entrada) {
  return new Promise((resolve, reject) => {
    const proceso = spawn(rutaPython(), [PUENTE], {
      env: { ...process.env, PYTHONIOENCODING: 'utf-8', PYTHONUTF8: '1' },
      windowsHide: true,
    });
    let salida = '';
    let errores = '';
    const reloj = setTimeout(() => { proceso.kill(); reject(new Error(`el RAG superó ${TIEMPO_MAX_MS} ms`)); }, TIEMPO_MAX_MS);
    proceso.stdout.setEncoding('utf8').on('data', (d) => { salida += d; });
    proceso.stderr.setEncoding('utf8').on('data', (d) => { errores += d; });
    proceso.on('error', (e) => { clearTimeout(reloj); reject(new Error(`no se pudo iniciar Python: ${e.message}`)); });
    proceso.on('close', (codigo) => {
      clearTimeout(reloj);
      if (codigo !== 0) return reject(new Error(`el RAG terminó con código ${codigo}: ${errores.trim().split('\n').pop()}`));
      try { resolve(JSON.parse(salida)); } catch { reject(new Error('el RAG devolvió una salida que no es JSON')); }
    });
    proceso.stdin.end(JSON.stringify(entrada));
  });
}

export async function buscar({ pregunta, k = 3 }) {
  return traducirResultado(await ejecutarPuente({ pregunta, k }));
}
