---
title: "¿Qué es aildb? Base de datos vectorial local para RAG"
description: "aildb es una base de datos vectorial local para búsqueda semántica y RAG: embeddings de llama.cpp integrados, un archivo .aildb portátil, sin daemon. CLI, MCP."
---

# ¿Qué es aildb?

**aildb** es una base de datos vectorial local basada en archivo, empaquetada en un único ejecutable portátil. Calcula embeddings de texto e imágenes localmente con `llama.cpp`, y escucha grabaciones y vídeos con `whisper.cpp`, ambos compilados directamente en el binario, almacena vectores, metadatos, texto y los archivos originales dentro de un solo archivo `.aildb` resistente a fallos y devuelve los registros más cercanos en milisegundos — con **cero daemons en segundo plano** y **sin servidores externos**.

Es la mitad de recuperación de un RAG (generación aumentada por recuperación) local: encuentra los pasajes que responden a una pregunta y dice dónde está cada uno, y un cliente de IA o un modelo propio escribe la respuesta a partir de ellos. Consulta [De un archivo de modelo a una respuesta con fuente](/es/docs/guides/model-to-answer).

## Principios fundamentales

1. **Un solo archivo portátil**: Todo lo que define un índice — vectores, campos de metadatos, fragmentos de texto opcionales, los bytes de cada archivo indexado, tablas de cuantización `int8`, grupos IVF, configuración y manifiesto de archivos — vive en un único archivo `.aildb`. Cópialo a otra máquina y funcionará al instante.
2. **Cero daemons**: No hay ningún servicio ejecutándose en segundo plano. La CLI, la app de escritorio y las sesiones MCP mapean el índice directamente desde disco y finalizan limpiamente.
3. **Embeddings integrados**: `llama.cpp` se compila desde el código fuente y se enlaza estáticamente al ejecutable. Indica un modelo GGUF local una sola vez y aildb calcula embeddings sin conexión en CPU, Vulkan, CUDA o Apple Metal.
4. **Más que texto**: un índice de directorio lee texto plano, PDF, libros de Excel y documentos de Word; con un modelo que calcula embeddings de imágenes también indexa imágenes PNG y JPEG y las escenas de los vídeos, y con un modelo de voz de `whisper.cpp` lo que se dice en grabaciones y vídeos. Cada resultado dice dónde está en su archivo: líneas, una página, celdas, un párrafo o un intervalo de tiempo.
5. **Tolerante a fallos y sin bloqueos para lectores**: Los escritores añaden segmentos y publican una raíz atómica verificada por CRC-32 bajo un bloqueo consultivo. Los lectores no adquieren bloqueos y nunca observan escrituras parciales.

## Dos repositorios, un solo motor

El proyecto se divide en dos repositorios de código abierto bajo la **Apache License 2.0**:

| Repositorio | Qué ofrece |
|---|---|
| [`nighttware/aildb`](https://github.com/nighttware/aildb) | Librería Rust (`aildb`), formato binario de archivo único, motor de embeddings `llama.cpp`, motor de voz `whisper.cpp`, CLI (`aildb`), servidor MCP (`aildb mcp`) y `Containerfile`. |
| [`nighttware/aildb-desktop`](https://github.com/nighttware/aildb-desktop) | Cliente de escritorio nativo (`aildb-desktop`, creado con `iced`) que integra la librería `aildb` directamente, además del instalador multiplataforma con detección de GPU (`aildb-installer`). |

Nada del motor de almacenamiento o de embeddings se duplica en `aildb-desktop`: la aplicación invoca la librería Rust `aildb` directamente y lee/escribe exactamente los mismos archivos `.aildb` que la CLI.

## Cuatro formas de usar aildb

- **Aplicación de Escritorio (`aildb-desktop`)**: Consulta carpetas en lenguaje natural con un lienzo conversacional y una vista previa de cada resultado — texto, una imagen, las celdas de una hoja, un pasaje de un documento o el fotograma de una escena de vídeo —, configura y supervisa indexaciones, inspecciona archivos `.aildb`, compila índices vectoriales y copia fragmentos MCP con un clic.
- **Línea de Comandos (`aildb`)**: Comandos con salida JSON Lines (`index`, `search`, `build`, `embed`, `devices`, `check`, `compact`, `original`) pensados para scripts Unix y automatización CI.
- **Servidor MCP (`aildb mcp`)**: Expone cualquier carpeta indexada o snapshot vectorial como herramienta local `search` para agentes de IA como **Claude Code** y **Codex** por stdio.
- **Librería Rust (`aildb`)**: Integra búsqueda vectorial local, indexación de directorios y embeddings GGUF directamente dentro de tus aplicaciones Rust 2024.

## Siguientes pasos

- [Instala aildb](/es/docs/getting-started/installation) mediante el instalador guiado, modo silencioso o compilando desde el código fuente.
- Sigue el [Inicio Rápido de 5 minutos](/es/docs/getting-started/quickstart) para indexar y buscar tu primer proyecto.
