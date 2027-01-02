---
title: "Telas do aildb-desktop: Search, Index, Browser, Build, MCP"
description: "As cinco telas do aildb-desktop: busca semântica com preview de textos, imagens, planilhas e cenas de vídeo, indexação, verificação, build e trechos de MCP."
---

# Guia das Telas Desktop

## 1. Search

<ThemeImage
  dark="/images/shots/search-feed-dark.webp"
  light="/images/shots/search-feed-light.webp"
  alt="Tela Search do aildb-desktop com painel de preview"
/>

### Perguntar

- **Um diretório** é pesquisado em linguagem natural. Os arquivos novos e modificados são lidos antes da busca.
- **Um arquivo `.aildb`** de um diretório ou repositório também é pesquisado em linguagem natural, como está e sem atualização. Um que foi construído a partir de vetores é pesquisado por um vetor: `0.25, -1.0, 0.5`.
- **Uma imagem** pode ser a pergunta quando o índice foi feito com um projetor: escolha um arquivo PNG ou JPEG em **Picture**, ou solte-o na janela.
- **New search** limpa as perguntas da fonte. Elas são guardadas só enquanto a janela está aberta.

### Resultados

A pergunta enviada vai para o topo, com os resultados abaixo dela. Cada um traz o arquivo, o lugar nele, um trecho e a pontuação. Clique em um resultado para abrir o preview.

A pontuação compara resultados de um mesmo modelo em uma mesma coleção. Ela não é uma probabilidade.

Um aviso aparece junto aos resultados quando:

- o índice não pôde ser atualizado, porque outro processo o estava escrevendo;
- imagens ficaram de fora por falta de projetor, ou gravações e vídeos por falta de modelo de fala;
- um arquivo, uma página de PDF ou uma trilha de gravação ou vídeo não pôde ser lida.

### Preview

O preview vem da cópia do arquivo guardada no índice, então funciona mesmo que a pasta original não exista mais. Um índice feito sem o texto (`--store off`) não guarda cópia para mostrar.

| Formato | O que mostra |
|---|---|
| Texto e código | O trecho e suas linhas |
| PDF | O trecho e sua página |
| Excel | As células, em uma grade com os cabeçalhos à vista |
| Word | O trecho ou a tabela, sob o seu título |
| Imagem | A imagem, com **Zoom** e **Fit** |
| Gravação | O que foi dito e o intervalo, como `0:01:05–0:01:20` |
| Vídeo | O quadro da cena. Pode demorar no fim de um vídeo longo |

**Copy** copia o trecho com o arquivo e o lugar. **Open file** abre o arquivo.

### Opções

| Opção | O que faz | Na CLI |
|---|---|---|
| **Limit** | Quantidade máxima de resultados | `-k` |
| **Filters** | Só resultados com estes metadados, como `language=rust` ou `path^=src/` | `-f` |
| **Recall** | Em um índice com grupos, troca um pouco de precisão por velocidade. De 0 a 1 | `-r` |
| **No refresh** | Busca sem ler os arquivos modificados | `--stale` |
| **Least score** | Mostra só resultados com esta pontuação ou mais. Quando não há nenhum, **Show them anyway** lista os outros | `--min-score` |

Para repetir a última pergunta com outras opções, mude-as e clique em **Search** com o campo vazio. **Clear** remove as opções.

## 2. Index

<ThemeImage
  dark="/images/shots/index-dark.webp"
  light="/images/shots/index-light.webp"
  alt="Tela Index do aildb-desktop"
/>

Um diretório sem índice abre aqui, já com o modelo do instalador ou o último usado preenchido.

- **Embedding model**: o arquivo GGUF e os prefixos que ele pede. Para o `nomic-embed-text`, são `search_document: ` e `search_query: `.
- **Projector of a model of images** (opcional): indexa também as imagens e as cenas dos vídeos.
- **Model of speech of whisper.cpp** (opcional): indexa também o que é dito em gravações e vídeos.
- **Computed on**: o dispositivo que calcula os embeddings.
- **Chunking and storage**: o tamanho de cada trecho (`40` linhas e `1500` bytes por padrão) e se o índice guarda o texto, grupos e inteiros de 8 bits. Veja [Indexação de Diretórios](/pt/docs/cli/directory-indexing).

**Index directory** inicia a execução. **Stop** a encerra antes do próximo lote de 1.024 trechos; o que já foi indexado fica, e a próxima execução continua dali.

No fim, **Last run** diz o que foi indexado e lista os arquivos que não puderam ser lidos, com o motivo.

### Um repositório Git

O ícone de ramificação acima das fontes abre um formulário que cria o índice de um repositório que não está no disco:

1. Digite o endereço ou o caminho do repositório.
2. Confira o **File of the index** e o modelo, que já vêm preenchidos. Outro modelo tem campos para os próprios prefixos.
3. Pressione **Index repository**.

Se você não indicar outro lugar, o arquivo vai para a pasta `repositories`:

| Sistema | Pasta |
|---|---|
| Linux | `~/.local/share/aildb/repositories` |
| macOS | `~/Library/Application Support/aildb/repositories` |
| Windows | `%LOCALAPPDATA%\Programs\aildb\repositories` |

O Git precisa estar instalado. Ele baixa o último commit, e a cópia é removida ao fim da execução. **Stop** tem efeito depois que a cópia chega. O índice vira a fonte ativa, e **Index repository**, nesta tela, o atualiza.

Nome e senha no endereço não são guardados. Para atualizar um índice que precisa deles, digite o endereço de novo no formulário com o mesmo arquivo: ele mantém as configurações com que foi criado.

Um resultado de repositório não tem **Open file**, porque os arquivos não estão no disco.

## 3. Browser

<ThemeImage
  dark="/images/shots/browser-dark.webp"
  light="/images/shots/browser-light.webp"
  alt="Tela Browser do aildb-desktop"
/>

Abrir um índice aqui verifica o arquivo inteiro, como o `aildb check`, e mostra os números dele. **Check file** verifica de novo.

Os registros aparecem em páginas de 200. Clique em um para ver o preview.

- **Restore files** grava em uma pasta nova ou vazia os arquivos que o índice guarda, e lista aqueles dos quais ele não tem os bytes.
- **Compact** grava o índice de novo sem o que foi removido dele.
- **Compress files** aparece para um índice da versão 1 do formato que guarda arquivos. Ele pergunta antes: um aildb mais antigo não lê o índice depois disso, e não há como desfazer.

## 4. Build

<ThemeImage
  dark="/images/shots/build-dark.webp"
  light="/images/shots/build-light.webp"
  alt="Tela Build do aildb-desktop"
/>

Cria um arquivo `.aildb` a partir de vetores que você já tem:

1. Escolha o arquivo **Records (JSON Lines)** e, se os vetores não estiverem nele, o arquivo **Vectors (binary32)**.
2. Escolha onde salvar, em **Output index file**.
3. Defina a **Dimension**, que é inferida quando os vetores estão nos registros, e a **Measure**: `cosine`, `l2` ou `dot`.
4. Para um índice grande, ative **8-bit integers** e **Groups**.

O novo arquivo vira a fonte ativa. O formato dos registros está em [Índices Customizados e Filtros](/pt/docs/cli/custom-indexes).

## 5. MCP

<ThemeImage
  dark="/images/shots/mcp-dark.webp"
  light="/images/shots/mcp-light.webp"
  alt="Tela MCP do aildb-desktop"
/>

Copie a configuração do seu cliente:

- **Claude Code**: o comando `claude mcp add`, para o shell do Linux e do macOS, ou para o PowerShell no Windows.
- **Codex**: o bloco para `~/.codex/config.toml`.
- **JSON (`mcpServers`)**: para outros clientes MCP.

Para um arquivo `.aildb` que nomeia seu modelo, o comando leva também o modelo, e o agente pergunta em palavras.

O comando usa o `aildb` instalado ao lado da janela ou, sem ele, o do `PATH`.
