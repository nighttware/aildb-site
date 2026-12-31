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
| **`--int8 -g` + `-r 0.95`** | Same as above | Tunable approximate | Sub-2 ms latency at 1M vectors using calibrated cluster probing with adaptive fallback |

## Measured search benchmarks (`make bench`)

All figures below were measured directly by `make bench` (`benches/search.rs`) at revision `a272ac3` with `rustc 1.99.0` on a **12th Gen Intel Core i7-12700H** (20 threads, 61 GB RAM, Linux), measure `cosine`, `D = 768` dimensions, `k = 10`, 200 warm queries (half near data centers, half uniform random).

### 10,000,000 records × 768 dimensions

Command: `TMPDIR=build/tmp make bench N=10000000 D=768 CENTRES=4096`

| Index configuration | Build | File size | `check` | Search mode | p50 | p99 | Recall found | `f32` scored |
|---|---:|---:|---:|---|---:|---:|---|---:|
| plain | 204.8 s | 31.32 GB | 33.77 s | exact | 698.17 ms | 883.10 ms | all | 100.0% |
| plain | 204.8 s | 31.32 GB | 33.77 s | exact (`language=l3`) | 146.76 ms | 154.94 ms | all | 100.0% |
| int8 | 201.9 s | 39.00 GB | 62.15 s | exact | 295.66 ms | 302.62 ms | all | 0.02% |
| int8 | 201.9 s | 39.00 GB | 62.15 s | exact (1 thread) | 2315.18 ms | 2432.94 ms | all | 0.02% |
| int8 + groups | 1229.6 s | 39.01 GB | 54.22 s | exact | **286.68 ms** | 306.86 ms | all | 0.06% |
| int8 + groups | 1229.6 s | 39.01 GB | 54.22 s | `recall 0.95` | **4.87 ms** | 17.73 ms | 1.000 near / 0.794 anywhere | 3.65% |
| int8 + groups | 1229.6 s | 39.01 GB | 54.22 s | exact (`path^=dir5/`) | 96.36 ms | 108.09 ms | all | 0.13% |
| int8 + groups (16 segs) | 1653.6 s | 39.11 GB | 55.80 s | exact | 302.61 ms | 331.44 ms | all | 0.04% |

### 1,000,000 records × 768 dimensions

Command: `make bench N=1000000 D=768 CENTRES=1024`

| Index configuration | Build | File size | `check` | Search mode | p50 | p99 | Recall found | `f32` scored |
|---|---:|---:|---:|---|---:|---:|---|---:|
| plain | 3.6 s | 3.13 GB | 0.76 s | exact | 70.30 ms | 72.69 ms | all | 100.0% |
| plain | 3.6 s | 3.13 GB | 0.76 s | exact (`language=l3`) | 15.05 ms | 15.88 ms | all | 100.0% |
| int8 | 10.2 s | 3.90 GB | 2.90 s | exact | 30.36 ms | 32.63 ms | all | 0.10% |
| int8 | 10.2 s | 3.90 GB | 2.90 s | exact (1 thread) | 237.07 ms | 251.18 ms | all | 0.10% |
| int8 + groups | 45.8 s | 3.90 GB | 3.44 s | exact | **29.82 ms** | 33.20 ms | all | 0.27% |
| int8 + groups | 45.8 s | 3.90 GB | 3.44 s | `recall 0.95` | **1.72 ms** | 4.94 ms | 1.000 near / 0.910 anywhere | 9.65% |
| int8 + groups | 45.8 s | 3.90 GB | 3.44 s | exact (`path^=dir5/`) | 9.72 ms | 11.18 ms | all | 0.63% |
| int8 + groups (16 segs) | 126.7 s | 3.93 GB | 3.42 s | exact | 33.43 ms | 37.59 ms | all | 0.18% |

### 100,000 records × 768 dimensions

Command: `make bench N=100000 D=768`

| Index configuration | Build | File size | `check` | Search mode | p50 | p99 | Recall found | `f32` scored |
|---|---:|---:|---:|---|---:|---:|---|---:|
| plain | 0.4 s | 312.8 MB | 0.08 s | exact | 7.75 ms | 8.12 ms | all | 100.0% |
| int8 | 1.0 s | 389.6 MB | 0.30 s | exact | 4.27 ms | 4.58 ms | all | 0.47% |
| int8 + groups | 2.9 s | 390.5 MB | 0.34 s | exact | **3.39 ms** | 4.91 ms | all | 1.24% |
| int8 + groups | 2.9 s | 390.5 MB | 0.34 s | `recall 0.95` | **0.49 ms** | 1.29 ms | 1.000 near / 0.934 anywhere | 28.20% |
| int8 + groups | 2.9 s | 390.5 MB | 0.34 s | exact (`path^=dir5/`) | 1.23 ms | 1.99 ms | all | 2.95% |

### 10,000 records × 768 dimensions

Command: `make bench N=10000 D=768 CENTRES=64`

| Index configuration | Build | File size | `check` | Search mode | p50 | p99 | Recall found | `f32` scored |
|---|---:|---:|---:|---|---:|---:|---|---:|
| plain | 0.0 s | 31.3 MB | 0.01 s | exact | 1.21 ms | 1.39 ms | all | 100.0% |
| int8 | 0.1 s | 38.9 MB | 0.03 s | exact | 1.45 ms | 2.33 ms | all | 2.05% |
| int8 + groups | 0.3 s | 39.2 MB | 0.03 s | exact | **0.52 ms** | 1.05 ms | all | 5.08% |
| int8 + groups | 0.3 s | 39.2 MB | 0.03 s | `recall 0.95` | **0.18 ms** | 0.43 ms | 1.000 near / 0.972 anywhere | 37.24% |

## Practical tuning recommendations

- **Under 50,000 chunks** (most code repositories and personal docs): Keep exact search (default) with `--groups on`. Latency is already ~0.5–3 ms without sacrificing a single result.
- **50,000 to 1,000,000+ vectors**: Enable both `--int8` and `-g`. Use exact search when 100% recall matters (~30 ms at 1M), or pass `-r 0.95` when you want ~2 ms interactive response times.
- **Metadata filtering**: Combine semantic queries with `-f` filters (`language=rust`, `path^=src/`). Filters execute before vector scoring and cut scan latency linearly with selectivity.
- **Compact periodically** (automatic for `aildb index`): Single-segment grouped indexes avoid cross-segment probe overhead. Run `aildb compact FILE` on heavily appended custom indexes.
