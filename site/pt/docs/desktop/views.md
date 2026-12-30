---
title: "Telas do aildb-desktop: Search, Index, Browser, Build, MCP"
description: "As cinco telas do aildb-desktop: busca semântica com preview de textos, imagens, planilhas e cenas de vídeo, indexação, verificação, build e trechos de MCP."
---

# Guia das Telas Desktop

O `aildb-desktop` organiza todos os fluxos em cinco telas dedicadas na barra lateral esquerda.

## 1. Search

Pergunte a uma fonte e leia o que ela tem, uma pergunta abaixo da outra.

<ThemeImage
  dark="/images/shots/search-feed-dark.png"
  light="/images/shots/search-feed-light.png"
  alt="Tela Search do aildb-desktop com painel de preview"
  caption="Tela Search nos modos escuro e claro, com os registros encontrados para cada pergunta e o preview de um deles."
/>

- **Alvos de diretório**: Digite perguntas em linguagem natural na barra de baixo, que mostra o nome da fonte consultada. Por padrão, o app atualiza arquivos modificados antes de pontuar (como `aildb search DIRETORIO --text`) e mantém o modelo GGUF carregado em memória entre buscas no mesmo diretório.
- **Alvos de arquivo (`.aildb`)**: Digite um vetor separado por vírgulas, como `0.25, -1.0, 0.5`.
- **Busca por imagem**: em um diretório indexado com projetor, escolha um arquivo PNG ou JPEG em **Picture**, ou solte-o na janela, para achar o que se parece com ele. Uma busca é de palavras ou de uma imagem, não das duas.
- **Opções (`Options`)**: abre uma linha acima dos botões da barra:
  - **Limit (`-k`)**: Quantidade máxima de resultados.
  - **Filters (`-f`)**: Um ou mais filtros de metadados (ex.: `language=rust`, `path^=src/`).
  - **Recall (`-r`)**: Fração opcional `(0, 1]` para índices com grupos.
  - **No refresh (`--stale`)**: Pula a verificação do disco e consulta o `.aildb` atual imediatamente.
  - **Least score**: Opcional. Quando nenhum resultado a alcança, o turno diz isso, e **Show them anyway** lista os resultados abaixo dela.
- **Quanto vale um resultado**: sob o último turno, uma linha explica a pontuação — uma similaridade dentro de um modelo e de uma coleção, não uma probabilidade. O turno avisa quando o índice não pôde ser atualizado porque outro processo o estava escrevendo, e um resultado de um PDF com páginas não lidas diz quais. A pré-visualização junta linhas de prosa quebradas, rola código, e tem **Copy** (o trecho sob seu arquivo e intervalo de linhas ou página) e **Open file**.
- **Histórico**: cada fonte guarda suas perguntas enquanto a janela está aberta; a pergunta enviada vai para o topo da tela e fica ali enquanto você rola os registros dela. **New search** começa de novo. As opções ativas ficam escritas abaixo da barra, com um único **Clear**.
- **Resultados e preview**: Abaixo de cada pergunta está quantos registros foram encontrados e com qual modelo, e depois uma linha para cada um: a posição, o arquivo, o lugar nele e a linguagem, um trecho do texto e a pontuação. Clique em qualquer linha para abrir ou atualizar o painel direito.
- **Um preview para cada formato**: o lugar de um resultado é o que o motor diz do registro — as linhas de um texto, a página de um PDF, a planilha e as células de uma pasta de trabalho, o título e os parágrafos ou as linhas de tabela de um documento do Word, a largura e a altura de uma imagem. O preview o desenha de acordo: uma imagem ajustada ao painel, com **Zoom** e **Fit**; as linhas de uma planilha ou de uma tabela como uma grade cujos cabeçalhos ficam à vista; um trecho de um documento sob o seu título. A linha de uma imagem a mostra pequena à esquerda. Tudo é lido da cópia do arquivo que o índice guarda, então um índice movido para longe do seu diretório continua mostrando.
- **Gravações e vídeos**: um resultado tem um intervalo onde outro tem linhas — `speech, 0:01:05–0:01:20` com o que foi ouvido como texto, ou `scene, 0:02:00–0:02:30` com `frame at 0:02:01`. O preview de uma cena desenha o quadro dela como o vídeo é mostrado. Todos os quadros anteriores são decodificados, então o quadro de uma cena tardia de um vídeo longo demora um pouco.
- **O que o índice deixou de fora**: o turno diz quantas imagens ficaram de fora porque o modelo não tem projetor, quantas gravações e vídeos porque o índice não tem modelo de fala, os arquivos que um leitor não conseguiu ler e as trilhas que não foram lidas por inteiro.
- **Reexecução rápida**: Após alterar opções, enviar a pergunta vazia reexecuta a consulta anterior com os novos parâmetros.

## 2. Index

Configure e acompanhe a indexação incremental de diretórios.

<ThemeImage
  dark="/images/shots/index-dark.png"
  light="/images/shots/index-light.png"
  alt="Tela Index do aildb-desktop"
  caption="Tela Index com configuração do modelo GGUF, o projetor e o modelo de fala, parâmetros de chunking e o que a última execução fez."
/>

- **Embedding Model**: Informe ou clique em **Browse** para escolher um modelo GGUF, além de `Document prefix` e `Query prefix` (ex.: `search_document: ` e `search_query: ` para `nomic-embed-text`).
- **Projector of a model of images** (opcional): com ele as imagens da pasta e as cenas dos seus vídeos são indexadas, como faz `--projector`.
- **Model of speech of whisper.cpp** (opcional): com ele o que é dito em gravações e vídeos é indexado, como faz `--speech-model`. Enquanto uma gravação é ouvida, a linha de progresso diz quanto já foi, como `1:02:05 heard`.
- **Computed on**: o dispositivo que calcula os embeddings, entre os que o motor encontra (como `aildb devices` lista), ou o que o llama.cpp escolher.
- **Uma pasta sem índice** abre nesta tela, já preenchida com o modelo do instalador ou o usado por último, com uma linha dizendo qual e por quê.
- **Chunking & Storage**:
  - `Lines per chunk` (padrão `40`) e `Bytes per chunk` (padrão `1500`).
  - **Keep text** (`--store`), **Groups** (`--groups`) e **8-bit integers** (`--int8`).
- **Progresso ao vivo e Stop retomável**: Clique em **Index directory** para acompanhar barra de progresso e contadores de arquivos/chunks. Clicar em **Stop** interrompe antes do próximo lote de 1.024 chunks; tudo o que já foi publicado permanece íntegro no `.aildb` e a próxima execução continua de onde parou.
- **Última execução (`Last run`)**: Ao terminar, o topo da tela diz em frases o que foi feito: o dia da execução, os trechos e arquivos do índice e seu tamanho, o que era novo, mudou ou sumiu, o que o modelo calculou, os PDFs com páginas que não foram lidas e, os arquivos que não puderam ser lidos e por quê, por quanto tempo a execução ouviu, e as trilhas de gravações e vídeos que não foram lidas por inteiro.

## 3. Browser

Verifique a integridade do arquivo e navegue por todos os registros armazenados.

<ThemeImage
  dark="/images/shots/browser-dark.png"
  light="/images/shots/browser-light.png"
  alt="Tela Browser do aildb-desktop"
  caption="Tela Browser com relatório de integridade CRC-32 e listagem paginada de registros."
/>

- Executa a mesma validação completa do `aildb check`, exibindo dimensão, métrica, registros ativos/removidos, segmentos, grupos, segmentos `int8`, número de sequência, bytes do arquivo, tail e seções de raiz.
- Lista registros em páginas de **200 itens**, navegáveis pelas setas sem reexecutar a verificação.
- Clique em qualquer registro para inspecioná-lo no painel direito, desenhado como em **Search**: texto, uma imagem, células, um trecho ou o quadro de uma cena. Clique em **Check file** para revalidar sob demanda.

## 4. Build

Compile arquivos `.aildb` portáteis a partir de vetores pré-calculados e metadados em JSON Lines.

<ThemeImage
  dark="/images/shots/build-dark.png"
  light="/images/shots/build-light.png"
  alt="Tela Build do aildb-desktop"
  caption="Tela Build para compilar arquivos .aildb a partir de registros JSONL e vetores binary32 opcionais."
/>

- Selecione o arquivo **Records (JSON Lines)**, o arquivo opcional **Vectors (binary32)** e o caminho **Output index file**.
- Configure **Dimension** (inferida dos registros quando há vetores inline), métrica **Measure** (`cosine`, `l2` ou `dot`) e marque **8-bit integers** e/ou **Groups**.
- Ao finalizar, o novo arquivo `.aildb` torna-se automaticamente a fonte ativa na barra lateral.

## 5. MCP

Conecte o diretório ou arquivo ativo a agentes de IA sem montar comandos manualmente.

<ThemeImage
  dark="/images/shots/mcp-dark.png"
  light="/images/shots/mcp-light.png"
  alt="Tela MCP do aildb-desktop"
  caption="Tela MCP gera configurações prontas para copiar para Claude Code, Codex e clientes JSON."
/>

Oferece três trechos prontos, cada um com um botão **Copy** que confirma a cópia:

1. **Claude Code**: Comando `claude mcp add` devidamente escapado para o shell (aspas simples POSIX no Linux/macOS; aspas simples compatíveis com PowerShell no Windows preservando barras invertidas e `$`).
2. **Codex (`~/.codex/config.toml`)**: Bloco TOML pronto para colar.
3. **JSON (`mcpServers`)**: Configuração JSON padrão para outros clientes MCP.

O comando aponta automaticamente para o binário `aildb` instalado ao lado do `aildb-desktop` quando presente, ou para `aildb` no `PATH`.
