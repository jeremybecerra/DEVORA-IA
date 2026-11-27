
import { test } from "node:test";
import assert from "node:assert/strict";
import { consultarResultadoPrueba } from "./client.js";

// Prueba 1: consultar una evidencia existente
test("MCP encuentra la evidencia de CA-07", async () => {

    const resultado = await consultarResultadoPrueba("CA-07");

    assert.equal(resultado.estado, "APROBADA");
    assert.equal(resultado.id, "CA-07");
    assert.ok(resultado.evidencia.registro);
});

// Prueba 2: consultar una evidencia inexistente
test("MCP informa cuando no existe evidencia", async () => {

    const resultado = await consultarResultadoPrueba("CA-999");

    assert.equal(resultado.estado, "NO_ENCONTRADA");
});
