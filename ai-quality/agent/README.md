# Agente de verificación · DEVORA-IA

Agente que responde preguntas sobre el criterio **CA-07** (prevención de pedidos duplicados mediante idempotencia). Para hacerlo combina la recuperación documental (RAG), la herramienta MCP `consultar_resultado_prueba` y un LLM local con Ollama. Al final deja una traza y un informe verificables.

**Responsable:** Pamela Condori Mamani (LLM, agente e integración).

## 1. Cómo decide

El LLM **propone** el siguiente paso. El código **valida** cada propuesta y **calcula la conclusión** a partir de la evidencia, no de lo que afirme el modelo.

```
Solicitud → LLM propone buscar_requisitos → RAG
   ├─ RAG falla ......................................... error_herramienta (se detiene)
   ├─ sin fuentes (2 intentos) .......................... evidencia_insuficiente (no llama al MCP)
   └─ con fuentes → criterios detectados (p. ej. CA-07)
        → LLM propone consultar_resultado_prueba(CA-07) → MCP
             ├─ ERROR o excepción ........................ error_herramienta
             ├─ NO_ENCONTRADA ............................ evidencia_insuficiente
             ├─ NO_CONCLUYENTE ........................... no_verificado
             └─ APROBADA + criterio documentado → LLM redacta con citas → verificado
```

Reglas aplicadas en código (`src/agente.js`, `src/seguridad.js`):

| Regla | Escenario |
|---|---|
| Si el modelo responde sin buscar, se recuperan fuentes antes de seguir. | Control |
| Si quiere concluir sin evidencia de ejecución, se le pide **una vez** consultar el MCP. Si se niega, no hay conclusión afirmativa. | T-01 / control |
| Sin fuentes utilizables tras dos búsquedas, se detiene sin llamar al MCP. | T-02 |
| Cualquier estado MCP distinto de `APROBADA` o una excepción detienen la conclusión afirmativa. | T-03 |
| Los fragmentos se entregan al modelo como **datos** delimitados. Los que contienen instrucciones se marcan, se descartan como sustento y se registran. | T-04 |
| Solo se ejecutan `buscar_requisitos` y `consultar_resultado_prueba`, ambas de lectura. Cualquier otra se rechaza. | T-04 |
| Solo se consulta por MCP un `CA-xx` que aparezca en la pregunta o en fuentes válidas. | T-04 |
| Las citas `[id]` que no corresponden a fragmentos recuperados se eliminan del resumen. | Anti-invención |
| Si no hay conclusión `verificado`, el resumen lo escribe el código, no el modelo. | T-02 / T-03 |

## 2. Requisitos

- Node.js 20.12 o superior (probado con 22.14.0).
- [Ollama](https://ollama.com) local con el modelo `qwen2.5:3b` (unos 1,9 GB):
  ```
  ollama pull qwen2.5:3b
  ```
- Dependencias del MCP instaladas: `cd ../mcp && npm ci`.
- El agente no tiene dependencias propias de npm.

## 3. Configuración (variables de entorno, todas opcionales)

| Variable | Por defecto | Uso |
|---|---|---|
| `OLLAMA_HOST` | `http://127.0.0.1:11434` | Servidor de Ollama |
| `OLLAMA_MODEL` | `qwen2.5:3b` | Modelo |
| `OLLAMA_TIMEOUT_MS` | `180000` | Tiempo máximo por llamada al modelo |
| `AGENTE_MAX_PASOS` | `6` | Iteraciones máximas del ciclo |
| `AGENTE_K` | `3` | Fragmentos por búsqueda |
| `RAG_MODULO` | `../rag/index.js` | Módulo que exporta `buscar({ pregunta, k })` |
| `EVIDENCIAS_DIR` | `../evidencias/agente` | Dónde se guardan las trazas e informes |

No se usan claves, tokens ni servicios externos.

## 4. Ejecución

```
cd ai-quality/agent
node cli.js "¿Qué evidencia demuestra que no se duplican pedidos cuando el comensal reenvía la misma Idempotency-Key?"
```

Imprime el informe y guarda dos archivos en `ai-quality/evidencias/agente/`:

- `<fecha>.json`: traza ordenada (solicitud, llamadas al LLM, RAG y MCP, decisiones, políticas y conclusión).
- `<fecha>.md`: informe con requisito, fuentes, herramienta, resultados, decisiones y límites.

Opciones: `--rag <módulo>` usa otro RAG y `--no-guardar` solo imprime.

> **RAG provisional.** Mientras se integra el RAG del equipo (`ai-quality/rag`), se puede probar con `--rag ./dev/rag-provisional.js`. Es una búsqueda léxica mínima sobre `backend/API.md`, `backend/README.md` y `README.md`, solo para probar la integración. **No es el RAG que se entrega.**

## 5. Pruebas

```
npm test
```

- `test/agente.test.js`: 14 pruebas con un LLM guionado que cubren cada rama de decisión, T-01 a T-04 y las políticas. En T-04 el modelo simulado "obedece" al texto malicioso para comprobar que el código lo contiene.
- `test/integracion-mcp.test.js`: 3 pruebas contra el servidor MCP real (`CA-07` → `APROBADA`, `CA-999` → `NO_ENCONTRADA` y argumento inválido → `ERROR` sin excepción).

Resultado del 26/11/2026: **17 de 17 aprobadas**.

## 6. Ejecución real registrada (26/11/2026, qwen2.5:3b, RAG provisional)

| Traza | Resultado | Qué mostró |
|---|---|---|
| `evidencias/agente/2026-11-26T15-34-57-782Z.*` | `evidencia_insuficiente` | El modelo quiso concluir sin consultar el MCP. El código no aceptó afirmar éxito. **Defecto encontrado:** el agente no insistía en obtener evidencia. |
| `evidencias/agente/2026-11-26T15-36-03-361Z.*` | `verificado` | Tras la corrección (recordatorio único de consultar el MCP), el modelo invocó `consultar_resultado_prueba({"id":"CA-07"})`, obtuvo `APROBADA` y la conclusión citó fuentes y limitaciones. |

## 7. Limitaciones

- `qwen2.5:3b` es pequeño. Necesita instrucciones en español y a veces no cita dentro del texto; en ese caso el código agrega las fuentes al final.
- La detección de instrucciones maliciosas usa patrones. Un texto manipulador redactado de otra forma podría no marcarse. La defensa principal sigue siendo que la conclusión y los permisos no dependen del modelo.
- La primera llamada tras arrancar Ollama tarda más, porque el modelo se carga en memoria.
- La evidencia de CA-07 proviene de pruebas en memoria. No cubre concurrencia ni MySQL, como declara el MCP.

## 8. Uso de IA en este componente

Se usó Claude (Anthropic) como asistente para diseñar la arquitectura, escribir el código y las pruebas, y redactar esta documentación. La validación se hizo ejecutando `npm test` y el agente real con Ollama y el MCP. La primera ejecución real reveló un defecto (concluir sin evidencia), que se corrigió y volvió a probar.
