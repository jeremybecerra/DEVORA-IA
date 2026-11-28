import json
from datetime import datetime
from pathlib import Path

if __package__:
    from .recuperador import recuperar_contexto
else:
    from recuperador import recuperar_contexto


CONSULTAS = [
    {
        "id": "RAG-01",
        "consulta": (
            "¿Qué condiciones debe cumplir un pedido individual "
            "para registrarse correctamente y cómo se calcula su total?"
        ),
        "esperado": "ok"
    },
    {
        "id": "RAG-02",
        "consulta": (
            "¿Qué sucede cuando se intenta registrar "
            "un pedido sin productos?"
        ),
        "esperado": "ok"
    },
    {
        "id": "RAG-03",
        "consulta": (
            "¿Cuál es la composición atmosférica de Saturno?"
        ),
        "esperado": "sin_evidencia"
    },
    {
        "id": "RAG-04",
        "consulta": (
            "¿Qué algoritmo utiliza DEVORA para reconocer "
            "rostros de comensales?"
        ),
        "esperado": "sin_evidencia"
    }
]


def ejecutar_consultas(nombre_archivo):

    resultados = []

    for caso in CONSULTAS:

        resultado = recuperar_contexto(caso["consulta"])

        coincide_estado = (
            resultado["estado"] == caso["esperado"]
        )

        registro = {
            "id": caso["id"],
            "fecha": datetime.now().astimezone().isoformat(),
            "consulta": caso["consulta"],
            "estado_esperado": caso["esperado"],
            "estado_observado": resultado["estado"],
            "coincide_estado": coincide_estado,
            "verificacion_documental": "pendiente",
            "resultado": resultado
        }

        resultados.append(registro)

        print("-" * 60)
        print(f"Caso: {caso['id']}")
        print(f"Esperado: {caso['esperado']}")
        print(f"Observado: {resultado['estado']}")
        print(f"Fragmentos: {resultado['cantidad']}")
        print(
            "Estado coincide:",
            "SI" if coincide_estado else "NO"
        )

    directorio = (
        Path(__file__).resolve().parent.parent
        / "evidencias" / "rag"
    )

    directorio.mkdir(parents=True, exist_ok=True)

    destino = directorio / nombre_archivo

    destino.write_text(
        json.dumps(
            resultados,
            ensure_ascii=False,
            indent=4
        ),
        encoding="utf-8"
    )

    print("=" * 60)
    print(f"Evidencia guardada en: {destino}")


if __name__ == "__main__":

    import argparse

    parser = argparse.ArgumentParser()

    parser.add_argument(
        "--salida",
        default="consultas_rag.json"
    )

    argumentos = parser.parse_args()

    ejecutar_consultas(argumentos.salida)