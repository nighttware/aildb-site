---
title: "O formato do arquivo .aildb e a durabilidade"
description: "Como é o formato .aildb, de um único arquivo append-only, como cada parte é verificada por CRC-32 e como a escrita resiste a falhas sem travar leitores."
---

# Formato de Arquivo e Durabilidade

Um índice aildb é um único **arquivo binário append-only alinhado a 8 bytes** (formato versão `1`). Nenhum bloco publicado é sobrescrito no lugar; atualizações anexam novos segmentos e uma nova raiz validada por CRC-32, enquanto `aildb compact` reescreve uma cópia limpa atomicamente.

## Layout binário em arquivo único

```text
+------------------------------------------------------------------+
| File Header (32 bytes)                                           |
|  magic: 89 "AILDB" \r\n | version: 1 | dimension | measure | CRC |
+------------------------------------------------------------------+
| Block 1 — Segment (cabeçalho ABLK 32 B + corpo alinhado a 8 B)   |
|  head: contagem + tabela de partes (kind, CRC-32, offset, len)   |
|  parts: [1: vectors] [2: records] [3: data] [4: int8] [5: groups]|
+------------------------------------------------------------------+
| Block 2 — Root (cabeçalho ABLK 32 B + corpo com CRC-32)          |
|  segmentos ativos + bitmaps de removidos + seções nomeadas       |
+------------------------------------------------------------------+
| Block 3 — Segmento anexado (execução futura de `aildb index`)    |
+------------------------------------------------------------------+
| Block 4 — Raiz mais recente (torna-se ativa no último byte)      |
+------------------------------------------------------------------+
```

Desde o aildb 0.4.0 um arquivo também pode ter blocos de **anexo**: os bytes de cada arquivo que um índice de diretório guarda como original, cada um com seu CRC-32, nomeados por uma seção da raiz. O formato continua na versão `1`: um índice do aildb 0.3.x é lido como está.

### Cabeçalho e blocos

- **File Header (32 bytes)**: Magic `89 41 49 4C 44 42 0D 0A` (`0x89`, `AILDB`, `\r\n`), versão (`1`), dimensão (`1..=65536`), métrica (`0` = `cosine`, `1` = `l2`, `2` = `dot`) e CRC-32 sobre bytes `0..24`.
- **Block Header (32 bytes)**: Magic `ABLK`, tipo (`1` = segmento, `2` = raiz), tamanho do corpo (múltiplo de 8), tamanho do head, CRC-32 do head e CRC-32 dos bytes `0..28`.
- **Partes de um Segmento** (em ordem crescente de tipo, alinhadas a 8 bytes, cada uma com CRC-32 próprio):
  1. `vectors` *(sempre)*: IEEE-754 `binary32` little-endian contíguo (`4 * dimensão * registros` bytes; normalizado para norma 1 em `cosine`).
  2. `records` *(sempre)*: Dicionário ordenado de chaves, tabela de offsets, nomes e campos tipados (`Text`, `Integer`, `Real`).
  3. `data` *(opcional)*: Payloads de texto dos registros (ex.: trechos de código).
  4. `integers` *(opcional)*: Escala e vetores `int8` para poda exata por limites inferior/superior.
  5. `groups` *(opcional)*: Centroides dos clusters, intervalos de registros e tabelas calibradas de recall→probes.

## Garantias de validação

`Index::open` valida o cabeçalho, localiza a última raiz válida e verifica o cabeçalho de cada segmento referenciado antes de servir qualquer consulta. `aildb check` (e `Index::verify`) vai além e verifica o CRC-32 de todos os bytes de cada parte ativa.

## Modelo de lock e concorrência

- **Escritor único**: Todo escritor obtém um lock exclusivo consultivo do SO em `<index>.lock` antes de ler ou escrever. Um segundo escritor simultâneo encerra imediatamente com status `5`, sem bloquear nem corromper dados.
- **Leitores sem lock**: Leitores (`search`, `check`, `mcp`, `aildb-desktop`) **não adquirem lock** e mapeiam o arquivo com `mmap`. Como appends só gravam após a raiz ativa, leitores sempre enxergam um snapshot consistente mesmo durante escritas concorrentes.

## Recuperação de falhas e queda de energia

### Criação ou compactação (`build`, `compact`, primeiro `index`)

1. Grava cabeçalho, segmentos e raiz completos em `<index>.tmp`.
2. Executa `fsync` em `<index>.tmp`.
3. Executa `rename` atômico de `<index>.tmp` sobre `<index>`.
4. Executa `fsync` no diretório pai.

Até o passo 3, leitores continuam vendo o índice anterior (ou nenhum). Em Linux, macOS e Windows NTFS, leitores já mapeados continuam lendo o arquivo antigo em segurança até soltarem o mapeamento.

### Append em arquivo existente (`index` incremental)

1. Trunca bytes residuais após a raiz ativa deixados por um escritor interrompido (no Windows, quando um `mmap` ativo impede truncamento, esses bytes são preenchidos com zeros e sincronizados).
2. Anexa o(s) novo(s) segmento(s) e executa `fsync`.
3. Anexa o novo bloco de raiz (com CRC-32) e executa `fsync` novamente.

Se houver queda de energia ou `SIGKILL` antes do último byte da nova raiz, os bytes incompletos são ignorados na abertura, contabilizados sem erro como `tail` no `aildb check` e limpos automaticamente pelo próximo escritor.
