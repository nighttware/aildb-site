---
title: "Vistas de aildb-desktop: Search, Index, Browser, Build, MCP"
description: "Las cinco vistas de aildb-desktop: búsqueda semántica con vista previa de textos, imágenes, hojas y escenas de video, indexación, verificación, build y MCP."
---

# Guía de Vistas de Escritorio

## 1. Search

<ThemeImage
  dark="/images/shots/search-feed-dark.webp"
  light="/images/shots/search-feed-light.webp"
  alt="Vista Search de aildb-desktop con panel de vista previa"
/>

### Preguntar

- **Un directorio** se busca en lenguaje natural. Los archivos nuevos y modificados se leen antes de la búsqueda.
- **Un archivo `.aildb`** de un directorio o repositorio también se busca en lenguaje natural, tal cual y sin actualización. Uno construido a partir de vectores se busca con un vector: `0.25, -1.0, 0.5`.
- **Una imagen** puede ser la pregunta cuando el índice se hizo con un proyector: elige un archivo PNG o JPEG en **Picture**, o suéltalo en la ventana.
- **New search** borra las preguntas de la fuente. Solo se guardan mientras la ventana está abierta.

### Resultados

La pregunta que envías va a la parte superior, con sus resultados debajo. Cada uno trae el archivo, el lugar en él, un extracto y la puntuación. Haz clic en un resultado para abrir la vista previa.

La puntuación compara resultados de un mismo modelo en una misma colección. No es una probabilidad.

Aparece un aviso junto a los resultados cuando:

- el índice no se pudo actualizar, porque otro proceso lo estaba escribiendo;
- quedaron fuera imágenes por falta de proyector, o grabaciones y vídeos por falta de modelo de voz;
- no se pudo leer un archivo, una página de un PDF o una pista de una grabación o un vídeo.

### Vista previa

La vista previa sale de la copia del archivo guardada en el índice, así que funciona aunque la carpeta original ya no exista. Un índice hecho sin el texto (`--store off`) no guarda copia que mostrar.

| Formato | Qué muestra |
|---|---|
| Texto y código | El pasaje y sus líneas |
| PDF | El pasaje y su página |
| Excel | Las celdas, en una cuadrícula con los encabezados a la vista |
| Word | El pasaje o la tabla, bajo su título |
| Imagen | La imagen, con **Zoom** y **Fit** |
| Grabación | Lo que se dijo y el intervalo, como `0:01:05–0:01:20` |
| Vídeo | El fotograma de la escena. Puede tardar al final de un vídeo largo |

**Copy** copia el pasaje con el archivo y el lugar. **Open file** abre el archivo.

### Opciones

| Opción | Qué hace | En la CLI |
|---|---|---|
| **Limit** | Número máximo de resultados | `-k` |
| **Filters** | Solo resultados con estos metadatos, como `language=rust` o `path^=src/` | `-f` |
| **Recall** | En un índice con grupos, cambia algo de precisión por velocidad. De 0 a 1 | `-r` |
| **No refresh** | Busca sin leer los archivos modificados | `--stale` |
| **Least score** | Muestra solo resultados con esta puntuación o más. Cuando no hay ninguno, **Show them anyway** lista los demás | `--min-score` |

Para repetir la última pregunta con otras opciones, cámbialas y pulsa **Search** con el campo vacío. **Clear** quita las opciones.

## 2. Index

<ThemeImage
  dark="/images/shots/index-dark.webp"
  light="/images/shots/index-light.webp"
  alt="Vista Index de aildb-desktop"
/>

Un directorio sin índice se abre aquí, ya rellenado con el modelo del instalador o el último usado.

- **Embedding model**: el archivo GGUF y los prefijos que pide. Para `nomic-embed-text` son `search_document: ` y `search_query: `.
- **Projector of a model of images** (opcional): indexa también las imágenes y las escenas de los vídeos.
- **Model of speech of whisper.cpp** (opcional): indexa también lo que se dice en grabaciones y vídeos.
- **Computed on**: el dispositivo que calcula los embeddings.
- **Chunking and storage**: el tamaño de cada fragmento (`40` líneas y `1500` bytes por defecto) y si el índice guarda el texto, grupos y enteros de 8 bits. Consulta [Indexación de Directorios](/es/docs/cli/directory-indexing).

**Index directory** inicia la ejecución. **Stop** la termina antes del siguiente lote de 1,024 fragmentos; lo ya indexado se conserva, y la siguiente ejecución continúa desde ahí.

Al final, **Last run** dice qué se indexó y lista los archivos que no se pudieron leer, con el motivo.

### Un repositorio Git

El icono de rama sobre las fuentes abre un formulario que crea el índice de un repositorio que no está en el disco:

1. Escribe la dirección o la ruta del repositorio.
2. Revisa el **File of the index** y el modelo, que ya vienen rellenados. Otro modelo tiene campos para sus propios prefijos.
3. Pulsa **Index repository**.

Si no indicas otro lugar, el archivo va a la carpeta `repositories`:

| Sistema | Carpeta |
|---|---|
| Linux | `~/.local/share/aildb/repositories` |
| macOS | `~/Library/Application Support/aildb/repositories` |
| Windows | `%LOCALAPPDATA%\Programs\aildb\repositories` |

Git debe estar instalado. Descarga el último commit, y la copia se elimina al terminar la ejecución. **Stop** tiene efecto cuando la copia ha llegado. El índice pasa a ser la fuente activa, e **Index repository**, en esta vista, lo actualiza.

El nombre y la contraseña de la dirección no se guardan. Para actualizar un índice que los necesita, escribe la dirección de nuevo en el formulario con el mismo archivo: conserva la configuración con la que se creó.

Un resultado de un repositorio no tiene **Open file**, porque sus archivos no están en el disco.

## 3. Browser

<ThemeImage
  dark="/images/shots/browser-dark.webp"
  light="/images/shots/browser-light.webp"
  alt="Vista Browser de aildb-desktop"
/>

Abrir un índice aquí verifica el archivo entero, como `aildb check`, y muestra sus números. **Check file** lo verifica de nuevo.

Los registros aparecen en páginas de 200. Haz clic en uno para ver su vista previa.

- **Restore files** escribe en una carpeta nueva o vacía los archivos que guarda el índice, y lista aquellos de los que no tiene los bytes.
- **Compact** escribe el índice de nuevo sin lo que se eliminó de él.
- **Compress files** aparece para un índice de la versión 1 del formato que guarda archivos. Pregunta antes: un aildb más antiguo no lee el índice después, y no se puede deshacer.

## 4. Build

<ThemeImage
  dark="/images/shots/build-dark.webp"
  light="/images/shots/build-light.webp"
  alt="Vista Build de aildb-desktop"
/>

Crea un archivo `.aildb` a partir de vectores que ya tienes:

1. Elige el archivo **Records (JSON Lines)** y, si los vectores no están en él, el archivo **Vectors (binary32)**.
2. Elige dónde guardarlo, en **Output index file**.
3. Define **Dimension**, que se infiere cuando los vectores están en los registros, y **Measure**: `cosine`, `l2` o `dot`.
4. Para un índice grande, activa **8-bit integers** y **Groups**.

El nuevo archivo pasa a ser la fuente activa. El formato de los registros está en [Índices Personalizados y Filtros](/es/docs/cli/custom-indexes).

## 5. MCP

<ThemeImage
  dark="/images/shots/mcp-dark.webp"
  light="/images/shots/mcp-light.webp"
  alt="Vista MCP de aildb-desktop"
/>

Copia la configuración de tu cliente:

- **Claude Code**: el comando `claude mcp add`, para el shell de Linux y macOS, o para PowerShell en Windows.
- **Codex**: el bloque para `~/.codex/config.toml`.
- **JSON (`mcpServers`)**: para otros clientes MCP.

Para un archivo `.aildb` que nombra su modelo, el comando lleva también el modelo, y el agente pregunta con palabras.

El comando usa el `aildb` instalado junto a la ventana o, si no está, el de `PATH`.
