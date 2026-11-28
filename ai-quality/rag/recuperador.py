import json
import re
import unicodedata

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

if __package__:
    from .cargador import cargar_documentos
    from .fragmentador import fragmentar_documentos
else:
    from cargador import cargar_documentos
    from fragmentador import fragmentar_documentos


UMBRAL_RELEVANCIA = 0.05
UMBRAL_COBERTURA = 0.40
TOP_K_PREDETERMINADO = 3
MINIMO_TERMINOS_COMUNES = 2
MINIMO_CARACTERES = 60


PALABRAS_VACIAS = {
    "a", "al", "algo", "ante", "como", "con",
    "cual", "cuales", "cuando", "de", "del",
    "desde", "donde", "el", "ella", "ellos",
    "en", "entre", "es", "esa", "ese", "esta",
    "este", "esto", "ha", "hay", "la", "las",
    "le", "lo", "los", "mas", "me", "mi",
    "muy", "nos", "o", "para", "pero", "por",
    "que", "se", "ser", "si", "sobre",
    "son", "su", "sus", "te", "tu", "un",
    "una", "uno", "y", "ya",
    "devora", "debe", "utiliza", "sucede",
    "intenta", "correctamente"
}


def normalizar_texto(texto):
    """
    Convierte el texto a minusculas y elimina tildes.
    """

    texto = unicodedata.normalize("NFKD", texto.lower())

    return "".join(
        caracter
        for caracter in texto
        if not unicodedata.combining(caracter)
    )


def normalizar_termino(termino):
    """
    Aplica reglas sencillas para reducir
    algunas variaciones de las palabras.
    """

    if len(termino) > 5 and termino.endswith("arse"):
        return termino[:-4]

    if len(termino) > 5 and termino.endswith("ar"):
        return termino[:-2]

    if len(termino) > 4 and termino.endswith("s"):
        return termino[:-1]

    return termino


def extraer_terminos(texto):
    """
    Obtiene terminos relevantes de un texto.
    """

    texto = normalizar_texto(texto)

    palabras = re.findall(r"\b[a-z0-9]+\b", texto)

    return [
        normalizar_termino(palabra)
        for palabra in palabras
        if palabra not in PALABRAS_VACIAS
        and len(palabra) >= 3
    ]


def preparar_texto(texto):
    """
    Prepara el texto para la vectorizacion.
    """

    return " ".join(extraer_terminos(texto))


def calcular_cobertura(consulta, contenido):
    """
    Calcula la proporcion de terminos de la
    consulta presentes en el fragmento.
    """

    terminos_consulta = set(extraer_terminos(consulta))
    terminos_fragmento = set(extraer_terminos(contenido))

    if not terminos_consulta:
        return 0.0, []

    coincidencias = (
        terminos_consulta & terminos_fragmento
    )

    cobertura = (
        len(coincidencias) / len(terminos_consulta)
    )

    return cobertura, sorted(coincidencias)


class RecuperadorRAG:
    """
    Recuperador documental con TF-IDF,
    similitud coseno y cobertura de terminos.
    """

    def __init__(self):

        self.documentos = cargar_documentos()

        fragmentos_originales = fragmentar_documentos(
            self.documentos
        )

        self.fragmentos = [
            fragmento
            for fragmento in fragmentos_originales
            if len(fragmento["contenido"].strip())
            >= MINIMO_CARACTERES
        ]

        if not self.fragmentos:
            raise ValueError(
                "No existen fragmentos documentales validos."
            )

        self.vectorizador = TfidfVectorizer(
            preprocessor=preparar_texto,
            ngram_range=(1, 2),
            sublinear_tf=True
        )

        textos = [
            fragmento["contenido"]
            for fragmento in self.fragmentos
        ]

        self.matriz_documental = (
            self.vectorizador.fit_transform(textos)
        )

    def recuperar(
        self,
        consulta,
        top_k=TOP_K_PREDETERMINADO,
        umbral=UMBRAL_RELEVANCIA
    ):

        if not isinstance(consulta, str):
            raise TypeError(
                "La consulta debe ser un texto."
            )

        consulta = consulta.strip()

        if not consulta:
            raise ValueError(
                "La consulta no puede estar vacia."
            )

        if type(top_k) is not int or top_k <= 0:
            raise ValueError(
                "top_k debe ser un entero positivo."
            )

        if not 0 <= umbral <= 1:
            raise ValueError(
                "El umbral debe estar entre 0 y 1."
            )

        vector_consulta = self.vectorizador.transform(
            [consulta]
        )

        similitudes = cosine_similarity(
            vector_consulta,
            self.matriz_documental
        ).flatten()

        resultados = []

        for indice, similitud in enumerate(similitudes):

            similitud = float(similitud)

            if similitud <= 0 or similitud < umbral:
                continue

            fragmento = dict(self.fragmentos[indice])

            cobertura, coincidencias = calcular_cobertura(
                consulta,
                fragmento["contenido"]
            )

            if cobertura < UMBRAL_COBERTURA:
                continue

            if len(coincidencias) < MINIMO_TERMINOS_COMUNES:
                continue

            puntuacion = (
                0.7 * similitud + 0.3 * cobertura
            )

            fragmento["relevancia"] = round(
                similitud, 4
            )

            fragmento["cobertura"] = round(
                cobertura, 4
            )

            fragmento["terminos_coincidentes"] = (
                coincidencias
            )

            fragmento["puntuacion_final"] = round(
                puntuacion, 4
            )

            resultados.append(fragmento)

        resultados.sort(
            key=lambda fragmento: fragmento["puntuacion_final"],
            reverse=True
        )

        resultados = resultados[:top_k]

        if not resultados:

            return {
                "estado": "sin_evidencia",
                "consulta": consulta,
                "mensaje": (
                    "No se encontraron fragmentos con "
                    "similitud y cobertura suficientes."
                ),
                "fragmentos": [],
                "cantidad": 0
            }

        return {
            "estado": "ok",
            "consulta": consulta,
            "mensaje": (
                "Se recuperaron fragmentos candidatos. "
                "Su suficiencia debe verificarse antes "
                "de formular una conclusion."
            ),
            "fragmentos": resultados,
            "cantidad": len(resultados)
        }


_instancia_recuperador = None


def recuperar_contexto(
    consulta,
    top_k=TOP_K_PREDETERMINADO
):

    global _instancia_recuperador

    if _instancia_recuperador is None:
        _instancia_recuperador = RecuperadorRAG()

    return _instancia_recuperador.recuperar(
        consulta,
        top_k=top_k
    )


if __name__ == "__main__":

    consulta = input(
        "Ingrese una consulta sobre DEVORA: "
    )

    resultado = recuperar_contexto(consulta)

    print(
        json.dumps(
            resultado,
            ensure_ascii=False,
            indent=4
        )
    )