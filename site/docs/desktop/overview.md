---
title: "aildb-desktop: workspace, sources and settings"
description: "How the aildb-desktop window is laid out, how folders and .aildb files are added as sources, and what the settings file gui.json keeps on each system."
---

# Workspace & Settings

`aildb-desktop` is a native desktop application built with `iced`. It links the `aildb` Rust library directly into the binary — it spawns no background server and executes indexing, searching, verification, and builds on dedicated worker threads.

## Startup & layout

- **Always starts on Search**: Whether or not a target is selected, the window opens on the **Search** view so you can begin typing immediately.
- **Quick path entry**: When no source is active, pasting a valid directory or `.aildb` file path into the field of the question opens it directly.
- **Collapsible sidebar**: Toggle the left sidebar from the top bar. It holds:
  - **Tools**: the five views, `Search`, `Index`, `Browser`, `Build`, and `MCP`.
  - **Sources**: the folders and files that are open, with icon actions to open a folder dialog, open an `.aildb` file dialog, or enter a path inline.
  - **Theme switch** at the bottom, between **Dark mode** and **Light mode**, over the versions of the window and of the engine.
- **Top bar**: The name and the path of the active source, and at the right what is being done or how it ended. When something fails, the whole reason is written under the bar.

## Managing sources

Each source in the sidebar is either:
- **A directory** (folder icon): Indexed with `aildb index` into `DIRECTORY/.aildb` and searched in natural language.
- **An index file** (database icon): Any standalone `.aildb` file (for example built with `aildb build`) searched by numeric vector.

Actions on each source item:
- **Click** to make it the active target.
- **Pin** to keep it permanently at the top of the sidebar.
- **Remove (`×`)** to drop it from the sidebar list. This **never deletes files from disk**.

::: info Concurrency guard
While an indexing or build job is running, buttons that launch conflicting work are disabled. Opening another source or removing the active source cleanly signals the running index job to stop at its next checkpoint so already-published segments remain intact.
:::

## Configuration file (`gui.json`)

`aildb-desktop` stores your source list, active source, light/dark preference, and default embedding model in `gui.json`:

| System | Path |
|---|---|
| **Linux** | `$XDG_CONFIG_HOME/aildb/gui.json` or `~/.config/aildb/gui.json` |
| **Windows** | `%APPDATA%\aildb\gui.json` |
| **macOS** | `~/Library/Application Support/aildb/gui.json` |

### What `gui.json` persists

- All **pinned** targets plus the **12 most recently opened** unpinned targets.
- The active target path and UI theme (`light: true | false`).
- An optional default `model` entry (`file`, `document_prefix`, `query_prefix`, and where the installer wrote them `name` and `card`) written by `aildb-installer` for the model it fetched or was given. It also has `projector`, the projector of a model that embeds images, and `speech_model`, the speech model the installer fetched.
- `still`: write `"still": true` by hand to keep the light from passing over the words of a running job and over the theme switch. The window has no control for it.
- `last`, the model and prefixes of the directory indexed last, and `device`, the device chosen in **Index**.
  - For a directory without an index yet, the **Index** view pre-fills its inputs from `model` (if the model file still exists on disk) and otherwise from `last`, and says which of the two it is.
  - For a directory that already has a `.aildb` index, the **Index** view displays the configuration stored inside that index instead.

Updates to `gui.json` are written atomically via a sibling temporary file. If the file is missing or corrupt, `aildb-desktop` safely treats the launch as a first run.

## Command-line flags

`aildb-desktop` is strictly a GUI binary and exposes only two informational flags:

```bash
aildb-desktop --version   # print version and exit 0
aildb-desktop --help      # print usage and exit 0
```

Any other argument exits with status `2`. On Windows, `aildb-desktop` is built as a Windows desktop subsystem executable and opens no console window.
