---
title: "Referência da CLI do aildb: comandos, saída JSON, status"
description: "Todos os comandos do aildb — index, search, build, embed, mcp, devices, check, compact, restore — com opções, saída em JSON Lines e status de saída."
---

# Referência da CLI

`aildb` é um único executável. Todos os comandos imprimem **JSON Lines** (um objeto JSON por linha) em `stdout` e nada além disso. Erros gravam uma única linha `aildb: <motivo>` em `stderr` e retornam um código de saída estruturado.

## Sinopse de comandos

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

## Códigos de saída

| Código | Significado |
|---:|---|
| `0` | Sucesso. |
| `2` | Argumentos inválidos ou erro de uso (uso impresso em `stderr`). |
| `3` | Arquivo `.aildb` inválido, JSONL corrompido, vetor inválido, incompatibilidade de dimensão ou uma imagem que não pode ser lida como figura. |
| `4` | Erro de sistema/I/O: arquivo inexistente, permissão negada, disco cheio ou pipe fechado. |
| `5` | Contenção de lock: outro processo está escrevendo no mesmo índice (`<index>.lock`). |
| `6` | Durabilidade não confirmada: o índice foi escrito, mas o SO não confirmou a sincronização em disco. |
| `7` | Erro no motor de embeddings: arquivo GGUF ausente/inválido, `--device` desconhecido, busca com `--image` em um índice sem projetor ou falha no `llama.cpp`. |

## Formatos de saída

### `aildb build`

```json
{"records":1200,"dimension":768,"measure":"cosine","bytes":3781120}
```

### `aildb search`

Uma linha por resultado, do mais próximo ao mais distante (`rank` começa em `1`):

```json
{"rank":1,"score":0.8731268,"name":"src/store/reader.rs:41-80","fields":{"end":80,"language":"rust","path":"src/store/reader.rs","start":41},"source":{"path":"src/store/reader.rs","format":"text","lines":[41,80]},"data":"..."}
```

- `source` só é impresso para um registro de um índice de diretório: o arquivo de que o registro vem, o formato em que foi lido e o lugar dele no arquivo. Veja [a origem de um resultado](/pt/docs/cli/directory-indexing#the-source-of-a-result).
- `data` só é incluído com `--data` (e vale `null` se o índice não guardar texto ou o conteúdo não for UTF-8). Uma imagem e uma cena de vídeo não têm texto.
- As pontuações usam a menor representação decimal que volta ao mesmo `binary32` IEEE-754.

### `aildb index`

```json
{"files":212,"records":1840,"added":2,"changed":1,"removed":0,"unchanged":209,"embedded":31,"passed_over":14,"rebuilt":false,"compacted":false,"git":true,"bytes":6120448,"originals":198,"images_skipped":0,"speech_skipped":0,"transcribed_ms":0,"partial":[{"path":"manuals/pump.pdf","pages":[2,17]}],"skipped":[{"path":"books/2019.xlsx","reason":"it is encrypted with a password, or of the format of Office before 2007"}],"incomplete":[{"path":"films/visit.webm","track":"sound","reason":"its sound is of a codec that is not read: opus"}]}
```

`partial` lista os PDFs do índice que têm páginas que não puderam ser lidas, cada um com seu `path` e os números dessas `pages`; é uma lista vazia quando todas as páginas foram lidas. A linha também tem:

- `originals`: os arquivos cujos bytes o índice guarda.
- `images_skipped`: as imagens deixadas de fora porque o modelo do índice não calcula embeddings de imagens.
- `speech_skipped`: as gravações e os vídeos deixados de fora porque o índice não tem modelo de fala.
- `transcribed_ms`: os milissegundos de gravações e vídeos que esta execução ouviu.
- `skipped`: os arquivos dos quais o leitor não conseguiu ler nada, cada um com seu `path` e um `reason`; a execução segue com os outros.
- `incomplete`: as gravações e os vídeos que têm registros e dos quais uma trilha (`sound` ou `pictures`) não foi lida por inteiro, cada um com o `reason`.

### `aildb check`

```json
{"version":1,"dimension":768,"measure":"cosine","records":1200,"removed":40,"segments":2,"groups":35,"int8":0,"sequence":3,"bytes":3904512,"tail":0,"sections":{"config":212,"manifest":4810},"attachments":0,"attached":0,"stored":0,"detached":0}
```

- `tail` informa bytes residuais após a última raiz válida deixados por uma escrita interrompida. Não é erro; o próximo escritor remove automaticamente.
- `version` é a versão do formato do arquivo, `1` ou `2`.
- `attachments` conta os arquivos cujos bytes um índice de diretório guarda, `attached` os bytes deles, `stored` os bytes que o índice tem deles, menos quando estão comprimidos, e `detached` os bytes dos anexos que o índice não nomeia mais, que o `compact` libera.

### `aildb compact`

```json
{"records":1200,"bytes_before":3904512,"bytes_after":3781120}
```

Com `--compress`, os arquivos que o índice guarda são comprimidos sem perda, e os de mesmos bytes são guardados uma só vez. O novo arquivo é da versão 2 do formato: um aildb mais antigo, que só lê a versão 1, o recusa, e nenhum comando o devolve à versão 1. Um índice de diretório novo já é da versão 2.

### `aildb original`

```json
{"path":"books/2026.xlsx","bytes":48213,"sha256":"5f2c..."}
```

`aildb original FILE PATH -o OUTPUT` grava em `OUTPUT` os bytes que um índice de diretório guarda do arquivo `PATH`, como o arquivo estava quando seus registros foram feitos. `FILE` é o arquivo `.aildb` ou o diretório indexado, e `PATH` é o caminho como os registros o têm. O diretório não precisa existir: os bytes vêm do índice. Um índice feito com `--store off` não guarda nenhum, e o comando termina com status `3`.

### `aildb restore`

```json
{"files":2,"bytes":48961,"missing":[{"path":"tools/run.bin","reason":"the file gave no record, and the bytes of such a file are not kept"}]}
```

`aildb restore FILE -o DIRECTORY` grava em `DIRECTORY` todos os arquivos cujos bytes o índice guarda, cada um no seu caminho. `FILE` é o arquivo `.aildb` ou o diretório indexado, e `DIRECTORY` é novo ou vazio: nenhum arquivo é sobrescrito. `missing` lista os arquivos do índice dos quais ele não tem os bytes, cada um com o motivo em `reason`. As permissões e a data de um arquivo não são guardadas, e um script não volta executável.

### `aildb embed`

```json
{"vector":[0.024301,-0.0118,...]}
```

Lê argumentos posicionais `TEXT` ou uma linha por texto de `stdin`. Retorna vetores float32 brutos (não normalizados), os textos na ordem deles. Com `--projector FILE`, o projetor de um modelo que calcula embeddings de imagens, cada `--image FILE` (PNG ou JPEG) também é calculado, no mesmo espaço dos textos. Uma linha tem um vetor e nada que diga do que ele é, então só a ordem os distingue: **o vetor de cada texto é impresso primeiro, e depois o de cada imagem**, na ordem das opções `--image`, onde quer que estejam no comando. Com uma imagem e nenhum `TEXT`, `stdin` não é lido.

### `aildb devices`

```json
{"name":"Vulkan1","kind":"gpu","backend":"Vulkan","description":"NVIDIA GeForce RTX 3050 Laptop GPU","memory":4294967296,"memory_free":3965911040}
```

## Variáveis de ambiente

| Variável | Efeito |
|---|---|
| `AILDB_DEVICE` | Dispositivo padrão para `embed`, `index`, `search --text` e `mcp` quando `--device` não é informado (ex.: `gpu`, `cpu`, `Vulkan1`, `CUDA0`). |
