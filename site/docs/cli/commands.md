---
title: "aildb CLI reference: commands, JSON output, exit codes"
description: "Every aildb command — index, search, build, embed, mcp, devices, check, compact, restore — with its options, its JSON Lines output and its exit statuses."
---

# CLI Reference

`aildb` is a single executable. Every command prints **JSON Lines** (one JSON object per line) to `stdout` and nothing else. Errors print a single `aildb: <reason>` line to `stderr` and exit with a structured status code.

## Command synopsis

```text
aildb build FILE -r RECORDS [-v VECTORS] [-d N] [-m MEASURE] [--int8] [-g [N]]
aildb search FILE (-q QUERY | -x NUMBERS) [-k N] [-f FILTER]... [-p N | -r SHARE] [-t N] [--no-int8] [--data]
aildb index DIRECTORY [-m MODEL [--projector FILE]] [--image-tokens N]
                      [--speech-model FILE]
                      [--document-prefix TEXT] [--query-prefix TEXT]
                      [--lines N] [--bytes N] [--store on|off] [--groups on|off]
                      [--int8 on|off] [-t N] [--gpu-layers N] [--device NAME]
aildb index -r REPOSITORY [-o FILE] [-m MODEL] [...]
aildb search (DIRECTORY | FILE) (--text WORDS | --image FILE) [--stale] [-k N] [-f FILTER]...
                       [-p N | -r SHARE] [--min-score SCORE] [-t N] [--no-int8] [--data]
                       [--gpu-layers N] [--device NAME]
aildb mcp (-d DIRECTORY [--stale] | -s FILE [-m MODEL [--projector FILE] [--query-prefix TEXT]])
          [-t N] [--gpu-layers N] [--device NAME]
aildb embed -m MODEL [-p PREFIX] [--query] [-t N] [--gpu-layers N] [--device NAME]
            [--projector FILE] [--image-tokens N] [--image FILE]... [TEXT]...
aildb devices
aildb check FILE
aildb compact FILE [--compress]
aildb original FILE PATH -o OUTPUT
aildb restore FILE -o DIRECTORY
aildb --version
aildb --help
```

## Exit statuses

| Code | Meaning |
|---:|---|
| `0` | Success. |
| `2` | Invalid arguments or usage error (usage written to `stderr`). |
| `3` | Invalid `.aildb` file, corrupt input JSONL, invalid vector, dimension mismatch, or an image that cannot be read as a picture. |
| `4` | OS / I/O error: missing file, permission denied, disk full, or broken pipe. |
| `5` | Lock contention: another process is currently writing the same index (`<index>.lock`). |
| `6` | Unconfirmed durability: the index was written, but the OS did not confirm sync to disk. |
| `7` | Embedding engine error: missing/invalid GGUF file, unknown `--device`, a `--image` search of an index without a projector, or `llama.cpp` failure. |

## Output schemas

### `aildb build`

```json
{"records":1200,"dimension":768,"measure":"cosine","bytes":3781120}
```

### `aildb search`

One line per hit, ordered nearest-first (`rank` starts at `1`):

```json
{"rank":1,"score":0.8731268,"name":"src/store/reader.rs:41-80","fields":{"end":80,"language":"rust","path":"src/store/reader.rs","start":41},"source":{"path":"src/store/reader.rs","format":"text","lines":[41,80]},"data":"..."}
```

- `source` is printed for a record of a directory index alone: the file the record is of, the format it was read as, and its place in it. See [the source of a result](/docs/cli/directory-indexing#the-source-of-a-result).
- `data` is included only with `--data` (and is `null` if the index stores no text or the payload is not valid UTF-8). A picture and a video scene have no text.
- Scores are formatted with the shortest decimal representation that round-trips identically to IEEE-754 `binary32`.

### `aildb index`

```json
{"files":212,"records":1840,"added":2,"changed":1,"removed":0,"unchanged":209,"embedded":31,"passed_over":14,"rebuilt":false,"compacted":false,"git":true,"bytes":6120448,"originals":198,"images_skipped":0,"speech_skipped":0,"transcribed_ms":0,"partial":[{"path":"manuals/pump.pdf","pages":[2,17]}],"skipped":[{"path":"books/2019.xlsx","reason":"it is encrypted with a password, or of the format of Office before 2007"}],"incomplete":[{"path":"films/visit.webm","track":"sound","reason":"its sound is of a codec that is not read: opus"}]}
```

`partial` lists the PDF files of the index of which pages could not be read, each with its `path` and the numbers of those `pages`; it is an empty list when every page was read. The line also has:

- `originals`: the files whose bytes the index keeps.
- `images_skipped`: the pictures left out because the model of the index embeds no image.
- `speech_skipped`: the recordings and videos left out because the index has no speech model.
- `transcribed_ms`: the milliseconds of recordings and videos that this run heard.
- `skipped`: the files that their reader could read nothing of, each with its `path` and a `reason`; the run goes on with the others.
- `incomplete`: the recordings and videos that have records and of which a track (`sound` or `pictures`) was not read whole, each with the `reason`.

### `aildb check`

```json
{"version":1,"dimension":768,"measure":"cosine","records":1200,"removed":40,"segments":2,"groups":35,"int8":0,"sequence":3,"bytes":3904512,"tail":0,"sections":{"config":212,"manifest":4810},"attachments":0,"attached":0,"stored":0,"detached":0}
```

- `tail` reports trailing bytes left after the last valid root by an interrupted writer. Non-zero `tail` is not an error; the next writer truncates it automatically.
- `version` is the version of the format of the file, `1` or `2`.
- `attachments` counts the files whose bytes a directory index keeps, `attached` their bytes, `stored` the bytes the index has of them, which are fewer where they are compressed, and `detached` the bytes of attachments the index names no longer, which `compact` frees.

### `aildb compact`

```json
{"records":1200,"bytes_before":3904512,"bytes_after":3781120}
```

With `--compress` the files that the index keeps are compressed without loss, and those with the same bytes are stored once. The new file is of version 2 of the format: an older aildb, which reads version 1 alone, refuses it, and no command makes it version 1 again. A new directory index is of version 2 already.

### `aildb original`

```json
{"path":"books/2026.xlsx","bytes":48213,"sha256":"5f2c..."}
```

`aildb original FILE PATH -o OUTPUT` writes to `OUTPUT` the bytes that a directory index keeps of the file `PATH`, as the file was when its records were made. `FILE` is the `.aildb` file or the indexed directory, and `PATH` is the path as the records have it. The directory need not be there: the bytes come from the index. An index made with `--store off` keeps none, and the command ends with status `3`.

### `aildb restore`

```json
{"files":2,"bytes":48961,"missing":[{"path":"tools/run.bin","reason":"the file gave no record, and the bytes of such a file are not kept"}]}
```

`aildb restore FILE -o DIRECTORY` writes every file whose bytes the index keeps to `DIRECTORY`, under its path. `FILE` is the `.aildb` file or the indexed directory, and `DIRECTORY` is new or empty: no file is written over. `missing` lists the files of the index that it has no bytes of, each with the `reason`. The mode and the time of a file are not kept, so a script is not executable.

### `aildb embed`

```json
{"vector":[0.024301,-0.0118,...]}
```

Reads positional `TEXT` arguments or one text per line from `stdin` when omitted. Outputs unnormalized float32 vectors, the texts in their order. With `--projector FILE`, the projector of a model that embeds images, each `--image FILE` (PNG or JPEG) is embedded too, into the same space as the texts. A line has a vector and nothing that says what it is of, so the order is all that tells them apart: **the vector of every text is printed first, and then that of every image** in the order of the `--image` options, wherever they stand in the command. With an image and no `TEXT`, `stdin` is not read.

### `aildb devices`

```json
{"name":"Vulkan1","kind":"gpu","backend":"Vulkan","description":"NVIDIA GeForce RTX 3050 Laptop GPU","memory":4294967296,"memory_free":3965911040}
```

## Environment variables

| Variable | Effect |
|---|---|
| `AILDB_DEVICE` | Default compute device for `embed`, `index`, `search --text`, and `mcp` when `--device` is not passed (e.g. `gpu`, `cpu`, `Vulkan1`, `CUDA0`). |
