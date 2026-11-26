
import { consultarResultadoPrueba } from "./client.js";

// Obtener el identificador desde la terminal
const id = process.argv[2] || "CA-07";

console.log("Fecha:", new Date().toISOString());
console.log("Herramienta: consultar_resultado_prueba");
console.log("Argumentos:", { id: id });

// Consultar mediante MCP
const resultado = await consultarResultadoPrueba(id);

// Mostrar el resultado
console.log(JSON.stringify(resultado, null, 2));
