---
title: "Modelos de embedding, de imagens e de fala, e GPU"
description: "Escolha um modelo GGUF de embedding para o aildb, um modelo que entende imagens, um modelo de fala Whisper, e rode em CPU, Vulkan, CUDA ou Apple Metal."
---

# Motor de Embeddings, Modelos e GPU

O aildb compila o `llama.cpp` a partir do código-fonte e o embute diretamente no executável. Ele nunca sobe um servidor de inferência nem faz chamadas de rede durante indexação ou busca — todos os embeddings são calculados localmente a partir de um arquivo **GGUF** no disco. Desde o aildb 0.4.0 o mesmo motor calcula embeddings de imagens com um modelo que tem projetor, e o `whisper.cpp`, também compilado no executável, ouve o que é dito em gravações e vídeos.

## Escolhendo um modelo GGUF

Qualquer modelo GGUF de embeddings suportado pelo `llama.cpp` funciona. Desde o aildb-desktop 0.1.2, o `aildb-installer` oferece um modelo conforme o dispositivo que calcula:

| Variante instalada | Modelo | Arquivo | Tamanho | Dimensões | Prefixo de documento | Prefixo de consulta |
|---|---|---|---|---|---|---|
| `cpu` | nomic-embed-text v1.5, 4 bits | `nomic-embed-text-v1.5.Q4_K_M.gguf` | 84.106.624 bytes | 768 | `search_document: ` | `search_query: ` |
| `vulkan`, `cuda`, `metal` | Qwen3-Embedding-0.6B, 8 bits | `Qwen3-Embedding-0.6B-Q8_0.gguf` | 639.150.592 bytes | 1024 | nenhum | `Instruct: Given a web search query, retrieve relevant passages that answer the query` e, em uma linha própria, `Query:` |

Os dois são Apache-2.0 e validados por SHA-256 (`d4e388894e09cf3816e8b0896d81d265b55e7a9fff9ab03fe8bf4ef5e11295ac` e `06507c7b42688469c4e7298b0a1e16deff06caf291cf0a5b278c308249c3e439`). Na avaliação do motor com perguntas em português escritas com outras palavras que as do texto, o Qwen3-Embedding achou 7 de 24 na primeira posição e 19 entre as dez primeiras, contra 3 e 12 do nomic-embed-text, e uma consulta levou 151,7 ms no processador contra 17,1 ms (`docs/evaluation.md` do aildb, 2026-12-15) — por isso ele é oferecido onde uma placa de vídeo calcula.

- **Identidade do modelo**: O aildb identifica modelos pelo **hash SHA-256 dos bytes**, não pelo nome do arquivo. Mover o modelo de pasta não dispara re-indexação.
- **Prefixos de documento e consulta**: Muitos modelos exigem prefixos específicos (veja a tabela acima). O aildb não adiciona prefixos implícitos — passe-os com `--document-prefix` e `--query-prefix` na criação do índice.
- **Janela de contexto e batching**: Textos acima do limite de tokens são truncados pelo início. Textos consecutivos são agrupados em lotes de até 32 itens dentro da janela do modelo para maior vazão.

## Um modelo que calcula embeddings de imagens

Um modelo que calcula o embedding tanto de uma imagem quanto de um texto são dois arquivos GGUF: o modelo e o seu projetor, que transforma uma imagem em tokens do modelo. Com `--projector ARQUIVO` (aildb 0.4.0) as imagens PNG e JPEG de um diretório, e um quadro de cada cena dos seus vídeos, ganham um vetor no espaço em que os textos estão, de modo que palavras encontram uma imagem pelo que ela mostra. Desde o aildb-desktop 0.2.0, o `aildb-installer` baixa um quando você responde que imagens e vídeos serão indexados, no lugar do modelo de textos, já que ele também calcula embeddings de textos:

| Modelo | Arquivo | Tamanho | SHA-256 |
|---|---|---|---|
| Qwen3-VL-Embedding-2B, 4 bits | `Qwen3-VL-Embedding-2B-Q4_K_M.gguf` | 1.107.410.656 bytes | `feec6d40b22cacd3860863fb2e2fa2c3d20e4842dd6a65f290a3d501ab44ed1e` |
| Seu projetor, 16 bits | `mmproj-Qwen3-VL-Embedding-2B-F16.gguf` | 819.395.200 bytes | `d35b24beca8f743ed2ebd56fb357881b90457d2509fea5521cd71a28378f790a` |

Os dois são uma conversão para GGUF que a gorse-io publica do modelo da Alibaba Cloud, sob a Apache License 2.0. O modelo não usa prefixo: o motor põe cada texto e cada imagem na forma de chat com que o modelo foi treinado. Ele é maior e mais lento que um modelo de textos.

- Uma imagem é transformada em no máximo 576 tokens do modelo; `--image-tokens N` (`64..=4096`) pede outro número, que o índice guarda, já que todas as imagens de um índice são calculadas com um mesmo número.
- O mesmo arquivo de modelo sem o seu projetor é outro espaço: um índice feito com um projetor é pesquisado com ele.
- Um modelo de textos deixa as imagens de um diretório de fora, e a execução diz quantas (`images_skipped`).

## Um modelo de fala

O que é dito em uma gravação ou em um vídeo é ouvido pelo `whisper.cpp` a partir de um arquivo de modelo no seu formato `ggml`, informado uma única vez com `--speech-model ARQUIVO` (aildb 0.4.0). Um detector de voz (Silero VAD, parte do executável) é consultado antes do modelo, de modo que som sem voz não é entregue a ele. O que foi ouvido tem seu embedding calculado como texto pelo modelo de embedding do índice. O `aildb-installer` baixa um, conforme a variante, quando você responde que a fala será indexada:

| Variante instalada | Modelo | Arquivo | Tamanho | SHA-256 |
|---|---|---|---|---|
| `cpu` | Whisper small | `ggml-small.bin` | 487.601.967 bytes | `1be3a9b2063867b937e64e2ec7483364a79917e157fa98c5d94b5c1fffea987b` |
| `vulkan`, `cuda`, `metal` | Whisper large-v3-turbo, 5 bits | `ggml-large-v3-turbo-q5_0.bin` | 574.041.195 bytes | `394221709cd5ad1f40c46e6031ca61bce88931e6e088c188294c6d5a55ffa7e2` |

Os dois são os modelos da OpenAI como os arquivos que o projeto `whisper.cpp` publica, sob a MIT License, e ouvem todos os idiomas do Whisper; um arquivo cujo nome tem `.en` ouve só inglês. O modelo de fala diz respeito só às gravações: outro modelo faz ouvir de novo todas as gravações e deixa os outros registros como estão.

## Embeddings avulsos (`aildb embed`)

Gere embeddings diretamente de scripts ou pipelines de dados:

```bash
# Argumentos posicionais
aildb embed -m ~/models/nomic-embed-text-v1.5.Q4_K_M.gguf \
  -p "search_document: " \
  "primeiro documento" "segundo documento"

# Um texto por linha via stdin
cat lines.txt | aildb embed -m ~/models/nomic-embed-text-v1.5.Q4_K_M.gguf -p "search_document: "

# Um texto e uma imagem no mesmo espaço, com um modelo que calcula embeddings de imagens
aildb embed -m ~/models/Qwen3-VL-Embedding-2B-Q4_K_M.gguf \
  --projector ~/models/mmproj-Qwen3-VL-Embedding-2B-F16.gguf \
  "a boat at sunset" --image photo.jpg
# linha 1: o vetor do texto "a boat at sunset"
# linha 2: o vetor de photo.jpg (primeiro todos os textos, depois todas as imagens)
```

## Listando e selecionando dispositivos

Liste todas as CPUs e GPUs reconhecidas pelo seu executável:

```bash
aildb devices
```

Exemplo em um binário compilado com Vulkan:

```json
{"name":"Vulkan0","kind":"igpu","backend":"Vulkan","description":"Intel(R) Iris(R) Xe Graphics (ADL GT2)","memory":49558093824,"memory_free":44602228736}
{"name":"Vulkan1","kind":"gpu","backend":"Vulkan","description":"NVIDIA GeForce RTX 3050 Laptop GPU","memory":4294967296,"memory_free":3965911040}
{"name":"CPU","kind":"cpu","backend":"CPU","description":"12th Gen Intel(R) Core(TM) i7-12700H","memory":66077458432,"memory_free":66077458432}
```

Escolha por comando com `--device`, ou defina um padrão na máquina com `AILDB_DEVICE`:

```bash
export AILDB_DEVICE=gpu          # ou cpu, igpu, Vulkan1, CUDA0, MTL0
aildb index ~/src/project
```

- `--device cpu` equivale a `--gpu-layers 0` (nenhuma camada na GPU).
- O dispositivo **nunca é salvo dentro do `.aildb`**, preservando a portabilidade entre máquinas.
- Como o arredondamento em ponto flutuante varia levemente entre drivers de GPU e quantizações, prefira indexar e pesquisar com o mesmo arquivo de modelo e dispositivo.

## Backends de GPU e features de compilação

O `aildb-installer` escolhe automaticamente a melhor variante pré-compilada. Ao compilar do código-fonte, habilite a feature correspondente:

| Feature | Hardware alvo | Pré-requisitos de compilação |
|---|---|---|
| *(padrão: `llama`, `whisper`, `video`)* | CPU (todos os SOs), com o motor de fala e os decodificadores de vídeo | Rust 1.90+, CMake, compiladores C e C++, libclang |
| `--features vulkan` | GPUs AMD, Intel e NVIDIA via Vulkan | `glslc`, `libvulkan-dev`, `spirv-headers` (Linux) ou LunarG Vulkan SDK (Windows) |
| `--features cuda` | GPUs NVIDIA via CUDA | NVIDIA CUDA Toolkit compatível (`CUDA_PATH`, `CUDACXX`) |
| `--features metal` | macOS Apple Silicon | Xcode Command Line Tools |
| `--features static-stdcxx` | Binários portáteis no Linux | Liga a biblioteca padrão C++ estaticamente |

## Tempos medidos: GPU vs CPU

Medido em **2026-12-06** (`time`, Intel Core i7-12700H com 20 threads + NVIDIA GeForce RTX 3050 Laptop GPU 4 GB, Linux, indexando cópia de `docs/` e `src/` na revisão `a0d3c3b`, 55 arquivos / 381 chunks, `nomic-embed-text v1.5`):

| Build e Dispositivo | Tempo (381 chunks) | Observações |
|---|---|---|
| **Vulkan (`gpu` / auto)** | **5,9 – 6,0 s** *(11,7 s na 1ª compilação de shaders)* | Binário de 60 MB; ~0,2 s por consulta avulsa warm |
| **CUDA (`gpu`)** | **8,2 – 8,6 s** | Pico de 448 MiB VRAM; binário ~729 MB com libs CUDA |
| **Vulkan (`igpu`)** | **58,4 – 59,1 s** | GPU integrada Intel Iris Xe |
| **CPU (`--gpu-layers 0`)** | **75,8 – 78,1 s** | Binário de 25 MB; ~0,06 s em consulta CLI isolada |

::: tip Consulta CLI isolada vs servidor MCP na GPU
Inicializar o contexto CUDA ou Vulkan adiciona ~0,2–0,4 s em chamadas CLI isoladas. Use `aildb mcp` ou `aildb-desktop` para manter o modelo residente na GPU entre buscas.
:::
