---
title: "Inicio rápido: búsqueda semántica local en cinco minutos"
description: "Indexa una carpeta y búscala en lenguaje natural en cinco minutos, desde la app de escritorio o la línea de comandos, y conéctala a Claude Code o Codex por MCP."
---

# Inicio Rápido

Pasa de cero a búsqueda semántica local e integración MCP con agentes de IA en cinco minutos.

## Camino A: Aplicación de Escritorio

1. **Abre `aildb-desktop`** desde el menú de aplicaciones o la terminal. Se inicia directamente en la vista **Search**.
2. **Abre una carpeta de proyecto**: Haz clic en **Open folder** (o pega la ruta de una carpeta existente en el campo de búsqueda y pulsa Enter).
3. **Indexa la carpeta**: Cambia a la pestaña **Index** en la barra lateral izquierda.
   - Si dejaste que `aildb-installer` descargara el modelo GGUF predeterminado, la ruta del modelo y sus prefijos ya estarán rellenos, y una línea sobre ellos dice qué modelo es (Qwen3-Embedding-0.6B con tarjeta gráfica, nomic-embed-text v1.5 solo con el procesador).
   - De lo contrario, pulsa **Browse** para elegir cualquier modelo GGUF local.
   - Para indexar imágenes y las escenas de los vídeos, indica el proyector de un modelo que calcula embeddings de imágenes; para indexar lo que se dice en grabaciones y vídeos, indica un modelo de voz de `whisper.cpp`. El instalador rellena ambos cuando los pides en su paso **Models**.
   - Pulsa **Index directory** y sigue el progreso en vivo mientras se fragmentan e indexan los archivos en `TU_CARPETA/.aildb`.
4. **Busca en lenguaje natural**: Vuelve a **Search**, escribe una pregunta (por ejemplo `"how does crash recovery work?"`) y pulsa Enter.
   - Haz clic en cualquier tarjeta de resultado para abrir la vista previa en el panel derecho: el texto de un pasaje, una imagen, las celdas de una hoja, un pasaje de un documento de Word o el fotograma de una escena de vídeo.
   - Abre **Options** en el compositor para ajustar el límite (`-k`), filtros de metadatos (ej. `language=rust`), `recall` o activar `No refresh`.
5. **Conecta un agente de IA**: Abre la pestaña **MCP** y pulsa **Copy** en la tarjeta de **Claude Code**, **Codex** o **JSON (`mcpServers`)**.

## Camino B: Línea de Comandos (CLI)

### 1. Indexa un directorio

Apunta `aildb index` a cualquier repositorio o carpeta indicando tu modelo GGUF una sola vez:

```bash
aildb index ~/src/project \
  -m ~/.local/share/aildb/models/nomic-embed-text-v1.5.Q4_K_M.gguf \
  --document-prefix "search_document: " \
  --query-prefix "search_query: "
```

La salida es una única línea JSON de resumen:

```json
{"files":212,"records":1840,"added":212,"changed":0,"removed":0,"unchanged":0,"embedded":1840,"passed_over":14,"rebuilt":false,"compacted":false,"git":true,"bytes":6120448,"originals":198,"images_skipped":0,"speech_skipped":0,"transcribed_ms":0,"partial":[],"skipped":[],"incomplete":[]}
```

El índice se guarda en `~/src/project/.aildb`, incluyendo la ruta del modelo, los prefijos, los hashes de los archivos rastreados y una copia de cada archivo indexado.

### 2. Busca con palabras

No necesitas volver a indicar el modelo. Cada búsqueda actualiza automáticamente archivos nuevos o modificados antes de puntuar:

```bash
aildb search ~/src/project \
  --text "what happens when a build is interrupted" \
  -k 5 --data
```

Filtra por lenguaje, prefijo de ruta o rango de líneas con `-f`:

```bash
aildb search ~/src/project \
  --text "atomic rename durability" \
  -f "language=rust" \
  -f "path^=src/store/" \
  -k 5 --data
```

Cada resultado se imprime en JSON Lines:

```json
{"rank":1,"score":0.8731268,"name":"src/store/writer.rs:41-80","fields":{"end":80,"language":"rust","path":"src/store/writer.rs","start":41},"source":{"path":"src/store/writer.rs","format":"text","lines":[41,80]},"data":"..."}
```

`source` (aildb 0.4.0) dice dónde está el registro en su archivo: las líneas de un texto, la página de un PDF, las celdas de una hoja, el párrafo de un documento de Word, el tamaño de una imagen o el intervalo de una grabación o un vídeo.

### 3. Imágenes, grabaciones y vídeos

Con un modelo que calcula embeddings de imágenes, indicado junto con su proyector, las imágenes PNG y JPEG de un directorio y las escenas de sus vídeos se indexan junto a sus textos; con un modelo de voz de `whisper.cpp`, también lo que se dice en sus grabaciones y vídeos:

```bash
aildb index ~/media \
  -m ~/models/Qwen3-VL-Embedding-2B-Q4_K_M.gguf \
  --projector ~/models/mmproj-Qwen3-VL-Embedding-2B-F16.gguf \
  --speech-model ~/models/ggml-small.bin

aildb search ~/media --text "a boat at sunset" -k 5
```

Una imagen se encuentra por lo que muestra, una escena por uno de sus fotogramas y una grabación por lo que se dijo. El `source` de una imagen tiene `width` y `height` y ningún intervalo; el de una escena y el de lo que se dijo tienen el intervalo en milisegundos, `start_ms` y `end_ms`, y una escena tiene también `frame_ms`.

### 4. Verifica la integridad

Comprueba cabeceras, segmentos y sumas CRC-32 de tu archivo `.aildb`:

```bash
aildb check ~/src/project/.aildb
```

### 5. Conecta con Claude Code o Codex vía MCP

Expón el mismo directorio indexado a tu agente de IA sin configuración adicional:

::: code-group

```bash [Claude Code]
claude mcp add aildb -- aildb mcp -d ~/src/project
```

```toml [Codex (~/.codex/config.toml)]
[mcp_servers.aildb]
command = "aildb"
args = ["mcp", "-d", "/home/tu/src/project"]
```

:::

## Siguientes pasos

- Explora las cinco vistas en la [Guía de Vistas de Escritorio](/es/docs/desktop/views).
- Aprende sobre fragmentación, documentos, imágenes, grabaciones, vídeos y actualización incremental en [Indexación de Directorios](/es/docs/cli/directory-indexing).
- Crea bases vectoriales personalizadas en [Índices Personalizados y Filtros](/es/docs/cli/custom-indexes).
- Configura la [Integración MCP](/es/docs/guides/mcp-integration) y [Embeddings y GPU](/es/docs/guides/embeddings-gpu).
