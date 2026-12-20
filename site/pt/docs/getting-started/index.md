---
title: "O que é o aildb? Banco vetorial local para busca e RAG"
description: "O aildb é um banco de dados vetorial local para busca semântica e RAG: embeddings com llama.cpp embutidos, um arquivo .aildb portátil, sem daemon. Desktop, CLI, MCP."
---

# O que é o aildb?

O **aildb** é um banco de dados vetorial local baseado em arquivo, distribuído em um único executável portátil. Ele calcula embeddings de textos e imagens localmente com `llama.cpp`, e ouve gravações e vídeos com `whisper.cpp`, ambos compilados diretamente no binário, armazena vetores, metadados, texto e os arquivos originais em um único arquivo `.aildb` resistente a falhas e retorna os registros mais próximos em milissegundos — com **zero daemons em segundo plano** e **nenhum servidor externo**.

Ele é a metade de recuperação de um RAG (geração aumentada por recuperação) local: encontra os trechos que respondem a uma pergunta e diz onde cada um está, e um cliente de IA ou um modelo seu escreve a resposta a partir deles. Veja [De um arquivo de modelo a uma resposta com fonte](/pt/docs/guides/model-to-answer).

## Princípios centrais

1. **Um único arquivo portátil**: Tudo o que compõe um índice — vetores, campos de metadados, trechos de texto opcionais, os bytes de cada arquivo indexado, tabelas de quantização `int8`, grupos IVF, configuração e manifesto de arquivos — vive em um único arquivo `.aildb`. Copie esse arquivo para outra máquina e ele funciona imediatamente.
2. **Zero daemons**: Não existe serviço rodando em background. A CLI, o aplicativo desktop e o servidor MCP mapeiam o arquivo diretamente do disco e encerram de forma limpa ao terminar.
3. **Embeddings embutidos**: O `llama.cpp` é compilado a partir do código-fonte e ligado estaticamente ao executável. Informe um modelo GGUF local uma única vez e o aildb calcula embeddings 100% offline em CPU, Vulkan, CUDA ou Apple Metal.
4. **Mais do que texto**: um índice de diretório lê texto puro, PDFs, pastas de trabalho do Excel e documentos do Word; com um modelo que calcula embeddings de imagens ele também indexa imagens PNG e JPEG e as cenas de vídeos, e com um modelo de fala do `whisper.cpp`, o que é dito em gravações e vídeos. Todo resultado diz onde está no seu arquivo: linhas, uma página, células, um parágrafo ou um intervalo de tempo.
5. **Resistente a quedas e sem bloqueio para leitores**: Escritores fazem append de segmentos e publicam uma raiz atômica validada por CRC-32 sob um lock consultivo. Leitores não adquirem locks e nunca enxergam escritas parciais.

## Dois repositórios, um mesmo motor

O projeto é organizado em dois repositórios open-source sob a **Apache License 2.0**:

| Repositório | O que entrega |
|---|---|
| [`nighttware/aildb`](https://github.com/nighttware/aildb) | Biblioteca Rust (`aildb`), formato binário de arquivo único, motor de embeddings `llama.cpp`, motor de fala `whisper.cpp`, CLI (`aildb`), servidor MCP (`aildb mcp`) e `Containerfile`. |
| [`nighttware/aildb-desktop`](https://github.com/nighttware/aildb-desktop) | Cliente desktop nativo (`aildb-desktop`, em `iced`) que embute a biblioteca `aildb` diretamente, além do instalador multiplataforma com detecção de GPU (`aildb-installer`). |

Nada do motor de armazenamento ou de embeddings é duplicado no `aildb-desktop`: o aplicativo chama a biblioteca Rust `aildb` diretamente e lê/escreve exatamente os mesmos arquivos `.aildb` da CLI.

## Quatro formas de usar o aildb

- **Aplicativo Desktop (`aildb-desktop`)**: Pesquise pastas em linguagem natural com interface conversacional e um preview de cada resultado — texto, uma imagem, as células de uma planilha, um trecho de um documento ou o quadro de uma cena de vídeo —, configure e monitore indexações, inspecione arquivos `.aildb`, compile índices vetoriais e copie configurações MCP com um clique.
- **Linha de Comando (`aildb`)**: Comandos com saída em JSON Lines (`index`, `search`, `build`, `embed`, `devices`, `check`, `compact`, `original`) prontos para scripts Unix e pipelines de CI.
- **Servidor MCP (`aildb mcp`)**: Exponha qualquer pasta indexada ou snapshot vetorial como ferramenta local `search` para agentes de IA como **Claude Code** e **Codex** via stdio.
- **Biblioteca Rust (`aildb`)**: Embuta busca vetorial local, indexação de diretórios e embeddings GGUF diretamente em suas aplicações Rust 2024.

## Próximos passos

- [Instale o aildb](/pt/docs/getting-started/installation) com o instalador guiado, modo silencioso ou compilação do código-fonte.
- Siga o [Início Rápido de 5 minutos](/pt/docs/getting-started/quickstart) para indexar e pesquisar seu primeiro projeto.
