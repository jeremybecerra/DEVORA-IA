/**
 * RAG PROVISIONAL, solo para probar la integración del agente mientras se
 * termina el componente RAG del equipo (ai-quality/rag, responsable: Alejandra).
 * No es el RAG que se entrega ni se evalúa.
 *
 * Recuperación léxica simple sobre tres documentos reales del repositorio,
 * fragmentados por párrafos. Cumple el contrato buscar({ pregunta, k }).
 *
 *   node cli.js --rag ./dev/rag-provisional.js "pregunta"
 */
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const DOCUMENTOS = ['backend/API.md', 'backend/README.md', 'README.md'];
const UMBRAL = Number(process.env.RAG_UMBRAL ?? 0.4);
const VACIAS = new Set('el la los las un una unos unas de del al a en y o u que se su sus por para con sin es son lo le les como mas más pero si no ya este esta esto ese esa qué cómo cuál cuando hay ser fue han muy'.split(' '));

const normalizar = (t) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const terminos = (t) => normalizar(t).split(/[^a-z0-9-]+/).filter((p) => p.length > 2 && !VACIAS.has(p));

function version() {
  try { return execSync('git rev-parse --short HEAD', { cwd: RAIZ }).toString().trim(); } catch { return 'desconocida'; }
}

function fragmentar() {
  const v = version();
  const fragmentos = [];
  for (const doc of DOCUMENTOS) {
    let seccion = '';
    let n = 0;
    for (const bloque of readFileSync(path.join(RAIZ, doc), 'utf8').split(/\r?\n\s*\r?\n/)) {
      const texto = bloque.trim();
      if (!texto) continue;
      const titulo = texto.match(/^#{1,4}\s+(.+)/m);
      if (titulo) seccion = titulo[1].replace(/[`*]/g, '').trim();
      if (texto.length < 40) continue;
      fragmentos.push({ id: `${path.basename(doc, '.md')}${doc.startsWith('backend') && doc !== 'backend/API.md' ? '-backend' : ''}#${++n}`, fuente: { documento: doc, seccion, version: v }, texto });
    }
  }
  return fragmentos;
}

const INDICE = fragmentar();

export async function buscar({ pregunta, k = 3 }) {
  const consulta = new Set(terminos(pregunta));
  const puntuados = INDICE.map((f) => {
    const palabras = terminos(f.texto);
    const coincidencias = [...consulta].filter((t) => palabras.some((p) => p.startsWith(t.slice(0, 6))));
    return { ...f, puntaje: consulta.size ? Number((coincidencias.length / consulta.size).toFixed(2)) : 0 };
  });
  const fragmentos = puntuados.filter((f) => f.puntaje >= UMBRAL).sort((a, b) => b.puntaje - a.puntaje).slice(0, k);
  return { pregunta, fragmentos, sin_resultados: fragmentos.length === 0 };
}
