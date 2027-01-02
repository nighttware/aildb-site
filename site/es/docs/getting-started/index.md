---
title: "¿Qué es aildb? Base de datos vectorial local para RAG"
description: "aildb es una base de datos vectorial local para búsqueda semántica y RAG: embeddings de llama.cpp integrados, un archivo .aildb portátil, sin daemon. CLI, MCP."
---

# ¿Qué es aildb?

**aildb** es una base de datos vectorial local en un único archivo. Calcula embeddings de textos e imágenes con `llama.cpp` y transcribe grabaciones y vídeos con `whisper.cpp`, ambos compilados en el ejecutable. No necesita servidor ni deja procesos en segundo plano.

En RAG (generación aumentada por recuperación), aildb hace la recuperación: encuentra los pasajes que responden a una pregunta y dice dónde está cada uno. La respuesta la escribe un cliente de IA o un modelo propio. Consulta [De un archivo de modelo a una respuesta con fuente](/es/docs/guides/model-to-answer).

## Principios fundamentales

1. **Un solo archivo portátil**: El `.aildb` guarda los vectores, los metadatos, el texto, una copia de cada archivo indexado y la configuración. Para llevar un índice a otra máquina, copia el archivo.
2. **Cero daemons**: La CLI, la app de escritorio y el servidor MCP leen el índice desde el disco y terminan al acabar.
3. **Embeddings integrados**: Indica un archivo de modelo GGUF una vez. aildb calcula los embeddings sin conexión, en CPU, Vulkan, CUDA o Apple Metal.
4. **Más que texto**: Cada resultado dice dónde está en su archivo: líneas, una página, celdas, un párrafo o un intervalo de tiempo. Un índice de directorio lee:
   - texto plano, PDF, libros de Excel y documentos de Word;
   - imágenes PNG y JPEG y las escenas de los vídeos, con un modelo que calcula embeddings de imágenes;
   - lo que se dice en grabaciones y vídeos, con un modelo de voz de `whisper.cpp`.
5. **Tolerante a fallos y sin bloqueos para lectores**: Los escritores añaden segmentos y publican una raíz atómica verificada por CRC-32 bajo un bloqueo consultivo. Los lectores no adquieren bloqueos y nunca observan escrituras parciales.

## Dos repositorios, un solo motor

Los dos repositorios son de código abierto, bajo la **Apache License 2.0**:

| Repositorio | Qué ofrece |
|---|---|
| [`nighttware/aildb`](https://github.com/nighttware/aildb) | Librería Rust (`aildb`), formato binario de archivo único, motor de embeddings `llama.cpp`, motor de voz `whisper.cpp`, CLI (`aildb`), servidor MCP (`aildb mcp`) y `Containerfile`. |
| [`nighttware/aildb-desktop`](https://github.com/nighttware/aildb-desktop) | Cliente de escritorio nativo (`aildb-desktop`, creado con `iced`) que integra la librería `aildb` directamente, además del instalador multiplataforma con detección de GPU (`aildb-installer`). |

La aplicación de escritorio y la CLI leen y escriben los mismos archivos `.aildb`.

## Cuatro formas de usar aildb

- **Aplicación de Escritorio (`aildb-desktop`)**: Indexa carpetas, busca en ellas en lenguaje natural y mira la vista previa de cada resultado. También verifica archivos `.aildb`, crea índices a partir de tus vectores y genera la configuración MCP para copiar.
- **Línea de Comandos (`aildb`)**: `index`, `search`, `build`, `embed`, `devices`, `check`, `compact`, `original` y `restore`, con salida en JSON Lines para scripts y CI.
- **Servidor MCP (`aildb mcp`)**: Da a **Claude Code**, **Codex** y otros clientes de IA una herramienta `search` sobre una carpeta indexada o un archivo `.aildb`.
- **Librería Rust (`aildb`)**: Búsqueda vectorial, indexación de directorios y embeddings GGUF dentro de tu programa.

## Siguientes pasos

- [Instala aildb](/es/docs/getting-started/installation) mediante el instalador guiado, modo silencioso o compilando desde el código fuente.
- Sigue el [Inicio Rápido de 5 minutos](/es/docs/getting-started/quickstart) para indexar y buscar tu primer proyecto.
