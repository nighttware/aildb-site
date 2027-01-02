---
title: "Indexar un directorio para búsqueda semántica con aildb index"
description: "aildb index indexa una carpeta de código, textos, PDF, Excel, Word, imágenes, grabaciones y videos en un solo archivo .aildb, actualizado de forma incremental."
---

# Indexación de Directorios y Búsqueda Semántica

`aildb index DIRECTORIO` crea el índice en `DIRECTORIO/.aildb`. Las ejecuciones siguientes leen solo lo que cambió. El archivo guarda también la configuración y una copia de cada archivo indexado, así que copiarlo copia el índice entero.

Para indexar un repositorio a partir de su dirección, sin clonarlo antes, consulta [Repositorios Git](/es/docs/cli/git-repositories).

## Crear y actualizar un índice

```bash
aildb index DIRECTORIO \
  -m /ruta/a/nomic-embed-text-v1.5.Q4_K_M.gguf \
  --document-prefix "search_document: " \
  --query-prefix "search_query: "
```

En ejecuciones posteriores puedes omitir todas las opciones ya guardadas:

```bash
aildb index DIRECTORIO
```

### Opciones

| Opción | Por defecto (índice nuevo) | Descripción |
|---|---|---|
| `-m, --model ARCHIVO` | Obligatorio la 1ª vez | Ruta al archivo de modelo GGUF. |
| `--projector ARCHIVO` | Ninguno | Proyector (GGUF) de un modelo que calcula embeddings de imágenes: con él se indexan las imágenes del directorio y las escenas de sus vídeos. |
| `--image-tokens N` | `576` | Máximo de tokens del modelo en que se convierte una imagen (`64..=4096`). |
| `--speech-model ARCHIVO` | Ninguno | Modelo de voz de `whisper.cpp`: con él se indexa lo que se dice en grabaciones y vídeos. Un nombre vacío lo quita. |
| `--document-prefix TEXTO` | `""` | Prefijo antepuesto a cada fragmento al indexar. |
| `--query-prefix TEXTO` | `""` | Prefijo antepuesto a las consultas en `search --text`. |
| `--lines N` | `40` | Máximo de líneas por fragmento (`>= 1`). |
| `--bytes N` | `1500` | Máximo de bytes UTF-8 por fragmento (`64..=65536`). |
| `--store on\|off` | `on` | Guarda el texto del fragmento en `data`, y los bytes de cada archivo como su original. |
| `--groups on\|off` | `on` | Agrupa segmentos de `>= 1024` registros en clusters IVF. |
| `--int8 on\|off` | `off` | Almacena vectores cuantizados de 8 bits para poda exacta más rápida. |
| `-t, --threads N` | `0` (todos los núcleos) | Hilos de CPU para embeddings (no se guarda en `.aildb`). |
| `--gpu-layers N` | Todas las capas | Capas enviadas a la GPU (`0` = solo CPU). |
| `--device NOMBRE` | Automático | Dispositivo de `aildb devices`, o `cpu` / `gpu` / `igpu`. |

### Resumen JSON de salida

```json
{"files":212,"records":1840,"added":2,"changed":1,"removed":0,"unchanged":209,"embedded":31,"passed_over":14,"rebuilt":false,"compacted":false,"git":true,"bytes":6120448,"originals":198,"images_skipped":0,"speech_skipped":0,"transcribed_ms":0,"partial":[{"path":"manuals/pump.pdf","pages":[2,17]}],"skipped":[{"path":"books/2019.xlsx","reason":"it is encrypted with a password, or of the format of Office before 2007"}],"incomplete":[{"path":"films/visit.webm","track":"sound","reason":"its sound is of a codec that is not read: opus"}]}
```

## Descubrimiento de archivos y formatos

- **Dentro de un repositorio Git**: Usa `git ls-files --cached --others --exclude-standard`, indexando archivos rastreados y no rastreados que respeten `.gitignore`.
- **Fuera de Git**: Recorre todos los archivos bajo `DIRECTORIO` excepto `.git/`.
- **Seguridad**: Nunca sigue enlaces simbólicos. Omite nombres no UTF-8. Normaliza rutas con `/` en todos los sistemas.
- **Texto UTF-8**: Cualquier archivo de texto UTF-8 válido. Archivos mayores de **1 MiB (1,048,576 bytes)** se leen en streaming en bloques de 64 KiB manteniendo la memoria acotada.
- **Documentos PDF**: Los archivos `.pdf` que empiezan por `%PDF-` se extraen página por página (`language="pdf"`, `start` y `end` con el número de página desde 1). Las páginas ilegibles o sin texto se omiten de forma segura.
- **PDF parciales**: un PDF con una página que no se pudo leer aparece en `partial`, con los números de las páginas que quedaron fuera, en cada ejecución y en la herramienta MCP; sus otras páginas se indexan y se buscan.
- **Libros de Excel y documentos de Word**: de un archivo `.xlsx` se leen las filas de sus hojas y de un archivo `.docx` sus títulos, párrafos y tablas, cortados en fragmentos. Cuál de los dos es un paquete lo dicen sus partes, no su nombre.
- **Imágenes**: con `--projector`, un archivo PNG o JPEG es un registro cuyo vector es el que el modelo da de la imagen, en el mismo espacio que los textos, de modo que las palabras encuentran una imagen por lo que muestra. Un modelo de textos deja fuera las imágenes y la ejecución las cuenta (`images_skipped`).
- **Grabaciones y vídeos**: un archivo WAV, MP3, FLAC, M4A, Ogg, MP4, MOV, MKV o WebM, por su nombre y sus primeros bytes.
  - Con `--speech-model`, `whisper.cpp` escucha su sonido tras un detector de voz, un minuto cada vez, y lo que se dice se convierte en fragmentos con sus intervalos. Se decodifican AAC, MP3, FLAC, Vorbis, ALAC y PCM; **Opus no**.
  - Con `--projector`, un vídeo se corta en escenas — en un corte, o tras dos segundos en los que cambió una parte de la imagen — y se calcula el embedding de un fotograma de cada escena, mostrado con el giro que indica el archivo. H.264 se decodifica con OpenH264 y VP9 con libvpx, ambos compilados dentro del ejecutable; VP8, HEVC y AV1 no se decodifican.
  - Un índice sin modelo de voz deja fuera las grabaciones y las cuenta (`speech_skipped`); una pista que no se leyó entera aparece en `incomplete`.
- **Archivos que un lector no puede leer**, como un libro de Excel cifrado, aparecen en `skipped` con un motivo, y la ejecución continúa.

## Reglas de fragmentación y metadatos

Cada fragmento respeta líneas completas hasta `--lines` (40) y `--bytes` (1500). Al superar la mitad de cualquiera de ambos límites, aildb prefiere cortar en la siguiente línea en blanco para no partir funciones o párrafos. Una línea en blanco no termina ningún fragmento de menos de 16 palabras, de modo que los títulos con los que empieza un texto se quedan con su primer párrafo.

Cada fragmento de un texto o de un PDF produce un registro con:

| Campo | Valor |
|---|---|
| `name` | `RUTA:INICIO-FIN` (líneas o páginas PDF desde 1) |
| `path` | Ruta relativa usando `/` |
| `start`, `end` | Líneas inicial y final enteras (o número de página en PDF) |
| `language` | Detectado por extensión (`rust`, `python`, `markdown`, `pdf` o `text`) |
| `data` | Texto del fragmento (salvo con `--store off`) |

Los registros de los demás formatos tienen los campos de su lugar en vez de líneas:

| Registro | Nombre | Campos además de `path` y `language` |
|---|---|---|
| Una imagen | `photos/sunset.png` | `width`, `height`; sin `data` |
| Lo que se dice | `talks/first.wav:speech:5000-7000` | `modality` = `speech`, `start_ms`, `end_ms`; `data` es lo que se dijo |
| Una escena de vídeo | `films/visit.mp4:visual:2000-4000` | `modality` = `visual`, `start_ms`, `end_ms`, `frame_ms`; sin `data` |

## El origen de un resultado {#the-source-of-a-result}

Un resultado de `aildb search` y de la herramienta MCP tiene un objeto `source`, hecho con los campos del registro, de modo que un programa que muestra un resultado no necesita saber qué campos tiene cada formato:

| Formato | `source` |
|---|---|
| Un texto | `{"path":"src/a.rs","format":"text","lines":[41,80]}` |
| Un PDF | `{"path":"manual.pdf","format":"pdf","page":7}` |
| Un libro de Excel | `{"path":"prices.xlsx","format":"xlsx","sheet":"Prices","cells":"A2:F40","rows":[2,40]}` |
| Un documento de Word | `{"path":"tools.docx","format":"docx","blocks":[3,7],"heading":"The tools"}`, y para las filas de una tabla `"table":{"number":1,"rows":[2,9]}` |
| Una imagen | `{"path":"photos/sunset.png","format":"png","width":640,"height":480}` |
| Lo que se dice | `{"path":"talks/a.mp3","format":"mp3","modality":"speech","start_ms":61250,"end_ms":75000}` |
| Una escena de vídeo | `{"path":"b.mp4","format":"mp4","modality":"visual","start_ms":3600000,"end_ms":3604000,"frame_ms":3601500}` |

Un intervalo va en milisegundos desde donde el archivo empieza a reproducirse; `end_ms` es el primer milisegundo que ya no le pertenece, y `frame_ms` es el instante del fotograma cuyo embedding se calculó.

## El original de un archivo

El índice guarda los bytes de cada archivo que tiene un registro en él, tal como eran cuando se crearon sus registros, como adjuntos dentro del mismo archivo `.aildb`. Un índice que se mueve, o cuyo directorio ya no existe, sigue teniendo la imagen, el libro de Excel o el documento al que pertenece un registro:

```bash
aildb original DIRECTORIO books/2026.xlsx -o /tmp/2026.xlsx
```

`aildb restore` los escribe todos en un directorio nuevo o vacío:

```bash
aildb restore DIRECTORIO/.aildb -o /tmp/project
```

En un índice nuevo los originales se comprimen sin pérdida, y los archivos de los mismos bytes se guardan una sola vez.

Con `--store off` el índice no guarda ni el texto de un fragmento ni el original de un archivo. Los originales que el índice ya no nombra permanecen en el archivo hasta que se compacta.

## Actualización incremental, lotes y compactación automática

- **Seguimiento stat + SHA-256**: Archivos sin cambios de tamaño y fecha se omiten sin leerlos. Los modificados se verifican con SHA-256 y solo se re-embedan si cambian sus bytes.
- **Publicación por lotes tolerante a fallos**: Ejecuciones largas publican un segmento cada ~**1,024 fragmentos**. Si interrumpes (`Ctrl+C` o **Stop**), lo publicado queda válido y la siguiente ejecución continúa con lo pendiente.
- **Compactación automática**: Si el índice supera **16 segmentos**, tiene **más registros eliminados que vivos** o más de la mitad de él son originales que ya no nombra, `aildb index` lo compacta automáticamente a un único segmento optimizado.
- **Cambios de configuración**: Cambiar los bytes del modelo (SHA-256) o los de su proyector, `--document-prefix`, `--lines`, `--bytes`, `--store`, o `--image-tokens` con un modelo que calcula embeddings de imágenes, reconstruye el índice (`"rebuilt":true`). Cambiar `--query-prefix`, `--groups`, `--int8` o mover el mismo modelo de ruta no requiere re-embedar. El modelo de voz es solo de las grabaciones: indicar otro vuelve a escuchar todas las grabaciones y no lee ningún otro archivo.
- **Un índice hecho por una versión anterior** se lee tal cual y conserva su versión del formato, en la que los archivos guardados no están comprimidos; `aildb compact FILE --compress` los comprime. La primera ejecución vuelve a leer, una sola vez, los archivos cuyo lector cambió.

## Buscar en un directorio con palabras

```bash
aildb search DIRECTORIO --text "where is the file lock acquired?" -k 5 --data
```

- Actualiza automáticamente el índice antes de buscar para incluir cambios aún sin commit.
- Usa `--stale` para omitir la actualización y consultar el `.aildb` publicado tal cual.
- Combina con [filtros de metadatos](/es/docs/cli/custom-indexes#filtros-de-metadatos--f), `-r / --recall`, `-p / --probes`, `--device` o `--threads`.
- Un archivo `.aildb` también se busca con palabras, tal cual y sin actualización: `aildb search ARCHIVO --text "..."`. El archivo del modelo debe estar donde dice el índice.
- `--min-score PUNTUACIÓN` imprime solo los registros con al menos esa puntuación, para índices de coseno o producto interno. Es opcional y no tiene valor por defecto: la puntuación es una similitud que compara resultados de un mismo modelo y una misma colección, no una probabilidad, y la evaluación del motor no encontró un umbral que separe una pregunta sin respuesta de una con respuesta.

## Buscar en un directorio con una imagen

```bash
aildb search DIRECTORIO --image photo.jpg -k 5
```

La imagen es un archivo PNG o JPEG de hasta 64 MiB. El índice necesita un proyector (`--projector`), y los resultados son las imágenes, las escenas de vídeo y los textos más cercanos a ella. Las demás opciones son las de `--text`, y una búsqueda admite solo una de las dos.
