---
title: "Performance do aildb: benchmarks de busca até 10M de vetores"
description: "Latência medida da busca do aildb com 10.000 a 10 milhões de vetores de 768 dimensões, exata e por recall, com poda int8 e grupos IVF."
---

# Performance e Benchmarks

Uma busca mapeia o índice do disco e pontua os vetores em todos os núcleos. Duas opções fazem com que ela leia menos: inteiros de 8 bits (`--int8`) e grupos (`-g`).

## Como funcionam as opções de otimização

| Opção | Custo em disco | Precisão | Melhor para |
|---|---|---|---|
| **Plain** (padrão) | `4 × D` bytes/vetor | 100% exato | Índices pequenos (<10k registros) ou builds instantâneos |
| **`--int8`** | `+1 × D` bytes/vetor (+25%) | **100% exato** | Índices médios a grandes (10k–1M+): varre `int8` compacto e lê `f32` de apenas ~0,1–0,5% dos registros |
| **`--int8 -g` (exato)** | `+~25%` + centroides | **100% exato** | Índices grandes onde grupos distantes são podados matematicamente |
| **`--int8 -g` + `-r 0.95`** | Igual acima | Aproximado ajustável | Cerca de 2 ms em 1M vetores com sondagem calibrada e fallback adaptativo |

## Benchmarks medidos (`make bench`)

Todos os números abaixo foram medidos diretamente por `make bench` (`benches/search.rs`), revisão `b68dc99`, `rustc 1.101.0`, em um **12th Gen Intel Core i7-12700H** (20 threads, 61 GB RAM, Linux), métrica `cosine`, `D = 768` dimensões, `k = 10`, 200 consultas warm (metade próxima aos centros, metade aleatória uniforme).

### 10.000.000 de registros × 768 dimensões

Comando: `TMPDIR=build/tmp make bench N=10000000 D=768 CENTRES=4096`

| Configuração do índice | Build | Tamanho | `check` | Modo de busca | p50 | p99 | Recall encontrado | `f32` lidos |
|---|---:|---:|---:|---|---:|---:|---|---:|
| plain | 201,7 s | 31,32 GB | 28,64 s | exato | 702,27 ms | 707,58 ms | todos | 100,0% |
| plain | 201,7 s | 31,32 GB | 28,64 s | exato (`language=l3`) | 129,23 ms | 137,29 ms | todos | 100,0% |
| int8 | 182,0 s | 39,00 GB | 53,95 s | exato | 184,27 ms | 190,13 ms | todos | 0,02% |
| int8 | 182,0 s | 39,00 GB | 53,95 s | exato (1 thread) | 723,65 ms | 827,00 ms | todos | 0,02% |
| int8 + groups | 562,7 s | 39,01 GB | 49,96 s | exato | **179,09 ms** | 185,22 ms | todos | 0,06% |
| int8 + groups | 562,7 s | 39,01 GB | 49,96 s | `recall 0.95` | **2,70 ms** | 37,67 ms | 1,000 perto / 0,953 geral | 0,68% |
| int8 + groups | 562,7 s | 39,01 GB | 49,96 s | exato (`path^=dir5/`) | 87,75 ms | 95,88 ms | todos | 0,13% |
| int8 + groups (16 segs) | 658,2 s | 39,11 GB | 58,87 s | exato | 190,42 ms | 209,71 ms | todos | 0,04% |

### 1.000.000 de registros × 768 dimensões

Comando: `make bench N=1000000 D=768 CENTRES=1024`

| Configuração do índice | Build | Tamanho | `check` | Modo de busca | p50 | p99 | Recall encontrado | `f32` lidos |
|---|---:|---:|---:|---|---:|---:|---|---:|
| plain | 3,8 s | 3,13 GB | 0,90 s | exato | 84,96 ms | 87,87 ms | todos | 100,0% |
| plain | 3,8 s | 3,13 GB | 0,90 s | exato (`language=l3`) | 15,48 ms | 16,45 ms | todos | 100,0% |
| int8 | 10,2 s | 3,90 GB | 2,96 s | exato | 22,25 ms | 23,63 ms | todos | 0,10% |
| int8 | 10,2 s | 3,90 GB | 2,96 s | exato (1 thread) | 91,35 ms | 104,41 ms | todos | 0,10% |
| int8 + groups | 23,1 s | 3,90 GB | 3,62 s | exato | **22,65 ms** | 24,59 ms | todos | 0,27% |
| int8 + groups | 23,1 s | 3,90 GB | 3,62 s | `recall 0.95` | **0,98 ms** | 4,40 ms | 1,000 perto / 0,998 geral | 2,42% |
| int8 + groups | 23,1 s | 3,90 GB | 3,62 s | exato (`path^=dir5/`) | 9,12 ms | 10,69 ms | todos | 0,63% |
| int8 + groups (16 segs) | 49,7 s | 3,93 GB | 3,70 s | exato | 25,67 ms | 28,56 ms | todos | 0,18% |

### 100.000 registros × 768 dimensões

Comando: `make bench N=100000 D=768`

| Configuração do índice | Build | Tamanho | `check` | Modo de busca | p50 | p99 | Recall encontrado | `f32` lidos |
|---|---:|---:|---:|---|---:|---:|---|---:|
| plain | 0,4 s | 312,8 MB | 0,08 s | exato | 7,68 ms | 8,40 ms | todos | 100,0% |
| int8 | 1,0 s | 389,6 MB | 0,29 s | exato | 2,23 ms | 2,65 ms | todos | 0,47% |
| int8 + groups | 1,6 s | 390,5 MB | 0,34 s | exato | **1,96 ms** | 3,02 ms | todos | 1,24% |
| int8 + groups | 1,6 s | 390,5 MB | 0,34 s | `recall 0.95` | **0,31 ms** | 0,71 ms | 1,000 perto / 1,000 geral | 9,98% |
| int8 + groups | 1,6 s | 390,5 MB | 0,34 s | exato (`path^=dir5/`) | 1,02 ms | 1,56 ms | todos | 2,95% |

### 10.000 registros × 768 dimensões

Comando: `make bench N=10000 D=768 CENTRES=64`

| Configuração do índice | Build | Tamanho | `check` | Modo de busca | p50 | p99 | Recall encontrado | `f32` lidos |
|---|---:|---:|---:|---|---:|---:|---|---:|
| plain | 0,0 s | 31,3 MB | 0,01 s | exato | 0,53 ms | 0,95 ms | todos | 100,0% |
| int8 | 0,1 s | 38,9 MB | 0,03 s | exato | 0,46 ms | 0,93 ms | todos | 2,05% |
| int8 + groups | 0,2 s | 39,2 MB | 0,03 s | exato | **0,22 ms** | 0,35 ms | todos | 5,08% |
| int8 + groups | 0,2 s | 39,2 MB | 0,03 s | `recall 0.95` | **0,13 ms** | 0,24 ms | 1,000 perto / 0,999 geral | 19,79% |

## Busca em 1M e 10M (`make bench-recall`)

int8 + grupos, um segmento, `D = 768`, `cosine`, `rustc 1.101.0`, na mesma máquina. Revisão `b68dc99`.

| Registros | Busca | Consultas | p50 | p99 | Recall encontrado |
|---:|---|---|---:|---:|---|
| 10.000.000 | `recall 0.95` | distantes de todos os registros | 11,76 ms | 52,65 ms | 0,953 |
| 10.000.000 | `recall 0.95` | perto de um centro | 2,21 ms | 2,84 ms | 1,000 |
| 10.000.000 | `recall 0.99` | distantes de todos os registros | 41,44 ms | 90,73 ms | 1,000 |
| 1.000.000 | `recall 0.95` | distantes de todos os registros | 2,01 ms | 3,81 ms | 0,998 |
| 1.000.000 | `recall 0.95` | perto de um centro | 0,59 ms | 0,87 ms | 1,000 |
| 1.000.000 | `recall 0.99` | distantes de todos os registros | 3,34 ms | 6,14 ms | 1,000 |

## Arquivos guardados (`make originals`)

Bytes dos arquivos que um índice guarda, na revisão `b68dc99`. Comando: `make originals DIR=DIRETORIO`

| Arquivos | Número | Bytes | Comprimidos | Após `compact` |
|---|---:|---:|---:|---:|
| Textos em português | 24 | 18.108 | 11.316 | 11.316 |
| Fontes e páginas do aildb | 249 | 3.009.504 | 1.004.753 | 1.004.753 |
| `/usr/share/doc` | 6.000 | 95.705.127 | 22.902.479 | 16.033.262 |
| Arquivos PDF | 12 | 1.029.737 | 574.161 | 574.161 |
| Fotografias JPEG | 9 | 21.856.137 | 21.856.137 | 21.856.137 |
| Sons curtos | 157 | 9.424.495 | 8.126.115 | 7.884.835 |
| Uma gravação, WAV e MP3 | 2 | 31.608.053 | 18.876.233 | 18.876.233 |
| Imagens e vídeos dos testes | 40 | 299.769 | 152.260 | 150.654 |

## Recomendações práticas de ajuste

- **Abaixo de 50.000 chunks** (maioria dos repositórios e documentos pessoais): Mantenha busca exata (padrão) com `--groups on`. A latência já fica entre ~0,2 e 2 ms sem perder nenhum resultado.
- **De 50.000 a 1.000.000+ vetores**: Ative `--int8` e `-g`. Use busca exata quando 100% de precisão for essencial (~23 ms em 1M), ou passe `-r 0.95` para respostas interativas de ~2 ms.
- **Filtros de metadados**: Combine consultas semânticas com `-f` (`language=rust`, `path^=src/`). Os filtros são avaliados antes do cálculo vetorial e reduzem a latência proporcionalmente à seletividade.
- **Compactação periódica** (automática em `aildb index`): Índices agrupados em segmento único evitam overhead entre múltiplos segmentos. Execute `aildb compact ARQUIVO` em índices customizados com muitos appends.
