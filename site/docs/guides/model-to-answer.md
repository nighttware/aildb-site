---
title: "Local RAG: from a GGUF model to a cited answer"
description: "A walkthrough of local retrieval-augmented generation with aildb: index with the right prefixes, read the score, and get answers that name their source."
---

# From a Model File to a Cited Answer

aildb retrieves: it embeds a question, finds the nearest passages and returns them with where each one is. It does not write answers. This walkthrough goes from a GGUF model file to an answer that names its source, with the answer written by your AI client or by a model you run yourself.

## 1. Index with the prefixes of your model

An embedding model is trained with a text before each document and each query, and aildb adds none by itself: you give them once, when the index is made, and they are kept in it. The two models that `aildb-installer` offers ask for different ones ([Embeddings & GPU](/docs/guides/embeddings-gpu)):

::: code-group

```bash [nomic-embed-text v1.5]
aildb index ~/notes \
  -m ~/models/nomic-embed-text-v1.5.Q4_K_M.gguf \
  --document-prefix "search_document: " \
  --query-prefix "search_query: "
```

```bash [Qwen3-Embedding-0.6B]
aildb index ~/notes \
  -m ~/models/Qwen3-Embedding-0.6B-Q8_0.gguf \
  --query-prefix "Instruct: Given a web search query, retrieve relevant passages that answer the query
Query:"
```

:::

Qwen3-Embedding has nothing before a document, so `--document-prefix` is not given, and its query prefix is two lines: the line break is inside the quotes. A wrong or missing prefix does not fail: it quietly lowers the quality of every search.

## 2. Search, and read the score for what it is

```bash
aildb search ~/notes --text "how long are the daily backups kept?" -k 4 --data
```

```json
{"rank":1,"score":0.8731268,"name":"backup.md:9-14","fields":{"end":14,"language":"markdown","path":"backup.md","start":9},"source":{"path":"backup.md","format":"text","lines":[9,14]},"data":"..."}
```

A result has a `name` (`path:start-end`: lines of a text, or the page of a PDF file), its `fields`, its `source` (aildb 0.4.0: the file and the place in it, whatever its format), and the text of the passage as `data` (`text` in the results of the MCP tool). The `score` is the cosine similarity of the passage to the question: higher is nearer. In theory 1 is the most; the engine sums in 32-bit numbers, so a score can come out a last digit above it, such as `1.0000001`, and is still a valid result: do not reject a score for being over 1.

It is **not a probability**. It compares results of one model on one collection: the same number means different things with another model. In the engine's evaluation no threshold separated the questions that nothing answers from those with an answer, so `--min-score` (aildb 0.3.2) is opt-in and has no default. Use it only with a value you measured on your own questions.

## 3. Give the search to an AI client

::: code-group

```bash [Claude Code]
claude mcp add aildb -- /path/to/aildb mcp -d ~/notes
```

```toml [Codex (~/.codex/config.toml)]
[mcp_servers.aildb]
command = "/path/to/aildb"
args = ["mcp", "-d", "/home/you/notes"]
```

:::

The server exposes one tool, `search`, which refreshes the index and returns the same results ([MCP Server Integration](/docs/guides/mcp-integration)). The model stays loaded between calls.

## 4. Ask for the source, and for "I do not know"

The client's model writes the answer from the passages. Tell it, in its instructions or in your question, to:

- answer **only** from the passages that `search` returned;
- name the passage of each statement by its `name`, for example `[backup.md:9-14]`;
- say that it does not know when no passage has the answer.

A name in brackets says where a statement was taken from, not that the passage says it: open the file at those lines to check what matters. When a result comes from a PDF file with pages that could not be read, the tool says which pages are missing.

## 5. Or generate with a model of your own

The same passages can be given to any model that generates text. The engine's repository has this as an example: `make answer MODEL=… GENERATOR=… LLAMA=…` indexes 24 technical notes in Portuguese, searches them for seven questions, three of which no note answers, gives the four nearest passages to `llama-completion` of llama.cpp, and checks that each answer names the right passage or, where the generator has no evidence, is "I do not know" and nothing else, as its instructions ask.

With Qwen3-4B (4-bit) as the generator on the processor, on an Intel Core i7-12700H with an NVIDIA GeForce RTX 3050 Laptop GPU of 4 GB (`docs/evaluation.md` of aildb, 2026-12-15):

| Embedding model | The search found the passage of | Answers that followed the instructions | A search | A generation |
|---|---|---|---|---|
| nomic-embed-text, 4-bit, processor | 2 of 4 | 3 of 7 | 16.0 ms | 33.7 s |
| nomic-embed-text, 4-bit, processor, generator told not to think first | 2 of 4 | 6 of 7 | 14.4 ms | 12.2 s |
| Qwen3-Embedding, 8-bit, graphics card | 4 of 4 | 4 of 7 | 48.6 ms | 24.7 s |

Retrieval takes milliseconds and generation takes seconds. The two columns measure different things. The first is the search: whether the passage that answers was among the four given to the generator. The second is the generator: whether it did what it was told. Every question whose passage the search found was answered with the name of that passage, in every run. Where it had no evidence, the generator never gave a fact of its own but once; yet the one that thinks first mostly wrote "I do not know" followed by a sentence on why, which its instructions do not ask for and the check does not read, so those answers count against it: that is all that the 3 of 7 and the 4 of 7 lack. What the search does not find, no generator answers: at best it says so, and in one run it answered from an unrelated passage and cited it.
