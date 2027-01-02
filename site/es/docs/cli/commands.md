---
title: "Referencia de la CLI de aildb: comandos, salida JSON, estados"
description: "Todos los comandos de aildb — index, search, build, embed, mcp, devices, check, compact, restore — con opciones, salida JSON Lines y estados de salida."
---

# Referencia de CLI

`aildb` es un único ejecutable. Cada comando imprime **JSON Lines** (un objeto JSON por línea) en `stdout` y nada más. Los errores imprimen una única línea `aildb: <motivo>` en `stderr` y finalizan con un código de salida estructurado.

## Sinopsis de comandos

```text
aildb build FILE -r RECORDS [-v VECTORS] [-d N] [-m MEASURE] [--int8] [-g [N]]
aildb search FILE (-q QUERY | -x NUMBERS) [-k N] [-f FILTER]... [-p N | -r SHARE] [-t N] [--no-int8] [--data]
aildb index DIRECTORY [-m MODEL [--projector FILE]] [--image-tokens N]
                      [--speech-model FILE]
                      [--document-prefix TEXT] [--query-prefix TEXT]
                      [--lines N] [--bytes N] [--store on|off] [--groups on|off]
                      [--int8 on|off] [-t N] [--gpu-layers N] [--device NAME]
aildb index -r REPOSITORY [-o FILE] [-m MODEL] [...]
aildb search (DIRECTORY | FILE) (--text WORDS | --image FILE) [--stale] [-k N] [-f FILTER]...
                       [-p N | -r SHARE] [--min-score SCORE] [-t N] [--no-int8] [--data]
                       [--gpu-layers N] [--device NAME]
aildb mcp (-d DIRECTORY [--stale] | -s FILE [-m MODEL [--projector FILE] [--query-prefix TEXT]])
          [-t N] [--gpu-layers N] [--device NAME]
aildb embed -m MODEL [-p PREFIX] [--query] [-t N] [--gpu-layers N] [--device NAME]
            [--projector FILE] [--image-tokens N] [--image FILE]... [TEXT]...
aildb devices
aildb check FILE
aildb compact FILE [--compress]
aildb original FILE PATH -o OUTPUT
aildb restore FILE -o DIRECTORY
aildb --version
aildb --help
```

## Códigos de salida

| Código | Significado |
|---:|---|
| `0` | Éxito. |
| `2` | Argumentos inválidos o error de uso (uso enviado a `stderr`). |
| `3` | Archivo `.aildb` inválido, JSONL corrupto, vector inválido, dimensión incompatible o una imagen que no se puede leer como tal. |
| `4` | Error del sistema/I/O: archivo inexistente, permiso denegado, disco lleno o pipe cerrado. |
| `5` | Contención de bloqueo: otro proceso está escribiendo el mismo índice (`<index>.lock`). |
| `6` | Durabilidad sin confirmar: el índice se escribió, pero el SO no confirmó la sincronización en disco. |
| `7` | Error del motor de embeddings: archivo GGUF inválido/ausente, `--device` desconocido, búsqueda con `--image` en un índice sin proyector o fallo de `llama.cpp`. |

## Esquemas de salida

### `aildb build`

```json
{"records":1200,"dimension":768,"measure":"cosine","bytes":3781120}
```

### `aildb search`

Una línea por resultado, del más cercano al más lejano (`rank` empieza en `1`):

```json
{"rank":1,"score":0.8731268,"name":"src/store/reader.rs:41-80","fields":{"end":80,"language":"rust","path":"src/store/reader.rs","start":41},"source":{"path":"src/store/reader.rs","format":"text","lines":[41,80]},"data":"..."}
```

- `source` solo se imprime para un registro de un índice de directorio: el archivo al que pertenece el registro, el formato con el que se leyó y su lugar en él. Consulta [el origen de un resultado](/es/docs/cli/directory-indexing#the-source-of-a-result).
- `data` solo aparece con `--data` (y es `null` si el índice no guarda texto o no es UTF-8). Una imagen y una escena de vídeo no tienen texto.
- Las puntuaciones usan la representación decimal más corta que vuelve exactamente al mismo `binary32` IEEE-754.

### `aildb index`

```json
{"files":212,"records":1840,"added":2,"changed":1,"removed":0,"unchanged":209,"embedded":31,"passed_over":14,"rebuilt":false,"compacted":false,"git":true,"bytes":6120448,"originals":198,"images_skipped":0,"speech_skipped":0,"transcribed_ms":0,"partial":[{"path":"manuals/pump.pdf","pages":[2,17]}],"skipped":[{"path":"books/2019.xlsx","reason":"it is encrypted with a password, or of the format of Office before 2007"}],"incomplete":[{"path":"films/visit.webm","track":"sound","reason":"its sound is of a codec that is not read: opus"}]}
```

`partial` lista los PDF del índice con páginas que no se pudieron leer, cada uno con su `path` y los números de esas `pages`; es una lista vacía cuando se leyeron todas las páginas. La línea también tiene:

- `originals`: los archivos cuyos bytes guarda el índice.
- `images_skipped`: las imágenes que quedaron fuera porque el modelo del índice no calcula embeddings de imágenes.
- `speech_skipped`: las grabaciones y los vídeos que quedaron fuera porque el índice no tiene modelo de voz.
- `transcribed_ms`: los milisegundos de grabaciones y vídeos que esta ejecución escuchó.
- `skipped`: los archivos de los que su lector no pudo leer nada, cada uno con su `path` y un `reason`; la ejecución continúa con los demás.
- `incomplete`: las grabaciones y los vídeos que tienen registros y de los que una pista (`sound` o `pictures`) no se leyó entera, cada uno con el `reason`.

### `aildb check`

```json
{"version":1,"dimension":768,"measure":"cosine","records":1200,"removed":40,"segments":2,"groups":35,"int8":0,"sequence":3,"bytes":3904512,"tail":0,"sections":{"config":212,"manifest":4810},"attachments":0,"attached":0,"stored":0,"detached":0}
```

- `tail` indica bytes posteriores a la última raíz válida dejados por una escritura interrumpida. No constituye un fallo; el siguiente escritor los recorta automáticamente.
- `version` es la versión del formato del archivo, `1` o `2`.
- `attachments` cuenta los archivos cuyos bytes guarda un índice de directorio, `attached` sus bytes, `stored` los bytes que el índice tiene de ellos, menos cuando están comprimidos, y `detached` los bytes de los adjuntos que el índice ya no nombra, que `compact` libera.

### `aildb compact`

```json
{"records":1200,"bytes_before":3904512,"bytes_after":3781120}
```

Con `--compress`, los archivos que guarda el índice se comprimen sin pérdida, y los de los mismos bytes se guardan una sola vez. El nuevo archivo es de la versión 2 del formato: un aildb más antiguo, que solo lee la versión 1, lo rechaza, y ningún comando lo devuelve a la versión 1. Un índice de directorio nuevo ya es de la versión 2.

### `aildb original`

```json
{"path":"books/2026.xlsx","bytes":48213,"sha256":"5f2c..."}
```

`aildb original FILE PATH -o OUTPUT` escribe en `OUTPUT` los bytes que un índice de directorio guarda del archivo `PATH`, tal como era el archivo cuando se crearon sus registros. `FILE` es el archivo `.aildb` o el directorio indexado, y `PATH` es la ruta tal como la tienen los registros. No hace falta que el directorio exista: los bytes salen del índice. Un índice creado con `--store off` no guarda ninguno, y el comando termina con el código `3`.

### `aildb restore`

```json
{"files":2,"bytes":48961,"missing":[{"path":"tools/run.bin","reason":"the file gave no record, and the bytes of such a file are not kept"}]}
```

`aildb restore FILE -o DIRECTORY` escribe en `DIRECTORY` todos los archivos cuyos bytes guarda el índice, cada uno en su ruta. `FILE` es el archivo `.aildb` o el directorio indexado, y `DIRECTORY` es nuevo o está vacío: no se sobrescribe ningún archivo. `missing` lista los archivos del índice de los que no tiene los bytes, cada uno con el motivo en `reason`. Los permisos y la fecha de un archivo no se guardan, y un script no vuelve ejecutable.

### `aildb embed`

```json
{"vector":[0.024301,-0.0118,...]}
```

Lee argumentos posicionales `TEXT` o una línea por texto desde `stdin`. Devuelve vectores float32 sin normalizar, los textos en su orden. Con `--projector FILE`, el proyector de un modelo que calcula embeddings de imágenes, cada `--image FILE` (PNG o JPEG) también se procesa, en el mismo espacio que los textos. Una línea tiene un vector y nada que diga de qué es, así que solo el orden los distingue: **el vector de cada texto se imprime primero, y después el de cada imagen**, en el orden de las opciones `--image`, estén donde estén en el comando. Con una imagen y ningún `TEXT`, no se lee `stdin`.

### `aildb devices`

```json
{"name":"Vulkan1","kind":"gpu","backend":"Vulkan","description":"NVIDIA GeForce RTX 3050 Laptop GPU","memory":4294967296,"memory_free":3965911040}
```

## Variables de entorno

| Variable | Efecto |
|---|---|
| `AILDB_DEVICE` | Dispositivo predeterminado para `embed`, `index`, `search --text` y `mcp` cuando no se indica `--device` (ej. `gpu`, `cpu`, `Vulkan1`, `CUDA0`). |
