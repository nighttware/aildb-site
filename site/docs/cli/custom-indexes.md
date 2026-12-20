---
title: "Build a custom vector index from JSONL and filter it"
description: "Build a single-file vector index from your own JSON Lines records and vectors with aildb build, choose cosine, L2 or dot, and search it with metadata filters."
---

# Custom Vector Indexes & Filters

Beyond directory indexing, `aildb` works as a general-purpose single-file vector database for any structured dataset — embeddings generated externally, multimodal features, product catalogs, or document pipelines.

## Building an index (`aildb build`)

Provide a JSON Lines file where each line describes one record:

```bash
printf '%s\n' \
  '{"name":"east","vector":[1,0],"fields":{"kind":"wind","n":1},"data":"the east wind"}' \
  '{"name":"north","vector":[0,1],"fields":{"kind":"wind","n":2}}' \
  '{"name":"north-east","vector":[1,1],"fields":{"kind":"point","n":3}}' > records.jsonl

aildb build index.aildb -r records.jsonl
```

Output:

```json
{"records":3,"dimension":2,"measure":"cosine","bytes":456}
```

### Record JSON schema

| Member | Required | Description |
|---|---|---|
| `name` | Yes | UTF-8 string (1 to 65,535 bytes). Names need not be unique. |
| `vector` | Conditional | Array of finite numbers. Include on every record, or omit on all records and supply `-v VECTORS`. |
| `fields` | No | Flat JSON object of filterable metadata: strings (`Text`), 64-bit signed integers (`Integer`), or floats (`Real`). |
| `data` | No | Arbitrary UTF-8 payload returned when searching with `--data`. |

### External binary32 vectors (`-v`)

For large datasets, avoid JSON float parsing overhead by storing vectors contiguously in a little-endian `f32` binary file (`4 * dimension * records` bytes) and referencing it with `-v` and `-d`:

```bash
aildb build index.aildb \
  -r metadata.jsonl \
  -v vectors.f32 \
  -d 768 \
  -m cosine \
  --int8 \
  -g
```

Memory usage during `build` stays constant regardless of dataset size: records are streamed through temporary sibling scratch files (`*.tmp.*`) and cleaned up automatically.

## Distance measures (`-m`)

| Measure | Ordering | Normalization |
|---|---|---|
| `cosine` *(default)* | Higher score is nearer | Vectors are unit-normalized on write; zero-length vectors are rejected. |
| `l2` | Lower score is nearer | Stored verbatim; Euclidean distance squared/root per format spec. |
| `dot` | Higher score is nearer | Inner product; stored verbatim. |

## Optimizing large indexes (`--int8` and `-g`)

- **`--int8`**: Stores an additional 8-bit scalar quantization of every vector (~25% storage overhead). Exact searches scan the compact `int8` representation first and only fetch full `f32` vectors for candidates that can make the top-`k`. Results remain **100% identical** to brute-force exact search.
- **`-g [N]` (`--groups`)**: Partitions vectors into `N` clusters (default `sqrt(records)`). Exact searches skip whole clusters proven mathematically out of range; approximate searches with `--probes N` or `--recall SHARE` read only the closest clusters.

## Searching by vector

Query with inline comma-separated numbers (`-x`) or a little-endian binary32 query file (`-q`, or `-q -` for stdin):

```bash
# Inline vector query with metadata filter and payload
aildb search index.aildb -x 2,1 -f 'kind=wind' -k 2 --data

# Binary32 query piped from stdin with 0.95 recall target
aildb search index.aildb -q - -r 0.95 -k 10
```

## Metadata filters (`-f`)

Pass `-f FILTER` one or more times (all filters are combined with logical AND). Records missing the referenced field do not pass.

| Syntax | Matches when field is... |
|---|---|
| `KEY=VALUE` | Exact UTF-8 string match, or numeric equality (`start=10` matches `10`, `10.0`, and `"10"`) |
| `KEY^=PREFIX` | String starting with `PREFIX` (e.g. `path^=src/store/`) |
| `KEY<N`, `KEY<=N` | Integer or real number less than / at most `N` |
| `KEY>N`, `KEY>=N` | Integer or real number greater than / at least `N` |

Combine two filters for numeric ranges:

```bash
aildb search project/.aildb -x ... -f 'language=rust' -f 'start>=10' -f 'start<=80'
```

Integers (64-bit signed) and reals are compared numerically with no loss of integer precision.

## Integrity check & compaction

```bash
# Validate every header, segment, part offset, and CRC-32 checksum
aildb check index.aildb

# Rewrite into a single clean segment, reclaiming removed records and tail bytes
aildb compact index.aildb
```

`aildb compact` validates the input first, acquires `.aildb.lock`, writes the compacted file atomically, and swaps it in place without blocking active readers.
