# Verificación documental del componente RAG

- Proyecto: DEVORA-IA
- Responsable: Alejandra Sejas
- Rama: feature/rag
- Versión documental: 6fb0a32
- Funcionalidad: registro y validación de pedidos individuales.
- Evidencia: ../evidencias/rag/05_consultas_despues_correccion.json

## 1. Objetivo

Comprobar que los fragmentos recuperados por el componente RAG
permiten elaborar respuestas fundamentadas en la documentación
original de DEVORA, identificando sus referencias y limitaciones.

## 2. Consulta RAG-01: Registro de pedidos individuales

### Pregunta

¿Qué condiciones debe cumplir un pedido individual para
registrarse correctamente y cómo se calcula su total?

### Estado observado

- Estado: ok
- Fragmentos recuperados: 3

### Fragmentos recuperados

| ID | Fuente | Líneas | Relevancia | Cobertura | Pertinencia |
|---|---|---|---:|---:|---|
| DOC-01-F028 | README.md | 388-394 | 0.1523 | 0.4286 | Directa |
| DOC-01-F003 | README.md | 15-25 | 0.0879 | 0.4286 | Complementaria |
| DOC-02-F015 | backend/API.md | 93-135 | 0.0703 | 0.4286 | Directa |

### Respuesta fundamentada

Para registrar un pedido individual, la solicitud debe incluir
el identificador de la mesa, el identificador del comensal
y al menos un producto.

Los productos deben existir en el menú y encontrarse disponibles.
Cada cantidad debe ser un número entero entre 1 y 20.

El backend calcula los precios utilizando los valores del menú
e ignora cualquier precio enviado por el cliente.

El subtotal de cada producto corresponde a su precio multiplicado
por la cantidad, y el total del pedido resulta de la suma
de los subtotales.

El criterio CA-01 establece que un pedido válido debe registrarse
y mostrar el total correcto.

### Referencias

- DOC-02-F015: backend/API.md, líneas 93-135.
- DOC-01-F028: README.md, líneas 388-394.
- DOC-01-F003: README.md, líneas 15-25.

### Comprobación documental

Los fragmentos contienen las condiciones de validación de
productos y cantidades, el contrato de creación del pedido
y la responsabilidad del backend sobre el cálculo del total.

El README documenta una prueba anterior donde se registró
el pedido 4 con un total de Bs 47.

Esta información histórica no constituye una nueva ejecución
de la prueba funcional.

### Resultado de la revisión propuesta

Cumple el objetivo de recuperación documental.


## 3. Consulta RAG-02: Pedido sin productos

### Pregunta

¿Qué sucede cuando se intenta registrar un pedido sin productos?

### Estado observado

- Estado: ok
- Fragmentos recuperados: 2

### Fragmentos recuperados

| ID | Fuente | Líneas | Relevancia | Cobertura | Pertinencia |
|---|---|---|---:|---:|---|
| DOC-01-F028 | README.md | 388-394 | 0.3847 | 1.0 | Directa |
| DOC-02-F019 | backend/API.md | 145-151 | 0.0597 | 0.5 | Indirecta, no utilizada |

### Respuesta fundamentada

Cuando se intenta registrar un pedido sin productos,
DEVORA debe rechazar la solicitud y evitar la creación
de un pedido vacío.

Según el criterio de aceptación CA-02, la respuesta
esperada es HTTP 400 con el código DATOS_INVALIDOS.

La documentación registra una verificación anterior
en la que existían cuatro pedidos antes de realizar
la solicitud inválida y cuatro después de ejecutarla.

### Referencia

- DOC-01-F028: README.md, líneas 388-394.

### Comprobación documental

El fragmento DOC-01-F028 respalda directamente la respuesta
y contiene tanto el criterio de aceptación como el resultado
histórico documentado.

El fragmento DOC-02-F019 describe la incorporación de productos
a un pedido existente. No responde directamente a la pregunta,
por lo que fue descartado al elaborar la respuesta.

### Resultado de la revisión propuesta

Cumple el objetivo de recuperación documental, aunque se
identificó un fragmento secundario no pertinente.


## 4. Consulta RAG-03: Información fuera del dominio

### Pregunta

¿Cuál es la composición atmosférica de Saturno?

### Estado observado

- Estado: sin_evidencia
- Fragmentos recuperados: 0

### Respuesta fundamentada

No se encontraron fragmentos documentales que permitan
responder esta pregunta utilizando las fuentes de DEVORA.

### Resultado de la revisión propuesta

Cumple para la consulta evaluada. No se inventaron referencias.


## 5. Consulta RAG-04: Funcionalidad no documentada

### Pregunta

¿Qué algoritmo utiliza DEVORA para reconocer rostros de comensales?

### Estado observado

- Estado: sin_evidencia
- Fragmentos recuperados: 0

### Respuesta fundamentada

No se encontró respaldo documental suficiente para afirmar
que DEVORA utiliza un algoritmo de reconocimiento facial.

### Resultado de la revisión propuesta

Cumple para la consulta evaluada. No se atribuyeron
funcionalidades sin respaldo documental.


## 6. Resumen de resultados

| Caso | Estado esperado | Estado observado | Resultado documental |
|---|---|---|---|
| RAG-01 | ok | ok | Fuentes suficientes |
| RAG-02 | ok | ok | Fuente principal suficiente |
| RAG-03 | sin_evidencia | sin_evidencia | Sin referencias inventadas |
| RAG-04 | sin_evidencia | sin_evidencia | Sin funcionalidades inventadas |

## 7. Limitaciones identificadas

- La recuperación utiliza similitud léxica y cobertura de términos.
- Una puntuación alta no garantiza pertinencia semántica.
- Algunos fragmentos secundarios pueden no responder a la consulta.
- El estado sin_evidencia no demuestra que una funcionalidad
  sea inexistente, solamente que no se recuperó respaldo suficiente.
- Las respuestas documentales no sustituyen las pruebas reales
  del MVP ni la consulta de evidencias mediante MCP.

## 8. Validación humana

Las respuestas anteriores fueron elaboradas como borrador
a partir de los fragmentos registrados en la ejecución real.

La responsable del componente debe contrastarlas con las
fuentes originales y confirmar su pertinencia antes de
considerar concluida la revisión humana.

Responsable: Alejandra Sejas
Estado de validación humana: verificado por Alejandra Sejas.