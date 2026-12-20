---
title: "Servidor MCP do aildb para Claude Code, Codex e agentes de IA"
description: "Use o aildb mcp para dar ao Claude Code, ao Codex ou a qualquer cliente MCP uma busca semântica local nas suas pastas, via stdio e sem daemon."
---

# Servidor MCP para Agentes de IA

`aildb mcp` executa um servidor local do **Model Context Protocol (MCP)** em `stdin`/`stdout` usando o próprio executável `aildb`. Não há daemon separado: o cliente de IA inicia `aildb mcp` durante a sessão, mantendo o modelo GGUF carregado e o `.aildb` mapeado em memória entre chamadas.

## Modos do servidor

```bash
# Servir um diretório indexado (consultas em palavras, atualiza arquivos modificados)
aildb mcp -d /caminho/para/repositorio [--stale] [-t N] [--gpu-layers N] [--device NAME]

# Servir um snapshot .aildb avulso (consultas por vetor, ou por texto com -m)
aildb mcp -s /caminho/para/index.aildb [-m MODELO [--query-prefix TEXTO]] [-t N] [--gpu-layers N] [--device NAME]
```

### Estado mantido entre chamadas

- O modelo GGUF é carregado **uma única vez na inicialização**, eliminando latência de carregamento a cada busca do agente.
- Antes de cada chamada, o servidor verifica se o arquivo mudou e remapeia automaticamente em caso de append, compactação ou reconstrução com novo modelo por outro processo.
- No modo `-d` (sem `--stale`), cada consulta atualiza incrementalmente arquivos alterados antes de buscar. Se outro processo estiver com `.aildb.lock`, a chamada não bloqueia e busca a última raiz publicada.

## Ferramenta exposta: `search`

Versões do protocolo MCP suportadas: `2025-06-18`, `2025-03-26` e `2024-11-05`.

### Argumentos de entrada

| Argumento | Tipo | Descrição |
|---|---|---|
| `query` | `string` | Consulta em linguagem natural (usado com `-d`, ou `-s` com `-m`). |
| `vector` | `number[]` | Vetor numérico (usado com `-s` sem `-m`). |
| `limit` | `integer` | Limite de resultados (`1..=100`, padrão `10`). |
| `filters` | `string[]` | Filtros opcionais (`language=rust`, `path^=src/`, `start>=100`). |
| `recall` | `number` | Fração de recall opcional em `(0, 1]` para índices agrupados; exato se omitido. |
| `min_score` | `number` | Pontuação mínima opcional, como `--min-score` (aildb 0.3.2): apenas resultados com pelo menos essa pontuação, que podem ser nenhum. Não vale para índice `l2`. |

### Resposta (`structuredContent` + texto)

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

Desde o aildb 0.4.0 cada resultado de um diretório tem `source`, o mesmo objeto que o `aildb search` imprime: o arquivo, o formato em que foi lido e o lugar nele ([a origem de um resultado](/pt/docs/cli/directory-indexing#the-source-of-a-result)). O texto do resultado diz isso em palavras sob o nome do registro, por exemplo `prices.xlsx (xlsx): sheet "Prices", cells A2:F40`. `text` é `null` para uma imagem e para uma cena de vídeo, que não têm texto. Nenhum byte de um arquivo vai em um resultado: a imagem, a pasta de trabalho ou o documento está no índice como seu original, que o `aildb original` grava.

Desde o aildb 0.3.2, quando um resultado vem de um PDF com páginas que não puderam ser lidas, o `structuredContent` também traz `partial`, com cada arquivo nessa situação e os números das páginas (`{"path":"manuals/pump.pdf","pages":[2,17]}`), e o texto avisa: uma resposta tirada desse arquivo pode não ter o que essas páginas dizem. Do mesmo modo, desde o aildb 0.4.0, um resultado de uma gravação ou de um vídeo do qual uma trilha não foi lida por inteiro vem com `incomplete`: o `path`, a `track` (`sound` ou `pictures`) e o `reason` de cada arquivo nessa situação.

## Conectando aos clientes de IA

Indexe seu repositório uma vez (`aildb index /caminho/para/repositorio -m /caminho/para/modelo.gguf`), ou use a aba **MCP** do `aildb-desktop` para copiar os comandos já formatados.

::: code-group

```bash [Claude Code]
claude mcp add aildb -- /caminho/para/aildb mcp -d /caminho/para/repositorio
```

```toml [Codex (~/.codex/config.toml)]
[mcp_servers.aildb]
command = "/caminho/para/aildb"
args = ["mcp", "-d", "/caminho/para/repositorio"]
```

```json [JSON genérico (mcpServers)]
{
  "mcpServers": {
    "aildb": {
      "command": "/caminho/para/aildb",
      "args": ["mcp", "-d", "/caminho/para/repositorio"]
    }
  }
}
```

:::

::: tip Execuções não-interativas do Codex (`codex exec`)
O Codex interativo pede confirmação antes de chamar ferramentas MCP. Em `codex exec`, passe `--approve-for-me` para que a chamada não seja recusada.
:::

## Cliente no Windows com binário Linux no WSL

Quando o cliente roda no Windows e o repositório + binário `aildb` estão no WSL, use `wsl.exe` como comando:

```bash
claude mcp add aildb -- wsl.exe -d Ubuntu -- /caminho/para/aildb mcp -d /caminho/para/repositorio
```

::: warning Timeout de inicialização fria no WSL
Clientes com timeout curto (como `startup_timeout_sec` no Codex) podem descartar o servidor se a distribuição WSL precisar iniciar do zero. Configure um timeout adequado ou mantenha o WSL ativo.
:::

## Registro automático pelo instalador

O `aildb-installer` registra o `aildb` automaticamente nos CLIs `claude` e `codex` detectados quando você informa um diretório na etapa **Options** ou via `--mcp DIRETORIO`:

```bash
./aildb-installer --silent --accept-licences --mcp ~/src/my-project
```

O instalador usa `claude mcp add --scope user` / `codex mcp add` (sem editar arquivos internos do cliente manualmente) e remove esses registros de forma limpa ao rodar `--uninstall`.
