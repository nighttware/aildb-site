---
title: "Performance do aildb: benchmarks de busca até 1M de vetores"
description: "Latência medida da busca do aildb com 10.000, 100.000 e um milhão de vetores de 768 dimensões, exata e por recall, com poda int8 e grupos IVF."
---

# Performance e Benchmarks

O aildb alcança buscas em milissegundos direto do disco sem servidor combinando **leitura zero-copy via `mmap`**, **poda exata por inteiros de 8 bits (`--int8`)**, **agrupamento IVF (`-g`)** e **pontuação paralela em todos os núcleos** via Rayon.

## Como funcionam as opções de otimização

| Opção | Custo em disco | Precisão | Melhor para |
|---|---|---|---|
| **Plain** (padrão) | `4 × D` bytes/vetor | 100% exato | Índices pequenos (<10k registros) ou builds instantâneos |
| **`--int8`** | `+1 × D` bytes/vetor (+25%) | **100% exato** | Índices médios a grandes (10k–1M+): varre `int8` compacto e lê `f32` de apenas ~0,1–0,5% dos registros |
| **`--int8 -g` (exato)** | `+~25%` + centroides | **100% exato** | Índices grandes onde grupos distantes são podados matematicamente |
| **`--int8 -g` + `-r 0.95`** | Igual acima | Aproximado ajustável | Latência abaixo de 2 ms em 1M vetores com sondagem calibrada e fallback adaptativo |

## Benchmarks medidos (`make bench`)

Todos os números abaixo foram medidos diretamente por `make bench` (`benches/search.rs`) em **2026-12-06**, revisão `f68a310`, `rustc 1.99.0`, em um **12th Gen Intel Core i7-12700H** (20 threads, 61 GB RAM, Linux), métrica `cosine`, `D = 768` dimensões, `k = 10`, 200 consultas warm (metade próxima aos centros, metade aleatória uniforme).

### 1.000.000 de registros × 768 dimensões

Comando: `make bench N=1000000 D=768 CENTRES=1024`

| Configuração do índice | Build | Tamanho | `check` | Modo de busca | p50 | p99 | Recall encontrado | `f32` lidos |
|---|---:|---:|---:|---|---:|---:|---|---:|
| plain | 4,1 s | 3,13 GB | 0,79 s | exato | 70,93 ms | 75,54 ms | todos | 100,0% |
| plain | 4,1 s | 3,13 GB | 0,79 s | exato (`language=l3`) | 15,06 ms | 16,54 ms | todos | 100,0% |
| int8 | 7,8 s | 3,90 GB | 2,82 s | exato | 30,43 ms | 33,16 ms | todos | 0,10% |
| int8 | 7,8 s | 3,90 GB | 2,82 s | exato (1 thread) | 225,90 ms | 244,08 ms | todos | 0,10% |
| int8 + groups | 47,5 s | 3,90 GB | 3,31 s | exato | **29,81 ms** | 33,70 ms | todos | 0,31% |
| int8 + groups | 47,5 s | 3,90 GB | 3,31 s | `recall 0.95` | **1,16 ms** | 2,11 ms | 0,970 perto / 0,548 geral | 60,23% |
| int8 + groups | 47,5 s | 3,90 GB | 3,31 s | exato (`path^=dir5/`) | 9,76 ms | 11,56 ms | todos | 0,75% |
| int8 + groups (16 segs) | 25,8 s | 3,91 GB | 3,34 s | exato | 32,27 ms | 35,12 ms | todos | 0,12% |

### 100.000 registros × 768 dimensões

Comando: `make bench N=100000 D=768`

| Configuração do índice | Build | Tamanho | `check` | Modo de busca | p50 | p99 | Recall encontrado | `f32` lidos |
|---|---:|---:|---:|---|---:|---:|---|---:|
| plain | 0,4 s | 312,8 MB | 0,09 s | exato | 7,75 ms | 9,45 ms | todos | 100,0% |
| int8 | 0,8 s | 389,6 MB | 0,30 s | exato | 4,27 ms | 4,63 ms | todos | 0,47% |
| int8 + groups | 3,1 s | 390,5 MB | 0,34 s | exato | **3,45 ms** | 4,45 ms | todos | 1,26% |
| int8 + groups | 3,1 s | 390,5 MB | 0,34 s | `recall 0.95` | **0,34 ms** | 0,66 ms | 0,950 perto / 0,624 geral | 75,76% |
| int8 + groups | 3,1 s | 390,5 MB | 0,34 s | exato (`path^=dir5/`) | 1,20 ms | 1,81 ms | todos | 3,05% |

### 10.000 registros × 768 dimensões

Comando: `make bench N=10000 D=768 CENTRES=64`

| Configuração do índice | Build | Tamanho | `check` | Modo de busca | p50 | p99 | Recall encontrado | `f32` lidos |
|---|---:|---:|---:|---|---:|---:|---|---:|
| plain | 0,0 s | 31,3 MB | 0,01 s | exato | 1,27 ms | 1,51 ms | todos | 100,0% |
| int8 | 0,1 s | 38,9 MB | 0,03 s | exato | 1,30 ms | 2,15 ms | todos | 2,05% |
| int8 + groups | 0,3 s | 39,2 MB | 0,03 s | exato | **0,54 ms** | 0,93 ms | todos | 5,34% |
| int8 + groups | 0,3 s | 39,2 MB | 0,03 s | `recall 0.95` | **0,14 ms** | 0,29 ms | 0,978 perto / 0,743 geral | 58,74% |

## Recomendações práticas de ajuste

- **Abaixo de 50.000 chunks** (maioria dos repositórios e documentos pessoais): Mantenha busca exata (padrão) com `--groups on`. A latência já fica entre ~0,5 e 3 ms sem perder nenhum resultado.
- **De 50.000 a 1.000.000+ vetores**: Ative `--int8` e `-g`. Use busca exata quando 100% de precisão for essencial (~30 ms em 1M), ou passe `-r 0.95` para respostas interativas de ~1 ms.
- **Filtros de metadados**: Combine consultas semânticas com `-f` (`language=rust`, `path^=src/`). Os filtros são avaliados antes do cálculo vetorial e reduzem a latência proporcionalmente à seletividade.
- **Compactação periódica** (automática em `aildb index`): Índices agrupados em segmento único evitam overhead entre múltiplos segmentos. Execute `aildb compact ARQUIVO` em índices customizados com muitos appends.
