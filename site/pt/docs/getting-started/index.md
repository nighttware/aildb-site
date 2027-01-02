---
title: "O que é o aildb? Banco vetorial local para busca e RAG"
description: "O aildb é um banco de dados vetorial local para busca semântica e RAG: embeddings com llama.cpp embutidos, um arquivo .aildb portátil, sem daemon. Desktop, CLI, MCP."
---

# O que é o aildb?

O **aildb** é um banco de dados vetorial local em um único arquivo. Ele calcula embeddings de textos e imagens com `llama.cpp` e transcreve gravações e vídeos com `whisper.cpp`, os dois compilados no executável. Não precisa de servidor e não deixa nenhum processo em segundo plano.

Em RAG (geração aumentada por recuperação), o aildb faz a recuperação: encontra os trechos que respondem a uma pergunta e diz onde cada um está. Quem escreve a resposta é um cliente de IA ou um modelo seu. Veja [De um arquivo de modelo a uma resposta com fonte](/pt/docs/guides/model-to-answer).

## Princípios centrais

1. **Um único arquivo portátil**: O `.aildb` guarda os vetores, os metadados, o texto, uma cópia de cada arquivo indexado e a configuração. Para levar um índice a outra máquina, copie o arquivo.
2. **Zero daemons**: A CLI, o aplicativo desktop e o servidor MCP leem o índice do disco e encerram ao terminar.
3. **Embeddings embutidos**: Informe um arquivo de modelo GGUF uma vez. O aildb calcula os embeddings offline, em CPU, Vulkan, CUDA ou Apple Metal.
4. **Mais do que texto**: Todo resultado diz onde está no seu arquivo: linhas, uma página, células, um parágrafo ou um intervalo de tempo. Um índice de diretório lê:
   - texto puro, PDFs, pastas de trabalho do Excel e documentos do Word;
   - imagens PNG e JPEG e as cenas de vídeos, com um modelo que calcula embeddings de imagens;
   - o que é dito em gravações e vídeos, com um modelo de fala do `whisper.cpp`.
5. **Resistente a quedas e sem bloqueio para leitores**: Escritores fazem append de segmentos e publicam uma raiz atômica validada por CRC-32 sob um lock consultivo. Leitores não adquirem locks e nunca enxergam escritas parciais.

## Dois repositórios, um mesmo motor

Os dois repositórios são open source, sob a **Apache License 2.0**:

| Repositório | O que entrega |
|---|---|
| [`nighttware/aildb`](https://github.com/nighttware/aildb) | Biblioteca Rust (`aildb`), formato binário de arquivo único, motor de embeddings `llama.cpp`, motor de fala `whisper.cpp`, CLI (`aildb`), servidor MCP (`aildb mcp`) e `Containerfile`. |
| [`nighttware/aildb-desktop`](https://github.com/nighttware/aildb-desktop) | Cliente desktop nativo (`aildb-desktop`, em `iced`) que embute a biblioteca `aildb` diretamente, além do instalador multiplataforma com detecção de GPU (`aildb-installer`). |

O aplicativo desktop e a CLI leem e escrevem os mesmos arquivos `.aildb`.

## Quatro formas de usar o aildb

- **Aplicativo Desktop (`aildb-desktop`)**: Indexe pastas, busque nelas em linguagem natural e veja o preview de cada resultado. Ele também verifica arquivos `.aildb`, cria índices a partir dos seus vetores e gera a configuração MCP para copiar.
- **Linha de Comando (`aildb`)**: `index`, `search`, `build`, `embed`, `devices`, `check`, `compact`, `original` e `restore`, com saída em JSON Lines para scripts e CI.
- **Servidor MCP (`aildb mcp`)**: Dá ao **Claude Code**, ao **Codex** e a outros clientes de IA uma ferramenta `search` sobre uma pasta indexada ou um arquivo `.aildb`.
- **Biblioteca Rust (`aildb`)**: Busca vetorial, indexação de diretórios e embeddings GGUF dentro do seu programa.

## Próximos passos

- [Instale o aildb](/pt/docs/getting-started/installation) com o instalador guiado, modo silencioso ou compilação do código-fonte.
- Siga o [Início Rápido de 5 minutos](/pt/docs/getting-started/quickstart) para indexar e pesquisar seu primeiro projeto.
