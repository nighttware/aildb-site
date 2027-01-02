---
title: "The .aildb file format and crash durability"
description: "How the single-file, append-only .aildb format is laid out, how every part is CRC-32 checked, and how writers stay crash-safe while readers take no lock."
---

# File Format & Crash Durability

An aildb index is a single **append-only, 8-byte-aligned binary file** (format version `1` or `2`). Nothing written to a published block is ever overwritten in place; updates append new segments and a new CRC-32-verified root, and `aildb compact` rewrites a clean copy atomically.

## Single-file binary layout

```text
+------------------------------------------------------------------+
| File Header (32 bytes)                                           |
|  magic: 89 "AILDB" \r\n | version: 2 | dimension | measure | CRC |
+------------------------------------------------------------------+
| Block 1 — Segment (32-byte ABLK header + 8-byte-aligned body)    |
|  head: record count + part table (kind, CRC-32, offset, len)     |
|  parts: [1: vectors] [2: records] [3: data] [4: int8] [5: groups]|
+------------------------------------------------------------------+
| Block 2 — Root (32-byte ABLK header + CRC-32 body)               |
|  active segments list + removed ranges + named root sections     |
+------------------------------------------------------------------+
| Block 3 — Appended Segment (later `aildb index` run)             |
+------------------------------------------------------------------+
| Block 4 — Newer Root (becomes active atomically on last byte)    |
+------------------------------------------------------------------+
```

A file may also have **attachment** blocks: the bytes of each file that a directory index keeps as its original, each with its CRC-32, named by a section of the root.

The two versions differ in the attachments alone. In version `2` they may be compressed, as frames of Zstandard of 256 KiB each, and equal files share one block. A new directory index that keeps its files is of version `2`, and `aildb build` writes version `1`. A file keeps its version until `aildb compact --compress` writes it as version `2`; an older aildb, which reads version `1` alone, refuses it.

### Header & Block headers

- **File Header (32 bytes)**: Magic bytes `89 41 49 4C 44 42 0D 0A` (`0x89`, `AILDB`, `\r\n`), version (`1` or `2`), dimension (`1..=65536`), distance measure (`0` = `cosine`, `1` = `l2`, `2` = `dot`), and CRC-32 over bytes `0..24`.
- **Block Header (32 bytes)**: Magic `ABLK`, block kind (`1` = segment, `2` = root), body length (multiple of 8), head length, CRC-32 of head, and CRC-32 of bytes `0..28`.
- **Segment Parts** (ordered by kind, 8-byte aligned, each with its own CRC-32):
  1. `vectors` *(always)*: Contiguous little-endian IEEE-754 `binary32` (`4 * dimension * records` bytes; unit-normalized for `cosine`).
  2. `records` *(always)*: Deduplicated sorted key dictionary, record offset table, names, and typed fields (`Text`, `Integer`, `Real`).
  3. `data` *(optional)*: Raw record payloads (such as source code chunks).
  4. `integers` *(optional)*: Quantization scale and `int8` quantized vectors for exact lower/upper-bound pruning.
  5. `groups` *(optional)*: Cluster centroids, cluster ranges, and calibrated recall-to-probes tables.

## Validation guarantees

`Index::open` validates the file header, scans block headers to locate the latest valid root, and checks every referenced segment head before serving a single query. `aildb check` (and `Index::verify`) goes further and checks the CRC-32 of every byte of every active part.

## Locking & concurrency model

- **Single writer**: Every writer acquires an exclusive advisory OS lock on `<index>.lock` before reading or modifying the index. A second concurrent writer fails immediately with exit status `5` — it never blocks indefinitely or corrupts data.
- **Lock-free readers**: Readers (`search`, `check`, `mcp`, `aildb-desktop`) acquire **no lock** and map the file via `mmap`. Because appends only write past the active root, a reader always sees a consistent snapshot even while a writer appends new segments.

## Crash recovery & power-loss durability

### Creating or compacting a file (`build`, `compact`, initial `index`)

1. Write the complete header, segments, and root to a new file beside the index, `.aildb-new.<process>.<number>`.
2. `fsync` that file.
3. Atomically `rename` it over `<index>`. A first `index` gives it the name only if none has it by then.
4. `fsync` the parent directory.

Until step 3 completes, readers continue seeing the old index (or nothing). On Linux, macOS, and Windows NTFS, existing mapped readers keep reading the old file safely after `rename` until they drop their mapping.

### Appending to an existing file (incremental `index`)

1. Truncate any unreferenced trailing bytes left after the active root by a previously crashed writer (on platforms like Windows where an active `mmap` prevents truncation, trailing bytes are zero-filled and synced instead).
2. Append the new segment(s) and `fsync` the file.
3. Append the new root block (including its CRC-32) and `fsync` again.

If power is lost or the process is killed (`SIGKILL`) at any point before the last byte of the new root is written, the incomplete bytes are ignored on open, counted harmlessly as `tail` by `aildb check`, and cleaned up automatically by the next writer.
