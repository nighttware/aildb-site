---
title: "Indexar um diretório para busca semântica com aildb index"
description: "O aildb index indexa uma pasta de código, textos, PDF, Excel, Word, imagens, gravações e vídeos em um único arquivo .aildb, atualizado de forma incremental."
---

# Indexação de Diretórios e Busca Semântica

O `aildb index DIRETORIO` cria o índice em `DIRETORIO/.aildb`. As execuções seguintes leem só o que mudou. O arquivo guarda também a configuração e uma cópia de cada arquivo indexado, então copiá-lo copia o índice inteiro.

Para indexar um repositório a partir do endereço, sem clonar antes, veja [Repositórios Git](/pt/docs/cli/git-repositories).

## Criando e atualizando um índice

```bash
aildb index DIRETORIO \
  -m /caminho/para/nomic-embed-text-v1.5.Q4_K_M.gguf \
  --document-prefix "search_document: " \
  --query-prefix "search_query: "
```

Nas execuções seguintes, basta informar o diretório:

```bash
aildb index DIRETORIO
```

### Opções

| Opção | Padrão (novo índice) | Descrição |
|---|---|---|
| `-m, --model ARQUIVO` | Obrigatório na 1ª vez | Caminho do arquivo de modelo GGUF. |
| `--projector ARQUIVO` | Nenhum | Projetor (GGUF) de um modelo que calcula embeddings de imagens: com ele as imagens do diretório e as cenas dos seus vídeos são indexadas. |
| `--image-tokens N` | `576` | Máximo de tokens do modelo em que uma imagem é transformada (`64..=4096`). |
| `--speech-model ARQUIVO` | Nenhum | Modelo de fala do `whisper.cpp`: com ele o que é dito em gravações e vídeos é indexado. Um nome vazio o remove. |
| `--document-prefix TEXTO` | `""` | Prefixo inserido antes de cada trecho ao indexar. |
| `--query-prefix TEXTO` | `""` | Prefixo inserido antes das palavras da busca em `search --text`. |
| `--lines N` | `40` | Máximo de linhas por chunk (`>= 1`). |
| `--bytes N` | `1500` | Máximo de bytes UTF-8 por chunk (`64..=65536`). |
| `--store on\|off` | `on` | Armazena o texto bruto do chunk em `data` e os bytes de cada arquivo como seu original. |
| `--groups on\|off` | `on` | Agrupa segmentos com `>= 1024` registros em clusters IVF. |
| `--int8 on\|off` | `off` | Armazena vetores quantizados de 8 bits para poda exata mais rápida. |
| `-t, --threads N` | `0` (todos os núcleos) | Threads de CPU para embedding (não persistido no `.aildb`). |
| `--gpu-layers N` | Todas as camadas | Camadas do modelo na GPU (`0` = somente CPU). |
| `--device NOME` | Automático | Dispositivo de `aildb devices`, ou `cpu` / `gpu` / `igpu`. |

### Saída JSON de resumo

```json
{"files":212,"records":1840,"added":2,"changed":1,"removed":0,"unchanged":209,"embedded":31,"passed_over":14,"rebuilt":false,"compacted":false,"git":true,"bytes":6120448,"originals":198,"images_skipped":0,"speech_skipped":0,"transcribed_ms":0,"partial":[{"path":"manuals/pump.pdf","pages":[2,17]}],"skipped":[{"path":"books/2019.xlsx","reason":"it is encrypted with a password, or of the format of Office before 2007"}],"incomplete":[{"path":"films/visit.webm","track":"sound","reason":"its sound is of a codec that is not read: opus"}]}
```

## Descoberta de arquivos e formatos

- **Dentro de um repositório Git**: Usa `git ls-files --cached --others --exclude-standard`, indexando arquivos rastreados e não rastreados que não estejam no `.gitignore`.
- **Fora do Git**: Percorre todos os arquivos abaixo de `DIRETORIO`, exceto `.git/`.
- **Segurança**: Links simbólicos nunca são seguidos ou indexados. Nomes não UTF-8 são ignorados. Caminhos são normalizados com `/` em todos os sistemas.
- **Texto UTF-8**: Qualquer arquivo de texto UTF-8 válido. Arquivos maiores que **1 MiB (1.048.576 bytes)** são lidos em streaming em blocos de 64 KiB, mantendo o consumo de memória limitado.
- **Documentos PDF**: Arquivos `.pdf` começando com `%PDF-` têm o texto extraído página por página (`language="pdf"`, `start` e `end` com o número da página a partir de 1). Páginas ilegíveis ou apenas com imagens são ignoradas sem interromper o arquivo.
- **PDFs parciais**: um PDF com uma página que não pôde ser lida aparece em `partial`, com os números das páginas deixadas de fora, em toda execução e na ferramenta MCP; as outras páginas são indexadas e pesquisadas.
- **Pastas de trabalho do Excel e documentos do Word**: um arquivo `.xlsx` é lido pelas linhas das suas planilhas e um arquivo `.docx` pelos seus títulos, parágrafos e tabelas, cada um cortado em chunks. Qual dos dois um pacote é, é o que as partes dele dizem, não o seu nome.
- **Imagens**: com `--projector`, um arquivo PNG ou JPEG é um registro cujo vetor é o que o modelo dá da imagem, no mesmo espaço dos textos, de modo que palavras encontram uma imagem pelo que ela mostra. Um modelo de textos deixa as imagens de fora e a execução as conta (`images_skipped`).
- **Gravações e vídeos**: um arquivo WAV, MP3, FLAC, M4A, Ogg, MP4, MOV, MKV ou WebM, pelo seu nome e pelos seus primeiros bytes.
  - Com `--speech-model`, o som é ouvido pelo `whisper.cpp` depois de um detector de voz, um minuto por vez, e o que é dito vira chunks com seus intervalos. AAC, MP3, FLAC, Vorbis, ALAC e PCM são decodificados; **Opus não é**.
  - Com `--projector`, um vídeo é cortado em cenas — em um corte, ou depois de dois segundos em que uma parte da imagem mudou — e um quadro de cada cena tem seu embedding calculado, mostrado como o arquivo diz que ele é girado. H.264 é decodificado pelo OpenH264 e VP9 pela libvpx, ambos compilados no executável; VP8, HEVC e AV1 não são decodificados.
  - Um índice sem modelo de fala deixa as gravações de fora e as conta (`speech_skipped`); uma trilha que não foi lida por inteiro aparece em `incomplete`.
- **Arquivos que um leitor não consegue ler**, como uma pasta de trabalho criptografada, aparecem em `skipped` com um motivo, e a execução segue.

## Regras de chunking e metadados

Os chunks preservam linhas inteiras até `--lines` (padrão 40) e `--bytes` (padrão 1500). Ao ultrapassar metade de qualquer limite, o aildb prefere encerrar na próxima linha em branco para não cortar funções ou parágrafos. Uma linha em branco não encerra um chunk com menos de 16 palavras, de modo que os títulos com que um texto começa ficam com o seu primeiro parágrafo. Chunks vazios são descartados.

Cada chunk de um texto ou de um PDF gera um registro com:

| Campo | Valor |
|---|---|
| `name` | `CAMINHO:INICIO-FIM` (linhas ou páginas PDF a partir de 1) |
| `path` | Caminho relativo usando `/` |
| `start`, `end` | Linhas inicial e final inteiras (ou número da página para PDF) |
| `language` | Derivado da extensão (`rust`, `python`, `markdown`, `pdf` ou `text`) |
| `data` | Texto bruto do chunk (exceto com `--store off`) |

Os registros dos outros formatos têm os campos do seu lugar em vez de linhas:

| Registro | Nome | Campos além de `path` e `language` |
|---|---|---|
| Uma imagem | `photos/sunset.png` | `width`, `height`; sem `data` |
| O que é dito | `talks/first.wav:speech:5000-7000` | `modality` = `speech`, `start_ms`, `end_ms`; `data` é o que foi dito |
| Uma cena de vídeo | `films/visit.mp4:visual:2000-4000` | `modality` = `visual`, `start_ms`, `end_ms`, `frame_ms`; sem `data` |

## A origem de um resultado {#the-source-of-a-result}

Um resultado do `aildb search` e da ferramenta MCP tem um objeto `source`, feito dos campos do registro, de modo que um programa que mostra um resultado não precisa saber quais campos um formato tem:

| Formato | `source` |
|---|---|
| Um texto | `{"path":"src/a.rs","format":"text","lines":[41,80]}` |
| Um PDF | `{"path":"manual.pdf","format":"pdf","page":7}` |
| Uma pasta de trabalho | `{"path":"prices.xlsx","format":"xlsx","sheet":"Prices","cells":"A2:F40","rows":[2,40]}` |
| Um documento do Word | `{"path":"tools.docx","format":"docx","blocks":[3,7],"heading":"The tools"}`, e para as linhas de uma tabela `"table":{"number":1,"rows":[2,9]}` |
| Uma imagem | `{"path":"photos/sunset.png","format":"png","width":640,"height":480}` |
| O que é dito | `{"path":"talks/a.mp3","format":"mp3","modality":"speech","start_ms":61250,"end_ms":75000}` |
| Uma cena de vídeo | `{"path":"b.mp4","format":"mp4","modality":"visual","start_ms":3600000,"end_ms":3604000,"frame_ms":3601500}` |

Um intervalo é dado em milissegundos a partir de onde o arquivo começa a tocar; `end_ms` é o primeiro milissegundo que não faz parte dele, e `frame_ms` é o tempo do quadro cujo embedding foi calculado.

## O original de um arquivo

O índice guarda os bytes de cada arquivo que tem um registro nele, como estavam quando seus registros foram feitos, como anexos dentro do mesmo arquivo `.aildb`. Um índice que é movido, ou cujo diretório sumiu, ainda tem a imagem, a pasta de trabalho ou o documento de que um registro vem:

```bash
aildb original DIRETORIO books/2026.xlsx -o /tmp/2026.xlsx
```

O `aildb restore` grava todos eles em um diretório novo ou vazio:

```bash
aildb restore DIRETORIO/.aildb -o /tmp/project
```

Em um índice novo os originais são comprimidos sem perda, e arquivos de mesmos bytes são guardados uma só vez.

Com `--store off` o índice não guarda nem o texto de um chunk nem o original de um arquivo. Os originais que o índice não nomeia mais ficam no arquivo até ele ser compactado.

## Atualização incremental, lotes e compactação automática

- **Rastreamento stat + SHA-256**: Arquivos sem alteração de tamanho e timestamp são pulados sem leitura. Arquivos modificados passam por SHA-256 e só são re-embeddados se os bytes mudarem.
- **Publicação em lotes resistente a quedas**: Execuções grandes publicam um segmento a cada ~**1.024 chunks**. Ao interromper (`Ctrl+C` ou **Stop** no app), tudo o que foi publicado permanece válido e a próxima execução processa apenas o restante.
- **Compactação automática**: Quando o índice passa de **16 segmentos**, acumula **mais registros removidos do que ativos** ou tem mais da metade ocupada por originais que não nomeia mais, o `aildb index` compacta automaticamente para um único segmento otimizado.
- **Mudança de configuração**: Alterar os bytes do modelo (SHA-256) ou os do seu projetor, `--document-prefix`, `--lines`, `--bytes`, `--store` ou `--image-tokens` com um modelo que calcula embeddings de imagens reconstrói o índice (`"rebuilt":true`). Mudar `--query-prefix`, `--groups`, `--int8` ou mover o mesmo modelo de pasta não exige reprocessar registros existentes. O modelo de fala diz respeito só às gravações: informar outro faz ouvir de novo todas as gravações e não lê nenhum outro arquivo.
- **Um índice feito por uma versão anterior** é lido como está e mantém a sua versão do formato, na qual os arquivos guardados não são comprimidos; `aildb compact FILE --compress` os comprime. A primeira execução lê de novo, uma única vez, os arquivos cujo leitor mudou.

## Pesquisando um diretório em palavras

```bash
aildb search DIRETORIO --text "where is the file lock acquired?" -k 5 --data
```

- Atualiza automaticamente o índice antes da busca para incluir alterações ainda não commitadas.
- Use `--stale` para pular a atualização e consultar o `.aildb` atual imediatamente (útil se outro processo detiver `.aildb.lock` ou em volumes somente leitura).
- Combine livremente com [filtros de metadados](/pt/docs/cli/custom-indexes#filtros-de-metadados--f), `-r / --recall`, `-p / --probes`, `--device` ou `--threads`.
- Um arquivo `.aildb` também é pesquisado em palavras, como está e sem atualização: `aildb search ARQUIVO --text "..."`. O arquivo do modelo precisa estar onde o índice diz.
- `--min-score PONTUAÇÃO` imprime apenas os registros com pelo menos essa pontuação, para índices de cosseno ou produto interno. É opcional e não tem valor padrão: a pontuação é uma similaridade que compara resultados de um mesmo modelo e de uma mesma coleção, não uma probabilidade, e a avaliação do motor não encontrou um limiar que separe uma pergunta sem resposta de uma com resposta.

## Pesquisando um diretório por imagem

```bash
aildb search DIRETORIO --image photo.jpg -k 5
```

A imagem é um arquivo PNG ou JPEG de até 64 MiB. O índice precisa de um projetor (`--projector`), e os resultados são as imagens, as cenas de vídeo e os textos mais próximos dela. As outras opções são as de `--text`, e uma busca aceita só uma das duas.
