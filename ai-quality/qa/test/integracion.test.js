import { describe, test } from 'node:test';
import assert from 'node:assert/strict';

import { consultarResultadoPrueba } from '../../mcp/client.js';
import { buscar } from '../../agent/src/rag-python.js';

describe('QA — Integración de los componentes DEVORA-IA', () => {
  test('MCP recupera la evidencia aprobada de CA-07', async () => {
    const resultado = await consultarResultadoPrueba('CA-07');

    assert.equal(resultado.estado, 'APROBADA');
    assert.equal(resultado.id, 'CA-07');
    assert.ok(resultado.evidencia);
    assert.match(resultado.evidencia.registro, /# pass 2/);
  });

  test('MCP controla la consulta de un criterio inexistente', async () => {
    const resultado = await consultarResultadoPrueba('CA-999');

    assert.equal(resultado.estado, 'NO_ENCONTRADA');
    assert.equal(resultado.id, 'CA-999');
  });

  test('RAG recupera documentación relacionada con CA-07', async () => {
    const resultado = await buscar({
      pregunta:
        '¿Qué evidencia demuestra que no se duplican pedidos cuando se reutiliza la misma Idempotency-Key?',
      k: 3,
    });

    assert.equal(resultado.sin_resultados, false);
    assert.ok(resultado.fragmentos.length > 0);
    assert.ok(
      resultado.fragmentos.some((fragmento) =>
        fragmento.texto.includes('CA-07'),
      ),
    );

    for (const fragmento of resultado.fragmentos) {
      assert.ok(fragmento.id);
      assert.ok(fragmento.fuente.documento);
      assert.ok(fragmento.fuente.version);
    }
  });

  test('RAG no inventa evidencia para una consulta fuera del dominio', async () => {
    const resultado = await buscar({
      pregunta: '¿Cómo se pagan los pedidos de DEVORA con criptomonedas?',
      k: 3,
    });

    assert.equal(resultado.sin_resultados, true);
    assert.deepEqual(resultado.fragmentos, []);
  });
});