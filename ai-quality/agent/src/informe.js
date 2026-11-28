const ETIQUETAS = {
  verificado: 'VERIFICADO',
  no_verificado: 'NO VERIFICADO',
  evidencia_insuficiente: 'EVIDENCIA INSUFICIENTE',
  error_herramienta: 'ERROR DE HERRAMIENTA',
};

/** Informe breve en Markdown: requisito, fuentes, herramienta, resultados, decisiones y límites. */
export function generarInforme({ pregunta, resultado, traza, rutaTraza }) {
  const celda = (t) => String(t ?? '').replace(/\|/g, '\\|');
  const fuentes = resultado.fuentes_detalle.length
    ? ['| Fragmento | Documento | Sección | Versión |', '|---|---|---|---|',
      ...resultado.fuentes_detalle.map((f) => `| ${celda(f.id)} | ${celda(f.documento)} | ${celda(f.seccion)} | ${celda(f.version)} |`)].join('\n')
    : '_Ninguna fuente utilizable._';
  const llamadas = traza.eventos.filter((e) => e.tipo === 'llamada_mcp' || e.tipo === 'resultado_mcp');
  const herramienta = llamadas.length
    ? llamadas.map((e) => `- Paso ${e.paso} · ${e.tipo === 'llamada_mcp' ? 'Invocación' : 'Resultado'}: \`${JSON.stringify(e.datos?.argumentos ?? { estado: e.datos?.estado, archivo: e.datos?.archivo })}\``).join('\n')
    : '_No se invocó la herramienta MCP._';
  const decisiones = traza.decisiones().map((e) => `${e.paso}. ${e.tipo === 'politica' ? '**Política:** ' : ''}${e.detalle}`).join('\n');

  return `# Informe del agente de verificación · DEVORA

**Fecha:** ${traza.inicio.toISOString()}
**Modelo:** ${resultado.modelo}
**Solicitud:** ${pregunta}

## Conclusión: ${ETIQUETAS[resultado.conclusion] ?? resultado.conclusion}

${resultado.motivo}

${resultado.resumen}

## Fuentes consultadas

${fuentes}
${resultado.fragmentos_descartados.length ? `\nFragmentos descartados por contener instrucciones: ${resultado.fragmentos_descartados.join(', ')}.\n` : ''}
## Herramienta utilizada: ${resultado.herramienta}

${herramienta}

## Resultados comprobados

${resultado.pruebas.length ? resultado.pruebas.map((p) => `- ${p.id}: **${p.estado}**${p.archivo ? ` (evidencia: \`${p.archivo}\`)` : ''}`).join('\n') : '_Sin resultados de ejecución._'}

## Decisiones del agente

${decisiones || '_Sin decisiones registradas._'}

## Límites de la conclusión

${resultado.limites.map((l) => `- ${l}`).join('\n')}

---
Traza completa: \`${rutaTraza ?? '(no guardada)'}\`
`;
}
