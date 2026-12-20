---
title: "aildb Rust library: embedded vector search API"
description: "Use aildb as a Rust crate: open and search a single-file vector index, build one from JSONL, index a directory with progress, and compute embeddings in process."
---

# Rust Library API

`aildb` is designed as a clean Rust 2024 library (minimum Rust `1.90`). Nothing in the library prints to stdout/stderr or terminates the process — every operation returns `aildb::error::Result<T>`. `aildb-desktop` itself is built entirely on top of these public modules.

## Adding `aildb` to `Cargo.toml`

Reference the `aildb` repository by release tag:

```toml
[dependencies]
aildb = { git = "https://github.com/nighttware/aildb", tag = "v0.4.0" }
```

### Feature flags

| Feature | Default | Description |
|---|---|---|
| `llama` | Yes | Compiles and links `llama.cpp` for local GGUF embeddings. Disable with `default-features = false` for a vector-only build with no C++/CMake dependency. |
| `whisper` | Yes | Compiles `whisper.cpp` and links it with the tensor library of `llama.cpp`: what is said in recordings and videos. Needs `llama`. |
| `video` | Yes | Compiles OpenH264 and the VP9 decoder of libvpx: the frames of videos. Needs a C and a C++ compiler. |
| `vulkan` | No | Enables Vulkan GPU offloading for `llama.cpp`. |
| `cuda` | No | Enables NVIDIA CUDA GPU offloading. |
| `metal` | No | Enables Apple Metal GPU offloading on macOS. |
| `static-stdcxx` | No | Statically links the C++ standard library on Linux. |

## Core modules

- `aildb::store` — Memory-mapped `Index` reader, `verify()`, atomic `Writer`, and `compact()`.
- `aildb::search` — Exact and recall-tuned `search()`, `Query`, `Hit`, and `filter::Filter`.
- `aildb::build` — Streaming index builder (`build()`, `Input`, `Built`) from JSONL and optional binary32 vectors.
- `aildb::index` — Directory indexer (`run()`, `run_with()`, `Options`, `Progress`, `Summary`); `index::source::of()` gives the file, the format and the place of a record, and `index::original()` the bytes the index keeps of a file.
- `aildb::transcribe` — `Transcriber` trait and `open()` for a `whisper.cpp` speech model.
- `aildb::embed` — `Embedder` trait, `open()`, `devices()`, `Options`, and `Kind`.
- `aildb::format` — Binary format v1 types (`Header`, `Measure`, `Record`, `Value`).

## Upgrading from the previous version

What is public can change from one version to the next; `docs/install.md` of aildb has the whole table. A program written for the previous version changes in these places:

- `index::Options` has `projector`, `speech_model` and `scene_window_ms` too, and `embed::Options` has `projector` and `image_tokens`: `None` for each, or `..Default::default()`.
- `index::Progress` has `transcribed_ms`, and `index::Summary` has `skipped`, `incomplete`, `originals`, `images_skipped`, `speech_skipped` and `transcribed_ms`; `store::Report` has `attachments`, `attached` and `detached`.
- Not every record of a directory index has `start` and `end`: a picture has `width` and `height`, and a recording or a video an interval. `index::source::of()` says the place of any record, and `index::source::Place` has the variant `Interval`.
- `error::Error` has the kind `Image`, an image that the engine could not read as a picture (status `3`).

## Example 1: Open, verify & search an index

```rust
use std::path::Path;
use aildb::error::Result;
use aildb::search::{self, Query, filter::Filter};
use aildb::store::Index;

fn search_index(path: &Path, query_vec: &[f32]) -> Result<()> {
    let index = Index::open(path)?;

    // Optional full CRC-32 verification
    let report = index.verify()?;
    println!("records={}, dimension={}", report.records, index.header().dimension);

    let filters = vec![
        Filter::parse("language=rust")?,
        Filter::parse("path^=src/")?,
    ];

    let hits = search::search(
        &index,
        &Query {
            vector: query_vec,
            limit: 5,
            filters: &filters,
            integers: true,  // use int8 pruning when present
            probes: None,
            recall: None,    // exact search
            threads: 0,      // use all CPU cores
        },
    )?;

    let segments = index.segments();
    for (rank, hit) in hits.iter().enumerate() {
        let seg = &segments[hit.segment];
        let records = index.records(seg)?;
        let rec = records.get(hit.record as usize)?;
        let text = index
            .data(seg)?
            .and_then(|blobs| blobs.get(hit.record as usize).ok())
            .and_then(|bytes| std::str::from_utf8(bytes).ok())
            .unwrap_or("");
        println!("#{} ({:.4}) {} -> {} bytes", rank + 1, hit.score, rec.name, text.len());
    }
    Ok(())
}
```

## Example 2: Build an index from JSONL

```rust
use std::path::Path;
use aildb::build::{self, Input};
use aildb::error::Result;
use aildb::format::Measure;

fn build_from_jsonl() -> Result<()> {
    let built = build::build(
        Path::new("index.aildb"),
        &Input {
            records: Path::new("records.jsonl"),
            vectors: None,        // vectors inline in JSONL
            dimension: None,      // inferred from first record
            measure: Measure::Cosine,
            integers: true,       // store int8 quantization
            groups: Some(0),      // auto sqrt(N) IVF groups
        },
    )?;
    println!("built {} records ({} bytes)", built.records, built.bytes);
    Ok(())
}
```

## Example 3: Index a directory with live progress & cancellation

```rust
use std::path::Path;
use std::sync::{Arc, atomic::AtomicBool};
use aildb::error::Result;
use aildb::index::{self, Options, Progress};

fn index_folder(dir: &Path, model_path: &str, stop: Arc<AtomicBool>) -> Result<()> {
    let options = Options {
        model: Some(model_path.to_string()),
        document_prefix: Some("search_document: ".to_string()),
        query_prefix: Some("search_query: ".to_string()),
        groups: Some(true),
        integers: Some(false),
        stop: Some(stop),
        ..Default::default()
    };

    let summary = index::run(dir, &options, &mut |p: Progress| {
        eprintln!("indexed {}/{} files ({} chunks)", p.files_done, p.files, p.embedded);
    })?;

    println!("done: {} records, {} bytes", summary.records, summary.bytes);
    Ok(())
}
```

## Example 4: Compute embeddings directly

```rust
use aildb::embed::{self, Kind, Options};
use aildb::error::Result;

fn embed_query(model_path: &str, query: &str) -> Result<Vec<f32>> {
    let mut embedder = embed::open(model_path, &Options::default())?;
    let prefixed = format!("search_query: {query}");
    let mut vecs = embedder.embed(&[prefixed.as_str()], Kind::Query)?;
    Ok(vecs.remove(0))
}
```
