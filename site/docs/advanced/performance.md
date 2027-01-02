---
title: "aildb performance: vector search benchmarks to 10M vectors"
description: "Measured aildb search latency at 10,000 to 10 million 768-dimensional vectors, exact and recall-tuned, with int8 pruning and IVF groups."
---

# Performance & Benchmarks

A search maps the index from disk and scores the vectors on every core. Two options make it read less: 8-bit integers (`--int8`) and groups (`-g`).

## How optimization options work

| Option | Storage cost | Accuracy | Best for |
|---|---|---|---|
| **Plain** (default) | `4 × D` bytes/vector | 100% exact | Small indexes (<10k records) or ultra-fast builds |
| **`--int8`** | `+1 × D` bytes/vector (+25%) | **100% exact** | Medium to large indexes (10k–1M+): scans compact `int8` vectors first and reads full `f32` vectors for only ~0.1–0.5% of records |
| **`--int8 -g` (exact)** | `+~25%` + centroids | **100% exact** | Large indexes where mathematically distant clusters can be pruned |
| **`--int8 -g` + `-r 0.95`** | Same as above | Tunable approximate | About 2 ms at 1M vectors using calibrated cluster probing with adaptive fallback |

## Measured search benchmarks (`make bench`)

All figures below were measured directly by `make bench` (`benches/search.rs`) at revision `b68dc99` with `rustc 1.101.0` on a **12th Gen Intel Core i7-12700H** (20 threads, 61 GB RAM, Linux), measure `cosine`, `D = 768` dimensions, `k = 10`, 200 warm queries (half near data centers, half uniform random).

### 10,000,000 records × 768 dimensions

Command: `TMPDIR=build/tmp make bench N=10000000 D=768 CENTRES=4096`

| Index configuration | Build | File size | `check` | Search mode | p50 | p99 | Recall found | `f32` scored |
|---|---:|---:|---:|---|---:|---:|---|---:|
| plain | 201.7 s | 31.32 GB | 28.64 s | exact | 702.27 ms | 707.58 ms | all | 100.0% |
| plain | 201.7 s | 31.32 GB | 28.64 s | exact (`language=l3`) | 129.23 ms | 137.29 ms | all | 100.0% |
| int8 | 182.0 s | 39.00 GB | 53.95 s | exact | 184.27 ms | 190.13 ms | all | 0.02% |
| int8 | 182.0 s | 39.00 GB | 53.95 s | exact (1 thread) | 723.65 ms | 827.00 ms | all | 0.02% |
| int8 + groups | 562.7 s | 39.01 GB | 49.96 s | exact | **179.09 ms** | 185.22 ms | all | 0.06% |
| int8 + groups | 562.7 s | 39.01 GB | 49.96 s | `recall 0.95` | **2.70 ms** | 37.67 ms | 1.000 near / 0.953 anywhere | 0.68% |
| int8 + groups | 562.7 s | 39.01 GB | 49.96 s | exact (`path^=dir5/`) | 87.75 ms | 95.88 ms | all | 0.13% |
| int8 + groups (16 segs) | 658.2 s | 39.11 GB | 58.87 s | exact | 190.42 ms | 209.71 ms | all | 0.04% |

### 1,000,000 records × 768 dimensions

Command: `make bench N=1000000 D=768 CENTRES=1024`

| Index configuration | Build | File size | `check` | Search mode | p50 | p99 | Recall found | `f32` scored |
|---|---:|---:|---:|---|---:|---:|---|---:|
| plain | 3.8 s | 3.13 GB | 0.90 s | exact | 84.96 ms | 87.87 ms | all | 100.0% |
| plain | 3.8 s | 3.13 GB | 0.90 s | exact (`language=l3`) | 15.48 ms | 16.45 ms | all | 100.0% |
| int8 | 10.2 s | 3.90 GB | 2.96 s | exact | 22.25 ms | 23.63 ms | all | 0.10% |
| int8 | 10.2 s | 3.90 GB | 2.96 s | exact (1 thread) | 91.35 ms | 104.41 ms | all | 0.10% |
| int8 + groups | 23.1 s | 3.90 GB | 3.62 s | exact | **22.65 ms** | 24.59 ms | all | 0.27% |
| int8 + groups | 23.1 s | 3.90 GB | 3.62 s | `recall 0.95` | **0.98 ms** | 4.40 ms | 1.000 near / 0.998 anywhere | 2.42% |
| int8 + groups | 23.1 s | 3.90 GB | 3.62 s | exact (`path^=dir5/`) | 9.12 ms | 10.69 ms | all | 0.63% |
| int8 + groups (16 segs) | 49.7 s | 3.93 GB | 3.70 s | exact | 25.67 ms | 28.56 ms | all | 0.18% |

### 100,000 records × 768 dimensions

Command: `make bench N=100000 D=768`

| Index configuration | Build | File size | `check` | Search mode | p50 | p99 | Recall found | `f32` scored |
|---|---:|---:|---:|---|---:|---:|---|---:|
| plain | 0.4 s | 312.8 MB | 0.08 s | exact | 7.68 ms | 8.40 ms | all | 100.0% |
| int8 | 1.0 s | 389.6 MB | 0.29 s | exact | 2.23 ms | 2.65 ms | all | 0.47% |
| int8 + groups | 1.6 s | 390.5 MB | 0.34 s | exact | **1.96 ms** | 3.02 ms | all | 1.24% |
| int8 + groups | 1.6 s | 390.5 MB | 0.34 s | `recall 0.95` | **0.31 ms** | 0.71 ms | 1.000 near / 1.000 anywhere | 9.98% |
| int8 + groups | 1.6 s | 390.5 MB | 0.34 s | exact (`path^=dir5/`) | 1.02 ms | 1.56 ms | all | 2.95% |

### 10,000 records × 768 dimensions

Command: `make bench N=10000 D=768 CENTRES=64`

| Index configuration | Build | File size | `check` | Search mode | p50 | p99 | Recall found | `f32` scored |
|---|---:|---:|---:|---|---:|---:|---|---:|
| plain | 0.0 s | 31.3 MB | 0.01 s | exact | 0.53 ms | 0.95 ms | all | 100.0% |
| int8 | 0.1 s | 38.9 MB | 0.03 s | exact | 0.46 ms | 0.93 ms | all | 2.05% |
| int8 + groups | 0.2 s | 39.2 MB | 0.03 s | exact | **0.22 ms** | 0.35 ms | all | 5.08% |
| int8 + groups | 0.2 s | 39.2 MB | 0.03 s | `recall 0.95` | **0.13 ms** | 0.24 ms | 1.000 near / 0.999 anywhere | 19.79% |

## Search at 1M and 10M (`make bench-recall`)

int8 + groups, one segment, `D = 768`, `cosine`, `rustc 1.101.0`, on the same machine. Revision `b68dc99`.

| Records | Search | Queries | p50 | p99 | Recall found |
|---:|---|---|---:|---:|---|
| 10,000,000 | `recall 0.95` | unlike every record | 11.76 ms | 52.65 ms | 0.953 |
| 10,000,000 | `recall 0.95` | near a center | 2.21 ms | 2.84 ms | 1.000 |
| 10,000,000 | `recall 0.99` | unlike every record | 41.44 ms | 90.73 ms | 1.000 |
| 1,000,000 | `recall 0.95` | unlike every record | 2.01 ms | 3.81 ms | 0.998 |
| 1,000,000 | `recall 0.95` | near a center | 0.59 ms | 0.87 ms | 1.000 |
| 1,000,000 | `recall 0.99` | unlike every record | 3.34 ms | 6.14 ms | 1.000 |

## Kept files (`make originals`)

Bytes of the files that an index keeps, at revision `b68dc99`. Command: `make originals DIR=DIRECTORY`

| Files | Number | Bytes | Compressed | After `compact` |
|---|---:|---:|---:|---:|
| Texts in Portuguese | 24 | 18,108 | 11,316 | 11,316 |
| Sources and pages of aildb | 249 | 3,009,504 | 1,004,753 | 1,004,753 |
| `/usr/share/doc` | 6,000 | 95,705,127 | 22,902,479 | 16,033,262 |
| PDF files | 12 | 1,029,737 | 574,161 | 574,161 |
| JPEG photographs | 9 | 21,856,137 | 21,856,137 | 21,856,137 |
| Short sounds | 157 | 9,424,495 | 8,126,115 | 7,884,835 |
| A recording, WAV and MP3 | 2 | 31,608,053 | 18,876,233 | 18,876,233 |
| Pictures and videos of the tests | 40 | 299,769 | 152,260 | 150,654 |

## Practical tuning recommendations

- **Under 50,000 chunks** (most code repositories and personal docs): Keep exact search (default) with `--groups on`. Latency is already ~0.2–2 ms without sacrificing a single result.
- **50,000 to 1,000,000+ vectors**: Enable both `--int8` and `-g`. Use exact search when 100% recall matters (~23 ms at 1M), or pass `-r 0.95` when you want ~2 ms interactive response times.
- **Metadata filtering**: Combine semantic queries with `-f` filters (`language=rust`, `path^=src/`). Filters execute before vector scoring and cut scan latency linearly with selectivity.
- **Compact periodically** (automatic for `aildb index`): Single-segment grouped indexes avoid cross-segment probe overhead. Run `aildb compact FILE` on heavily appended custom indexes.
