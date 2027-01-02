---
title: "Index a Git repository without cloning it by hand"
description: "aildb index -r makes a searchable index of a Git repository from its address, refreshes it at the next commit, and keeps the files so they can be restored."
---

# Git Repositories

```bash
aildb index -r https://github.com/nighttware/aildb -m /path/to/model.gguf
aildb search aildb.aildb --text "where is the file lock acquired?" -k 5 --data
```

The first command writes `aildb.aildb` in the current directory; the second searches it in words.

## What is needed

- **Git** installed.
- **An embedding model** in GGUF, as for a [directory](/docs/cli/directory-indexing). The other options of `aildb index` are the same.

## The address

`-r` takes what `git clone` takes:

| Form | Example |
|---|---|
| HTTPS | `https://github.com/nighttware/aildb` |
| SSH | `git@github.com:nighttware/aildb.git` |
| A path | `/path/to/repository` |

For a private repository, Git uses the SSH key or the credential helper it already has, or asks on the terminal. A name and a password in an `https` address are neither kept in the index nor printed.

## The file

The index is `NAME.aildb`, by the name of the repository. `-o` names another:

```bash
aildb index -r https://github.com/nighttware/aildb -o /path/to/index.aildb -m /path/to/model.gguf
```

Git fetches the last commit of the default branch to a temporary directory, which is removed when the run ends. The bytes are those of the commit: a file of Git LFS is its pointer, and submodules are not fetched.

## Refresh

The same command refreshes the index, and `-m` can be left out:

```bash
aildb index -r https://github.com/nighttware/aildb
```

When the index is of the last commit already, nothing is fetched. Otherwise only the files that changed are embedded. A search does not refresh it.

## Get the files back

```bash
aildb restore aildb.aildb -o /tmp/aildb
```

The index keeps the files of the commit, unless it was made with `--store off`. The directory must be new or empty.

## In the window

In aildb-desktop, the branch icon over the sources does the same: see [the Index view](/docs/desktop/views#a-git-repository).
