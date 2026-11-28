import { pathToFileURL } from 'node:url';

/**
 * Adaptadores de las dos herramientas que el agente puede usar.
 * Ambas son de solo lectura y nunca lanzan excepciones hacia el agente:
 * convierten cualquier falla en un resultado con estado explícito.
 */

/** RAG de Alejandra: espera un módulo que exporte buscar({ pregunta, k }). */
export function crearRag({ modulo, buscar } = {}) {
  return async function buscarRequisitos({ consulta, k }) {
    try {
      const fn = buscar ?? (await import(pathToFileURL(modulo).href)).buscar;
      if (typeof fn !== 'function') throw new Error(`el módulo ${modulo} no exporta buscar()`);
      const resultado = await fn({ pregunta: consulta, k });
      const fragmentos = Array.isArray(resultado?.fragmentos) ? resultado.fragmentos.map(normalizarFragmento) : [];
      return { estado: fragmentos.length ? 'OK' : 'SIN_RESULTADOS', fragmentos };
    } catch (error) {
      return { estado: 'ERROR', mensaje: `RAG no disponible: ${error.message}`, fragmentos: [] };
    }
  };
}

function normalizarFragmento(f, i) {
  const fuente = f.fuente ?? {};
  return {
    id: String(f.id ?? `FRAG-${i + 1}`),
    documento: fuente.documento ?? f.documento ?? 'desconocido',
    seccion: fuente.seccion ?? f.seccion ?? '',
    version: fuente.version ?? f.version ?? '',
    texto: String(f.texto ?? ''),
    puntaje: typeof f.puntaje === 'number' ? f.puntaje : null,
  };
}

/** MCP de Jeremy: consultarResultadoPrueba(id) desde ai-quality/mcp/client.js. */
export function crearMcp({ consultar } = {}) {
  return async function consultarResultadoPrueba({ id }) {
    try {
      const fn = consultar ?? (await import('../../mcp/client.js')).consultarResultadoPrueba;
      const resultado = await fn(id);
      if (!resultado || typeof resultado.estado !== 'string') {
        return { estado: 'ERROR', id, mensaje: 'La herramienta devolvió una respuesta sin estado.' };
      }
      return resultado;
    } catch (error) {
      return { estado: 'ERROR', id, mensaje: `Falla al invocar la herramienta MCP: ${error.message}` };
    }
  };
}
