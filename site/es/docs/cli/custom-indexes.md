---
title: "Crear un índice vectorial propio desde JSONL, con filtros"
description: "Crea un índice vectorial de un solo archivo desde tus registros JSON Lines y vectores con aildb build, elige coseno, L2 o dot y filtra por metadatos."
---

# Índices Vectoriales Personalizados y Filtros

Más allá de la indexación de carpetas, `aildb` funciona como una base de datos vectorial de propósito general en un único archivo para cualquier dataset — embeddings externos, características multimodales, catálogos de productos o pipelines de documentos.

## Compilar un índice (`aildb build`)

Proporciona un archivo JSON Lines con un registro por línea:

```bash
printf '%s\n' \
  '{"name":"east","vector":[1,0],"fields":{"kind":"wind","n":1},"data":"the east wind"}' \
  '{"name":"north","vector":[0,1],"fields":{"kind":"wind","n":2}}' \
  '{"name":"north-east","vector":[1,1],"fields":{"kind":"point","n":3}}' > records.jsonl

aildb build index.aildb -r records.jsonl
```

Salida:

```json
{"records":3,"dimension":2,"measure":"cosine","bytes":456}
```

### Esquema JSON de los registros

| Campo | Obligatorio | Descripción |
|---|---|---|
| `name` | Sí | Cadena UTF-8 (1 a 65,535 bytes). No necesita ser único. |
| `vector` | Condicional | Array de números finitos. Presente en todos los registros, u omitido en todos usando `-v VECTORES`. |
| `fields` | No | Objeto JSON plano con metadatos filtrables: cadenas (`Text`), enteros de 64 bits con signo (`Integer`) o reales (`Real`). |
| `data` | No | Carga UTF-8 devuelta cuando se busca con `--data`. |

### Vectores externos binary32 (`-v`)

Para grandes conjuntos de datos, evita el coste de parsear JSON guardando los vectores en un archivo binario `f32` little-endian contiguo (`4 * dimensión * registros` bytes) y pásalo con `-v` y `-d`:

```bash
aildb build index.aildb \
  -r metadata.jsonl \
  -v vectors.f32 \
  -d 768 \
  -m cosine \
  --int8 \
  -g
```

El uso de memoria durante `build` es constante sin importar el tamaño del dataset: los registros pasan por archivos temporales contiguos (`*.tmp.*`) eliminados automáticamente al terminar.

## Métricas de distancia (`-m`)

| Métrica | Ordenación | Normalización |
|---|---|---|
| `cosine` *(por defecto)* | Mayor puntuación es más cercano | Vectores normalizados a norma 1; vectores nulos son rechazados. |
| `l2` | Menor puntuación es más cercano | Almacenado sin cambios; distancia euclidiana. |
| `dot` | Mayor puntuación es más cercano | Producto interno; almacenado sin cambios. |

## Optimización de índices grandes (`--int8` y `-g`)

- **`--int8`**: Almacena además una cuantización escalar de 8 bits (~25% extra de espacio). Las búsquedas exactas escanean primero los enteros compactos y solo leen vectores `f32` completos para candidatos capaces de entrar en el top-`k`. El resultado es **100% idéntico** a la búsqueda exacta completa.
- **`-g [N]` (`--groups`)**: Particiona vectores en `N` grupos (por defecto `sqrt(registros)`). Las búsquedas exactas descartan grupos matemáticamente inalcanzables; las aproximadas con `--probes N` o `--recall FRACCION` leen solo los grupos más cercanos.

## Buscar por vector

Consulta con números separados por comas (`-x`) o con un archivo binario `f32` (`-q`, o `-q -` desde stdin):

```bash
# Consulta inline con filtro de metadatos y datos
aildb search index.aildb -x 2,1 -f 'kind=wind' -k 2 --data

# Consulta binary32 por stdin con objetivo de recall 0.95
aildb search index.aildb -q - -r 0.95 -k 10
```

## Filtros de metadatos (`-f`)

Pasa `-f FILTRO` una o más veces (combinados con AND lógico). Los registros sin el campo indicado no pasan.

| Sintaxis | Coincide cuando el campo es... |
|---|---|
| `CLAVE=VALOR` | Texto igual byte a byte, o igualdad numérica (`start=10` coincide con `10`, `10.0` y `"10"`) |
| `CLAVE^=PREFIJO` | Texto que comienza con `PREFIJO` (ej. `path^=src/store/`) |
| `CLAVE<N`, `CLAVE<=N` | Entero o real menor / menor o igual que `N` |
| `CLAVE>N`, `CLAVE>=N` | Entero o real mayor / mayor o igual que `N` |

Combina dos filtros para rangos numéricos:

```bash
aildb search project/.aildb -x ... -f 'language=rust' -f 'start>=10' -f 'start<=80'
```

Enteros de 64 bits y reales se comparan numéricamente sin pérdida de precisión en los enteros.

## Verificación de integridad y compactación

```bash
# Valida cabeceras, segmentos, offsets y todas las sumas CRC-32
aildb check index.aildb

# Reescribe en un solo segmento limpio recuperando espacio eliminado y tail
aildb compact index.aildb
```

`aildb compact` verifica primero el archivo, toma `.aildb.lock`, escribe el nuevo archivo de forma atómica y lo sustituye sin bloquear lectores activos.
