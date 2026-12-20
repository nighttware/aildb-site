---
title: "aildb MCP server for Claude Code, Codex and AI agents"
description: "Run aildb mcp to give Claude Code, Codex or any MCP client a local semantic search tool over your folders, over stdio, with no daemon and the model kept loaded."
---

# MCP Server Integration

`aildb mcp` runs a local **Model Context Protocol (MCP)** server over `stdin`/`stdout` using the same `aildb` executable. There is no separate daemon: your AI client spawns `aildb mcp` for the duration of a session, keeping the GGUF model loaded and the `.aildb` file memory-mapped between tool calls.

## Server modes

```bash
# Serve an indexed directory (natural-language queries, auto-refreshes changed files)
aildb mcp -d /path/to/repository [--stale] [-t N] [--gpu-layers N] [--device NAME]

# Serve a standalone .aildb snapshot (vector queries, or text queries with -m)
aildb mcp -s /path/to/index.aildb [-m MODEL [--query-prefix TEXT]] [-t N] [--gpu-layers N] [--device NAME]
```

### Live state between tool calls

- The GGUF embedding model is loaded **once at startup**, eliminating cold-load latency across consecutive agent queries.
- Before every call, `aildb mcp` checks the index file and re-maps it if another process appended segments, compacted it, or rebuilt it with a new model.
- In `-d` mode (without `--stale`), each search incrementally refreshes modified files before scoring. If another process holds `.aildb.lock`, the call does not block and searches the latest published root.

## Exposed tool: `search`

Supported MCP protocol versions: `2025-06-18`, `2025-03-26`, and `2024-11-05`.

### Input arguments

| Argument | Type | Description |
|---|---|---|
| `query` | `string` | Search query in words (used with `-d`, or `-s` with `-m`). |
| `vector` | `number[]` | Query vector (used with `-s` when no `-m` model is given). |
| `limit` | `integer` | Maximum results (`1..=100`, default `10`). |
| `filters` | `string[]` | Optional filter strings (`language=rust`, `path^=src/`, `start>=100`). |
| `recall` | `number` | Optional recall target in `(0, 1]` for grouped indexes; exact search if omitted. |
| `min_score` | `number` | Optional least score, as `--min-score` (aildb 0.3.2): only results of at least this score, which may be none. Not for an `l2` index. |

### Response (`structuredContent` + text)

```json
{
  "results": [
    {
      "rank": 1,
      "score": 0.8731268,
      "name": "src/store/reader.rs:41-80",
      "fields": {
        "end": 80,
        "language": "rust",
        "path": "src/store/reader.rs",
        "start": 41
      },
      "text": "...",
      "source": {
        "path": "src/store/reader.rs",
        "format": "text",
        "lines": [41, 80]
      }
    }
  ]
}
```

Since aildb 0.4.0 each result of a directory has `source`, the same object that `aildb search` prints: the file, the format it was read as, and the place in it ([the source of a result](/docs/cli/directory-indexing#the-source-of-a-result)). The text of the result says it in words under the name of the record, for example `prices.xlsx (xlsx): sheet "Prices", cells A2:F40`. `text` is `null` for a picture and for a video scene, which have no text. No byte of a file is in a result: the picture, the workbook or the document is in the index as its original, which `aildb original` writes.

Since aildb 0.3.2, when a result comes from a PDF file some of whose pages could not be read, `structuredContent` also has `partial`, with each such file and its page numbers (`{"path":"manuals/pump.pdf","pages":[2,17]}`), and the text says so: an answer drawn from that file may be missing what those pages say. In the same way, since aildb 0.4.0, a result of a recording or a video of which a track was not read whole comes with `incomplete`: the `path`, the `track` (`sound` or `pictures`) and the `reason` of each such file.

## Connecting to AI clients

First index your repository once (`aildb index /path/to/repository -m /path/to/model.gguf`), or use the **MCP** tab in `aildb-desktop` to copy pre-formatted snippets.

::: code-group

```bash [Claude Code]
claude mcp add aildb -- /path/to/aildb mcp -d /path/to/repository
```

```toml [Codex (~/.codex/config.toml)]
[mcp_servers.aildb]
command = "/path/to/aildb"
args = ["mcp", "-d", "/path/to/repository"]
```

```json [Generic JSON (mcpServers)]
{
  "mcpServers": {
    "aildb": {
      "command": "/path/to/aildb",
      "args": ["mcp", "-d", "/path/to/repository"]
    }
  }
}
```

:::

::: tip Codex non-interactive runs (`codex exec`)
Interactive Codex asks for approval before calling an MCP tool. In headless `codex exec` sessions, pass `--approve-for-me` or Codex will refuse the MCP tool call.
:::

## Windows client with Linux binary in WSL

If your client runs on Windows while your repository and Linux `aildb` binary live inside WSL, invoke `wsl.exe` as the MCP command:

```bash
claude mcp add aildb -- wsl.exe -d Ubuntu -- /path/to/aildb mcp -d /path/to/repository
```

::: warning WSL cold-start timeout
Clients with a short startup timeout (such as Codex's `startup_timeout_sec`) may drop the server if the WSL distribution itself has to boot from cold. Ensure `startup_timeout_sec` allows enough time or keep the WSL distro running.
:::

## Automatic registration during installation

`aildb-installer` can register `aildb` automatically with detected `claude` and `codex` CLIs when you specify a directory in the **Options** step or via `--mcp DIRECTORY`:

```bash
./aildb-installer --silent --accept-licences --mcp ~/src/my-project
```

The installer uses `claude mcp add --scope user` / `codex mcp add` (never editing client config files directly) and removes those registrations cleanly upon `--uninstall`.
