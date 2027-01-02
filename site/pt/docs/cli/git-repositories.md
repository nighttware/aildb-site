---
title: "Indexar um repositório Git sem clonar antes"
description: "O aildb index -r cria um índice pesquisável de um repositório Git a partir do endereço, atualiza no próximo commit e guarda os arquivos para restaurar depois."
---

# Repositórios Git

```bash
aildb index -r https://github.com/nighttware/aildb -m /caminho/para/modelo.gguf
aildb search aildb.aildb --text "where is the file lock acquired?" -k 5 --data
```

O primeiro comando grava `aildb.aildb` no diretório atual; o segundo pesquisa nele em palavras.

## O que é preciso

- **Git** instalado.
- **Um modelo de embeddings** em GGUF, como para um [diretório](/pt/docs/cli/directory-indexing). As outras opções do `aildb index` são as mesmas.

## O endereço

`-r` aceita o que o `git clone` aceita:

| Forma | Exemplo |
|---|---|
| HTTPS | `https://github.com/nighttware/aildb` |
| SSH | `git@github.com:nighttware/aildb.git` |
| Um caminho | `/caminho/para/repositorio` |

Em um repositório privado, o Git usa a chave SSH ou o gerenciador de credenciais que já tem, ou pergunta no terminal. Nome e senha em um endereço `https` não são guardados no índice nem impressos.

## O arquivo

O índice é `NOME.aildb`, com o nome do repositório. `-o` indica outro:

```bash
aildb index -r https://github.com/nighttware/aildb -o /caminho/para/indice.aildb -m /caminho/para/modelo.gguf
```

O Git baixa o último commit do branch padrão para um diretório temporário, removido ao fim da execução. Os bytes são os do commit: um arquivo do Git LFS é o seu ponteiro, e submódulos não são baixados.

## Atualizar

O mesmo comando atualiza o índice, e `-m` pode ser omitido:

```bash
aildb index -r https://github.com/nighttware/aildb
```

Quando o índice já é do último commit, nada é baixado. Caso contrário, só os arquivos que mudaram passam pelo modelo. Uma busca não o atualiza.

## Recuperar os arquivos

```bash
aildb restore aildb.aildb -o /tmp/aildb
```

O índice guarda os arquivos do commit, a menos que tenha sido criado com `--store off`. O diretório precisa ser novo ou estar vazio.

## Na janela

No aildb-desktop, o ícone de ramificação acima das fontes faz o mesmo: veja [a tela Index](/pt/docs/desktop/views#um-repositorio-git).
