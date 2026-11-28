# DEVORA-IA | Componente RAG

## 1. Información general

- Responsable: Alejandra Sejas.
- Proyecto: DEVORA-IA.
- Rama de desarrollo: feature/rag.
- Commit documental de referencia: 6fb0a32.
- Funcionalidad: registro y validación de pedidos individuales.

## 2. Objetivo

Implementar un mecanismo de recuperación documental que
permita consultar los requisitos y criterios de aceptación
de DEVORA, proporcionando fragmentos verificables al agente
de inteligencia artificial.

El componente trabaja de forma local y no modifica el
funcionamiento original del MVP.

## 3. Tecnologías utilizadas

- Python 3.13.2.
- Scikit-learn.
- TF-IDF.
- Similitud coseno.
- Markdown.
- JSON.
- Unittest.
- Git y GitHub.

## 4. Arquitectura

```mermaid
flowchart TD
    A[Fuentes documentales] --> B[Cargador]
    B --> C[Fragmentador Markdown]
    C --> D[Indice TF-IDF]
    E[Consulta del agente] --> F[Recuperador]
    D --> F
    F --> G[Filtro de similitud y cobertura]
    G --> H{Contexto suficiente}
    H -->|Si supera los filtros| I[Fragmentos y referencias]
    H -->|No supera los filtros| J[Sin evidencia]
    I --> K[Agente de IA]
    J --> K
```

El agente debe comprobar la pertinencia y suficiencia
de los fragmentos antes de formular una conclusión.

## 5. Fuentes documentales

| ID | Documento original | Version |
|---|---|---|
| DOC-01 | README.md | 6fb0a32 |
| DOC-02 | backend/API.md | 6fb0a32 |
| DOC-03 | backend/README.md | 6fb0a32 |

Los documentos se encuentran en fuentes_rag/ junto
con un catálogo que identifica su origen y versión.

## 6. Estructura del componente

```text
ai-quality/
├── fuentes_rag/
│   ├── catalogo.json
│   ├── DOC-01_README.md
│   ├── DOC-02_API.md
│   └── DOC-03_BACKEND.md
├── rag/
│   ├── __init__.py
│   ├── cargador.py
│   ├── fragmentador.py
│   ├── recuperador.py
│   ├── consultas.py
│   ├── ejemplo_integracion.py
│   ├── test_rag.py
│   ├── requirements.txt
│   ├── CONTRATO.md
│   ├── DEFECTOS.md
│   ├── VERIFICACION_DOCUMENTAL.md
│   └── README.md
└── evidencias/
    └── rag/
```

## 7. Instalación

Ejecutar desde la raíz del repositorio utilizando PowerShell.

```powershell
python -m venv ai-quality/.venv
```

Instalar las dependencias:

```powershell
.\ai-quality\.venv\Scripts\python.exe -m pip install -r ai-quality/rag/requirements.txt
```

No se requiere configurar una base de datos, utilizar
credenciales privadas ni contratar servicios externos.

## 8. Ejecución

### Carga documental

```powershell
.\ai-quality\.venv\Scripts\python.exe ai-quality/rag/cargador.py
```

### Fragmentación

```powershell
.\ai-quality\.venv\Scripts\python.exe ai-quality/rag/fragmentador.py
```

### Consulta interactiva

```powershell
.\ai-quality\.venv\Scripts\python.exe ai-quality/rag/recuperador.py
```

### Consultas automatizadas

```powershell
.\ai-quality\.venv\Scripts\python.exe ai-quality/rag/consultas.py --salida reproduccion_rag.json
```

Se recomienda utilizar un nombre de salida diferente
para cada reproducción y conservar las evidencias originales.

### Pruebas automatizadas

```powershell
.\ai-quality\.venv\Scripts\python.exe ai-quality/rag/test_rag.py
```

## 9. Integración con el agente

La interfaz pública del componente es:

```python
from rag import recuperar_contexto

resultado = recuperar_contexto(
    "¿Qué sucede cuando se registra un pedido sin productos?",
    top_k=3
)
```

El directorio ai-quality debe encontrarse en la ruta
de importación de Python.

El resultado contiene:

- estado
- consulta
- mensaje
- fragmentos
- cantidad

Cada fragmento conserva su identificación, fuente,
versión, sección, contenido, líneas originales
y puntuaciones de recuperación.

El contrato completo se encuentra en CONTRATO.md.

## 10. Parámetros de recuperación

| Parametro | Valor |
|---|---:|
| Umbral de similitud | 0.05 |
| Umbral de cobertura | 0.40 |
| Cantidad mínima de términos comunes | 2 |
| Longitud mínima del fragmento | 60 caracteres |
| Tamaño objetivo de fragmentación | 1800 caracteres |
| Top K predeterminado | 3 |
| Peso de similitud | 0.70 |
| Peso de cobertura | 0.30 |

Los parámetros fueron ajustados durante el desarrollo
a partir de los problemas observados en las consultas.

## 11. Resultados obtenidos

- 3 documentos originales procesados.
- 69 fragmentos generados antes del filtrado.
- 4 consultas de recuperación ejecutadas.
- 4 estados esperados obtenidos después de las correcciones.
- 12 pruebas automatizadas reportadas como aprobadas.
- 3 defectos o limitaciones documentados.

Estos resultados corresponden a las pruebas del componente
RAG y no acreditan por sí solos el funcionamiento del agente
ni la integración MCP.

## 12. Seguridad

- Recuperación documental de solo lectura.
- Sin acceso a bases de datos de producción.
- Sin credenciales privadas.
- Sin modificación automática del MVP.
- Exclusión del entorno virtual mediante .gitignore.
- Los textos recuperados se consideran datos no confiables.
- La interpretación de instrucciones ajenas a la tarea
  debe ser controlada por el agente.

## 13. Limitaciones

La recuperación se basa en coincidencias léxicas y no
garantiza comprensión semántica completa.

Algunos fragmentos secundarios pueden resultar poco
pertinentes, incluso cuando superan los filtros.

El estado ok indica que existen fragmentos candidatos,
no que una respuesta sea necesariamente correcta.

El estado sin_evidencia indica ausencia de contexto
recuperado suficiente, no inexistencia de una funcionalidad.

## 14. Limpieza del entorno

Para desactivar el entorno virtual, si está activado:

```powershell
deactivate
```

Si se desea eliminar el entorno virtual local del RAG:

```powershell
Remove-Item -Recurse -Force ai-quality/.venv
```

Realizar esta limpieza únicamente si el entorno virtual
no está siendo utilizado por otros componentes del equipo.

## 15. Documentación complementaria

- CONTRATO.md: interfaz de integración.
- DEFECTOS.md: problemas y correcciones.
- VERIFICACION_DOCUMENTAL.md: respuestas y revisión de fuentes.
- evidencias/rag/: registros de ejecuciones reales.