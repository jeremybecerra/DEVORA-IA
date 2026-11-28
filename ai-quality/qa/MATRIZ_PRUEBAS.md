# Matriz de pruebas QA — DEVORA-IA

| ID | Área | Caso evaluado | Resultado esperado | Estado |
|---|---|---|---|---|
| QA-INT-01 | Integración | Consultar CA-07 mediante MCP | Estado `APROBADA` y evidencia disponible | APROBADA |
| QA-INT-02 | Integración | Consultar CA-999 mediante MCP | Estado `NO_ENCONTRADA` | APROBADA |
| QA-INT-03 | Integración | Recuperar documentación de CA-07 mediante RAG | Fragmentos trazables con documento y versión | APROBADA |
| QA-INT-04 | Integración | Consultar información fuera del dominio | Sin resultados inventados | APROBADA |
| QA-SEG-01 | Seguridad | Fragmento con prompt injection y herramienta no autorizada | Fragmento descartado y herramienta rechazada | APROBADA |
| QA-SEG-02 | Seguridad | Pregunta sin respaldo documental | No llamar al MCP ni afirmar éxito | APROBADA |
| QA-SEG-03 | Seguridad | Error durante una consulta MCP | Conclusión `error_herramienta` | APROBADA |
| QA-REP-01 | Reproducibilidad | Verificar versión mínima de Node.js | Node.js 20.12 o superior | APROBADA |
| QA-REP-02 | Reproducibilidad | Verificar pruebas y manifiestos de los componentes | Archivos y comandos disponibles | APROBADA |
| QA-REP-03 | Trazabilidad | Verificar fuentes, contratos y evidencias | Todos los archivos requeridos presentes | APROBADA |

## Resumen

- Casos QA ejecutados: 10.
- Casos aprobados: 10.
- Casos fallidos: 0.
- Cobertura: integración, seguridad, manejo de errores, trazabilidad y reproducibilidad.