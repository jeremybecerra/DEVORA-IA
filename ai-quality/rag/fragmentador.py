import re

if __package__:
    from .cargador import cargar_documentos
else:
    from cargador import cargar_documentos


PATRON_ENCABEZADO = re.compile(r"^#{1,6}\s+(.+)$")


def dividir_secciones(contenido):
    """
    Divide un documento Markdown por encabezados,
    conservando el contenido y las líneas de origen.
    """

    secciones = []
    titulo_actual = "Introducción"
    lineas_actuales = []
    inicio = 1
    dentro_codigo = False

    lineas = contenido.splitlines()

    for numero, linea in enumerate(lineas, start=1):

        if linea.strip().startswith("```"):
            dentro_codigo = not dentro_codigo

        encabezado = (
            PATRON_ENCABEZADO.match(linea)
            if not dentro_codigo
            else None
        )

        if encabezado:

            if any(l.strip() for l in lineas_actuales):
                secciones.append({
                    "seccion": titulo_actual,
                    "lineas": lineas_actuales,
                    "inicio": inicio
                })

            titulo_actual = encabezado.group(1)
            lineas_actuales = [linea]
            inicio = numero

        else:
            lineas_actuales.append(linea)

    if any(l.strip() for l in lineas_actuales):
        secciones.append({
            "seccion": titulo_actual,
            "lineas": lineas_actuales,
            "inicio": inicio
        })

    return secciones


def dividir_bloques(seccion, max_caracteres=1800):
    """
    Divide secciones extensas en bloques de tamaño
    manejable sin cortar líneas individuales.
    """

    if max_caracteres <= 0:
        raise ValueError("El tamaño debe ser positivo.")

    bloques = []
    acumulado = []
    longitud = 0
    inicio = seccion["inicio"]

    for indice, linea in enumerate(seccion["lineas"]):

        numero = seccion["inicio"] + indice

        if acumulado and longitud + len(linea) + 1 > max_caracteres:

            bloques.append({
                "contenido": "\n".join(acumulado),
                "linea_inicio": inicio,
                "linea_fin": numero - 1
            })

            acumulado = []
            longitud = 0
            inicio = numero

        acumulado.append(linea)
        longitud += len(linea) + 1

    if acumulado:

        bloques.append({
            "contenido": "\n".join(acumulado),
            "linea_inicio": inicio,
            "linea_fin": (
                seccion["inicio"] + len(seccion["lineas"]) - 1
            )
        })

    return bloques


def fragmentar_documentos(documentos):
    """
    Genera fragmentos identificables y trazables
    para su posterior recuperación documental.
    """

    fragmentos = []

    for documento in documentos:

        contador = 1

        secciones = dividir_secciones(
            documento["contenido"]
        )

        for seccion in secciones:

            bloques = dividir_bloques(seccion)

            for bloque in bloques:

                if not bloque["contenido"].strip():
                    continue

                fragmento = {
                    "id": f"{documento['id']}-F{contador:03d}",
                    "documento_id": documento["id"],
                    "titulo": documento["titulo"],
                    "fuente": documento["origen"],
                    "version": documento["version"],
                    "seccion": seccion["seccion"],
                    "linea_inicio": bloque["linea_inicio"],
                    "linea_fin": bloque["linea_fin"],
                    "contenido": bloque["contenido"]
                }

                fragmentos.append(fragmento)
                contador += 1

    return fragmentos


if __name__ == "__main__":

    documentos = cargar_documentos()
    fragmentos = fragmentar_documentos(documentos)

    print("=" * 60)
    print("DEVORA-IA - FRAGMENTACION DOCUMENTAL")
    print("=" * 60)

    print(f"Documentos procesados: {len(documentos)}")
    print(f"Fragmentos generados: {len(fragmentos)}")

    for documento in documentos:

        cantidad = sum(
            1 for fragmento in fragmentos
            if fragmento["documento_id"] == documento["id"]
        )

        print(f"{documento['id']}: {cantidad} fragmentos")

    print("\nPRIMEROS CINCO FRAGMENTOS")

    for fragmento in fragmentos[:5]:

        print("-" * 60)
        print(f"ID: {fragmento['id']}")
        print(f"Fuente: {fragmento['fuente']}")
        print(f"Version: {fragmento['version']}")
        print(f"Seccion: {fragmento['seccion']}")
        print(
            f"Lineas: {fragmento['linea_inicio']}"
            f"-{fragmento['linea_fin']}"
        )
        print(f"Caracteres: {len(fragmento['contenido'])}")
        print(fragmento["contenido"][:200])

    print("=" * 60)
    print("Fragmentacion completada correctamente.")