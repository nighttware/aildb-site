---
title: "Ejecutar aildb en Docker o Podman"
description: "Construye la imagen de contenedor de aildb e indexa, busca y sirve MCP en carpetas montadas con Docker o Podman, incluidos hosts con SELinux e imágenes NVIDIA CUDA."
---

# Docker y Podman

El repositorio `aildb` incluye un `Containerfile` multietapa que compila `aildb` sin requerir Rust en el host y genera una imagen ligera basada en Debian 12 con `git` y el binario `aildb`.

## Construir la imagen

Desde un clon de [`nighttware/aildb`](https://github.com/nighttware/aildb):

```bash
make image                    # construye localhost/aildb:<version> y :latest
make image-check              # verifica la imagen sin red (opcional MODEL=ARCHIVO)
```

`make image` utiliza `podman` si está presente y recurre a `docker` en caso contrario (puedes sobrescribir con `CONTAINER=docker` o `TAG=mi-aildb:dev`).

## Indexar y buscar carpetas montadas

El entrypoint del contenedor es `aildb` y su directorio de trabajo es `/work`. Monta tu carpeta en `/work` y tus modelos GGUF en modo solo lectura en `/models`:

::: code-group

```bash [Podman (rootless)]
podman run --rm \
  -v ~/projects/mine:/work \
  -v ~/models:/models:ro \
  localhost/aildb index . -m /models/nomic-embed-text-v1.5.Q4_K_M.gguf

podman run --rm \
  -v ~/projects/mine:/work \
  -v ~/models:/models:ro \
  localhost/aildb search . --text "where is the configuration read" -k 5 --data
```

```bash [Docker]
docker run --rm \
  --user "$(id -u):$(id -g)" \
  -v ~/projects/mine:/work \
  -v ~/models:/models:ro \
  localhost/aildb index . -m /models/nomic-embed-text-v1.5.Q4_K_M.gguf

docker run --rm \
  --user "$(id -u):$(id -g)" \
  -v ~/projects/mine:/work \
  -v ~/models:/models:ro \
  localhost/aildb search . --text "where is the configuration read" -k 5 --data
```

:::

- El archivo `.aildb` se guarda directamente en `~/projects/mine` en el host — los contenedores son totalmente sin estado y no requieren red.
- Dado que `.aildb` guarda la ruta del modelo vista dentro del contenedor (`/models/...`), monta la carpeta de modelos en la misma ruta en ejecuciones posteriores.
- En **Podman** rootless, los archivos ya pertenecen a tu usuario sin `--user`. Si pasas `--user "$(id -u):$(id -g)"` con Podman, añade también `--userns=keep-id` para evitar `Permission denied` en `.aildb.lock`.

## Ejecutar el servidor MCP en contenedor

Añade `-i` para mantener `stdin` abierto al cliente MCP:

```bash
podman run --rm -i \
  -v ~/projects/mine:/work \
  -v ~/models:/models:ro \
  localhost/aildb mcp -d .
```

El cliente mantiene ese contenedor activo durante toda la sesión para cargar el modelo una sola vez.

## Hosts con SELinux (Fedora / RHEL / Rocky)

En hosts con SELinux activo, añade `:z` a los montajes:

```bash
podman run --rm \
  -v ~/projects/mine:/work:z \
  -v ~/models:/models:ro,z \
  localhost/aildb index . -m /models/nomic-embed-text-v1.5.Q4_K_M.gguf
```

::: warning No apliques `:z` a `$HOME`
Evita reetiquetar tu directorio personal completo. Monta una subcarpeta dedicada o pasa `--security-opt label=disable` para una ejecución puntual sin modificar etiquetas del host.
:::

## Imagen con NVIDIA CUDA

Construye una imagen con CUDA usando la imagen base de desarrollo de NVIDIA:

```bash
make image \
  FEATURES=llama,whisper,video,cuda \
  BASE=docker.io/nvidia/cuda:13.3.1-devel-rockylinux8 \
  TAG=localhost/aildb-cuda:0.4.0
```

Ejecuta con acceso GPU mediante NVIDIA Container Toolkit (`--gpus all` en Docker o `--device nvidia.com/gpu=all` en Podman):

```bash
docker run --rm --gpus all \
  --user "$(id -u):$(id -g)" \
  -v ~/projects/mine:/work \
  -v ~/models:/models:ro \
  localhost/aildb-cuda index . -m /models/nomic-embed-text-v1.5.Q4_K_M.gguf
```

Verifica la visibilidad de la GPU con `aildb devices` dentro del contenedor (o mediante `make image-check GPU=1`).
