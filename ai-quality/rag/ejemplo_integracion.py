import json
import sys
from pathlib import Path


DIRECTORIO_AI = Path(__file__).resolve().parent.parent

sys.path.insert(0, str(DIRECTORIO_AI))

from rag import recuperar_contexto


def consultar_rag(consulta):

    print("=" * 60)
    print("DEVORA-IA - EJEMPLO DE INTEGRACION RAG")
    print("=" * 60)

    print(f"\nConsulta: {consulta}")

    resultado = recuperar_contexto(
        consulta=consulta,
        top_k=3
    )

    print(f"Estado: {resultado['estado']}")
    print(f"Fragmentos: {resultado['cantidad']}")

    if resultado["estado"] == "sin_evidencia":

        print("\nNo existe contexto recuperado suficiente.")
        print("No se debe generar una conclusion afirmativa.")

        return resultado

    print("\nFUENTES DOCUMENTALES RECUPERADAS")

    for fragmento in resultado["fragmentos"]:

        print("-" * 60)

        print(f"ID: {fragmento['id']}")
        print(f"Fuente: {fragmento['fuente']}")
        print(f"Version: {fragmento['version']}")
        print(f"Seccion: {fragmento['seccion']}")

        print(
            f"Lineas: {fragmento['linea_inicio']}"
            f"-{fragmento['linea_fin']}"
        )

        print(f"Relevancia: {fragmento['relevancia']}")
        print(f"Cobertura: {fragmento['cobertura']}")

    print("\nContexto disponible para el agente.")

    print(
        "El agente debe comprobar la pertinencia "
        "de las fuentes antes de responder."
    )

    return resultado


if __name__ == "__main__":

    consultas = [
        "¿Qué sucede cuando se intenta registrar un pedido sin productos?",
        "¿Qué algoritmo utiliza DEVORA para reconocer rostros de comensales?"
    ]

    resultados = []

    for consulta in consultas:

        resultado = consultar_rag(consulta)
        resultados.append(resultado)

        print()

    destino = (
        DIRECTORIO_AI
        / "evidencias"
        / "rag"
        / "07_ejemplo_integracion.json"
    )

    destino.parent.mkdir(
        parents=True,
        exist_ok=True
    )

    destino.write_text(
        json.dumps(
            resultados,
            ensure_ascii=False,
            indent=4
        ),
        encoding="utf-8"
    )

    print(f"Evidencia guardada en: {destino}")