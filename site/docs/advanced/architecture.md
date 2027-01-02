---
title: "aildb architecture: how the engine indexes and searches"
description: "The parts of the aildb engine and what each does: how a file becomes vectors, how the index is kept in one file, and how a search finds the nearest records in it."
---

# Architecture

The embedding engine and the speech engine are linked into the executable, and an index is one file. No part of aildb stays running: a command opens the index, does its work and ends, and the MCP server lives as long as the agent that started it.

## Components

Choose a component to see what it does, or a run to see the order it passes them in.

<ArchitectureMap />

## An index run

1. The files of the directory are listed. Those whose length and time have not changed are passed over, and of the others those whose SHA-256 has not.
2. The reader of its format cuts each file into chunks. A PDF file gives pages, a workbook rows, a video its scenes and what is said in it.
3. The model gives a vector for each chunk. With the measure `cosine`, which the index of a directory has, it is stored with the length 1.
4. About every 1,024 chunks the writer adds a segment to the file and then a root that names it. A run that is ended keeps what it has published.
5. The records of files that changed or are gone are taken out by the root, and their bytes stay in the file until a compaction.

[Directory Indexing](/docs/cli/directory-indexing) has the options and the formats.

## The file

A file is a header and then blocks, one after another. This one was written by a first run and added to by a second, and a third was ended before its root was whole.

<FileBlocks />

Nothing that was published is written again: a run adds to the end, and a reader keeps the index it opened. [File Format & Durability](/docs/advanced/format-durability) has the layout and what an interruption leaves.

## A search

The picture is a small index computed in this page by the rules of the engine: the measure is `l2`, the vectors have two dimensions, and the 5 nearest records are asked for. A circle is a group, drawn with its radius around its mean.

<SearchSteps />

- **Exact** is what a search does without an option. Groups and integers change how much of the file it reads, and not its result.
- **`--recall`** reads fewer groups and may miss records. It reads more groups for a question that is unlike the records.
- **`--probes`** reads a number of groups of each segment that does not depend on the question.

An index without groups is read whole, and one without integers is scored from its vectors. [Performance & Benchmarks](/docs/advanced/performance) has the times of each.
