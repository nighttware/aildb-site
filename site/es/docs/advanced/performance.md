---
title: "Rendimiento de aildb: benchmarks de búsqueda hasta 1M de vectores"
description: "Latencia medida de la búsqueda de aildb con 10.000, 100.000 y un millón de vectores de 768 dimensiones, exacta y por recall, con poda int8 y grupos IVF."
---

# Rendimiento y Benchmarks

aildb consigue búsquedas en milisegundos directamente desde disco sin servidor combinando **E/S mapeada en memoria sin copias (`mmap`)**, **poda exacta con enteros de 8 bits (`--int8`)**, **agrupación IVF (`-g`)** y **puntuación multinúcleo** mediante Rayon.

## Cómo funcionan las opciones de optimización

| Opción | Coste en disco | Precisión | Recomendado para |
|---|---|---|---|
| **Plain** (por defecto) | `4 × D` bytes/vector | 100% exacto | Índices pequeños (<10k registros) o compilaciones instantáneas |
| **`--int8`** | `+1 × D` bytes/vector (+25%) | **100% exacto** | Índices medianos y grandes (10k–1M+): escanea `int8` compacto y lee `f32` solo para ~0.1–0.5% de registros |
| **`--int8 -g` (exacto)** | `+~25%` + centroides | **100% exacto** | Índices grandes donde los clusters lejanos se descartan matemáticamente |
| **`--int8 -g` + `-r 0.95`** | Igual que arriba | Aproximado ajustable | Latencia inferior a 2 ms en 1M vectores con sondeo calibrado y respaldo adaptativo |

## Benchmarks medidos (`make bench`)

Todas las cifras siguientes se midieron con `make bench` (`benches/search.rs`) el **2026-12-06**, revisión `f68a310`, `rustc 1.99.0`, en un **12th Gen Intel Core i7-12700H** (20 hilos, 61 GB RAM, Linux), métrica `cosine`, `D = 768` dimensiones, `k = 10`, 200 consultas warm (mitad cerca de los centros y mitad aleatorias uniformes).

### 1,000,000 registros × 768 dimensiones

Comando: `make bench N=1000000 D=768 CENTRES=1024`

| Configuración del índice | Build | Tamaño | `check` | Modo de búsqueda | p50 | p99 | Recall encontrado | `f32` leídos |
|---|---:|---:|---:|---|---:|---:|---|---:|
| plain | 4.1 s | 3.13 GB | 0.79 s | exacto | 70.93 ms | 75.54 ms | todos | 100.0% |
| plain | 4.1 s | 3.13 GB | 0.79 s | exacto (`language=l3`) | 15.06 ms | 16.54 ms | todos | 100.0% |
| int8 | 7.8 s | 3.90 GB | 2.82 s | exacto | 30.43 ms | 33.16 ms | todos | 0.10% |
| int8 | 7.8 s | 3.90 GB | 2.82 s | exacto (1 hilo) | 225.90 ms | 244.08 ms | todos | 0.10% |
| int8 + groups | 47.5 s | 3.90 GB | 3.31 s | exacto | **29.81 ms** | 33.70 ms | todos | 0.31% |
| int8 + groups | 47.5 s | 3.90 GB | 3.31 s | `recall 0.95` | **1.16 ms** | 2.11 ms | 0.970 cerca / 0.548 general | 60.23% |
| int8 + groups | 47.5 s | 3.90 GB | 3.31 s | exacto (`path^=dir5/`) | 9.76 ms | 11.56 ms | todos | 0.75% |
| int8 + groups (16 segs) | 25.8 s | 3.91 GB | 3.34 s | exacto | 32.27 ms | 35.12 ms | todos | 0.12% |

### 100,000 registros × 768 dimensiones

Comando: `make bench N=100000 D=768`

| Configuración del índice | Build | Tamaño | `check` | Modo de búsqueda | p50 | p99 | Recall encontrado | `f32` leídos |
|---|---:|---:|---:|---|---:|---:|---|---:|
| plain | 0.4 s | 312.8 MB | 0.09 s | exacto | 7.75 ms | 9.45 ms | todos | 100.0% |
| int8 | 0.8 s | 389.6 MB | 0.30 s | exacto | 4.27 ms | 4.63 ms | todos | 0.47% |
| int8 + groups | 3.1 s | 390.5 MB | 0.34 s | exacto | **3.45 ms** | 4.45 ms | todos | 1.26% |
| int8 + groups | 3.1 s | 390.5 MB | 0.34 s | `recall 0.95` | **0.34 ms** | 0.66 ms | 0.950 cerca / 0.624 general | 75.76% |
| int8 + groups | 3.1 s | 390.5 MB | 0.34 s | exacto (`path^=dir5/`) | 1.20 ms | 1.81 ms | todos | 3.05% |

### 10,000 registros × 768 dimensiones

Comando: `make bench N=10000 D=768 CENTRES=64`

| Configuración del índice | Build | Tamaño | `check` | Modo de búsqueda | p50 | p99 | Recall encontrado | `f32` leídos |
|---|---:|---:|---:|---|---:|---:|---|---:|
| plain | 0.0 s | 31.3 MB | 0.01 s | exacto | 1.27 ms | 1.51 ms | todos | 100.0% |
| int8 | 0.1 s | 38.9 MB | 0.03 s | exacto | 1.30 ms | 2.15 ms | todos | 2.05% |
| int8 + groups | 0.3 s | 39.2 MB | 0.03 s | exacto | **0.54 ms** | 0.93 ms | todos | 5.34% |
| int8 + groups | 0.3 s | 39.2 MB | 0.03 s | `recall 0.95` | **0.14 ms** | 0.29 ms | 0.978 cerca / 0.743 general | 58.74% |

## Recomendaciones prácticas de ajuste

- **Menos de 50,000 fragmentos** (la mayoría de repositorios y documentos personales): Mantén búsqueda exacta (por defecto) con `--groups on`. La latencia ya ronda ~0.5–3 ms sin perder ni un solo resultado.
- **Entre 50,000 y 1,000,000+ vectores**: Activa `--int8` y `-g`. Usa búsqueda exacta cuando importe el 100% de precisión (~30 ms en 1M), o pasa `-r 0.95` para respuestas interactivas de ~1 ms.
- **Filtros de metadatos**: Combina búsquedas semánticas con `-f` (`language=rust`, `path^=src/`). Los filtros se aplican antes del cálculo vectorial y reducen la latencia proporcionalmente a su selectividad.
- **Compactación periódica** (automática en `aildb index`): Un único segmento agrupado evita sobrecarga entre múltiples segmentos. Ejecuta `aildb compact ARCHIVO` en índices personalizados con muchos appends.
