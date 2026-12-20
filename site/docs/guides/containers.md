---
title: "Run aildb in Docker or Podman"
description: "Build the aildb container image and index, search and serve MCP from mounted folders with Docker or Podman, including SELinux hosts and NVIDIA CUDA images."
---

# Docker & Podman

The `aildb` repository includes a multi-stage `Containerfile` that builds `aildb` from source without requiring Rust on your host and produces a lightweight Debian 12 runtime image containing `git` and the `aildb` binary.

## Building the image

From a checkout of [`nighttware/aildb`](https://github.com/nighttware/aildb):

```bash
make image                    # builds localhost/aildb:<version> and :latest
make image-check              # verifies the image offline (optional MODEL=FILE)
```

`make image` uses `podman` if available and falls back to `docker` (override with `CONTAINER=docker` or `TAG=my-aildb:dev`).

## Indexing and searching mounted folders

The container entrypoint is `aildb` and its working directory is `/work`. Mount your target directory at `/work` and your GGUF model directory read-only at `/models`:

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

- The `.aildb` file is stored directly inside `~/projects/mine` on your host — containers remain completely stateless and need no network access.
- Because `.aildb` records the model path as passed inside the container (`/models/...`), mount your models directory at the same container path on subsequent runs.
- With rootless **Podman**, files are already owned by your host user without `--user`. If you do pass `--user "$(id -u):$(id -g)"` with Podman, also include `--userns=keep-id` to avoid `Permission denied` on `.aildb.lock`.

## Running the MCP server in a container

Pass `-i` (interactive stdin) so the MCP client can speak JSON-RPC over stdio:

```bash
podman run --rm -i \
  -v ~/projects/mine:/work \
  -v ~/models:/models:ro \
  localhost/aildb mcp -d .
```

The MCP client keeps that single container alive for the duration of the session so the model is loaded only once.

## SELinux hosts (Fedora / RHEL / Rocky)

On SELinux-enforcing hosts, add `:z` to volume mounts so the container has permission to read and write `/work`:

```bash
podman run --rm \
  -v ~/projects/mine:/work:z \
  -v ~/models:/models:ro,z \
  localhost/aildb index . -m /models/nomic-embed-text-v1.5.Q4_K_M.gguf
```

::: warning Do not relabel `$HOME`
Avoid `:z` on your entire home directory. Mount a dedicated project/models subdirectory, or pass `--security-opt label=disable` for a single container run without changing host labels.
:::

## NVIDIA CUDA container image

Build a CUDA-enabled image using an NVIDIA CUDA devel base image:

```bash
make image \
  FEATURES=llama,whisper,video,cuda \
  BASE=docker.io/nvidia/cuda:13.3.1-devel-rockylinux8 \
  TAG=localhost/aildb-cuda:0.4.0
```

Run with NVIDIA Container Toolkit GPU passthrough (`--gpus all` for Docker, `--device nvidia.com/gpu=all` for Podman):

```bash
docker run --rm --gpus all \
  --user "$(id -u):$(id -g)" \
  -v ~/projects/mine:/work \
  -v ~/models:/models:ro \
  localhost/aildb-cuda index . -m /models/nomic-embed-text-v1.5.Q4_K_M.gguf
```

Check GPU visibility inside the container with `aildb devices` (or run `make image-check GPU=1`).
