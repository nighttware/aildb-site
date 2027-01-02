---
title: "Index a directory for semantic search with aildb index"
description: "aildb index indexes a folder of code, text, PDF, Excel, Word, pictures, recordings and videos into one .aildb file, refreshed incrementally and searched in words."
---

# Directory Indexing & Semantic Search

`aildb index DIRECTORY` creates the index at `DIRECTORY/.aildb`. The next runs read only what changed. The file also keeps the configuration and a copy of each indexed file, so copying it copies the whole index.

To index a repository from its address, without cloning it first, see [Git Repositories](/docs/cli/git-repositories).

## Creating and refreshing an index

```bash
aildb index DIRECTORY \
  -m /path/to/nomic-embed-text-v1.5.Q4_K_M.gguf \
  --document-prefix "search_document: " \
  --query-prefix "search_query: "
```

On subsequent runs you can omit every option you already configured:

```bash
aildb index DIRECTORY
```

### Options

| Option | Default (new index) | Description |
|---|---|---|
| `-m, --model FILE` | Required once | Path to the GGUF embedding model file. |
| `--projector FILE` | None | Projector (GGUF) of a model that embeds images: with it the pictures of the directory and the scenes of its videos are indexed. |
| `--image-tokens N` | `576` | Most tokens of the model that a picture is made (`64..=4096`). |
| `--speech-model FILE` | None | `whisper.cpp` speech model: with it what is said in recordings and videos is indexed. An empty name removes it. |
| `--document-prefix TEXT` | `""` | Prefix prepended before each chunk when indexing. |
| `--query-prefix TEXT` | `""` | Prefix prepended before query words during `search --text`. |
| `--lines N` | `40` | Maximum lines per chunk (`>= 1`). |
| `--bytes N` | `1500` | Maximum UTF-8 bytes per chunk (`64..=65536`). |
| `--store on\|off` | `on` | Store raw chunk text as record `data`, and the bytes of each file as its original. |
| `--groups on\|off` | `on` | Cluster segments of `>= 1024` records into IVF groups. |
| `--int8 on\|off` | `off` | Store 8-bit quantized vectors alongside float32 for faster exact pruning. |
| `-t, --threads N` | `0` (all cores) | CPU threads for embedding (not persisted in `.aildb`). |
| `--gpu-layers N` | All layers | Number of model layers offloaded to GPU (`0` = CPU only). |
| `--device NAME` | Auto | Target device from `aildb devices`, or `cpu` / `gpu` / `igpu`. |

### Output JSON summary

```json
{"files":212,"records":1840,"added":2,"changed":1,"removed":0,"unchanged":209,"embedded":31,"passed_over":14,"rebuilt":false,"compacted":false,"git":true,"bytes":6120448,"originals":198,"images_skipped":0,"speech_skipped":0,"transcribed_ms":0,"partial":[{"path":"manuals/pump.pdf","pages":[2,17]}],"skipped":[{"path":"books/2019.xlsx","reason":"it is encrypted with a password, or of the format of Office before 2007"}],"incomplete":[{"path":"films/visit.webm","track":"sound","reason":"its sound is of a codec that is not read: opus"}]}
```

## File discovery and formats

- **Inside a Git work tree**: Uses `git ls-files --cached --others --exclude-standard`, indexing tracked files and untracked non-ignored files while respecting `.gitignore`.
- **Outside Git**: Walks all files below `DIRECTORY` except `.git/`.
- **Safety**: Symbolic links are never followed or indexed. Non-UTF-8 filenames are skipped. Paths are normalized with `/` on every OS.
- **Plain text**: Any valid UTF-8 text file (no control bytes below `0x20` except tab, LF, FF, CR, and no `0x7F`). Files larger than **1 MiB (1,048,576 bytes)** are streamed in 64 KiB parts so memory usage stays bounded regardless of file size.
- **PDF documents**: Files ending in `.pdf` starting with `%PDF-` are extracted page by page (`language="pdf"`, `start` and `end` set to the 1-based page number). Unreadable or image-only pages are safely skipped without aborting the document.
- **Partial PDF files**: a PDF file with a page that could not be read is reported under `partial`, with the numbers of the pages that were left out, in every run and by the MCP tool; its other pages are indexed and searched.
- **Excel workbooks and Word documents**: a `.xlsx` file is read for the rows of its sheets and a `.docx` file for its headings, paragraphs and tables, each cut into chunks. Which of the two a package is, is what its parts say, not its name.
- **Pictures**: with `--projector`, a PNG or JPEG file is one record whose vector is the one the model gives of the picture, in the same space as the texts, so words find a picture by what it shows. A model of texts leaves pictures out and the run counts them (`images_skipped`).
- **Recordings and videos**: a file of WAV, MP3, FLAC, M4A, Ogg, MP4, MOV, MKV or WebM, by its name and its first bytes.
  - With `--speech-model`, its sound is heard by `whisper.cpp` after a voice detector, a minute at a time, and what is said becomes chunks with their intervals. AAC, MP3, FLAC, Vorbis, ALAC and PCM are decoded; **Opus is not**.
  - With `--projector`, a video is cut into scenes — at a cut, or after two seconds in which a part of the picture changed — and one frame of each scene is embedded, shown as the file says it is turned. H.264 is decoded by OpenH264 and VP9 by libvpx, both compiled into the executable; VP8, HEVC and AV1 are not decoded.
  - An index without a speech model leaves recordings out and counts them (`speech_skipped`); a track that was not read whole is listed under `incomplete`.
- **Files a reader cannot read**, such as an encrypted workbook, are listed under `skipped` with a reason, and the run goes on.

## Chunking rules & metadata fields

Chunks preserve whole lines up to `--lines` (default 40) and `--bytes` (default 1500). Once a chunk crosses half of either limit, aildb prefers ending at the next blank line so functions and paragraphs stay intact. A blank line ends no chunk of fewer than 16 words, so the headings a text begins with stay with its first paragraph. Blank-only chunks are discarded.

Every chunk of a text or a PDF file produces a record with:

| Field | Value |
|---|---|
| `name` | `PATH:START-END` (1-based line numbers or PDF page numbers) |
| `path` | Relative path using `/` separators |
| `start`, `end` | Integer start and end lines (or page numbers for PDF) |
| `language` | Detected from file extension (`rust`, `python`, `markdown`, `pdf`, or `text`) |
| `data` | Raw chunk text (unless `--store off`) |

The records of the other formats have the fields of their place instead of lines:

| Record | Name | Fields besides `path` and `language` |
|---|---|---|
| A picture | `photos/sunset.png` | `width`, `height`; no `data` |
| What is said | `talks/first.wav:speech:5000-7000` | `modality` = `speech`, `start_ms`, `end_ms`; `data` is what was said |
| A video scene | `films/visit.mp4:visual:2000-4000` | `modality` = `visual`, `start_ms`, `end_ms`, `frame_ms`; no `data` |

## The source of a result

A result of `aildb search` and of the MCP tool has an object `source`, made from the fields of the record, so a program that shows a result need not know which fields a format has:

| Format | `source` |
|---|---|
| A text | `{"path":"src/a.rs","format":"text","lines":[41,80]}` |
| A PDF file | `{"path":"manual.pdf","format":"pdf","page":7}` |
| A workbook | `{"path":"prices.xlsx","format":"xlsx","sheet":"Prices","cells":"A2:F40","rows":[2,40]}` |
| A Word document | `{"path":"tools.docx","format":"docx","blocks":[3,7],"heading":"The tools"}`, and for the rows of a table `"table":{"number":1,"rows":[2,9]}` |
| A picture | `{"path":"photos/sunset.png","format":"png","width":640,"height":480}` |
| What is said | `{"path":"talks/a.mp3","format":"mp3","modality":"speech","start_ms":61250,"end_ms":75000}` |
| A video scene | `{"path":"b.mp4","format":"mp4","modality":"visual","start_ms":3600000,"end_ms":3604000,"frame_ms":3601500}` |

An interval is in milliseconds from where the file begins to play; `end_ms` is the first millisecond that is not of it, and `frame_ms` is the time of the frame that was embedded.

## The original of a file

The index keeps the bytes of each file that has a record in it, as they were when its records were made, as attachments inside the same `.aildb` file. An index that is moved, or whose directory is gone, still has the picture, the workbook or the document a record is of:

```bash
aildb original DIRECTORY books/2026.xlsx -o /tmp/2026.xlsx
```

`aildb restore` writes all of them to a new or empty directory:

```bash
aildb restore DIRECTORY/.aildb -o /tmp/project
```

The originals are compressed without loss in a new index, and files with the same bytes are stored once.

With `--store off` the index keeps neither the text of a chunk nor the original of a file. Originals the index no longer names stay in the file until it is compacted.

## Incremental updates, batching & auto-compaction

- **Fast stat + SHA-256 tracking**: Unchanged files matching recorded size and mtime (outside the clock granularity window) are skipped without reading. Modified files are hashed with SHA-256 and only re-embedded if their bytes changed.
- **Crash-safe batched publishing**: Large runs append and publish a new segment every ~**1,024 chunks**. If you interrupt a long indexing run (`Ctrl+C` or desktop **Stop**), everything published so far stays valid and the next run embeds only the remaining files.
- **Automatic compaction**: Whenever an index exceeds **16 segments**, accumulates **more removed records than live records**, or is more than half originals it no longer names, `aildb index` automatically compacts it into a single optimized segment (building IVF groups if `--groups on` and records `>= 1024`).
- **Configuration changes**: Changing the model bytes (by SHA-256) or those of its projector, `--document-prefix`, `--lines`, `--bytes`, `--store`, or `--image-tokens` with a model that embeds images, triggers an automatic full rebuild (`"rebuilt":true`). Changing `--query-prefix`, `--groups`, `--int8`, or moving the same model file to another path does not require re-embedding existing records. The speech model is of the recordings alone: naming another one hears every recording again and reads no other file.
- **An index made by an earlier version** is read as it is and keeps its version of the format, in which the kept files are not compressed; `aildb compact FILE --compress` compresses them. The first run reads again, once, the files whose reader changed.

## Searching a directory in words

```bash
aildb search DIRECTORY --text "where is the file lock acquired?" -k 5 --data
```

- Automatically refreshes the directory index before searching so newly edited, uncommitted files appear immediately.
- Pass `--stale` to skip the refresh and query the currently published `.aildb` as-is (useful when another writer holds `.aildb.lock` or for read-only mounts).
- Combine with any [metadata filter](/docs/cli/custom-indexes#metadata-filters), `-r / --recall`, `-p / --probes`, `--device`, or `--threads`.
- An `.aildb` file is searched in words too, as it is and without a refresh: `aildb search FILE --text "..."`. The model file must be where the index says.
- `--min-score SCORE` prints only the records of at least this score, for a cosine or dot-product index. It is opt-in and has no default: a score is a similarity that compares the results of one model and one collection, not a probability, and the engine's evaluation found no threshold that tells an unanswerable question from an answerable one.

## Searching a directory by picture

```bash
aildb search DIRECTORY --image photo.jpg -k 5
```

The picture is a PNG or JPEG file of up to 64 MiB. The index needs a projector (`--projector`), and the results are the pictures, video scenes and texts nearest to it. The other options are those of `--text`, and a search takes only one of the two.
