---
title: "What is aildb? A local vector database for search and RAG"
description: "aildb is a local, file-based vector database for semantic search and RAG: built-in llama.cpp embeddings, one portable .aildb file, no daemon. Desktop, CLI, MCP."
---

# What is aildb?

**aildb** is a local, file-based vector database packaged as a single portable executable. It embeds text and pictures locally with `llama.cpp`, and hears recordings and videos with `whisper.cpp`, both compiled directly into the binary, stores vectors, metadata, text, and the original files inside one crash-safe `.aildb` file, and returns nearest records in milliseconds — with **zero background daemons** and **no external servers**.

It is the retrieval half of a local RAG (retrieval-augmented generation) setup: it finds the passages that answer a question and says where each one is, and an AI client or a model of your own writes the answer from them. See [From a Model File to a Cited Answer](/docs/guides/model-to-answer).

## Core design principles

1. **One portable file**: Everything about an index — vectors, metadata fields, optional text data, the bytes of each indexed file, `int8` quantization tables, IVF groups, configuration, and file manifests — lives in a single `.aildb` file. Copy that file to another machine and it works immediately.
2. **Zero daemons**: There is no service running in the background. Commands, the desktop window, and MCP sessions map the index directly from disk and exit cleanly when done.
3. **Built-in embeddings**: `llama.cpp` is compiled from source and linked statically into the executable. Point aildb at any local GGUF embedding model file once, and it computes embeddings offline on CPU, Vulkan, CUDA, or Apple Metal.
4. **More than text**: a directory index reads plain text, PDF files, Excel workbooks, and Word documents; with a model that embeds images it also indexes PNG and JPEG pictures and the scenes of videos, and with a `whisper.cpp` speech model what is said in recordings and videos. Every result says where it is in its file: lines, a page, cells, a paragraph, or a time interval.
5. **Crash-safe and lock-free for readers**: Writers append segments and publish an atomic CRC-32-verified root under an advisory file lock. Readers take no locks and never see partial writes.

## Two repositories, one engine

The project is split cleanly into two open-source repositories under the **Apache License 2.0**:

| Repository | What it provides |
|---|---|
| [`nighttware/aildb`](https://github.com/nighttware/aildb) | Core Rust library (`aildb` crate), single-file binary format, `llama.cpp` embedding engine, `whisper.cpp` speech engine, CLI (`aildb`), MCP server (`aildb mcp`), and `Containerfile`. |
| [`nighttware/aildb-desktop`](https://github.com/nighttware/aildb-desktop) | Native desktop client (`aildb-desktop`, built with `iced`) that embeds the `aildb` library directly, plus the cross-platform GPU-aware installer (`aildb-installer`). |

Nothing from the storage or embedding engine is duplicated in `aildb-desktop`: the desktop app calls the `aildb` Rust library directly and reads/writes the exact same `.aildb` files as the CLI.

## Four ways to use aildb

- **Desktop App (`aildb-desktop`)**: Search folders in natural language with a conversational canvas and a preview of each result — text, a picture, the cells of a sheet, a passage of a document, or the frame of a video scene — configure and monitor indexing, browse and verify `.aildb` files, build custom vector indexes, and copy MCP snippets in one click.
- **Command Line (`aildb`)**: Scriptable JSON Lines commands (`index`, `search`, `build`, `embed`, `devices`, `check`, `compact`, `original`) designed for Unix pipelines and CI automation.
- **MCP Server (`aildb mcp`)**: Expose any indexed folder or vector snapshot as a local `search` tool for AI coding agents such as **Claude Code** and **Codex** over standard I/O.
- **Rust Library (`aildb`)**: Embed local vector search, directory indexing, and GGUF embedding directly inside your own Rust 2024 applications.

## Next steps

- [Install aildb](/docs/getting-started/installation) using the guided installer, silent CLI mode, or from source.
- Follow the [5-Minute Quick Start](/docs/getting-started/quickstart) to index and search your first project.
