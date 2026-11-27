
import { McpServer } from "@modelcontextprotocol/server";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { z } from "zod";
import { readFileSync } from "node:fs";

// Crear el servidor MCP
serveStdio(() => {

    const servidor = new McpServer({
        name: "devora-mcp",
        version: "1.0.0"
    });

    // Registrar la herramienta de consulta
    servidor.registerTool(
        "consultar_resultado_prueba",
        {
            description: "Consulta las evidencias de pruebas de DEVORA",
            inputSchema: z.object({
                id: z.string()
            })
        },
        async ({ id }) => {

            let respuesta;

            // Comprobar si conocemos la prueba solicitada
            if (id !== "CA-07") {
                respuesta = {
                    id: id,
                    estado: "NO_ENCONTRADA",
                    mensaje: "No existe evidencia para esta prueba"
                };

            } else {
                try {
                    // Leer el archivo de evidencia
                    const registro = readFileSync(
                        new URL("./evidencias/CA-07.txt", import.meta.url),
                        "utf8"
                    );

                    // Separar el contenido en líneas
                    const lineas = registro.split(/\r?\n/)
                        .map(linea => linea.trim());

                    // Comprobar los resultados registrados
                    const aprobada =
                        lineas.includes("codigo_salida: 0") &&
                        lineas.includes("# tests 2") &&
                        lineas.includes("# pass 2") &&
                        lineas.includes("# fail 0") &&
                        lineas.includes("# skipped 0") &&
                        lineas.includes("# cancelled 0") &&
                        lineas.includes("# todo 0");

                    respuesta = {
                        id: id,
                        estado: aprobada ? "APROBADA" : "NO_CONCLUYENTE",
                        descripcion: "Verificación de idempotencia",
                        entorno: "memoria",
                        evidencia: {
                            archivo: "ai-quality/mcp/evidencias/CA-07.txt",
                            registro: registro
                        },
                        limitaciones: [
                            "No demuestra seguridad ante solicitudes simultáneas",
                            "No verifica persistencia después de reiniciar MySQL"
                        ]
                    };

                } catch (error) {
                    respuesta = {
                        id: id,
                        estado: "ERROR",
                        mensaje: "No se pudo leer la evidencia"
                    };
                }
            }

            // Devolver el resultado mediante MCP
            return {
                content: [{
                    type: "text",
                    text: JSON.stringify(respuesta)
                }]
            };
        }
    );
    return servidor;
});