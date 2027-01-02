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
| **`--int8 -g` + `-r 0.95`** | Igual que arriba | Aproximado ajustable | Unos 2 ms en 1M vectores con sondeo calibrado y respaldo adaptativo |

## Benchmarks medidos (`make bench`)

Todas las cifras siguientes se midieron con `make bench` (`benches/search.rs`), revisión `b68dc99`, `rustc 1.101.0`, en un **12th Gen Intel Core i7-12700H** (20 hilos, 61 GB RAM, Linux), métrica `cosine`, `D = 768` dimensiones, `k = 10`, 200 consultas warm (mitad cerca de los centros y mitad aleatorias uniformes).

### 10,000,000 registros × 768 dimensiones

Comando: `TMPDIR=build/tmp make bench N=10000000 D=768 CENTRES=4096`

| Configuración del índice | Build | Tamaño | `check` | Modo de búsqueda | p50 | p99 | Recall encontrado | `f32` leídos |
|---|---:|---:|---:|---|---:|---:|---|---:|
| plain | 201.7 s | 31.32 GB | 28.64 s | exacto | 702.27 ms | 707.58 ms | todos | 100.0% |
| plain | 201.7 s | 31.32 GB | 28.64 s | exacto (`language=l3`) | 129.23 ms | 137.29 ms | todos | 100.0% |
| int8 | 182.0 s | 39.00 GB | 53.95 s | exacto | 184.27 ms | 190.13 ms | todos | 0.02% |
| int8 | 182.0 s | 39.00 GB | 53.95 s | exacto (1 hilo) | 723.65 ms | 827.00 ms | todos | 0.02% |
| int8 + groups | 562.7 s | 39.01 GB | 49.96 s | exacto | **179.09 ms** | 185.22 ms | todos | 0.06% |
| int8 + groups | 562.7 s | 39.01 GB | 49.96 s | `recall 0.95` | **2.70 ms** | 37.67 ms | 1.000 cerca / 0.953 general | 0.68% |
| int8 + groups | 562.7 s | 39.01 GB | 49.96 s | exacto (`path^=dir5/`) | 87.75 ms | 95.88 ms | todos | 0.13% |
| int8 + groups (16 segs) | 658.2 s | 39.11 GB | 58.87 s | exacto | 190.42 ms | 209.71 ms | todos | 0.04% |

### 1,000,000 registros × 768 dimensiones

Comando: `make bench N=1000000 D=768 CENTRES=1024`

| Configuración del índice | Build | Tamaño | `check` | Modo de búsqueda | p50 | p99 | Recall encontrado | `f32` leídos |
|---|---:|---:|---:|---|---:|---:|---|---:|
| plain | 3.8 s | 3.13 GB | 0.90 s | exacto | 84.96 ms | 87.87 ms | todos | 100.0% |
| plain | 3.8 s | 3.13 GB | 0.90 s | exacto (`language=l3`) | 15.48 ms | 16.45 ms | todos | 100.0% |
| int8 | 10.2 s | 3.90 GB | 2.96 s | exacto | 22.25 ms | 23.63 ms | todos | 0.10% |
| int8 | 10.2 s | 3.90 GB | 2.96 s | exacto (1 hilo) | 91.35 ms | 104.41 ms | todos | 0.10% |
| int8 + groups | 23.1 s | 3.90 GB | 3.62 s | exacto | **22.65 ms** | 24.59 ms | todos | 0.27% |
| int8 + groups | 23.1 s | 3.90 GB | 3.62 s | `recall 0.95` | **0.98 ms** | 4.40 ms | 1.000 cerca / 0.998 general | 2.42% |
| int8 + groups | 23.1 s | 3.90 GB | 3.62 s | exacto (`path^=dir5/`) | 9.12 ms | 10.69 ms | todos | 0.63% |
| int8 + groups (16 segs) | 49.7 s | 3.93 GB | 3.70 s | exacto | 25.67 ms | 28.56 ms | todos | 0.18% |

### 100,000 registros × 768 dimensiones

Comando: `make bench N=100000 D=768`

| Configuración del índice | Build | Tamaño | `check` | Modo de búsqueda | p50 | p99 | Recall encontrado | `f32` leídos |
|---|---:|---:|---:|---|---:|---:|---|---:|
| plain | 0.4 s | 312.8 MB | 0.08 s | exacto | 7.68 ms | 8.40 ms | todos | 100.0% |
| int8 | 1.0 s | 389.6 MB | 0.29 s | exacto | 2.23 ms | 2.65 ms | todos | 0.47% |
| int8 + groups | 1.6 s | 390.5 MB | 0.34 s | exacto | **1.96 ms** | 3.02 ms | todos | 1.24% |
| int8 + groups | 1.6 s | 390.5 MB | 0.34 s | `recall 0.95` | **0.31 ms** | 0.71 ms | 1.000 cerca / 1.000 general | 9.98% |
| int8 + groups | 1.6 s | 390.5 MB | 0.34 s | exacto (`path^=dir5/`) | 1.02 ms | 1.56 ms | todos | 2.95% |

### 10,000 registros × 768 dimensiones

Comando: `make bench N=10000 D=768 CENTRES=64`

| Configuración del índice | Build | Tamaño | `check` | Modo de búsqueda | p50 | p99 | Recall encontrado | `f32` leídos |
|---|---:|---:|---:|---|---:|---:|---|---:|
| plain | 0.0 s | 31.3 MB | 0.01 s | exacto | 0.53 ms | 0.95 ms | todos | 100.0% |
| int8 | 0.1 s | 38.9 MB | 0.03 s | exacto | 0.46 ms | 0.93 ms | todos | 2.05% |
| int8 + groups | 0.2 s | 39.2 MB | 0.03 s | exacto | **0.22 ms** | 0.35 ms | todos | 5.08% |
| int8 + groups | 0.2 s | 39.2 MB | 0.03 s | `recall 0.95` | **0.13 ms** | 0.24 ms | 1.000 cerca / 0.999 general | 19.79% |

## Búsqueda con 1M y 10M (`make bench-recall`)

int8 + grupos, un segmento, `D = 768`, `cosine`, `rustc 1.101.0`, en la misma máquina. Revisión `b68dc99`.

| Registros | Búsqueda | Consultas | p50 | p99 | Recall encontrado |
|---:|---|---|---:|---:|---|
| 10,000,000 | `recall 0.95` | lejanas a todos los registros | 11.76 ms | 52.65 ms | 0.953 |
| 10,000,000 | `recall 0.95` | cerca de un centro | 2.21 ms | 2.84 ms | 1.000 |
| 10,000,000 | `recall 0.99` | lejanas a todos los registros | 41.44 ms | 90.73 ms | 1.000 |
| 1,000,000 | `recall 0.95` | lejanas a todos los registros | 2.01 ms | 3.81 ms | 0.998 |
| 1,000,000 | `recall 0.95` | cerca de un centro | 0.59 ms | 0.87 ms | 1.000 |
| 1,000,000 | `recall 0.99` | lejanas a todos los registros | 3.34 ms | 6.14 ms | 1.000 |

## Archivos guardados (`make originals`)

Bytes de los archivos que guarda un índice, en la revisión `b68dc99`. Comando: `make originals DIR=DIRECTORIO`

| Archivos | Número | Bytes | Comprimidos | Tras `compact` |
|---|---:|---:|---:|---:|
| Textos en portugués | 24 | 18,108 | 11,316 | 11,316 |
| Fuentes y páginas de aildb | 249 | 3,009,504 | 1,004,753 | 1,004,753 |
| `/usr/share/doc` | 6,000 | 95,705,127 | 22,902,479 | 16,033,262 |
| Archivos PDF | 12 | 1,029,737 | 574,161 | 574,161 |
| Fotografías JPEG | 9 | 21,856,137 | 21,856,137 | 21,856,137 |
| Sonidos cortos | 157 | 9,424,495 | 8,126,115 | 7,884,835 |
| Una grabación, WAV y MP3 | 2 | 31,608,053 | 18,876,233 | 18,876,233 |
| Imágenes y videos de las pruebas | 40 | 299,769 | 152,260 | 150,654 |

## Recomendaciones prácticas de ajuste

- **Menos de 50,000 fragmentos** (la mayoría de repositorios y documentos personales): Mantén búsqueda exacta (por defecto) con `--groups on`. La latencia ya ronda ~0.2–2 ms sin perder ni un solo resultado.
- **Entre 50,000 y 1,000,000+ vectores**: Activa `--int8` y `-g`. Usa búsqueda exacta cuando importe el 100% de precisión (~23 ms en 1M), o pasa `-r 0.95` para respuestas interactivas de ~2 ms.
- **Filtros de metadatos**: Combina búsquedas semánticas con `-f` (`language=rust`, `path^=src/`). Los filtros se aplican antes del cálculo vectorial y reducen la latencia proporcionalmente a su selectividad.
- **Compactación periódica** (automática en `aildb index`): Un único segmento agrupado evita sobrecarga entre múltiples segmentos. Ejecuta `aildb compact ARCHIVO` en índices personalizados con muchos appends.
