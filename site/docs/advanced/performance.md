---
title: "aildb performance: vector search benchmarks to 1M vectors"
description: "Measured aildb search latency at 10,000, 100,000 and one million 768-dimensional vectors, exact and recall-tuned, with int8 pruning and IVF groups."
---

# Performance & Benchmarks

aildb achieves millisecond-scale search on disk without a server by combining **zero-copy memory-mapped I/O**, **exact 8-bit integer pruning (`--int8`)**, **IVF cluster grouping (`-g`)**, and **multi-core scoring** via Rayon.

## How optimization options work

| Option | Storage cost | Accuracy | Best for |
|---|---|---|---|
| **Plain** (default) | `4 × D` bytes/vector | 100% exact | Small indexes (<10k records) or ultra-fast builds |
| **`--int8`** | `+1 × D` bytes/vector (+25%) | **100% exact** | Medium to large indexes (10k–1M+): scans compact `int8` vectors first and reads full `f32` vectors for only ~0.1–0.5% of records |
| **`--int8 -g` (exact)** | `+~25%` + centroids | **100% exact** | Large indexes where mathematically distant clusters can be pruned |
| **`--int8 -g` + `-r 0.95`** | Same as above | Tunable approximate | Sub-2 ms latency at 1M vectors using calibrated cluster probing with adaptive fallback |

## Measured search benchmarks (`make bench`)

All figures below were measured directly by `make bench` (`benches/search.rs`) on **2026-12-06** at revision `f68a310` with `rustc 1.99.0` on a **12th Gen Intel Core i7-12700H** (20 threads, 61 GB RAM, Linux), measure `cosine`, `D = 768` dimensions, `k = 10`, 200 warm queries (half near data centers, half uniform random).

### 1,000,000 records × 768 dimensions

Command: `make bench N=1000000 D=768 CENTRES=1024`

| Index configuration | Build | File size | `check` | Search mode | p50 | p99 | Recall found | `f32` scored |
|---|---:|---:|---:|---|---:|---:|---|---:|
| plain | 4.1 s | 3.13 GB | 0.79 s | exact | 70.93 ms | 75.54 ms | all | 100.0% |
| plain | 4.1 s | 3.13 GB | 0.79 s | exact (`language=l3`) | 15.06 ms | 16.54 ms | all | 100.0% |
| int8 | 7.8 s | 3.90 GB | 2.82 s | exact | 30.43 ms | 33.16 ms | all | 0.10% |
| int8 | 7.8 s | 3.90 GB | 2.82 s | exact (1 thread) | 225.90 ms | 244.08 ms | all | 0.10% |
| int8 + groups | 47.5 s | 3.90 GB | 3.31 s | exact | **29.81 ms** | 33.70 ms | all | 0.31% |
| int8 + groups | 47.5 s | 3.90 GB | 3.31 s | `recall 0.95` | **1.16 ms** | 2.11 ms | 0.970 near / 0.548 anywhere | 60.23% |
| int8 + groups | 47.5 s | 3.90 GB | 3.31 s | exact (`path^=dir5/`) | 9.76 ms | 11.56 ms | all | 0.75% |
| int8 + groups (16 segs) | 25.8 s | 3.91 GB | 3.34 s | exact | 32.27 ms | 35.12 ms | all | 0.12% |

### 100,000 records × 768 dimensions

Command: `make bench N=100000 D=768`

| Index configuration | Build | File size | `check` | Search mode | p50 | p99 | Recall found | `f32` scored |
|---|---:|---:|---:|---|---:|---:|---|---:|
| plain | 0.4 s | 312.8 MB | 0.09 s | exact | 7.75 ms | 9.45 ms | all | 100.0% |
| int8 | 0.8 s | 389.6 MB | 0.30 s | exact | 4.27 ms | 4.63 ms | all | 0.47% |
| int8 + groups | 3.1 s | 390.5 MB | 0.34 s | exact | **3.45 ms** | 4.45 ms | all | 1.26% |
| int8 + groups | 3.1 s | 390.5 MB | 0.34 s | `recall 0.95` | **0.34 ms** | 0.66 ms | 0.950 near / 0.624 anywhere | 75.76% |
| int8 + groups | 3.1 s | 390.5 MB | 0.34 s | exact (`path^=dir5/`) | 1.20 ms | 1.81 ms | all | 3.05% |

### 10,000 records × 768 dimensions

Command: `make bench N=10000 D=768 CENTRES=64`

| Index configuration | Build | File size | `check` | Search mode | p50 | p99 | Recall found | `f32` scored |
|---|---:|---:|---:|---|---:|---:|---|---:|
| plain | 0.0 s | 31.3 MB | 0.01 s | exact | 1.27 ms | 1.51 ms | all | 100.0% |
| int8 | 0.1 s | 38.9 MB | 0.03 s | exact | 1.30 ms | 2.15 ms | all | 2.05% |
| int8 + groups | 0.3 s | 39.2 MB | 0.03 s | exact | **0.54 ms** | 0.93 ms | all | 5.34% |
| int8 + groups | 0.3 s | 39.2 MB | 0.03 s | `recall 0.95` | **0.14 ms** | 0.29 ms | 0.978 near / 0.743 anywhere | 58.74% |

## Practical tuning recommendations

- **Under 50,000 chunks** (most code repositories and personal docs): Keep exact search (default) with `--groups on`. Latency is already ~0.5–3 ms without sacrificing a single result.
- **50,000 to 1,000,000+ vectors**: Enable both `--int8` and `-g`. Use exact search when 100% recall matters (~30 ms at 1M), or pass `-r 0.95` when you want ~1 ms interactive response times.
- **Metadata filtering**: Combine semantic queries with `-f` filters (`language=rust`, `path^=src/`). Filters execute before vector scoring and cut scan latency linearly with selectivity.
- **Compact periodically** (automatic for `aildb index`): Single-segment grouped indexes avoid cross-segment probe overhead. Run `aildb compact FILE` on heavily appended custom indexes.
