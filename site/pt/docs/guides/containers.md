---
title: "Rodar o aildb no Docker ou no Podman"
description: "Construa a imagem de contêiner do aildb e indexe, busque e sirva MCP em pastas montadas com Docker ou Podman, incluindo hosts com SELinux e imagens NVIDIA CUDA."
---

# Docker e Podman

O repositório `aildb` inclui um `Containerfile` multi-estágio que compila o `aildb` sem exigir Rust na máquina host e gera uma imagem Debian 12 enxuta contendo `git` e o binário `aildb`.

## Construindo a imagem

A partir de um clone de [`nighttware/aildb`](https://github.com/nighttware/aildb):

```bash
make image                    # gera localhost/aildb:<versao> e :latest
make image-check              # valida a imagem offline (opcional MODEL=ARQUIVO)
```

`make image` usa `podman` se disponível e recorre ao `docker` caso contrário (sobrescreva com `CONTAINER=docker` ou `TAG=meu-aildb:dev`).

## Indexando e buscando pastas montadas

O entrypoint do container é `aildb` e o diretório de trabalho é `/work`. Monte o diretório alvo em `/work` e a pasta de modelos GGUF em modo somente leitura em `/models`:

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

- O arquivo `.aildb` fica diretamente em `~/projects/mine` no host — o container não guarda estado nem precisa de rede.
- Como o `.aildb` registra o caminho do modelo visto dentro do container (`/models/...`), monte a pasta de modelos no mesmo caminho nas execuções futuras.
- No **Podman** rootless, os arquivos já pertencem ao usuário do host sem `--user`. Se passar `--user "$(id -u):$(id -g)"` no Podman, adicione `--userns=keep-id` para evitar `Permission denied` em `.aildb.lock`.

## Executando o servidor MCP em container

Passe `-i` para manter `stdin` aberto ao cliente MCP:

```bash
podman run --rm -i \
  -v ~/projects/mine:/work \
  -v ~/models:/models:ro \
  localhost/aildb mcp -d .
```

O cliente mantém esse único container vivo durante toda a sessão para carregar o modelo apenas uma vez.

## Hosts com SELinux (Fedora / RHEL / Rocky)

Em hosts com SELinux em modo enforcing, adicione `:z` aos volumes montados:

```bash
podman run --rm \
  -v ~/projects/mine:/work:z \
  -v ~/models:/models:ro,z \
  localhost/aildb index . -m /models/nomic-embed-text-v1.5.Q4_K_M.gguf
```

::: warning Não aplique `:z` em `$HOME`
Evite rotular todo o seu diretório home. Monte uma subpasta dedicada ou use `--security-opt label=disable` para a execução pontual sem alterar rótulos do host.
:::

## Imagem com NVIDIA CUDA

Compile uma imagem com CUDA usando a imagem base de desenvolvimento da NVIDIA:

```bash
make image \
  FEATURES=llama,whisper,video,cuda \
  BASE=docker.io/nvidia/cuda:13.3.1-devel-rockylinux8 \
  TAG=localhost/aildb-cuda:0.4.0
```

Execute com repasse de GPU via NVIDIA Container Toolkit (`--gpus all` no Docker ou `--device nvidia.com/gpu=all` no Podman):

```bash
docker run --rm --gpus all \
  --user "$(id -u):$(id -g)" \
  -v ~/projects/mine:/work \
  -v ~/models:/models:ro \
  localhost/aildb-cuda index . -m /models/nomic-embed-text-v1.5.Q4_K_M.gguf
```

Confirme a detecção da GPU com `aildb devices` dentro do container (ou via `make image-check GPU=1`).
