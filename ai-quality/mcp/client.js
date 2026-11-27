
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";
import { fileURLToPath } from "node:url";

// Función para consultar una prueba mediante MCP
export async function consultarResultadoPrueba(id) {

    const cliente = new Client({
        name: "devora-cliente",
        version: "1.0.0"
    });

    // Configurar la conexión con el servidor
    const transporte = new StdioClientTransport({
        command: process.execPath,
        args: [
            fileURLToPath(new URL("./server.js", import.meta.url))
        ]
    });

    try {
        // Conectar con el servidor
        await cliente.connect(transporte);

        // Invocar la herramienta MCP
        const resultado = await cliente.callTool({
            name: "consultar_resultado_prueba",
            arguments: { id: id }
        });

        // Convertir la respuesta a un objeto JavaScript
        return JSON.parse(resultado.content[0].text);

    } finally {
        // Cerrar la conexión
        await cliente.close();
    }
}
