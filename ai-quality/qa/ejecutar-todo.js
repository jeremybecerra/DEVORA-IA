import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.resolve(AQUI, '../..');
const AI_QUALITY = path.join(RAIZ, 'ai-quality');
const EVIDENCIAS = path.join(AI_QUALITY, 'evidencias', 'qa');

mkdirSync(EVIDENCIAS, { recursive: true });

const NPM = 'npm';

const candidatosPython = process.platform === 'win32'
  ? [
      path.join(AI_QUALITY, '.venv', 'Scripts', 'python.exe'),
      'python',
    ]
  : [
      path.join(AI_QUALITY, '.venv', 'bin', 'python'),
      'python3',
    ];

const PYTHON = candidatosPython.find(
  (candidato) =>
    candidato === 'python' ||
    candidato === 'python3' ||
    existsSync(candidato),
);

const suites = [
  {
    nombre: 'MCP',
    comando: NPM,
    argumentos: ['test'],
    carpeta: path.join(AI_QUALITY, 'mcp'),
  },
  {
    nombre: 'RAG',
    comando: PYTHON,
    argumentos: ['-m', 'unittest', '-v', 'test_rag.py'],
    carpeta: path.join(AI_QUALITY, 'rag'),
  },
  {
    nombre: 'Agente',
    comando: NPM,
    argumentos: ['test'],
    carpeta: path.join(AI_QUALITY, 'agent'),
  },
  {
    nombre: 'QA',
    comando: NPM,
    argumentos: ['test'],
    carpeta: path.join(AI_QUALITY, 'qa'),
  },
];

const resultados = [];
const inicio = new Date();

for (const suite of suites) {
  console.log(`\n=== Ejecutando ${suite.nombre} ===`);

  const ejecucion = spawnSync(suite.comando, suite.argumentos, {
    cwd: suite.carpeta,
    encoding: 'utf8',
    windowsHide: true,
    shell: process.platform === 'win32' && suite.comando === NPM,
    env: {
      ...process.env,
      NO_COLOR: '1',
      PYTHONIOENCODING: 'utf-8',
      PYTHONUTF8: '1',
    },
  });

  const salida = `${ejecucion.stdout ?? ''}${ejecucion.stderr ?? ''}`;
  const codigo = ejecucion.status ?? 1;
  const estado = codigo === 0 ? 'APROBADA' : 'FALLIDA';

  console.log(salida);
  console.log(`${suite.nombre}: ${estado}`);

  resultados.push({
    suite: suite.nombre,
    estado,
    codigo,
    salida,
  });
}

const fin = new Date();
const aprobadas = resultados.filter(
  (resultado) => resultado.estado === 'APROBADA',
).length;

const resumen = [
  'DEVORA-IA — EJECUCIÓN GENERAL DE QA',
  `Inicio: ${inicio.toISOString()}`,
  `Fin: ${fin.toISOString()}`,
  `Sistema: ${os.platform()} ${os.release()} ${os.arch()}`,
  `Node.js: ${process.version}`,
  `Suites aprobadas: ${aprobadas}/${resultados.length}`,
  '',
  ...resultados.flatMap((resultado) => [
    `===== ${resultado.suite}: ${resultado.estado} =====`,
    resultado.salida.trim(),
    '',
  ]),
].join('\n');

writeFileSync(
  path.join(EVIDENCIAS, 'resultado-general.txt'),
  resumen,
  'utf8',
);

writeFileSync(
  path.join(EVIDENCIAS, 'resultado-general.json'),
  JSON.stringify(
    {
      inicio: inicio.toISOString(),
      fin: fin.toISOString(),
      entorno: {
        plataforma: os.platform(),
        version: os.release(),
        arquitectura: os.arch(),
        node: process.version,
      },
      resumen: {
        suites: resultados.length,
        aprobadas,
        fallidas: resultados.length - aprobadas,
      },
      resultados: resultados.map(({ salida, ...resultado }) => resultado),
    },
    null,
    2,
  ),
  'utf8',
);

console.log(`\nResultado general: ${aprobadas}/${resultados.length} suites aprobadas.`);
console.log(`Evidencias guardadas en: ${EVIDENCIAS}`);

if (aprobadas !== resultados.length) {
  process.exitCode = 1;
}