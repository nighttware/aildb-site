---
title: "aildb-desktop views: Search, Index, Browser, Build, MCP"
description: "A tour of the five views of aildb-desktop: semantic search with previews of text, pictures, sheets and video scenes, indexing, file checks, builds and MCP snippets."
---

# Desktop Views Guide

`aildb-desktop` organizes every workflow into five dedicated views accessible from the left sidebar.

## 1. Search

Ask a source a question and read what it has, one question under another.

<ThemeImage
  dark="/images/shots/search-feed-dark.png"
  light="/images/shots/search-feed-light.png"
  alt="aildb-desktop Search view with document preview"
  caption="Search view in dark and light modes, showing the records found for each question and the preview of one."
/>

- **Directory targets**: Enter plain words in the bar at the bottom, which names the source that is asked. By default, `aildb-desktop` refreshes changed files in the directory before scoring (matching `aildb search DIRECTORY --text`) and keeps the GGUF model loaded in memory between searches of the same directory.
- **File targets (`.aildb`)**: Enter a comma-separated query vector such as `0.25, -1.0, 0.5`.
- **Search by picture**: in a directory indexed with a projector, choose a PNG or JPEG file with **Picture**, or drop it on the window, to find what is like it. A search is of words or of a picture, not of both.
- **Options**: opens a row over the buttons of the bar to configure:
  - **Limit (`-k`)**: Maximum hits returned.
  - **Filters (`-f`)**: One or more metadata filter expressions (e.g. `language=rust`, `path^=src/`).
  - **Recall (`-r`)**: Optional recall share `(0, 1]` for grouped indexes.
  - **No refresh (`--stale`)**: Skip filesystem checks and search the existing `.aildb` immediately.
  - **Least score**: Optional. When no result reaches it the turn says so, and **Show them anyway** lists the ranked results below it.
- **What a result is worth**: under the last turn, a line explains the score — a similarity within one model and one collection, not a probability. A turn says when the index could not be refreshed because another writer held it, and a result from a PDF file with unread pages says which pages. The preview joins wrapped prose lines, scrolls code, and has **Copy** (the passage under its file and line or page range) and **Open file**.
- **History**: each source keeps its own questions while the window is open; a question you send goes to the top of the view and stays there while you scroll its records. **New search** begins again. The options that are set are written under the bar, with one **Clear**.
- **Results & preview**: Under each question is how many records were found and with which model, and then a row for each: its rank, the file, its place and its language, a text snippet, and its score. Click any row to open or update the right-hand preview pane.
- **A preview for each format**: the place of a result is what the engine says of the record — the lines of a text, the page of a PDF file, the sheet and cells of a workbook, the heading and paragraphs or table rows of a Word document, the width and height of a picture. The preview draws it accordingly: a picture fitted to the pane, with **Zoom** and **Fit**; the rows of a sheet or of a table as a grid whose headings stay in view; a passage of a document under its heading. The row of a picture has it small at its left. They are read from the copy of the file that the index keeps, so an index moved away from its directory still shows them.
- **Recordings and videos**: a result has an interval where another has lines — `speech, 0:01:05–0:01:20` with what was heard as its text, or `scene, 0:02:00–0:02:30` with `frame at 0:02:01`. The preview of a scene draws its frame as the video is shown. Every frame before it is decoded, so the frame of a late scene of a long video takes a while.
- **What the index left out**: a turn says how many pictures were left out because the model has no projector, how many recordings and videos because the index has no speech model, the files a reader could not read, and the tracks that were not read whole.
- **Re-run with updated options**: Submit an empty question after modifying options to re-run your last query.

## 2. Index

Configure and run incremental directory indexing.

<ThemeImage
  dark="/images/shots/index-dark.png"
  light="/images/shots/index-light.png"
  alt="aildb-desktop Index view"
  caption="Index view with GGUF model settings, the projector and the speech model, chunking parameters, and what the last run did."
/>

- **Embedding Model**: Enter or **Browse** for a GGUF model file, plus optional `Document prefix` and `Query prefix` (e.g. `search_document: ` and `search_query: ` for `nomic-embed-text`).
- **Projector of a model of images** (optional): with it the pictures of the directory and the scenes of its videos are indexed, as `--projector` does.
- **Model of speech of whisper.cpp** (optional): with it what is said in recordings and videos is indexed, as `--speech-model` does. While a recording is heard the progress line says how much was, as `1:02:05 heard`.
- **Computed on**: the device that embeds, among those the engine finds (as `aildb devices` lists them), or the one llama.cpp chooses.
- **A directory without an index** opens on this view, pre-filled with the installer's model or the one used last, with a line saying which and why.
- **Chunking & Storage**:
  - `Lines per chunk` (default `40`) and `Bytes per chunk` (default `1500`).
  - **Keep text** (`--store`), **Groups** (`--groups`), and **8-bit integers** (`--int8`).
- **Live progress & resumable Stop**: Click **Index directory** to embed files with a live progress bar and file/chunk counters. Clicking **Stop** halts cleanly before the next 1,024-chunk batch; everything already published remains valid in `.aildb`, and the next run resumes from the remaining files.
- **Last run**: Once complete, the top of the view says in sentences what the run did: the day of the run, the passages and files of the index and its size, what was new, changed and gone, what the model embedded, the PDF files some of whose pages were not read and the files that could not be read with why, for how long the run heard, and the tracks of recordings and videos that were not read whole.

## 3. Browser

Verify file integrity and inspect every record inside an index.

<ThemeImage
  dark="/images/shots/browser-dark.png"
  light="/images/shots/browser-light.png"
  alt="aildb-desktop Browser view"
  caption="Browser view displaying full CRC-32 validation stats alongside paginated record inspection."
/>

- Runs the exact same full-file validation as `aildb check`, displaying dimension, measure, active/removed records, segment count, groups, `int8` segments, sequence number, file bytes, tail bytes, and root section sizes.
- Lists records **200 per page** with chevron navigation controls that page smoothly without re-running the integrity check.
- Click any record to inspect it in the right-hand preview pane, drawn as in **Search**: text, a picture, cells, a passage, or the frame of a scene. Click **Check file** to re-verify on demand.

## 4. Build

Create standalone `.aildb` files from precomputed vectors and JSON Lines metadata.

<ThemeImage
  dark="/images/shots/build-dark.png"
  light="/images/shots/build-light.png"
  alt="aildb-desktop Build view"
  caption="Build view for compiling portable .aildb files from JSONL records and optional binary32 vectors."
/>

- Choose a **Records (JSON Lines)** file, an optional **Vectors (binary32)** file, and the **Output index file** path using file picker buttons.
- Select vector **Dimension** (inferred from records when inline vectors are present), distance **Measure** (`cosine`, `l2`, or `dot`), and enable **8-bit integers** and/or **Groups**.
- Once built, the new `.aildb` file automatically becomes the active target in the sidebar.

## 5. MCP

Connect the active directory or index file to AI coding agents without typing paths by hand.

<ThemeImage
  dark="/images/shots/mcp-dark.png"
  light="/images/shots/mcp-light.png"
  alt="aildb-desktop MCP view"
  caption="MCP view generates shell-safe copyable configurations for Claude Code, Codex, and generic MCP clients."
/>

Provides three snippets, each with a **Copy** button that confirms:

1. **Claude Code**: A shell-escaped `claude mcp add` command (POSIX single quotes on Linux/macOS; PowerShell-safe single quotes on Windows so backslashes and `$` are preserved).
2. **Codex (`~/.codex/config.toml`)**: Ready-to-paste TOML block.
3. **JSON (`mcpServers`)**: Standard JSON configuration block for other MCP-compatible clients.

The generated command automatically resolves the sibling `aildb` executable installed next to `aildb-desktop` when present, falling back to `aildb` on `PATH`.
