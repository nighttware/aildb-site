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
| **`--int8 -g` + `-r 0.95`** | Igual acima | Aproximado ajustável | Latência abaixo de 2 ms em 1M vetores com sondagem calibrada e fallback adaptativo |

## Benchmarks medidos (`make bench`)

Todos os números abaixo foram medidos diretamente por `make bench` (`benches/search.rs`), revisão `a272ac3`, `rustc 1.99.0`, em um **12th Gen Intel Core i7-12700H** (20 threads, 61 GB RAM, Linux), métrica `cosine`, `D = 768` dimensões, `k = 10`, 200 consultas warm (metade próxima aos centros, metade aleatória uniforme).

### 10.000.000 de registros × 768 dimensões

Comando: `TMPDIR=build/tmp make bench N=10000000 D=768 CENTRES=4096`

| Configuração do índice | Build | Tamanho | `check` | Modo de busca | p50 | p99 | Recall encontrado | `f32` lidos |
|---|---:|---:|---:|---|---:|---:|---|---:|
| plain | 204,8 s | 31,32 GB | 33,77 s | exato | 698,17 ms | 883,10 ms | todos | 100,0% |
| plain | 204,8 s | 31,32 GB | 33,77 s | exato (`language=l3`) | 146,76 ms | 154,94 ms | todos | 100,0% |
| int8 | 201,9 s | 39,00 GB | 62,15 s | exato | 295,66 ms | 302,62 ms | todos | 0,02% |
| int8 | 201,9 s | 39,00 GB | 62,15 s | exato (1 thread) | 2315,18 ms | 2432,94 ms | todos | 0,02% |
| int8 + groups | 1229,6 s | 39,01 GB | 54,22 s | exato | **286,68 ms** | 306,86 ms | todos | 0,06% |
| int8 + groups | 1229,6 s | 39,01 GB | 54,22 s | `recall 0.95` | **4,87 ms** | 17,73 ms | 1,000 perto / 0,794 geral | 3,65% |
| int8 + groups | 1229,6 s | 39,01 GB | 54,22 s | exato (`path^=dir5/`) | 96,36 ms | 108,09 ms | todos | 0,13% |
| int8 + groups (16 segs) | 1653,6 s | 39,11 GB | 55,80 s | exato | 302,61 ms | 331,44 ms | todos | 0,04% |

### 1.000.000 de registros × 768 dimensões

Comando: `make bench N=1000000 D=768 CENTRES=1024`

| Configuração do índice | Build | Tamanho | `check` | Modo de busca | p50 | p99 | Recall encontrado | `f32` lidos |
|---|---:|---:|---:|---|---:|---:|---|---:|
| plain | 3,6 s | 3,13 GB | 0,76 s | exato | 70,30 ms | 72,69 ms | todos | 100,0% |
| plain | 3,6 s | 3,13 GB | 0,76 s | exato (`language=l3`) | 15,05 ms | 15,88 ms | todos | 100,0% |
| int8 | 10,2 s | 3,90 GB | 2,90 s | exato | 30,36 ms | 32,63 ms | todos | 0,10% |
| int8 | 10,2 s | 3,90 GB | 2,90 s | exato (1 thread) | 237,07 ms | 251,18 ms | todos | 0,10% |
| int8 + groups | 45,8 s | 3,90 GB | 3,44 s | exato | **29,82 ms** | 33,20 ms | todos | 0,27% |
| int8 + groups | 45,8 s | 3,90 GB | 3,44 s | `recall 0.95` | **1,72 ms** | 4,94 ms | 1,000 perto / 0,910 geral | 9,65% |
| int8 + groups | 45,8 s | 3,90 GB | 3,44 s | exato (`path^=dir5/`) | 9,72 ms | 11,18 ms | todos | 0,63% |
| int8 + groups (16 segs) | 126,7 s | 3,93 GB | 3,42 s | exato | 33,43 ms | 37,59 ms | todos | 0,18% |

### 100.000 registros × 768 dimensões

Comando: `make bench N=100000 D=768`

| Configuração do índice | Build | Tamanho | `check` | Modo de busca | p50 | p99 | Recall encontrado | `f32` lidos |
|---|---:|---:|---:|---|---:|---:|---|---:|
| plain | 0,4 s | 312,8 MB | 0,08 s | exato | 7,75 ms | 8,12 ms | todos | 100,0% |
| int8 | 1,0 s | 389,6 MB | 0,30 s | exato | 4,27 ms | 4,58 ms | todos | 0,47% |
| int8 + groups | 2,9 s | 390,5 MB | 0,34 s | exato | **3,39 ms** | 4,91 ms | todos | 1,24% |
| int8 + groups | 2,9 s | 390,5 MB | 0,34 s | `recall 0.95` | **0,49 ms** | 1,29 ms | 1,000 perto / 0,934 geral | 28,20% |
| int8 + groups | 2,9 s | 390,5 MB | 0,34 s | exato (`path^=dir5/`) | 1,23 ms | 1,99 ms | todos | 2,95% |

### 10.000 registros × 768 dimensões

Comando: `make bench N=10000 D=768 CENTRES=64`

| Configuração do índice | Build | Tamanho | `check` | Modo de busca | p50 | p99 | Recall encontrado | `f32` lidos |
|---|---:|---:|---:|---|---:|---:|---|---:|
| plain | 0,0 s | 31,3 MB | 0,01 s | exato | 1,21 ms | 1,39 ms | todos | 100,0% |
| int8 | 0,1 s | 38,9 MB | 0,03 s | exato | 1,45 ms | 2,33 ms | todos | 2,05% |
| int8 + groups | 0,3 s | 39,2 MB | 0,03 s | exato | **0,52 ms** | 1,05 ms | todos | 5,08% |
| int8 + groups | 0,3 s | 39,2 MB | 0,03 s | `recall 0.95` | **0,18 ms** | 0,43 ms | 1,000 perto / 0,972 geral | 37,24% |

## Recomendações práticas de ajuste

- **Abaixo de 50.000 chunks** (maioria dos repositórios e documentos pessoais): Mantenha busca exata (padrão) com `--groups on`. A latência já fica entre ~0,5 e 3 ms sem perder nenhum resultado.
- **De 50.000 a 1.000.000+ vetores**: Ative `--int8` e `-g`. Use busca exata quando 100% de precisão for essencial (~30 ms em 1M), ou passe `-r 0.95` para respostas interativas de ~2 ms.
- **Filtros de metadados**: Combine consultas semânticas com `-f` (`language=rust`, `path^=src/`). Os filtros são avaliados antes do cálculo vetorial e reduzem a latência proporcionalmente à seletividade.
- **Compactação periódica** (automática em `aildb index`): Índices agrupados em segmento único evitam overhead entre múltiplos segmentos. Execute `aildb compact ARQUIVO` em índices customizados com muitos appends.
