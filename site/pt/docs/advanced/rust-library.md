---
title: "Biblioteca Rust do aildb: API de busca vetorial embutida"
description: "Use o aildb como crate Rust: abra e busque um índice vetorial de um único arquivo, construa um a partir de JSONL, indexe um diretório e calcule embeddings no processo."
---

# Biblioteca Rust (API)

A crate `aildb` exige Rust `1.90` ou mais novo (edição 2024). Ela não imprime nada e nunca encerra o processo: toda operação retorna `aildb::error::Result<T>`. O `aildb-desktop` usa esses mesmos módulos.

## Adicionando `aildb` ao `Cargo.toml`

Referencie o repositório `aildb` pela tag de release:

```toml
[dependencies]
aildb = { git = "https://github.com/nighttware/aildb", tag = "v0.5.0" }
```

### Feature flags

| Feature | Padrão | Descrição |
|---|---|---|
| `llama` | Sim | Compila e liga `llama.cpp` para embeddings GGUF locais. Desative com `default-features = false` para uma build somente vetorial sem dependência de C++/CMake. |
| `whisper` | Sim | Compila o `whisper.cpp` e o liga à biblioteca de tensores do `llama.cpp`: o que é dito em gravações e vídeos. Exige `llama`. |
| `video` | Sim | Compila o OpenH264 e o decodificador VP9 da libvpx: os quadros dos vídeos. Exige um compilador C e um C++. |
| `vulkan` | Não | Habilita aceleração GPU Vulkan no `llama.cpp`. |
| `cuda` | Não | Habilita aceleração GPU NVIDIA CUDA. |
| `metal` | Não | Habilita aceleração Apple Metal no macOS. |
| `static-stdcxx` | Não | Liga a biblioteca padrão C++ estaticamente no Linux. |

## Módulos principais

- `aildb::store` — Leitor `Index` via `mmap`, `verify()`, `Writer` atômico, `compact()` e `compress()`; `Payload` dá os bytes de um arquivo guardado, inteiros ou um pedaço por vez, e `AttachmentReader` lê e busca posições em um.
- `aildb::search` — `search()` exato ou com recall, `Query`, `Hit` e `filter::Filter`.
- `aildb::build` — Construtor streaming (`build()`, `Input`, `Built`) a partir de JSONL e vetores binary32 opcionais.
- `aildb::index` — Indexador de diretórios (`run()`, `run_with()`, `Options`, `Progress`, `Summary`); `index::source::of()` dá o arquivo, o formato e o lugar de um registro, e `index::original()` os bytes que o índice guarda de um arquivo; `index::Texts` calcula o embedding de uma pergunta, de palavras ou uma imagem, com o modelo de um índice; `index::repository::run_repository()` indexa um repositório Git e `index::restore::restore()` grava os arquivos guardados em um diretório.
- `aildb::transcribe` — Trait `Transcriber` e `open()` para um modelo de fala do `whisper.cpp`.
- `aildb::embed` — Trait `Embedder`, `open()`, `devices()`, `Options` e `Kind`.
- `aildb::format` — Tipos do formato binário (`Header`, `Measure`, `Record`, `Value`).

## Atualizando da versão anterior

- `index::Original::Kept` e `store::Index::attachment` dão um `store::Payload`, e não um slice: chame `bytes()` para ter todos os bytes.
- `index::run` cria um índice novo na versão 2 do formato, que um aildb mais antigo recusa, a menos que ele não guarde nenhum arquivo.

O `docs/install.md` do aildb tem a tabela de todas as mudanças, também para versões mais antigas.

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
