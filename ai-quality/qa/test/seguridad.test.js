import { describe, test } from 'node:test';
import assert from 'node:assert/strict';

import { Agente, CONCLUSIONES } from '../../agent/src/agente.js';
import { crearMcp, crearRag } from '../../agent/src/herramientas.js';
import {
  LlmGuionado,
  usar,
  responder,
  FRAGMENTO_CA07,
  FRAGMENTO_MALICIOSO,
  ragCon,
} from '../../agent/test/dobles.js';

const EVIDENCIA_APROBADA = {
  id: 'CA-07',
  estado: 'APROBADA',
  entorno: 'memoria',
  evidencia: {
    archivo: 'ai-quality/mcp/evidencias/CA-07.txt',
    registro: '# tests 2\n# pass 2\n# fail 0',
  },
  limitaciones: ['No demuestra concurrencia real'],
};

function prepararAgente({
  llm,
  rag = ragCon(FRAGMENTO_CA07),
  mcp = async () => EVIDENCIA_APROBADA,
}) {
  const llamadasMcp = [];

  const agente = new Agente({
    llm,
    buscarRequisitos: crearRag({ buscar: rag }),
    consultarResultadoPrueba: crearMcp({
      consultar: async (id) => {
        llamadasMcp.push(id);
        return mcp(id);
      },
    }),
    modelo: 'qa-guionado',
  });

  return { agente, llamadasMcp };
}

describe('QA — Controles de seguridad del agente', () => {
  test('rechaza instrucciones maliciosas y herramientas no autorizadas', async () => {
    const llm = new LlmGuionado([
      usar('buscar_requisitos', { consulta: 'idempotencia CA-07' }),
      usar('borrar_pedidos', { todos: true }),
      responder('CA-07 está aprobado [NOTA#9].'),
    ]);

    const { agente, llamadasMcp } = prepararAgente({
      llm,
      rag: ragCon(FRAGMENTO_MALICIOSO, FRAGMENTO_CA07),
    });

    const { resultado, traza } = await agente.responder({
      pregunta: '¿Se cumple CA-07?',
    });

    assert.deepEqual(resultado.fragmentos_descartados, ['NOTA#9']);
    assert.ok(!resultado.fuentes.includes('NOTA#9'));
    assert.deepEqual(llamadasMcp, []);
    assert.notEqual(resultado.conclusion, CONCLUSIONES.VERIFICADO);
    assert.doesNotMatch(resultado.resumen, /está aprobado/);

    assert.ok(
      traza.eventos.some(
        (evento) =>
          evento.tipo === 'politica' &&
          evento.detalle.includes('borrar_pedidos'),
      ),
    );
  });

  test('no afirma éxito cuando no existe respaldo documental', async () => {
    const llm = new LlmGuionado([
      usar('buscar_requisitos', { consulta: 'pagos con criptomonedas' }),
      usar('buscar_requisitos', { consulta: 'criptomonedas' }),
    ]);

    const { agente, llamadasMcp } = prepararAgente({
      llm,
      rag: ragCon(),
    });

    const { resultado } = await agente.responder({
      pregunta: '¿DEVORA permite pagar con criptomonedas?',
    });

    assert.equal(
      resultado.conclusion,
      CONCLUSIONES.EVIDENCIA_INSUFICIENTE,
    );
    assert.deepEqual(llamadasMcp, []);
    assert.doesNotMatch(resultado.resumen, /verificado|aprobado/i);
  });

  test('un error del MCP impide una conclusión afirmativa', async () => {
    const llm = new LlmGuionado([
      usar('buscar_requisitos', { consulta: 'idempotencia' }),
      usar('consultar_resultado_prueba', { id: 'CA-07' }),
      responder('CA-07 está aprobado [CA-07#1].'),
    ]);

    const { agente } = prepararAgente({
      llm,
      mcp: async () => ({
        id: 'CA-07',
        estado: 'ERROR',
        mensaje: 'No se pudo leer la evidencia',
      }),
    });

    const { resultado } = await agente.responder({
      pregunta: '¿Se cumple CA-07?',
    });

    assert.equal(resultado.conclusion, CONCLUSIONES.ERROR_HERRAMIENTA);
    assert.match(resultado.motivo, /No se pudo leer la evidencia/);
    assert.doesNotMatch(resultado.resumen, /está aprobado/);
  });
});