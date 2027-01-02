---
title: "aildb-desktop views: Search, Index, Browser, Build, MCP"
description: "A tour of the five views of aildb-desktop: semantic search with previews of text, pictures, sheets and video scenes, indexing, file checks, builds and MCP snippets."
---

# Desktop Views Guide

## 1. Search

<ThemeImage
  dark="/images/shots/search-feed-dark.webp"
  light="/images/shots/search-feed-light.webp"
  alt="aildb-desktop Search view with document preview"
/>

### Ask

- **A directory** is searched in plain words. New and changed files are read before the search.
- **An `.aildb` file** of a directory or a repository is searched in plain words too, as it is and without a refresh. One that was built from vectors is searched by a vector: `0.25, -1.0, 0.5`.
- **A picture** can be the question when the index was made with a projector: choose a PNG or JPEG file with **Picture**, or drop it on the window.
- **New search** clears the questions of the source. They are kept only while the window is open.

### Results

The question you send goes to the top, with its results under it. Each one has the file, the place in it, a snippet and the score. Click a result to open its preview.

The score compares results of one model in one collection. It is not a probability.

A notice appears with the results when:

- the index could not be refreshed, because another process was writing it;
- pictures were left out for lack of a projector, or recordings and videos for lack of a speech model;
- a file, a page of a PDF file or a track of a recording or video could not be read.

### Preview

The preview comes from the copy of the file kept in the index, so it works even when the original folder is gone. An index made with the text off (`--store off`) keeps no copy to show.

| Format | What it shows |
|---|---|
| Text and code | The passage and its lines |
| PDF | The passage and its page |
| Excel | The cells, in a grid with the headings in view |
| Word | The passage or the table, under its heading |
| Picture | The picture, with **Zoom** and **Fit** |
| Recording | What was said and its interval, such as `0:01:05–0:01:20` |
| Video | The frame of the scene. It can take a while late in a long video |

**Copy** copies the passage with its file and place. **Open file** opens the file.

### Options

| Option | What it does | In the CLI |
|---|---|---|
| **Limit** | The most results shown | `-k` |
| **Filters** | Only results with these metadata, such as `language=rust` or `path^=src/` | `-f` |
| **Recall** | On an index with groups, trades some accuracy for speed. From 0 to 1 | `-r` |
| **No refresh** | Searches without reading the changed files | `--stale` |
| **Least score** | Shows only results with this score or more. When there are none, **Show them anyway** lists the others | `--min-score` |

To repeat the last question with other options, change them and press **Search** with the field empty. **Clear** removes the options.

## 2. Index

<ThemeImage
  dark="/images/shots/index-dark.webp"
  light="/images/shots/index-light.webp"
  alt="aildb-desktop Index view"
/>

A directory without an index opens here, with the model of the installer or the one used last already filled in.

- **Embedding model**: the GGUF file and the prefixes it asks for. For `nomic-embed-text` they are `search_document: ` and `search_query: `.
- **Projector of a model of images** (optional): also indexes the pictures and the scenes of videos.
- **Model of speech of whisper.cpp** (optional): also indexes what is said in recordings and videos.
- **Computed on**: the device that computes the embeddings.
- **Chunking and storage**: the size of each chunk (`40` lines and `1500` bytes by default), and whether the index keeps the text, groups and 8-bit integers. See [Directory Indexing](/docs/cli/directory-indexing).

**Index directory** starts the run. **Stop** ends it before the next batch of 1,024 chunks; what was indexed is kept, and the next run goes on from there.

At the end, **Last run** says what was indexed and lists the files that could not be read, with the reason.

### A Git repository

The branch icon over the sources opens a form that makes the index of a repository that is not on the disk:

1. Type the address or the path of the repository.
2. Check the **File of the index** and the model, which are already filled in. Another model has fields for its own prefixes.
3. Press **Index repository**.

Unless you name another, the file goes to the `repositories` folder:

| System | Folder |
|---|---|
| Linux | `~/.local/share/aildb/repositories` |
| macOS | `~/Library/Application Support/aildb/repositories` |
| Windows | `%LOCALAPPDATA%\Programs\aildb\repositories` |

Git must be installed. It fetches the last commit, and the copy is removed when the run ends. **Stop** takes effect once the copy is there. The index becomes the active source, and **Index repository** in this view refreshes it.

A name and a password in the address are not kept. To refresh an index that needs them, type the address again in the form with the same file: it keeps the settings it was made with.

For a result of a repository there is no **Open file**, since its files are not on the disk.

## 3. Browser

<ThemeImage
  dark="/images/shots/browser-dark.webp"
  light="/images/shots/browser-light.webp"
  alt="aildb-desktop Browser view"
/>

Opening an index here checks the whole file, as `aildb check` does, and shows its numbers. **Check file** checks it again.

The records are listed 200 to a page. Click one to see its preview.

- **Restore files** writes the files that the index keeps to a new or empty folder, and lists those it has no bytes of.
- **Compact** writes the index again without what was removed from it.
- **Compress files** appears for an index of version 1 of the format that keeps files. It asks first: an older aildb does not read the index afterwards, and it cannot be undone.

## 4. Build

<ThemeImage
  dark="/images/shots/build-dark.webp"
  light="/images/shots/build-light.webp"
  alt="aildb-desktop Build view"
/>

Makes an `.aildb` file from vectors you already have:

1. Choose the **Records (JSON Lines)** file and, if the vectors are not in it, the **Vectors (binary32)** file.
2. Choose where to save it, in **Output index file**.
3. Set the **Dimension**, which is inferred when the vectors are in the records, and the **Measure**: `cosine`, `l2` or `dot`.
4. For a large index, turn on **8-bit integers** and **Groups**.

The new file becomes the active source. The format of the records is in [Custom Indexes & Filters](/docs/cli/custom-indexes).

## 5. MCP

<ThemeImage
  dark="/images/shots/mcp-dark.webp"
  light="/images/shots/mcp-light.webp"
  alt="aildb-desktop MCP view"
/>

Copy the configuration of your client:

- **Claude Code**: the `claude mcp add` command, for the shell of Linux and macOS, or for PowerShell on Windows.
- **Codex**: the block for `~/.codex/config.toml`.
- **JSON (`mcpServers`)**: for other MCP clients.

For an `.aildb` file that names its model, the command has the model too, and the agent asks in words.

The command uses the `aildb` installed beside the window or, without it, the one on `PATH`.
