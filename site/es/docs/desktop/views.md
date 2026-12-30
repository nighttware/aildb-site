---
title: "Vistas de aildb-desktop: Search, Index, Browser, Build, MCP"
description: "Las cinco vistas de aildb-desktop: búsqueda semántica con vista previa de textos, imágenes, hojas y escenas de video, indexación, verificación, build y MCP."
---

# Guía de Vistas de Escritorio

`aildb-desktop` organiza cada flujo de trabajo en cinco vistas dedicadas en la barra lateral izquierda.

## 1. Search

Pregunta a una fuente y lee lo que tiene, una pregunta debajo de otra.

<ThemeImage
  dark="/images/shots/search-feed-dark.png"
  light="/images/shots/search-feed-light.png"
  alt="Vista Search de aildb-desktop con panel de vista previa"
  caption="Vista Search en modos oscuro y claro, con los registros encontrados para cada pregunta y la vista previa de uno."
/>

- **Directorios**: Escribe preguntas en lenguaje natural en la barra inferior, que muestra el nombre de la fuente consultada. Por defecto, actualiza los archivos modificados antes de puntuar (igual que `aildb search DIRECTORIO --text`) y mantiene el modelo GGUF en memoria entre búsquedas del mismo directorio.
- **Archivos (`.aildb`)**: Introduce un vector separado por comas como `0.25, -1.0, 0.5`.
- **Búsqueda por imagen**: en un directorio indexado con proyector, elige un archivo PNG o JPEG con **Picture**, o suéltalo en la ventana, para encontrar lo que se le parece. Una búsqueda es de palabras o de una imagen, no de ambas.
- **Opciones (`Options`)**: abre una fila sobre los botones de la barra:
  - **Limit (`-k`)**: Número máximo de resultados.
  - **Filters (`-f`)**: Uno o más filtros de metadatos (ej. `language=rust`, `path^=src/`).
  - **Recall (`-r`)**: Fracción opcional `(0, 1]` para índices agrupados.
  - **No refresh (`--stale`)**: Omite la comprobación del disco y consulta el `.aildb` actual al instante.
  - **Least score**: Opcional. Cuando ningún resultado la alcanza, el turno lo dice, y **Show them anyway** lista los resultados por debajo de ella.
- **Cuánto vale un resultado**: bajo el último turno, una línea explica la puntuación — una similitud dentro de un modelo y una colección, no una probabilidad. El turno avisa cuando el índice no se pudo actualizar porque otro proceso lo estaba escribiendo, y un resultado de un PDF con páginas no leídas dice cuáles. La vista previa une las líneas de prosa cortadas, desplaza el código, y tiene **Copy** (el pasaje bajo su archivo y rango de líneas o página) y **Open file**.
- **Historial**: cada fuente guarda sus preguntas mientras la ventana está abierta; la pregunta que envías va a la parte superior de la vista y se queda ahí mientras desplazas sus registros. **New search** empieza de nuevo. Las opciones activas se escriben bajo la barra, con un único **Clear**.
- **Resultados y vista previa**: Bajo cada pregunta está cuántos registros se encontraron y con qué modelo, y después una fila para cada uno: su posición, el archivo, su lugar y su lenguaje, un extracto y su puntuación. Haz clic en cualquier fila para abrir o actualizar la vista previa a la derecha.
- **Una vista previa para cada formato**: el lugar de un resultado es lo que el motor dice del registro — las líneas de un texto, la página de un PDF, la hoja y las celdas de un libro de Excel, el título y los párrafos o las filas de tabla de un documento de Word, el ancho y el alto de una imagen. La vista previa lo dibuja en consecuencia: una imagen ajustada al panel, con **Zoom** y **Fit**; las filas de una hoja o de una tabla como una cuadrícula cuyos encabezados permanecen a la vista; un pasaje de un documento bajo su título. La fila de una imagen la muestra en pequeño a su izquierda. Se leen de la copia del archivo que guarda el índice, así que un índice movido fuera de su directorio las sigue mostrando.
- **Grabaciones y vídeos**: un resultado tiene un intervalo donde otro tiene líneas — `speech, 0:01:05–0:01:20` con lo que se escuchó como texto, o `scene, 0:02:00–0:02:30` con `frame at 0:02:01`. La vista previa de una escena dibuja su fotograma tal como se muestra el vídeo. Se decodifican todos los fotogramas anteriores, así que el fotograma de una escena tardía de un vídeo largo tarda un rato.
- **Lo que el índice dejó fuera**: un turno dice cuántas imágenes quedaron fuera porque el modelo no tiene proyector, cuántas grabaciones y vídeos porque el índice no tiene modelo de voz, los archivos que un lector no pudo leer y las pistas que no se leyeron enteras.
- **Re-ejecución rápida**: Tras cambiar opciones, enviar la pregunta vacía vuelve a ejecutar la consulta anterior.

## 2. Index

Configura y supervisa la indexación incremental de directorios.

<ThemeImage
  dark="/images/shots/index-dark.png"
  light="/images/shots/index-light.png"
  alt="Vista Index de aildb-desktop"
  caption="Vista Index con ajustes del modelo GGUF, el proyector y el modelo de voz, parámetros de fragmentación y lo que hizo la última ejecución."
/>

- **Embedding Model**: Introduce o pulsa **Browse** para seleccionar un modelo GGUF, además de `Document prefix` y `Query prefix` (ej. `search_document: ` y `search_query: ` para `nomic-embed-text`).
- **Projector of a model of images** (opcional): con él se indexan las imágenes del directorio y las escenas de sus vídeos, como hace `--projector`.
- **Model of speech of whisper.cpp** (opcional): con él se indexa lo que se dice en grabaciones y vídeos, como hace `--speech-model`. Mientras se escucha una grabación, la línea de progreso dice cuánto se escuchó, como `1:02:05 heard`.
- **Computed on**: el dispositivo que calcula los embeddings, entre los que encuentra el motor (como los lista `aildb devices`), o el que elija llama.cpp.
- **Una carpeta sin índice** se abre en esta vista, ya rellenada con el modelo del instalador o el usado por última vez, con una línea que dice cuál y por qué.
- **Chunking & Storage**:
  - `Lines per chunk` (por defecto `40`) y `Bytes per chunk` (por defecto `1500`).
  - **Keep text** (`--store`), **Groups** (`--groups`) y **8-bit integers** (`--int8`).
- **Progreso en vivo y Stop reanudable**: Pulsa **Index directory** para seguir la barra de progreso y los contadores. Pulsar **Stop** detiene limpiamente antes del siguiente lote de 1,024 fragmentos; lo publicado permanece válido en `.aildb` y la siguiente ejecución continúa desde el resto.
- **Última ejecución (`Last run`)**: Al terminar, la parte superior de la vista dice en frases lo que se hizo: el día de la ejecución, los pasajes y archivos del índice y su tamaño, lo que era nuevo, cambió o desapareció, lo que calculó el modelo, los PDF con páginas que no se leyeron y los archivos que no se pudieron leer con el porqué, cuánto tiempo escuchó la ejecución, y las pistas de grabaciones y vídeos que no se leyeron enteras.

## 3. Browser

Verifica la integridad del archivo e inspecciona todos los registros almacenados.

<ThemeImage
  dark="/images/shots/browser-dark.png"
  light="/images/shots/browser-light.png"
  alt="Vista Browser de aildb-desktop"
  caption="Vista Browser mostrando validación CRC-32 completa junto al inspector paginado de registros."
/>

- Ejecuta la misma validación completa que `aildb check`, mostrando dimensión, métrica, registros activos/eliminados, segmentos, grupos, segmentos `int8`, secuencia, bytes, tail y secciones de raíz.
- Lista registros de **200 en 200** con paginación instantánea sin volver a verificar el archivo.
- Haz clic en cualquier registro para inspeccionarlo en la vista previa de la derecha, dibujada como en **Search**: texto, una imagen, celdas, un pasaje o el fotograma de una escena. Pulsa **Check file** para revalidar bajo demanda.

## 4. Build

Compila archivos `.aildb` portátiles desde vectores precalculados y metadatos JSON Lines.

<ThemeImage
  dark="/images/shots/build-dark.png"
  light="/images/shots/build-light.png"
  alt="Vista Build de aildb-desktop"
  caption="Vista Build para compilar archivos .aildb a partir de registros JSONL y vectores binary32 opcionales."
/>

- Selecciona el archivo **Records (JSON Lines)**, el archivo opcional **Vectors (binary32)** y el destino **Output index file**.
- Configura **Dimension** (inferida si los registros incluyen vectores), **Measure** (`cosine`, `l2` o `dot`) y activa **8-bit integers** y/o **Groups**.
- Al terminar, el nuevo `.aildb` pasa a ser la fuente activa en la barra lateral.

## 5. MCP

Conecta la carpeta o archivo activo a agentes de IA sin redactar rutas a mano.

<ThemeImage
  dark="/images/shots/mcp-dark.png"
  light="/images/shots/mcp-light.png"
  alt="Vista MCP de aildb-desktop"
  caption="Vista MCP con configuraciones listas para copiar para Claude Code, Codex y clientes JSON."
/>

Incluye tres fragmentos, cada uno con un botón **Copy** que confirma la copia:

1. **Claude Code**: Comando `claude mcp add` correctamente escapado para tu shell (comillas simples POSIX en Linux/macOS; comillas simples seguras para PowerShell en Windows preservando barras invertidas y `$`).
2. **Codex (`~/.codex/config.toml`)**: Bloque TOML listo para pegar.
3. **JSON (`mcpServers`)**: Configuración JSON estándar para otros clientes MCP.

El comando apunta automáticamente al ejecutable `aildb` instalado junto a `aildb-desktop` si existe, o a `aildb` en `PATH`.
