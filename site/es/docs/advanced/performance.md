---
title: "Rendimiento de aildb: benchmarks de búsqueda a 10M de vectores"
description: "Latencia medida de la búsqueda de aildb con 10.000 a 10 millones de vectores de 768 dimensiones, exacta y por recall, con poda int8 y grupos IVF."
---

# Rendimiento y Benchmarks

Una búsqueda mapea el índice desde el disco y puntúa los vectores en todos los núcleos. Dos opciones hacen que lea menos: enteros de 8 bits (`--int8`) y grupos (`-g`).

## Cómo funcionan las opciones de optimización

| Opción | Coste en disco | Precisión | Recomendado para |
|---|---|---|---|
| **Plain** (por defecto) | `4 × D` bytes/vector | 100% exacto | Índices pequeños (<10k registros) o compilaciones instantáneas |
| **`--int8`** | `+1 × D` bytes/vector (+25%) | **100% exacto** | Índices medianos y grandes (10k–1M+): escanea `int8` compacto y lee `f32` solo para ~0.1–0.5% de registros |
| **`--int8 -g` (exacto)** | `+~25%` + centroides | **100% exacto** | Índices grandes donde los clusters lejanos se descartan matemáticamente |
| **`--int8 -g` + `-r 0.95`** | Igual que arriba | Aproximado ajustable | Latencia inferior a 2 ms en 1M vectores con sondeo calibrado y respaldo adaptativo |

## Benchmarks medidos (`make bench`)

Todas las cifras siguientes se midieron con `make bench` (`benches/search.rs`), revisión `a272ac3`, `rustc 1.99.0`, en un **12th Gen Intel Core i7-12700H** (20 hilos, 61 GB RAM, Linux), métrica `cosine`, `D = 768` dimensiones, `k = 10`, 200 consultas warm (mitad cerca de los centros y mitad aleatorias uniformes).

### 10,000,000 registros × 768 dimensiones

Comando: `TMPDIR=build/tmp make bench N=10000000 D=768 CENTRES=4096`

| Configuración del índice | Build | Tamaño | `check` | Modo de búsqueda | p50 | p99 | Recall encontrado | `f32` leídos |
|---|---:|---:|---:|---|---:|---:|---|---:|
| plain | 204.8 s | 31.32 GB | 33.77 s | exacto | 698.17 ms | 883.10 ms | todos | 100.0% |
| plain | 204.8 s | 31.32 GB | 33.77 s | exacto (`language=l3`) | 146.76 ms | 154.94 ms | todos | 100.0% |
| int8 | 201.9 s | 39.00 GB | 62.15 s | exacto | 295.66 ms | 302.62 ms | todos | 0.02% |
| int8 | 201.9 s | 39.00 GB | 62.15 s | exacto (1 hilo) | 2315.18 ms | 2432.94 ms | todos | 0.02% |
| int8 + groups | 1229.6 s | 39.01 GB | 54.22 s | exacto | **286.68 ms** | 306.86 ms | todos | 0.06% |
| int8 + groups | 1229.6 s | 39.01 GB | 54.22 s | `recall 0.95` | **4.87 ms** | 17.73 ms | 1.000 cerca / 0.794 general | 3.65% |
| int8 + groups | 1229.6 s | 39.01 GB | 54.22 s | exacto (`path^=dir5/`) | 96.36 ms | 108.09 ms | todos | 0.13% |
| int8 + groups (16 segs) | 1653.6 s | 39.11 GB | 55.80 s | exacto | 302.61 ms | 331.44 ms | todos | 0.04% |

### 1,000,000 registros × 768 dimensiones

Comando: `make bench N=1000000 D=768 CENTRES=1024`

| Configuración del índice | Build | Tamaño | `check` | Modo de búsqueda | p50 | p99 | Recall encontrado | `f32` leídos |
|---|---:|---:|---:|---|---:|---:|---|---:|
| plain | 3.6 s | 3.13 GB | 0.76 s | exacto | 70.30 ms | 72.69 ms | todos | 100.0% |
| plain | 3.6 s | 3.13 GB | 0.76 s | exacto (`language=l3`) | 15.05 ms | 15.88 ms | todos | 100.0% |
| int8 | 10.2 s | 3.90 GB | 2.90 s | exacto | 30.36 ms | 32.63 ms | todos | 0.10% |
| int8 | 10.2 s | 3.90 GB | 2.90 s | exacto (1 hilo) | 237.07 ms | 251.18 ms | todos | 0.10% |
| int8 + groups | 45.8 s | 3.90 GB | 3.44 s | exacto | **29.82 ms** | 33.20 ms | todos | 0.27% |
| int8 + groups | 45.8 s | 3.90 GB | 3.44 s | `recall 0.95` | **1.72 ms** | 4.94 ms | 1.000 cerca / 0.910 general | 9.65% |
| int8 + groups | 45.8 s | 3.90 GB | 3.44 s | exacto (`path^=dir5/`) | 9.72 ms | 11.18 ms | todos | 0.63% |
| int8 + groups (16 segs) | 126.7 s | 3.93 GB | 3.42 s | exacto | 33.43 ms | 37.59 ms | todos | 0.18% |

### 100,000 registros × 768 dimensiones

Comando: `make bench N=100000 D=768`

| Configuración del índice | Build | Tamaño | `check` | Modo de búsqueda | p50 | p99 | Recall encontrado | `f32` leídos |
|---|---:|---:|---:|---|---:|---:|---|---:|
| plain | 0.4 s | 312.8 MB | 0.08 s | exacto | 7.75 ms | 8.12 ms | todos | 100.0% |
| int8 | 1.0 s | 389.6 MB | 0.30 s | exacto | 4.27 ms | 4.58 ms | todos | 0.47% |
| int8 + groups | 2.9 s | 390.5 MB | 0.34 s | exacto | **3.39 ms** | 4.91 ms | todos | 1.24% |
| int8 + groups | 2.9 s | 390.5 MB | 0.34 s | `recall 0.95` | **0.49 ms** | 1.29 ms | 1.000 cerca / 0.934 general | 28.20% |
| int8 + groups | 2.9 s | 390.5 MB | 0.34 s | exacto (`path^=dir5/`) | 1.23 ms | 1.99 ms | todos | 2.95% |

### 10,000 registros × 768 dimensiones

Comando: `make bench N=10000 D=768 CENTRES=64`

| Configuración del índice | Build | Tamaño | `check` | Modo de búsqueda | p50 | p99 | Recall encontrado | `f32` leídos |
|---|---:|---:|---:|---|---:|---:|---|---:|
| plain | 0.0 s | 31.3 MB | 0.01 s | exacto | 1.21 ms | 1.39 ms | todos | 100.0% |
| int8 | 0.1 s | 38.9 MB | 0.03 s | exacto | 1.45 ms | 2.33 ms | todos | 2.05% |
| int8 + groups | 0.3 s | 39.2 MB | 0.03 s | exacto | **0.52 ms** | 1.05 ms | todos | 5.08% |
| int8 + groups | 0.3 s | 39.2 MB | 0.03 s | `recall 0.95` | **0.18 ms** | 0.43 ms | 1.000 cerca / 0.972 general | 37.24% |

## Recomendaciones prácticas de ajuste

- **Menos de 50,000 fragmentos** (la mayoría de repositorios y documentos personales): Mantén búsqueda exacta (por defecto) con `--groups on`. La latencia ya ronda ~0.5–3 ms sin perder ni un solo resultado.
- **Entre 50,000 y 1,000,000+ vectores**: Activa `--int8` y `-g`. Usa búsqueda exacta cuando importe el 100% de precisión (~30 ms en 1M), o pasa `-r 0.95` para respuestas interactivas de ~2 ms.
- **Filtros de metadatos**: Combina búsquedas semánticas con `-f` (`language=rust`, `path^=src/`). Los filtros se aplican antes del cálculo vectorial y reducen la latencia proporcionalmente a su selectividad.
- **Compactación periódica** (automática en `aildb index`): Un único segmento agrupado evita sobrecarga entre múltiples segmentos. Ejecuta `aildb compact ARCHIVO` en índices personalizados con muchos appends.
