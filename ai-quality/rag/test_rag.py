import unittest

if __package__:
    from .cargador import cargar_documentos
    from .fragmentador import fragmentar_documentos
    from .recuperador import recuperar_contexto
else:
    from cargador import cargar_documentos
    from fragmentador import fragmentar_documentos
    from recuperador import recuperar_contexto


class PruebasRAG(unittest.TestCase):

    def test_01_carga_documental(self):

        documentos = cargar_documentos()

        self.assertGreaterEqual(len(documentos), 3)

        for documento in documentos:

            self.assertTrue(
                documento["contenido"].strip()
            )

            self.assertTrue(documento["origen"])
            self.assertTrue(documento["version"])

    def test_02_fragmentos_identificables(self):

        documentos = cargar_documentos()

        fragmentos = fragmentar_documentos(documentos)

        self.assertGreater(len(fragmentos), 0)

        identificadores = [
            fragmento["id"]
            for fragmento in fragmentos
        ]

        self.assertEqual(
            len(identificadores),
            len(set(identificadores))
        )

    def test_03_trazabilidad_documental(self):

        documentos = cargar_documentos()

        fragmentos = fragmentar_documentos(documentos)

        originales = {
            documento["id"]: documento
            for documento in documentos
        }

        for fragmento in fragmentos:

            documento = originales[
                fragmento["documento_id"]
            ]

            lineas = documento["contenido"].splitlines()

            inicio = fragmento["linea_inicio"] - 1
            fin = fragmento["linea_fin"]

            contenido_original = "\n".join(
                lineas[inicio:fin]
            )

            self.assertEqual(
                fragmento["contenido"],
                contenido_original
            )

    def test_04_consulta_pedido_valido(self):

        resultado = recuperar_contexto(
            "¿Qué condiciones debe cumplir un pedido "
            "individual para registrarse correctamente "
            "y cómo se calcula su total?"
        )

        self.assertEqual(
            resultado["estado"],
            "ok"
        )

        self.assertGreater(resultado["cantidad"], 0)

        contenido = " ".join(
            fragmento["contenido"]
            for fragmento in resultado["fragmentos"]
        ).lower()

        self.assertIn("total", contenido)

    def test_05_consulta_pedido_vacio(self):

        resultado = recuperar_contexto(
            "¿Qué sucede cuando se intenta "
            "registrar un pedido sin productos?"
        )

        self.assertEqual(
            resultado["estado"],
            "ok"
        )

        contenido = " ".join(
            fragmento["contenido"]
            for fragmento in resultado["fragmentos"]
        )

        self.assertIn("CA-02", contenido)
        self.assertIn("400", contenido)

    def test_06_consulta_fuera_de_dominio(self):

        resultado = recuperar_contexto(
            "¿Cuál es la composición "
            "atmosférica de Saturno?"
        )

        self.assertEqual(
            resultado["estado"],
            "sin_evidencia"
        )

        self.assertEqual(
            resultado["fragmentos"],
            []
        )

    def test_07_funcionalidad_no_documentada(self):

        resultado = recuperar_contexto(
            "¿Qué algoritmo utiliza DEVORA "
            "para reconocer rostros de comensales?"
        )

        self.assertEqual(
            resultado["estado"],
            "sin_evidencia"
        )

    def test_08_consulta_vacia(self):

        with self.assertRaises(ValueError):

            recuperar_contexto("")

    def test_09_tipo_consulta_invalido(self):

        with self.assertRaises(TypeError):

            recuperar_contexto(123)

    def test_10_top_k_invalido(self):

        with self.assertRaises(ValueError):

            recuperar_contexto(
                "Registro de pedidos",
                top_k=0
            )

    def test_11_limite_de_fragmentos(self):

        resultado = recuperar_contexto(
            "¿Qué sucede cuando se intenta "
            "registrar un pedido sin productos?",
            top_k=1
        )

        self.assertEqual(resultado["estado"], "ok")

        self.assertEqual(resultado["cantidad"], 1)

    def test_12_referencias_completas(self):

        resultado = recuperar_contexto(
            "¿Qué sucede cuando se intenta "
            "registrar un pedido sin productos?"
        )

        self.assertEqual(resultado["estado"], "ok")

        campos = [
            "id",
            "fuente",
            "version",
            "seccion",
            "linea_inicio",
            "linea_fin",
            "contenido",
            "relevancia",
            "cobertura",
            "puntuacion_final"
        ]

        for fragmento in resultado["fragmentos"]:

            for campo in campos:

                self.assertIn(campo, fragmento)

            self.assertLessEqual(
                fragmento["linea_inicio"],
                fragmento["linea_fin"]
            )


if __name__ == "__main__":

    import sys

    unittest.main(
        verbosity=2,
        testRunner=unittest.TextTestRunner(
            stream=sys.stdout,
            verbosity=2
        )
    )