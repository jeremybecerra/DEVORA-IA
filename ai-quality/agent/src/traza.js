import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

/** Registro ordenado de todo lo que hace y decide el agente. */
export class Traza {
  constructor({ reloj = () => new Date() } = {}) {
    this.reloj = reloj;
    this.inicio = reloj();
    this.eventos = [];
  }

  /**
   * @param {'solicitud'|'llamada_llm'|'respuesta_llm'|'llamada_rag'|'resultado_rag'|'llamada_mcp'|'resultado_mcp'|'decision'|'politica'|'conclusion'} tipo
   */
  registrar(tipo, detalle, datos) {
    const evento = { paso: this.eventos.length + 1, ts: this.reloj().toISOString(), tipo, detalle };
    if (datos !== undefined) evento.datos = datos;
    this.eventos.push(evento);
    return evento;
  }

  decisiones() {
    return this.eventos.filter((e) => e.tipo === 'decision' || e.tipo === 'politica');
  }

  /** Rutas de la traza (JSON) y del informe (Markdown), con el mismo nombre base. */
  rutas(directorio) {
    const base = this.inicio.toISOString().replace(/[:.]/g, '-');
    return { rutaJson: path.join(directorio, `${base}.json`), rutaMd: path.join(directorio, `${base}.md`) };
  }

  async guardar({ directorio, resultado, informe }) {
    await mkdir(directorio, { recursive: true });
    const { rutaJson, rutaMd } = this.rutas(directorio);
    await writeFile(rutaJson, JSON.stringify({ inicio: this.inicio.toISOString(), resultado, eventos: this.eventos }, null, 2), 'utf8');
    await writeFile(rutaMd, informe, 'utf8');
    return { rutaJson, rutaMd };
  }
}
