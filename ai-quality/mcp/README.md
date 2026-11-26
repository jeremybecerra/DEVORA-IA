# MCP - DEVORA-IA

## 1. Objetivo

Implementar una herramienta MCP que permita consultar los resultados de las pruebas automatizadas de DEVORA, sin modificar el sistema original.

La funcionalidad seleccionada corresponde al criterio CA-07, relacionado con la prevención de pedidos duplicados mediante idempotencia.

## 2. Tecnologías

- Node.js 22.21.0.
- npm 10.9.4.
- MCP Server SDK 2.4.0.
- MCP Client SDK 2.4.0.
- Zod 4.6.7.
- JavaScript.

## 3. Archivos

| Archivo | Responsabilidad |
|---|---|
| server.js | Registra la herramienta MCP y consulta las evidencias. |
| client.js | Establece la comunicación con el servidor MCP. |
| probar.js | Permite realizar consultas desde la terminal. |
| mcp.test.js | Contiene las pruebas automatizadas del componente. |
| evidencias/ | Almacena los registros de ejecución. |

## 4. Instalación

Desde la carpeta ai-quality/mcp, ejecutar:

`npm.cmd ci`

En sistemas donde npm se ejecuta normalmente, se puede utilizar `npm ci`.

## 5. Contrato de la herramienta MCP

Nombre: `consultar_resultado_prueba`

Entrada: identificador de prueba de tipo string.

Ejemplo: `{"id": "CA-07"}`

Estados de respuesta:

- APROBADA: las dos pruebas registradas de CA-07 fueron satisfactorias.
- NO_ENCONTRADA: no existe evidencia para el identificador solicitado.
- NO_CONCLUYENTE: el registro no cumple las condiciones de aprobación.
- ERROR: no fue posible leer la evidencia.

Cuando existe un registro, la herramienta devuelve su contenido, ubicación, entorno y limitaciones.

## 6. Ejecución manual

Consultar una evidencia existente:

`node probar.js CA-07`

Consultar una evidencia inexistente:

`node probar.js CA-999`

## 7. Pruebas automatizadas

Ejecutar:

`node --test mcp.test.js`

Resultados obtenidos el 26/11/2026:

- Pruebas ejecutadas: 2.
- Pruebas aprobadas: 2.
- Pruebas fallidas: 0.

## 8. Integración con el agente

Desde un archivo ubicado en ai-quality/agent:

`import { consultarResultadoPrueba } from "../mcp/client.js";`

`const resultado = await consultarResultadoPrueba("CA-07");`

La función inicia el servidor, realiza la invocación mediante MCP, devuelve el resultado y cierra la conexión.

## 9. Evidencias

- CA-07.txt: ejecución de las pruebas originales de DEVORA.
- mcp-exito.txt: consulta exitosa mediante MCP.
- mcp-error.txt: consulta sin evidencia disponible.
- mcp-pruebas.txt: ejecución de las pruebas automatizadas del componente MCP.

Commit del MVP evaluado:

6fb0a324aee3d89b7e191af8c135b0e792ec0ea6

## 10. Seguridad y limitaciones

La herramienta utiliza comunicación local mediante stdio y acceso de solo lectura a un archivo predeterminado.

No modifica pedidos, no accede a servicios de producción y no requiere credenciales.

Consulta resultados almacenados; no ejecuta automáticamente nuevas pruebas.

La evidencia de CA-07 corresponde a pruebas en memoria y no demuestra el comportamiento ante solicitudes simultáneas ni la persistencia después de reiniciar MySQL.

Se verificaron los estados APROBADA y NO_ENCONTRADA. Los demás estados requieren pruebas adicionales.

## 11. Autor

Jeremy Becerra — Implementación y verificación del componente MCP.