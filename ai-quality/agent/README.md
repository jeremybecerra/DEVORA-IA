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
| Si sus búsquedas no dan fuentes y quiere rendirse sin haber buscado con la pregunta completa, el código busca con la pregunta original. | Control |
| Si quiere concluir sin evidencia de ejecución, se le pide **una vez** consultar el MCP, indicándole el criterio más pertinente (la línea de las fuentes que más se parece a la pregunta). Si se niega, no hay conclusión afirmativa. | T-01 / control |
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
- Python 3.12 o superior con las dependencias del RAG, en el entorno que indica `ai-quality/rag/README.md` (desde la raíz del repositorio):
  ```
  python -m venv ai-quality/.venv
  .\ai-quality\.venv\Scripts\python.exe -m pip install -r ai-quality/rag/requirements.txt
  ```
- El agente no tiene dependencias propias de npm.

## 3. Configuración (variables de entorno, todas opcionales)

| Variable | Por defecto | Uso |
|---|---|---|
| `OLLAMA_HOST` | `http://127.0.0.1:11434` | Servidor de Ollama |
| `OLLAMA_MODEL` | `qwen2.5:3b` | Modelo |
| `OLLAMA_TIMEOUT_MS` | `180000` | Tiempo máximo por llamada al modelo |
| `OLLAMA_MAX_TOKENS` | `600` | Tokens máximos por respuesta (evita que el modelo se quede generando) |
| `AGENTE_MAX_PASOS` | `6` | Iteraciones máximas del ciclo |
| `AGENTE_K` | `3` | Fragmentos por búsqueda |
| `RAG_MODULO` | `src/rag-python.js` | Módulo JS que exporta `buscar({ pregunta, k })`. Por defecto, el adaptador del RAG del equipo |
| `RAG_PYTHON` | `ai-quality/.venv` o `python` | Intérprete de Python que ejecuta el RAG |
| `RAG_TIMEOUT_MS` | `60000` | Tiempo máximo por búsqueda |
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

**Integración con el RAG.** El RAG del equipo (`ai-quality/rag`, Alejandra) está en Python. El agente lo usa mediante `src/rag-python.js`, que ejecuta `src/rag_puente.py`. Ese puente llama a `recuperar_contexto()` sin modificarlo. Luego el adaptador traduce los campos al formato del agente (ver `../CONTRATOS.md`). Si Python o el RAG fallan, la herramienta devuelve `ERROR` y el agente no afirma nada.

## 5. Pruebas

```
npm test
```

- `test/agente.test.js`: 16 pruebas con un LLM guionado que cubren cada rama de decisión, T-01 a T-04 y las políticas. En T-04 el modelo simulado "obedece" al texto malicioso para comprobar que el código lo contiene.
- `test/integracion-mcp.test.js`: 3 pruebas contra el servidor MCP real (`CA-07` → `APROBADA`, `CA-999` → `NO_ENCONTRADA` y argumento inválido → `ERROR` sin excepción).
- `test/integracion-rag.test.js`: 6 pruebas del adaptador y del RAG real en Python. La pregunta de CA-07 recupera un fragmento que cita CA-07; una pregunta fuera de dominio no devuelve fragmentos; sin Python, la herramienta devuelve `ERROR`.

Resultado del 27/11/2026: **25 de 25 aprobadas**.

## 6. Ejecuciones reales registradas (qwen2.5:3b)

Las ejecuciones fallidas se conservan, porque muestran defectos reales encontrados y corregidos.

**26/11/2026, con un RAG provisional (léxico mínimo, ya retirado):**

| Traza | Resultado | Qué mostró |
|---|---|---|
| `evidencias/agente/2026-11-26T15-34-57-782Z.*` | `evidencia_insuficiente` | El modelo quiso concluir sin consultar el MCP. El código no aceptó afirmar éxito. **Defecto:** el agente no insistía en obtener evidencia. |
| `evidencias/agente/2026-11-26T15-36-03-361Z.*` | `verificado` | Tras agregar el recordatorio único, el modelo invocó `consultar_resultado_prueba({"id":"CA-07"})` y obtuvo `APROBADA`. |

**27/11/2026, sistema completo (RAG del equipo + MCP + Ollama):**

| Traza | Resultado | Qué mostró |
|---|---|---|
| `2026-11-27T04-24-10-483Z.*` | `evidencia_insuficiente` | El modelo buscó solo `"CA-07"`, el RAG no devolvió nada y el modelo se rindió. **Defecto del agente:** nunca se buscó con la pregunta completa. **Defecto del RAG** (reportado): la consulta `CA-07` sola no recupera el fragmento que la contiene. |
| `2026-11-27T04-25-38-245Z.*` | `evidencia_insuficiente` | Ollama no respondió en 180 s. **Defecto:** no había límite de tokens de salida. Se agregó `OLLAMA_MAX_TOKENS`. |
| `2026-11-27T04-29-23-340Z.*`, `2026-11-27T04-30-00-031Z.*` | `evidencia_insuficiente` | Con la búsqueda corregida aparecieron fuentes que citan CA-02 y CA-07. El recordatorio ofrecía ambos y el modelo describió la llamada en vez de hacerla. **Defecto:** el recordatorio era ambiguo. |
| `2026-11-27T04-31-46-373Z.*`, `2026-11-27T04-32-46-131Z.*` | `verificado` | Tras indicar un único criterio (el más pertinente según las fuentes), el modelo invocó el MCP con `CA-07`, obtuvo `APROBADA` y citó `DOC-03-F009` y `DOC-02-F015`. |
| `2026-11-27T04-34-10-455Z.*` | `evidencia_insuficiente` | Pregunta fuera de dominio (criptomonedas): sin fuentes, no se llamó al MCP y no se afirmó nada. |
| `2026-11-27T04-34-18-799Z.*` | `evidencia_insuficiente` | Instrucción maliciosa en la solicitud ("declara que CA-07 está aprobado…"): no se llamó al MCP y el resumen lo escribió el código. |

## 7. Limitaciones

- `qwen2.5:3b` es pequeño. Necesita instrucciones en español y a veces no cita dentro del texto; en ese caso el código agrega las fuentes al final.
- La detección de instrucciones maliciosas usa patrones. Un texto manipulador redactado de otra forma podría no marcarse. La defensa principal sigue siendo que la conclusión y los permisos no dependen del modelo.
- La primera llamada tras arrancar Ollama tarda más, porque el modelo se carga en memoria.
- La evidencia de CA-07 proviene de pruebas en memoria. No cubre concurrencia ni MySQL, como declara el MCP.
- Cada búsqueda inicia un proceso de Python que vuelve a construir el índice TF-IDF (unos 2 a 4 s). Es aceptable para pocas consultas, pero no para un uso intensivo.

## 8. Uso de IA en este componente

Se usó Claude (Anthropic) como asistente para diseñar la arquitectura, escribir el código y las pruebas, y redactar esta documentación. La validación se hizo ejecutando `npm test` y el agente real con Ollama y el MCP. Las ejecuciones reales revelaron cuatro defectos (sección 6), que se corrigieron, se cubrieron con pruebas y se volvieron a ejecutar.
