---
title: "Início rápido: busca semântica local em cinco minutos"
description: "Indexe uma pasta e busque em linguagem natural em cinco minutos, pelo app desktop ou pela linha de comando, e conecte ao Claude Code ou ao Codex via MCP."
---

# Início Rápido

Vá do zero até a busca semântica local e integração MCP com agentes de IA em cinco minutos.

## Caminho A: Aplicativo Desktop

1. **Abra o `aildb-desktop`** pelo menu do sistema ou terminal. A janela abre diretamente na tela **Search**.
2. **Abra uma pasta de projeto**: Clique em **Open folder** (ou cole o caminho de uma pasta existente diretamente no campo de busca e pressione Enter).
3. **Indexe a pasta**: Vá até a aba **Index** na barra lateral esquerda.
   - Se você baixou o modelo padrão pelo `aildb-installer`, o caminho do modelo e seus prefixos já virão preenchidos, e uma linha acima deles diz qual é o modelo (Qwen3-Embedding-0.6B com placa de vídeo, nomic-embed-text v1.5 só com o processador).
   - Caso contrário, clique em **Browse** para escolher qualquer modelo GGUF de embedding local.
   - Para indexar imagens e as cenas de vídeos, informe o projetor de um modelo que calcula embeddings de imagens; para indexar o que é dito em gravações e vídeos, informe um modelo de fala do `whisper.cpp`. O instalador preenche os dois quando você os pede na etapa **Models**.
   - Clique em **Index directory** e acompanhe o progresso em tempo real enquanto os arquivos são fragmentados e salvos em `SUA_PASTA/.aildb`.
4. **Pesquise em linguagem natural**: Volte para **Search**, digite uma pergunta (por exemplo `"how does crash recovery work?"`) e pressione Enter.
   - Clique em qualquer card de resultado para abrir o preview no painel à direita: o texto de um trecho, uma imagem, as células de uma planilha, um trecho de um documento do Word ou o quadro de uma cena de vídeo.
   - Abra **Options** dentro do composer para ajustar o limite (`-k`), filtros de metadados (ex.: `language=rust`), `recall` ou ativar `No refresh`.
5. **Conecte a um agente de IA**: Acesse a aba **MCP** e clique em **Copy** no card do **Claude Code**, **Codex** ou **JSON (`mcpServers`)**.

## Caminho B: Linha de Comando (CLI)

### 1. Indexe um diretório

Aponte o `aildb index` para qualquer repositório ou pasta de documentos informando o modelo GGUF uma única vez:

```bash
aildb index ~/src/project \
  -m ~/.local/share/aildb/models/nomic-embed-text-v1.5.Q4_K_M.gguf \
  --document-prefix "search_document: " \
  --query-prefix "search_query: "
```

A saída é uma única linha JSON de resumo:

```json
{"files":212,"records":1840,"added":212,"changed":0,"removed":0,"unchanged":0,"embedded":1840,"passed_over":14,"rebuilt":false,"compacted":false,"git":true,"bytes":6120448,"originals":198,"images_skipped":0,"speech_skipped":0,"transcribed_ms":0,"partial":[],"skipped":[],"incomplete":[]}
```

O índice fica gravado em `~/src/project/.aildb`, já com o caminho do modelo, os prefixos, os hashes dos arquivos rastreados e uma cópia de cada arquivo indexado.

### 2. Pesquise em palavras

Não é necessário passar o modelo novamente. Toda busca atualiza automaticamente arquivos novos ou modificados antes de pontuar:

```bash
aildb search ~/src/project \
  --text "what happens when a build is interrupted" \
  -k 5 --data
```

Combine com filtros de linguagem, prefixo de caminho ou intervalo de linhas via `-f`:

```bash
aildb search ~/src/project \
  --text "atomic rename durability" \
  -f "language=rust" \
  -f "path^=src/store/" \
  -k 5 --data
```

Cada resultado sai em formato JSON Lines:

```json
{"rank":1,"score":0.8731268,"name":"src/store/writer.rs:41-80","fields":{"end":80,"language":"rust","path":"src/store/writer.rs","start":41},"source":{"path":"src/store/writer.rs","format":"text","lines":[41,80]},"data":"..."}
```

`source` (aildb 0.4.0) diz onde o registro está no seu arquivo: as linhas de um texto, a página de um PDF, as células de uma planilha, o parágrafo de um documento do Word, o tamanho de uma imagem ou o intervalo de uma gravação ou de um vídeo.

### 3. Imagens, gravações e vídeos

Com um modelo que calcula embeddings de imagens, informado com seu projetor, as imagens PNG e JPEG de um diretório e as cenas dos seus vídeos são indexadas ao lado dos textos; com um modelo de fala do `whisper.cpp`, o que é dito nas suas gravações e vídeos também:

```bash
aildb index ~/media \
  -m ~/models/Qwen3-VL-Embedding-2B-Q4_K_M.gguf \
  --projector ~/models/mmproj-Qwen3-VL-Embedding-2B-F16.gguf \
  --speech-model ~/models/ggml-small.bin

aildb search ~/media --text "a boat at sunset" -k 5
```

Uma imagem é encontrada pelo que mostra, uma cena por um quadro dela, e uma gravação pelo que foi dito. O `source` de uma imagem tem `width` e `height` e nenhum intervalo; o de uma cena e o do que foi dito têm o intervalo em milissegundos, `start_ms` e `end_ms`, e uma cena tem também `frame_ms`.

### 4. Verifique a integridade

Valide todos os cabeçalhos, segmentos e checksums CRC-32 do seu arquivo `.aildb`:

```bash
aildb check ~/src/project/.aildb
```

### 5. Conecte ao Claude Code ou Codex via MCP

Exponha o mesmo diretório indexado ao seu agente de IA sem configuração extra:

::: code-group

```bash [Claude Code]
claude mcp add aildb -- aildb mcp -d ~/src/project
```

```toml [Codex (~/.codex/config.toml)]
[mcp_servers.aildb]
command = "aildb"
args = ["mcp", "-d", "/home/voce/src/project"]
```

:::

## Próximos passos

- Conheça todas as cinco telas no [Guia das Telas Desktop](/pt/docs/desktop/views).
- Entenda chunking, documentos, imagens, gravações, vídeos e atualização incremental em [Indexação de Diretórios](/pt/docs/cli/directory-indexing).
- Crie bancos vetoriais customizados em [Índices Customizados e Filtros](/pt/docs/cli/custom-indexes).
- Configure [Servidor MCP](/pt/docs/guides/mcp-integration) e [Embeddings e GPU](/pt/docs/guides/embeddings-gpu).
