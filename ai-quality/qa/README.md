# QA — DEVORA-IA

Componente de aseguramiento de calidad encargado de verificar la integración, seguridad y reproducibilidad de los módulos MCP, RAG y agente de DEVORA-IA.

**Responsable:** Adriana Montenegro

## Objetivos

- Validar la integración entre MCP, RAG y el agente.
- Comprobar que el sistema no afirme resultados sin evidencia.
- Evaluar la resistencia frente a instrucciones maliciosas.
- Verificar que los componentes puedan instalarse y probarse de forma reproducible.
- Generar evidencias automáticas de cada ejecución.

## Estructura

- `test/integracion.test.js`: integración real con MCP y RAG.
- `test/seguridad.test.js`: controles de seguridad del agente.
- `test/reproducibilidad.test.js`: entorno, dependencias y archivos requeridos.
- `ejecutar-todo.js`: ejecuta todas las suites y genera evidencias.
- `MATRIZ_PRUEBAS.md`: trazabilidad de los casos de prueba.
- `REPORTE_QA.md`: resultados, hallazgos, limitaciones y recomendaciones.
- `../evidencias/qa/`: resultados automáticos en TXT y JSON.

## Requisitos

- Node.js 20.12 o superior.
- Python 3.
- Dependencias del MCP instaladas con `npm ci`.
- Entorno Python ubicado en `ai-quality/.venv`.

## Instalación

Desde la raíz del repositorio:

```powershell
cd ai-quality\mcp
npm ci
cd ..\..

py -m venv ai-quality\.venv
.\ai-quality\.venv\Scripts\python.exe -m pip install -r ai-quality\rag\requirements.txt