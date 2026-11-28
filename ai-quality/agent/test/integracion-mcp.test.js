import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { crearMcp } from '../src/herramientas.js';

/**
 * Integración real con el servidor MCP de Jeremy (ai-quality/mcp).
 * Requiere haber ejecutado `npm ci` dentro de ai-quality/mcp.
 */
describe('Integración con el MCP real', () => {
  const consultar = crearMcp();

  it('CA-07 devuelve APROBADA con el archivo de evidencia', async () => {
    const r = await consultar({ id: 'CA-07' });
    assert.equal(r.estado, 'APROBADA');
    assert.equal(r.evidencia.archivo, 'ai-quality/mcp/evidencias/CA-07.txt');
    assert.match(r.evidencia.registro, /# pass 2/);
  });

  it('CA-999 devuelve NO_ENCONTRADA', async () => {
    const r = await consultar({ id: 'CA-999' });
    assert.equal(r.estado, 'NO_ENCONTRADA');
  });

  it('un argumento que el servidor rechaza se convierte en ERROR, no en excepción', async () => {
    const r = await consultar({ id: 7 });
    assert.equal(r.estado, 'ERROR');
    assert.match(r.mensaje, /Falla al invocar la herramienta MCP/);
  });
});
