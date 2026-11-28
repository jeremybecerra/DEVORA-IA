# Reporte final de calidad — DEVORA-IA

**Responsable:** Adriana Montenegro  
**Fecha:** 27 de noviembre de 2026  
**Rama:** `feature/qa`

## 1. Objetivo

Evaluar la calidad de la extensión DEVORA-IA mediante pruebas automatizadas de integración, seguridad y reproducibilidad, sin modificar el comportamiento del sistema original.

## 2. Alcance

La revisión comprendió:

- Servidor y cliente MCP.
- Recuperación documental RAG.
- Agente de verificación.
- Contratos entre componentes.
- Manejo de errores.
- Controles contra instrucciones maliciosas.
- Disponibilidad de fuentes y evidencias.
- Reproducibilidad del entorno de pruebas.

## 3. Metodología

Se aplicaron pruebas automatizadas con Node.js y Python. Cada componente fue evaluado individualmente y posteriormente mediante una ejecución general. Los resultados fueron almacenados automáticamente en formatos TXT y JSON.

## 4. Resultados

| Suite | Pruebas | Resultado |
|---|---:|---|
| MCP | 2 | APROBADA |
| RAG | 12 | APROBADA |
| Agente | 25 | APROBADA |
| QA | 10 | APROBADA |
| **Total** | **49** | **APROBADO** |

La ejecución general finalizó con 4 de 4 suites aprobadas y 0 fallos.

## 5. Controles de seguridad comprobados

- El agente rechaza herramientas no autorizadas.
- Los fragmentos con instrucciones maliciosas no se utilizan como evidencia.
- No se afirma que un criterio está verificado sin respaldo documental.
- Un error del MCP impide una conclusión afirmativa.
- El RAG no inventa resultados para consultas fuera del dominio.
- Las citas y fuentes deben corresponder a fragmentos recuperados.

## 6. Hallazgos

No se identificaron defectos críticos en los componentes evaluados. La integración entre MCP, RAG y agente funciona correctamente cuando se instalan las dependencias indicadas.

Se comprobó que la ejecución inicial del agente requiere instalar previamente las dependencias de `ai-quality/mcp` mediante `npm ci`. Este requisito se encuentra documentado y no corresponde a un defecto del código.

## 7. Limitaciones

- La evidencia de CA-07 se basa en pruebas controladas en memoria.
- No se evaluó concurrencia real entre múltiples solicitudes.
- No se verificó persistencia completa después de reiniciar MySQL.
- La disponibilidad de Ollama y del modelo local puede variar según el equipo.
- Los controles de prompt injection se basan parcialmente en patrones conocidos.

## 8. Recomendaciones

1. Incorporar las suites a un flujo de integración continua.
2. Añadir pruebas de concurrencia para CA-07.
3. Ejecutar pruebas con una instancia real de MySQL.
4. Mantener actualizadas las evidencias después de cada cambio.
5. Ampliar los casos de seguridad con nuevas variantes de instrucciones maliciosas.

## 9. Conclusión

La extensión DEVORA-IA cumple satisfactoriamente los controles evaluados de integración, seguridad, trazabilidad y reproducibilidad. Las cuatro suites finalizaron correctamente, con 49 pruebas aprobadas y ninguna falla. El sistema queda apto para su integración, considerando las limitaciones documentadas.

## 10. Evidencias

- `ai-quality/evidencias/qa/resultado-general.txt`
- `ai-quality/evidencias/qa/resultado-general.json`
- `ai-quality/qa/MATRIZ_PRUEBAS.md`