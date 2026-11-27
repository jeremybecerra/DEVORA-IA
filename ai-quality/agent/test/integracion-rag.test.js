import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { buscar, traducirResultado } from '../src/rag-python.js';
import { crearRag } from '../src/herramientas.js';

describe('Adaptador del RAG en Python', () => {
  test('traduce los campos del RAG al contrato del agente', () => {
    const r = traducirResultado({
      estado: 'ok', consulta: 'q', cantidad: 1,
      fragmentos: [{ id: 'DOC-03-F009', fuente: 'backend/README.md', version: '6fb0a32', seccion: 'Reglas de negocio', linea_inicio: 105, linea_fin: 115, contenido: 'texto CA-07', puntuacion_final: 0.28 }],
    });
    assert.equal(r.sin_resultados, false);
    assert.deepEqual(r.fragmentos[0], {
      id: 'DOC-03-F009',
      fuente: { documento: 'backend/README.md', seccion: 'Reglas de negocio (líneas 105-115)', version: '6fb0a32' },
      texto: 'texto CA-07', puntaje: 0.28,
    });
  });

  test('sin_evidencia se traduce como sin resultados', () => {
    assert.equal(traducirResultado({ estado: 'sin_evidencia', fragmentos: [] }).sin_resultados, true);
  });

  test('un estado desconocido es un error, no una respuesta vacía', () => {
    assert.throws(() => traducirResultado({ estado: 'raro' }), /estado inesperado/);
  });
});

describe('Integración con el RAG real (ai-quality/rag)', () => {
  test('la pregunta de CA-07 recupera un fragmento que cita CA-07', async () => {
    const r = await buscar({ pregunta: '¿Qué evidencia demuestra que no se duplican pedidos cuando el comensal reenvía la misma Idempotency-Key?', k: 3 });
    assert.equal(r.sin_resultados, false);
    assert.ok(r.fragmentos.some((f) => f.texto.includes('CA-07')));
    assert.ok(r.fragmentos.every((f) => f.fuente.documento && f.fuente.version));
  });

  test('una pregunta fuera del dominio no devuelve fragmentos', async () => {
    const r = await buscar({ pregunta: '¿Cómo se pagan pedidos con criptomonedas?', k: 3 });
    assert.equal(r.sin_resultados, true);
  });

  test('si Python no está disponible, la herramienta devuelve ERROR sin lanzar', async () => {
    const anterior = process.env.RAG_PYTHON;
    process.env.RAG_PYTHON = 'python-inexistente-xyz';
    try {
      const rag = crearRag({ buscar });
      const r = await rag({ consulta: 'CA-07', k: 3 });
      assert.equal(r.estado, 'ERROR');
      assert.match(r.mensaje, /Python/);
    } finally {
      if (anterior === undefined) delete process.env.RAG_PYTHON; else process.env.RAG_PYTHON = anterior;
    }
  });
});
