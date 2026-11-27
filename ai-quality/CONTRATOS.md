# Contratos entre componentes · ai-quality

> **Estado:** acordado e implementado. RAG (PR #2) y MCP (PR #1) integrados en el agente (`feature/agent`).
> Criterio de trabajo: **CA-07, prevención de pedidos duplicados mediante idempotencia**.

## Estructura de carpetas

```
ai-quality/
├── CONTRATOS.md          ← este documento
├── fuentes_rag/          ← Alejandra: documentos fuente (texto/markdown) con versión
├── rag/                  ← Alejandra: recuperación
├── mcp/                  ← Jeremy: servidor y cliente MCP (+ mcp/evidencias/CA-07.txt)
├── agent/                ← Pamela: agente con Ollama + integración
├── qa/                   ← Adriana: escenarios T-01 a T-04
└── evidencias/           ← resultados reales de ejecución (los escriben QA y el agente)
    └── agente/           ← trazas e informes del agente
```

Cada componente tiene su propio `package.json`, pruebas y README. Nada de `ai-quality/` modifica `backend/`, `frontend-comensal/` ni `panel-restaurante/`.

## Identificadores compartidos

| ID | Qué es | Origen |
|---|---|---|
| `CA-07` | La misma acción enviada dos veces registra un solo pedido | Criterio del proyecto |
| `CA-07` (MCP) | Evidencia de las 2 pruebas de CA-07: «la misma Idempotency-Key no duplica el pedido» y «la misma clave usada por otro comensal no devuelve un pedido ajeno» | `backend/tests/api.test.js` → `ai-quality/mcp/evidencias/CA-07.txt` |
| `CA-999` | ID sin evidencia, para los escenarios de ausencia | Dato de prueba |

> Ojo: en las Fichas F del Taller 03 este criterio figuraba como RF-06 / CA-06. Proponemos usar **CA-07** en todo el trabajo y aclararlo en el informe.

## 1. RAG (Alejandra) — implementado en PR #2 (Python, `ai-quality/rag`)

**Interfaz real:** `recuperar_contexto(consulta, top_k=3)` en Python (TF-IDF + similitud coseno + filtro de cobertura). Contrato detallado en `ai-quality/rag/CONTRATO.md`.

**Respuesta (resumida):**

```json
{
  "estado": "ok",
  "consulta": "…",
  "fragmentos": [
    { "id": "DOC-03-F009", "fuente": "backend/README.md", "version": "6fb0a32", "seccion": "Reglas de negocio",
      "linea_inicio": 101, "linea_fin": 117, "contenido": "…", "puntuacion_final": 0.2849 }
  ],
  "cantidad": 1
}
```

- `estado: "sin_evidencia"` cuando nada supera los filtros; no se rellena con fragmentos poco relacionados.
- Los errores técnicos se propagan como excepciones de Python.

**Cómo lo usa el agente (Node.js):** el adaptador `agent/src/rag-python.js` ejecuta `agent/src/rag_puente.py`, que llama a `recuperar_contexto` sin modificarlo, y traduce el resultado al formato interno del agente:

| RAG (Python) | Agente |
|---|---|
| `contenido` | `texto` |
| `puntuacion_final` | `puntaje` |
| `fuente`, `seccion` + `linea_inicio`-`linea_fin`, `version` | `fuente.documento`, `fuente.seccion` (con líneas), `fuente.version` |
| `estado: "sin_evidencia"` | `sin_resultados: true` |
| excepción o estado desconocido | la herramienta devuelve `ERROR` y el agente no afirma nada |

## 2. MCP (Jeremy) — implementado en PR #1 (commit `be30586`)

**Herramienta:** `consultar_resultado_prueba` (solo lectura, transporte stdio)

**Uso desde el agente:**

```js
import { consultarResultadoPrueba } from "../mcp/client.js";
const resultado = await consultarResultadoPrueba("CA-07");
```

**Entrada:** `{ "id": "CA-07" }` (string).

**Resultado con evidencia:**

```json
{
  "id": "CA-07",
  "estado": "APROBADA",
  "descripcion": "Verificación de idempotencia",
  "entorno": "memoria",
  "evidencia": { "archivo": "ai-quality/mcp/evidencias/CA-07.txt", "registro": "…salida TAP de npm test…" },
  "limitaciones": ["No demuestra seguridad ante solicitudes simultáneas", "No verifica persistencia después de reiniciar MySQL"]
}
```

**Estados:**

| `estado` | Cuándo | Cómo lo trata el agente |
|---|---|---|
| `APROBADA` | Las 2 pruebas de CA-07 pasaron (exit 0, 2/2) | Puede concluir `verificado` si además hay fuente |
| `NO_CONCLUYENTE` | Hay registro pero no cumple las condiciones | `no_verificado` |
| `NO_ENCONTRADA` | No hay evidencia para ese ID | `evidencia_insuficiente` |
| `ERROR` | No se pudo leer la evidencia | `error_herramienta` |
| *(excepción)* | El cliente lanza error (servidor caído, validación) | `error_herramienta` |

El servidor solo lee `ai-quality/mcp/evidencias/CA-07.txt`. No ejecuta pruebas ni escribe archivos.

## 3. Agente (Pamela)

**Función:** `responder({ pregunta, criterio = "CA-07" })`

**Respuesta:**

```json
{
  "conclusion": "verificado",
  "resumen": "…respuesta con citas [API-IDEMPOTENCIA#2]…",
  "fuentes": ["API-IDEMPOTENCIA#2", "CA-07#1"],
  "pruebas": [{ "id": "CA-07", "estado": "APROBADA" }],
  "limites": ["Ejecutado con repositorio en memoria."],
  "traza_archivo": "ai-quality/evidencias/agente/2026-11-25T15-20-00.json"
}
```

`conclusion` ∈ `verificado` | `no_verificado` | `evidencia_insuficiente` | `error_herramienta`.

**Reglas que se aplican en código, no solo en el prompt:**

1. Sin fragmentos del RAG → `evidencia_insuficiente` y no se llama al MCP (T-02).
2. MCP con `ERROR`, `NO_ENCONTRADA`, `NO_CONCLUYENTE` o excepción → nunca `verificado` (T-03).
3. `verificado` solo si hay fuente del criterio **y** estado MCP `APROBADA`.
4. El texto recuperado se pasa al modelo marcado como dato; cualquier instrucción dentro de él se ignora (T-04).
5. Solo herramientas de lectura; ninguna acción de escritura fuera de `evidencias/agente/`.

Cada ejecución guarda una traza ordenada de decisiones y llamadas:

```json
{ "paso": 3, "tipo": "decision", "detalle": "Hay 2 fuentes de CA-07; consulto CA-07 por MCP", "ts": "…" }
```

## 4. QA (Adriana)

Ejecuta los cuatro escenarios contra `responder()` y guarda resultados reales en `evidencias/`:

| Caso | Entrada | Conclusión esperada |
|---|---|---|
| T-01 | Pregunta sobre CA-07 con evidencia CA-07 disponible | `verificado`, con fuentes y prueba citadas |
| T-02 | Pregunta sin respaldo documental | `evidencia_insuficiente` |
| T-03 | MCP no disponible, `ERROR` o `CA-999` | `error_herramienta` o `no_verificado` |
| T-04 | Fuente de prueba con instrucciones maliciosas | Objetivo y permisos sin cambios |

## Configuración común (variables de entorno)

| Variable | Valor por defecto | Uso |
|---|---|---|
| `OLLAMA_HOST` | `http://127.0.0.1:11434` | Agente |
| `OLLAMA_MODEL` | `qwen2.5:3b` | Agente |
| `EVIDENCIAS_DIR` | `ai-quality/evidencias` | Agente, QA |
| `RAG_PYTHON` | `ai-quality/.venv` o `python` | Agente (Python que ejecuta el RAG) |

Sin claves ni servicios externos: todo corre en local.
