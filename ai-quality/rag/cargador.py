import json
from pathlib import Path


DIRECTORIO_FUENTES = (
    Path(__file__).resolve().parent.parent / "fuentes_rag"
)


def cargar_documentos():
    """
    Carga los documentos originales de DEVORA junto
    con sus metadatos de identificación y procedencia.
    """

    ruta_catalogo = DIRECTORIO_FUENTES / "catalogo.json"

    with ruta_catalogo.open(encoding="utf-8-sig") as archivo:
        catalogo = json.load(archivo)

    documentos = []

    for fuente in catalogo:

        ruta_documento = DIRECTORIO_FUENTES / fuente["archivo"]

        contenido = ruta_documento.read_text(
            encoding="utf-8-sig"
        )

        if not contenido.strip():
            raise ValueError(
                f"El documento {fuente['archivo']} esta vacio."
            )

        documento = {
            "id": fuente["id"],
            "titulo": fuente["titulo"],
            "archivo": fuente["archivo"],
            "origen": fuente["origen"],
            "version": fuente["version"],
            "tipo": fuente["tipo"],
            "contenido": contenido
        }

        documentos.append(documento)

    return documentos


if __name__ == "__main__":

    documentos = cargar_documentos()

    print("=" * 50)
    print("DEVORA-IA - CARGA DOCUMENTAL RAG")
    print("=" * 50)
    print(f"Documentos cargados: {len(documentos)}")

    for documento in documentos:

        print("-" * 50)
        print(f"ID: {documento['id']}")
        print(f"Titulo: {documento['titulo']}")
        print(f"Origen: {documento['origen']}")
        print(f"Version: {documento['version']}")
        print(f"Caracteres: {len(documento['contenido'])}")

    print("=" * 50)
    print("Carga documental completada correctamente.")