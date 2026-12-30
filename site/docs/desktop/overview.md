---
title: "aildb-desktop: workspace, sources and settings"
description: "How the aildb-desktop window is laid out, how folders and .aildb files are added as sources, and what the settings file gui.json keeps on each system."
---

# Workspace & Settings

`aildb-desktop` is a native application that has the `aildb` library inside it: it starts no server and does not need the command line installed.

## Startup & layout

The window opens on **Search**. With no source open, paste the path of a folder or of an `.aildb` file into the question field to open it.

- **Sidebar**, which the top bar hides and shows:
  - **Tools**: the five views.
  - **Sources**: the open folders and files, with buttons to open a folder, open an `.aildb` file, or type a path.
  - The theme switch and, under it, the versions of the window and of the engine.
- **Top bar**: the active source at the left and the status of the work at the right. An error is written in full under it.

## Managing sources

Each source in the sidebar is either:
- **A directory** (folder icon): Indexed with `aildb index` into `DIRECTORY/.aildb` and searched in natural language.
- **An index file** (database icon): Any standalone `.aildb` file (for example built with `aildb build`) searched by numeric vector.

Actions on each source item:
- **Click** to make it the active target.
- **Pin** to keep it permanently at the top of the sidebar.
- **Remove (`×`)** to drop it from the sidebar list. This **never deletes files from disk**.

::: info Concurrency guard
While an indexing or build job is running, buttons that launch conflicting work are disabled. Opening another source or removing the active source signals the running index job to stop at its next checkpoint so already-published segments remain intact.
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

Updates to `gui.json` are written atomically via a sibling temporary file. If the file is missing or corrupt, the window opens as on its first run.

## Command-line flags

`aildb-desktop` takes two flags:

```bash
aildb-desktop --version   # print version and exit 0
aildb-desktop --help      # print usage and exit 0
```

Any other argument exits with status `2`. On Windows, `aildb-desktop` is built as a Windows desktop subsystem executable and opens no console window.
