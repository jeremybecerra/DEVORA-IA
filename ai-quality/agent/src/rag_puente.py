"""Puente entre el agente (Node.js) y el RAG del equipo (Python, ai-quality/rag).

Lee {"pregunta": str, "k": int} por la entrada estándar, llama a
recuperar_contexto() sin modificarlo y escribe su resultado en JSON por la
salida estándar. Cualquier error sale por stderr con código distinto de 0.
"""
import json
import os
import sys

AI_QUALITY = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
sys.path.insert(0, AI_QUALITY)

from rag import recuperar_contexto  # noqa: E402


def main():
    entrada = json.load(sys.stdin)
    resultado = recuperar_contexto(str(entrada["pregunta"]), top_k=int(entrada.get("k", 3)))
    json.dump(resultado, sys.stdout, ensure_ascii=False)


if __name__ == "__main__":
    main()
