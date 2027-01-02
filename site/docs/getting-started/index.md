---
title: "What is aildb? A local vector database for search and RAG"
description: "aildb is a local, file-based vector database for semantic search and RAG: built-in llama.cpp embeddings, one portable .aildb file, no daemon. Desktop, CLI, MCP."
---

# What is aildb?

**aildb** is a local vector database in a single file. It embeds texts and pictures with `llama.cpp` and transcribes recordings and videos with `whisper.cpp`, both compiled into the executable. It needs no server and leaves no process running in the background.

In RAG (retrieval-augmented generation), aildb does the retrieval: it finds the passages that answer a question and says where each one is. The answer is written by an AI client or by a model of your own. See [From a Model File to a Cited Answer](/docs/guides/model-to-answer).

## Core design principles

1. **One portable file**: The `.aildb` file holds the vectors, the metadata, the text, a copy of each indexed file, and the configuration. To take an index to another machine, copy the file.
2. **Zero daemons**: The commands, the desktop window and the MCP server read the index from disk and exit when they are done.
3. **Built-in embeddings**: Name a GGUF model file once. aildb computes the embeddings offline, on CPU, Vulkan, CUDA, or Apple Metal.
4. **More than text**: Every result says where it is in its file: lines, a page, cells, a paragraph, or a time interval. A directory index reads:
   - plain text, PDF files, Excel workbooks and Word documents;
   - PNG and JPEG pictures and the scenes of videos, with a model that embeds images;
   - what is said in recordings and videos, with a `whisper.cpp` speech model.
5. **Crash-safe and lock-free for readers**: Writers append segments and publish an atomic CRC-32-verified root under an advisory file lock. Readers take no locks and never see partial writes.

## Two repositories, one engine

Both repositories are open source under the **Apache License 2.0**:

| Repository | What it provides |
|---|---|
| [`nighttware/aildb`](https://github.com/nighttware/aildb) | Core Rust library (`aildb` crate), single-file binary format, `llama.cpp` embedding engine, `whisper.cpp` speech engine, CLI (`aildb`), MCP server (`aildb mcp`), and `Containerfile`. |
| [`nighttware/aildb-desktop`](https://github.com/nighttware/aildb-desktop) | Native desktop client (`aildb-desktop`, built with `iced`) that embeds the `aildb` library directly, plus the cross-platform GPU-aware installer (`aildb-installer`). |

The desktop app and the CLI read and write the same `.aildb` files.

## Four ways to use aildb

- **Desktop App (`aildb-desktop`)**: Index folders, search them in plain words, and preview each result. It also checks `.aildb` files, builds indexes from your own vectors, and writes the MCP configuration for you to copy.
- **Command Line (`aildb`)**: `index`, `search`, `build`, `embed`, `devices`, `check`, `compact`, `original` and `restore`, with output in JSON Lines for scripts and CI.
- **MCP Server (`aildb mcp`)**: Gives **Claude Code**, **Codex** and other AI clients a `search` tool over an indexed folder or an `.aildb` file.
- **Rust Library (`aildb`)**: Vector search, directory indexing and GGUF embeddings inside your own program.

## Next steps

- [Install aildb](/docs/getting-started/installation) using the guided installer, silent CLI mode, or from source.
- Follow the [5-Minute Quick Start](/docs/getting-started/quickstart) to index and search your first project.
