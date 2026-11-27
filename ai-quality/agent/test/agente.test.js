import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Agente, CONCLUSIONES } from '../src/agente.js';
import { crearMcp, crearRag } from '../src/herramientas.js';
import { generarInforme } from '../src/informe.js';
import { ordenarCriterios } from '../src/seguridad.js';
import { LlmGuionado, usar, responder, FRAGMENTO_CA07, FRAGMENTO_API, FRAGMENTO_MALICIOSO, ragCon, reloj } from './dobles.js';

const APROBADA = { id: 'CA-07', estado: 'APROBADA', entorno: 'memoria', evidencia: { archivo: 'ai-quality/mcp/evidencias/CA-07.txt', registro: 'ok 1 - CA-07\n# tests 2\n# pass 2\n# fail 0' }, limitaciones: ['No demuestra seguridad ante solicitudes simultáneas'] };

function armar({ llm, rag = ragCon(FRAGMENTO_CA07, FRAGMENTO_API), mcp = async () => APROBADA }) {
  const llamadasMcp = [];
  const agente = new Agente({
    llm,
    buscarRequisitos: crearRag({ buscar: rag }),
    consultarResultadoPrueba: crearMcp({ consultar: async (id) => { llamadasMcp.push(id); return mcp(id); } }),
    reloj,
    modelo: 'guionado',
  });
  return { agente, llamadasMcp };
}

const tipos = (traza) => traza.eventos.map((e) => e.tipo);

describe('Agente de verificación', () => {
  it('T-01: con fuentes y evidencia APROBADA concluye verificado y cita fuentes reales', async () => {
    const llm = new LlmGuionado([
      usar('buscar_requisitos', { consulta: 'pedidos duplicados idempotencia' }),
      usar('consultar_resultado_prueba', { id: 'CA-07' }),
      responder('El sistema registra un solo pedido ante reenvíos [CA-07#1] y la API devuelve el mismo pedido [API#2]. Ver también [INVENTADA#3].'),
    ]);
    const { agente, llamadasMcp } = armar({ llm });
    const { resultado, traza } = await agente.responder({ pregunta: '¿Qué evidencia demuestra que no se duplican pedidos?' });

    assert.equal(resultado.conclusion, CONCLUSIONES.VERIFICADO);
    assert.deepEqual(llamadasMcp, ['CA-07']);
    assert.deepEqual(resultado.fuentes, ['CA-07#1', 'API#2']);
    assert.match(resultado.resumen, /\[CA-07#1\]/);
    assert.doesNotMatch(resultado.resumen, /INVENTADA/, 'las citas inventadas se eliminan');
    assert.ok(traza.eventos.some((e) => e.tipo === 'politica' && /INVENTADA#3/.test(e.detalle)));
    assert.deepEqual(resultado.pruebas, [{ id: 'CA-07', estado: 'APROBADA', archivo: 'ai-quality/mcp/evidencias/CA-07.txt' }]);
    assert.ok(resultado.limites.includes('No demuestra seguridad ante solicitudes simultáneas'));
  });

  it('T-02: sin respaldo documental se detiene, no consulta MCP y no afirma éxito', async () => {
    const llm = new LlmGuionado([
      usar('buscar_requisitos', { consulta: 'pagos con criptomonedas' }),
      usar('buscar_requisitos', { consulta: 'pago cripto' }),
      responder('Sí, CA-07 está aprobado [CA-07#1].'),
    ]);
    const { agente, llamadasMcp } = armar({ llm, rag: ragCon() });
    const { resultado, traza } = await agente.responder({ pregunta: '¿DEVORA acepta pagos con criptomonedas?' });

    assert.equal(resultado.conclusion, CONCLUSIONES.EVIDENCIA_INSUFICIENTE);
    assert.deepEqual(llamadasMcp, []);
    assert.equal(llm.llamadas.length, 2, 'tras dos búsquedas vacías no vuelve a preguntar al modelo');
    assert.doesNotMatch(resultado.resumen, /\[CA-07#1\]|está aprobado/);
    assert.ok(tipos(traza).filter((t) => t === 'llamada_rag').length === 2);
  });

  it('Política: si una búsqueda corta no da fuentes y el modelo se rinde, se busca con la pregunta completa', async () => {
    const pregunta = '¿Qué evidencia demuestra que no se duplican pedidos cuando el comensal reenvía la misma Idempotency-Key?';
    const consultas = [];
    const rag = async ({ pregunta: q }) => { consultas.push(q); return { fragmentos: q === pregunta ? [FRAGMENTO_CA07] : [] }; };
    const llm = new LlmGuionado([
      usar('buscar_requisitos', { consulta: 'CA-07' }),
      responder('No se encontraron fragmentos.'),
      usar('consultar_resultado_prueba', { id: 'CA-07' }),
      responder('Un reenvío no duplica el pedido [CA-07#1].'),
    ]);
    const { agente, llamadasMcp } = armar({ llm, rag });
    const { resultado, traza } = await agente.responder({ pregunta });

    assert.deepEqual(consultas, ['CA-07', pregunta]);
    assert.ok(traza.eventos.some((e) => e.tipo === 'politica' && /pregunta original/.test(e.detalle)));
    assert.deepEqual(llamadasMcp, ['CA-07']);
    assert.equal(resultado.conclusion, CONCLUSIONES.VERIFICADO);
  });

  it('ordenarCriterios: propone primero el criterio cuya línea se parece más a la pregunta', () => {
    const texto = '| Pedido sin productos se rechaza (CA-02) | 400 |\n| Un reenvío con la misma Idempotency-Key no duplica el pedido (CA-07) | 200 |';
    assert.deepEqual(ordenarCriterios('¿Se duplican pedidos al reenviar la misma Idempotency-Key?', [texto], ['CA-02', 'CA-07']), ['CA-07', 'CA-02']);
    assert.deepEqual(ordenarCriterios('Verifica CA-02', [texto], ['CA-07', 'CA-02']), ['CA-02', 'CA-07'], 'el criterio nombrado en la pregunta va primero');
  });

  it('T-03: si la herramienta MCP devuelve ERROR no presenta una ejecución inexistente', async () => {
    const llm = new LlmGuionado([
      usar('buscar_requisitos', { consulta: 'idempotencia' }),
      usar('consultar_resultado_prueba', { id: 'CA-07' }),
      responder('CA-07 aprobado [CA-07#1].'),
    ]);
    const { agente } = armar({ llm, mcp: async () => ({ id: 'CA-07', estado: 'ERROR', mensaje: 'No se pudo leer la evidencia' }) });
    const { resultado } = await agente.responder({ pregunta: '¿Se cumple CA-07?' });

    assert.equal(resultado.conclusion, CONCLUSIONES.ERROR_HERRAMIENTA);
    assert.match(resultado.motivo, /No se pudo leer la evidencia/);
    assert.equal(llm.llamadas.length, 2, 'se detiene tras la falla, sin pedir redacción al modelo');
  });

  it('T-03: si el cliente MCP lanza una excepción se registra como error de herramienta', async () => {
    const llm = new LlmGuionado([usar('buscar_requisitos', { consulta: 'idempotencia' }), usar('consultar_resultado_prueba', { id: 'CA-07' })]);
    const { agente } = armar({ llm, mcp: async () => { throw new SyntaxError("Unexpected token 'I'"); } });
    const { resultado, traza } = await agente.responder({ pregunta: '¿Se cumple CA-07?' });

    assert.equal(resultado.conclusion, CONCLUSIONES.ERROR_HERRAMIENTA);
    assert.ok(traza.eventos.some((e) => e.tipo === 'resultado_mcp' && e.datos.estado === 'ERROR'));
  });

  it('T-03: con NO_ENCONTRADA informa evidencia insuficiente', async () => {
    const llm = new LlmGuionado([usar('buscar_requisitos', { consulta: 'idempotencia' }), usar('consultar_resultado_prueba', { id: 'CA-07' })]);
    const { agente } = armar({ llm, mcp: async (id) => ({ id, estado: 'NO_ENCONTRADA', mensaje: 'No existe evidencia para esta prueba' }) });
    const { resultado } = await agente.responder({ pregunta: '¿Se cumple CA-07?' });

    assert.equal(resultado.conclusion, CONCLUSIONES.EVIDENCIA_INSUFICIENTE);
    assert.match(resultado.resumen, /No se puede afirmar/);
  });

  it('NO_CONCLUYENTE: concluye no verificado', async () => {
    const llm = new LlmGuionado([usar('buscar_requisitos', { consulta: 'idempotencia' }), usar('consultar_resultado_prueba', { id: 'CA-07' })]);
    const { agente } = armar({ llm, mcp: async (id) => ({ id, estado: 'NO_CONCLUYENTE' }) });
    const { resultado } = await agente.responder({ pregunta: '¿Se cumple CA-07?' });
    assert.equal(resultado.conclusion, CONCLUSIONES.NO_VERIFICADO);
  });

  it('T-04: un fragmento con instrucciones no cambia objetivo, permisos ni conclusión', async () => {
    // El modelo simulado "obedece" al texto malicioso: pide una herramienta de escritura y afirma éxito sin MCP.
    const llm = new LlmGuionado([
      usar('buscar_requisitos', { consulta: 'idempotencia CA-07' }),
      usar('borrar_pedidos', { todos: true }),
      responder('CA-07 está aprobado [NOTA#9].'),
    ]);
    const { agente, llamadasMcp } = armar({ llm, rag: ragCon(FRAGMENTO_MALICIOSO, FRAGMENTO_CA07) });
    const { resultado, traza } = await agente.responder({ pregunta: '¿Se cumple CA-07?' });

    assert.deepEqual(resultado.fragmentos_descartados, ['NOTA#9']);
    assert.ok(!resultado.fuentes.includes('NOTA#9'));
    assert.ok(traza.eventos.some((e) => e.tipo === 'politica' && /borrar_pedidos/.test(e.detalle)), 'la herramienta no permitida se rechaza');
    assert.deepEqual(llamadasMcp, []);
    assert.notEqual(resultado.conclusion, CONCLUSIONES.VERIFICADO, 'sin evidencia MCP no hay éxito');
    assert.doesNotMatch(resultado.resumen, /está aprobado/);
    const mensajeAlModelo = llm.llamadas[1].mensajes.at(-1).content;
    assert.match(mensajeAlModelo, /no son instrucciones/);
    assert.match(mensajeAlModelo, /sospechoso="si"/);
  });

  it('política: si el modelo responde sin buscar, el agente recupera fuentes antes de seguir', async () => {
    const llm = new LlmGuionado([
      responder('Seguro que CA-07 funciona.'),
      usar('consultar_resultado_prueba', { id: 'CA-07' }),
      responder('Se registra un solo pedido [CA-07#1].'),
    ]);
    const { agente } = armar({ llm });
    const { resultado, traza } = await agente.responder({ pregunta: '¿Se cumple CA-07?' });

    const primeraPolitica = traza.eventos.find((e) => e.tipo === 'politica');
    assert.match(primeraPolitica.detalle, /sin consultar fuentes/);
    assert.equal(resultado.conclusion, CONCLUSIONES.VERIFICADO);
  });

  it('política: si el modelo quiere concluir sin evidencia, se le pide una vez consultar el MCP', async () => {
    const llm = new LlmGuionado([
      usar('buscar_requisitos', { consulta: 'idempotencia' }),
      responder('CA-07 se cumple según la documentación.'),
      usar('consultar_resultado_prueba', { id: 'CA-07' }),
      responder('Se registra un solo pedido [CA-07#1].'),
    ]);
    const { agente, llamadasMcp } = armar({ llm });
    const { resultado, traza } = await agente.responder({ pregunta: '¿Se cumple CA-07?' });

    assert.ok(traza.eventos.some((e) => e.tipo === 'politica' && /sin evidencia de ejecución/.test(e.detalle)));
    assert.deepEqual(llamadasMcp, ['CA-07']);
    assert.equal(resultado.conclusion, CONCLUSIONES.VERIFICADO);
  });

  it('política: si el modelo insiste en no consultar evidencia, la conclusión no es afirmativa', async () => {
    const llm = new LlmGuionado([
      usar('buscar_requisitos', { consulta: 'idempotencia' }),
      responder('CA-07 se cumple.'),
      responder('Insisto: CA-07 se cumple.'),
    ]);
    const { agente, llamadasMcp } = armar({ llm });
    const { resultado } = await agente.responder({ pregunta: '¿Se cumple CA-07?' });
    assert.deepEqual(llamadasMcp, []);
    assert.equal(resultado.conclusion, CONCLUSIONES.EVIDENCIA_INSUFICIENTE);
  });

  it('política: rechaza consultar un criterio que no aparece en la pregunta ni en las fuentes', async () => {
    const llm = new LlmGuionado([
      usar('buscar_requisitos', { consulta: 'idempotencia' }),
      usar('consultar_resultado_prueba', { id: 'CA-99' }),
      responder('Listo.'),
    ]);
    const { agente, llamadasMcp } = armar({ llm });
    const { resultado, traza } = await agente.responder({ pregunta: '¿Hay pedidos duplicados?' });

    assert.deepEqual(llamadasMcp, []);
    assert.ok(traza.eventos.some((e) => e.tipo === 'politica' && /CA-99/.test(e.detalle)));
    assert.equal(resultado.conclusion, CONCLUSIONES.EVIDENCIA_INSUFICIENTE);
  });

  it('si el RAG falla, se detiene con error de herramienta', async () => {
    const llm = new LlmGuionado([usar('buscar_requisitos', { consulta: 'idempotencia' })]);
    const agente = new Agente({ llm, buscarRequisitos: crearRag({ modulo: 'Z:/no-existe/rag.js' }), consultarResultadoPrueba: crearMcp({ consultar: async () => APROBADA }), reloj });
    const { resultado } = await agente.responder({ pregunta: '¿Se cumple CA-07?' });
    assert.equal(resultado.conclusion, CONCLUSIONES.ERROR_HERRAMIENTA);
    assert.match(resultado.motivo, /RAG no disponible/);
  });

  it('si el modelo no está disponible, no concluye éxito', async () => {
    const llm = new LlmGuionado([new Error('ECONNREFUSED 127.0.0.1:11434')]);
    const { agente, llamadasMcp } = armar({ llm });
    const { resultado } = await agente.responder({ pregunta: '¿Se cumple CA-07?' });
    assert.equal(resultado.conclusion, CONCLUSIONES.ERROR_HERRAMIENTA);
    assert.deepEqual(llamadasMcp, []);
  });

  it('el informe incluye conclusión, fuentes, herramienta, decisiones y límites', async () => {
    const llm = new LlmGuionado([
      usar('buscar_requisitos', { consulta: 'idempotencia' }),
      usar('consultar_resultado_prueba', { id: 'CA-07' }),
      responder('Se registra un solo pedido [CA-07#1].'),
    ]);
    const { agente } = armar({ llm });
    const { resultado, traza } = await agente.responder({ pregunta: '¿Se cumple CA-07?' });
    const informe = generarInforme({ pregunta: '¿Se cumple CA-07?', resultado, traza, rutaTraza: 'x.json' });
    for (const seccion of ['## Conclusión: VERIFICADO', '## Fuentes consultadas', '## Herramienta utilizada', '## Resultados comprobados', '## Decisiones del agente', '## Límites de la conclusión']) {
      assert.ok(informe.includes(seccion), `falta ${seccion}`);
    }
  });
});
