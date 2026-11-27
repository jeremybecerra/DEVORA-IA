# Registro de defectos y mejoras del componente RAG

Responsable: Alejandra Sejas
Proyecto: DEVORA-IA
Rama: feature/rag
Commit documental de referencia: 6fb0a32

## DEF-RAG-01: Falso negativo en una consulta válida

### Descripción

La primera implementación del recuperador devolvió el estado
sin_evidencia ante una consulta relacionada con el registro de
pedidos individuales y el cálculo de su total, pese a existir
documentación sobre dicha funcionalidad.

### Resultado esperado

Recuperar fragmentos pertinentes de la documentación de DEVORA.

### Resultado observado

No se recuperaron fragmentos documentales.

### Causa probable

El umbral inicial de similitud de 0.12 resultó demasiado
restrictivo para la consulta evaluada.

### Corrección aplicada

Se redujo el umbral de similitud a 0.05 y se mejoró
el procesamiento de términos relevantes.

### Verificación

La consulta RAG-01 devolvió el estado ok después de los ajustes.

### Evidencias

- evidencias/rag/03_diagnostico_inicial.txt
- evidencias/rag/04_consultas_antes_correccion.json
- evidencias/rag/05_consultas_despues_correccion.json

### Estado

Corregido para el caso evaluado.


## DEF-RAG-02: Recuperación de fragmentos no pertinentes

### Descripción

Después de reducir el umbral de similitud, el recuperador
devolvió fragmentos ante consultas que no estaban respaldadas
por la documentación del proyecto.

### Resultado esperado

Devolver sin_evidencia ante consultas sin respaldo documental
suficiente.

### Resultado observado

Las consultas sobre Saturno y reconocimiento facial devolvieron
el estado ok con fragmentos que no respondían las preguntas.

### Causa identificada

Coincidencias léxicas aisladas y recuperación de fragmentos
demasiado cortos, incluyendo encabezados sin contenido suficiente.

### Corrección aplicada

Se incorporaron los siguientes mecanismos:

- Longitud mínima de los fragmentos.
- Normalización de términos.
- Cobertura mínima de términos de la consulta.
- Cantidad mínima de términos coincidentes.
- Puntuación combinada de similitud y cobertura.

### Verificación

Las consultas RAG-03 y RAG-04 devolvieron sin_evidencia
después de la corrección.

Las consultas RAG-01 y RAG-02 conservaron el estado ok.

### Evidencias

- evidencias/rag/04_consultas_antes_correccion.json
- evidencias/rag/05_consultas_despues_correccion.json
- evidencias/rag/06_pruebas_unitarias.txt

### Estado

Corregido para los casos evaluados.


## Limitaciones restantes

El recuperador utiliza técnicas de búsqueda léxica.

Una puntuación alta no garantiza que un fragmento responda
completamente a una pregunta.

Los resultados requieren validación documental por parte
del agente y revisión humana cuando corresponda.

Los ajustes realizados no garantizan la eliminación de
todos los falsos positivos y falsos negativos posibles.