---
title: "Biblioteca Rust do aildb: API de busca vetorial embutida"
description: "Use o aildb como crate Rust: abra e busque um índice vetorial de um único arquivo, construa um a partir de JSONL, indexe um diretório e calcule embeddings no processo."
---

# Biblioteca Rust (API)

O `aildb` foi projetado como uma biblioteca Rust 2024 limpa (versão mínima `1.90`). Nada na biblioteca imprime em stdout/stderr ou encerra o processo — toda operação retorna `aildb::error::Result<T>`. O próprio `aildb-desktop` é construído integralmente sobre esses módulos públicos.

## Adicionando `aildb` ao `Cargo.toml`

Referencie o repositório `aildb` pela tag de release:

```toml
[dependencies]
aildb = { git = "https://github.com/nighttware/aildb", tag = "v0.4.0" }
```

### Feature flags

| Feature | Padrão | Descrição |
|---|---|---|
| `llama` | Sim | Compila e liga `llama.cpp` para embeddings GGUF locais. Desative com `default-features = false` para uma build somente vetorial sem dependência de C++/CMake. |
| `whisper` | Sim | Compila o `whisper.cpp` e o liga à biblioteca de tensores do `llama.cpp`: o que é dito em gravações e vídeos (aildb 0.4.0). Exige `llama`. |
| `video` | Sim | Compila o OpenH264 e o decodificador VP9 da libvpx: os quadros dos vídeos (aildb 0.4.0). Exige um compilador C e um C++. |
| `vulkan` | Não | Habilita aceleração GPU Vulkan no `llama.cpp`. |
| `cuda` | Não | Habilita aceleração GPU NVIDIA CUDA. |
| `metal` | Não | Habilita aceleração Apple Metal no macOS. |
| `static-stdcxx` | Não | Liga a biblioteca padrão C++ estaticamente no Linux. |

## Módulos principais

- `aildb::store` — Leitor `Index` via `mmap`, `verify()`, `Writer` atômico e `compact()`.
- `aildb::search` — `search()` exato ou com recall, `Query`, `Hit` e `filter::Filter`.
- `aildb::build` — Construtor streaming (`build()`, `Input`, `Built`) a partir de JSONL e vetores binary32 opcionais.
- `aildb::index` — Indexador de diretórios (`run()`, `run_with()`, `Options`, `Progress`, `Summary`); `index::source::of()` dá o arquivo, o formato e o lugar de um registro, e `index::original()` os bytes que o índice guarda de um arquivo.
- `aildb::transcribe` — Trait `Transcriber` e `open()` para um modelo de fala do `whisper.cpp`.
- `aildb::embed` — Trait `Embedder`, `open()`, `devices()`, `Options` e `Kind`.
- `aildb::format` — Tipos do formato binário v1 (`Header`, `Measure`, `Record`, `Value`).

## Da 0.3.2 para a 0.4.0

O que é público pode mudar de uma versão para a outra; o `docs/install.md` do aildb tem a tabela completa. Um programa escrito para a 0.3.2 muda nestes pontos:

- `index::Options` também tem `projector`, `speech_model` e `scene_window_ms`, e `embed::Options` tem `projector` e `image_tokens`: `None` para cada um, ou `..Default::default()`.
- `index::Progress` tem `transcribed_ms`, e `index::Summary` tem `skipped`, `incomplete`, `originals`, `images_skipped`, `speech_skipped` e `transcribed_ms`; `store::Report` tem `attachments`, `attached` e `detached`.
- Nem todo registro de um índice de diretório tem `start` e `end`: uma imagem tem `width` e `height`, e uma gravação ou um vídeo, um intervalo. `index::source::of()` diz o lugar de qualquer registro, e `index::source::Place` tem a variante `Interval`.
- `error::Error` tem o tipo `Image`, uma imagem que o motor não conseguiu ler como figura (status `3`).

## Exemplo 1: Abrir, validar e pesquisar um índice

```rust
use std::path::Path;
use aildb::error::Result;
use aildb::search::{self, Query, filter::Filter};
use aildb::store::Index;

fn search_index(path: &Path, query_vec: &[f32]) -> Result<()> {
    let index = Index::open(path)?;

    // Verificação CRC-32 completa opcional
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
            integers: true,  // usa poda int8 se presente
            probes: None,
            recall: None,    // busca exata
            threads: 0,      // usa todos os núcleos da CPU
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

## Exemplo 2: Compilar um índice de JSONL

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
            vectors: None,        // vetores inline no JSONL
            dimension: None,      // inferida do primeiro registro
            measure: Measure::Cosine,
            integers: true,       // grava quantização int8
            groups: Some(0),      // grupos IVF automáticos sqrt(N)
        },
    )?;
    println!("built {} records ({} bytes)", built.records, built.bytes);
    Ok(())
}
```

## Exemplo 3: Indexar diretório com progresso e cancelamento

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

## Exemplo 4: Calcular embeddings diretamente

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
