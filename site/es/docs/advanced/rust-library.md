---
title: "Librería Rust de aildb: API de búsqueda vectorial embebida"
description: "Usa aildb como crate de Rust: abre y busca un índice vectorial de un solo archivo, constrúyelo desde JSONL, indexa un directorio y calcula embeddings en proceso."
---

# API de Librería Rust

`aildb` está diseñado como una librería Rust 2024 limpia (Rust mínimo `1.90`). Nada en la librería imprime en stdout/stderr ni termina el proceso — cada operación devuelve `aildb::error::Result<T>`. El propio `aildb-desktop` se construye íntegramente sobre estos módulos públicos.

## Añadir `aildb` a `Cargo.toml`

Referencia el repositorio `aildb` mediante su etiqueta de release:

```toml
[dependencies]
aildb = { git = "https://github.com/nighttware/aildb", tag = "v0.4.0" }
```

### Feature flags

| Feature | Por defecto | Descripción |
|---|---|---|
| `llama` | Sí | Compila y enlaza `llama.cpp` para embeddings GGUF locales. Desactívala con `default-features = false` para una compilación solo vectorial sin C++/CMake. |
| `whisper` | Sí | Compila `whisper.cpp` y lo enlaza con la librería de tensores de `llama.cpp`: lo que se dice en grabaciones y vídeos. Necesita `llama`. |
| `video` | Sí | Compila OpenH264 y el decodificador VP9 de libvpx: los fotogramas de los vídeos. Necesita un compilador C y uno C++. |
| `vulkan` | No | Activa descarga en GPU Vulkan para `llama.cpp`. |
| `cuda` | No | Activa descarga en GPU NVIDIA CUDA. |
| `metal` | No | Activa descarga en GPU Apple Metal en macOS. |
| `static-stdcxx` | No | Enlaza estáticamente la librería estándar C++ en Linux. |

## Módulos principales

- `aildb::store` — Lector `Index` vía `mmap`, `verify()`, `Writer` atómico y `compact()`.
- `aildb::search` — `search()` exacto o con recall, `Query`, `Hit` y `filter::Filter`.
- `aildb::build` — Constructor streaming (`build()`, `Input`, `Built`) desde JSONL y vectores binary32 opcionales.
- `aildb::index` — Indexador de directorios (`run()`, `run_with()`, `Options`, `Progress`, `Summary`); `index::source::of()` da el archivo, el formato y el lugar de un registro, e `index::original()` los bytes que el índice guarda de un archivo.
- `aildb::transcribe` — Trait `Transcriber` y `open()` para un modelo de voz de `whisper.cpp`.
- `aildb::embed` — Trait `Embedder`, `open()`, `devices()`, `Options` y `Kind`.
- `aildb::format` — Tipos del formato binario v1 (`Header`, `Measure`, `Record`, `Value`).

## Actualizar desde la versión anterior

Lo que es público puede cambiar de una versión a la siguiente; `docs/install.md` de aildb tiene la tabla completa. Un programa escrito para la versión anterior cambia en estos puntos:

- `index::Options` tiene también `projector`, `speech_model` y `scene_window_ms`, y `embed::Options` tiene `projector` e `image_tokens`: `None` para cada uno, o `..Default::default()`.
- `index::Progress` tiene `transcribed_ms`, e `index::Summary` tiene `skipped`, `incomplete`, `originals`, `images_skipped`, `speech_skipped` y `transcribed_ms`; `store::Report` tiene `attachments`, `attached` y `detached`.
- No todos los registros de un índice de directorio tienen `start` y `end`: una imagen tiene `width` y `height`, y una grabación o un vídeo un intervalo. `index::source::of()` dice el lugar de cualquier registro, e `index::source::Place` tiene la variante `Interval`.
- `error::Error` tiene el tipo `Image`, una imagen que el motor no pudo leer como tal (código `3`).

## Ejemplo 1: Abrir, validar y buscar en un índice

```rust
use std::path::Path;
use aildb::error::Result;
use aildb::search::{self, Query, filter::Filter};
use aildb::store::Index;

fn search_index(path: &Path, query_vec: &[f32]) -> Result<()> {
    let index = Index::open(path)?;

    // Verificación CRC-32 completa opcional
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
            integers: true,  // usa poda int8 cuando está disponible
            probes: None,
            recall: None,    // búsqueda exacta
            threads: 0,      // usa todos los núcleos de CPU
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

## Ejemplo 2: Compilar un índice desde JSONL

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
            vectors: None,        // vectores inline en JSONL
            dimension: None,      // inferida del primer registro
            measure: Measure::Cosine,
            integers: true,       // almacena cuantización int8
            groups: Some(0),      // grupos IVF automáticos sqrt(N)
        },
    )?;
    println!("built {} records ({} bytes)", built.records, built.bytes);
    Ok(())
}
```

## Ejemplo 3: Indexar un directorio con progreso y cancelación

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

## Ejemplo 4: Calcular embeddings directamente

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
