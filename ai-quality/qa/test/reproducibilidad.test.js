import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.resolve(AQUI, '../../..');
const AI_QUALITY = path.join(RAIZ, 'ai-quality');

describe('QA — Reproducibilidad de DEVORA-IA', () => {
  test('la versión de Node.js cumple el mínimo requerido', () => {
    const [mayor, menor] = process.versions.node.split('.').map(Number);

    assert.ok(
      mayor > 20 || (mayor === 20 && menor >= 12),
      `Se requiere Node.js 20.12 o superior; versión actual: ${process.versions.node}`,
    );
  });

  test('todos los componentes tienen pruebas reproducibles', () => {
    const paquetes = [
      'mcp/package.json',
      'agent/package.json',
      'qa/package.json',
    ];

    for (const archivo of paquetes) {
      const ruta = path.join(AI_QUALITY, archivo);
      assert.ok(existsSync(ruta), `No existe ${archivo}`);

      const paquete = JSON.parse(readFileSync(ruta, 'utf8'));
      assert.ok(
        paquete.scripts?.test,
        `${archivo} no declara un comando de pruebas`,
      );
    }

    assert.ok(
      existsSync(path.join(AI_QUALITY, 'rag/test_rag.py')),
      'No existe la prueba del RAG',
    );

    assert.ok(
      existsSync(path.join(AI_QUALITY, 'rag/requirements.txt')),
      'No existe requirements.txt del RAG',
    );

    assert.ok(
      existsSync(path.join(AI_QUALITY, 'mcp/package-lock.json')),
      'MCP no tiene package-lock.json',
    );
  });

  test('las fuentes, contratos y evidencias necesarias están presentes', () => {
    const archivosRequeridos = [
      'CONTRATOS.md',
      'fuentes_rag/catalogo.json',
      'mcp/evidencias/CA-07.txt',
      'rag/CONTRATO.md',
      'rag/DEFECTOS.md',
      'agent/README.md',
    ];

    for (const archivo of archivosRequeridos) {
      assert.ok(
        existsSync(path.join(AI_QUALITY, archivo)),
        `Falta el archivo requerido: ${archivo}`,
      );
    }
  });
});
