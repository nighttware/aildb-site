---
title: "Servidor MCP de aildb para Claude Code, Codex y agentes de IA"
description: "Usa aildb mcp para dar a Claude Code, Codex o cualquier cliente MCP una búsqueda semántica local en tus carpetas, por stdio, sin daemon y con el modelo cargado."
---

# Integración del Servidor MCP

`aildb mcp` ejecuta un servidor local del **Model Context Protocol (MCP)** por `stdin`/`stdout` usando el mismo ejecutable `aildb`. No existe un daemon independiente: tu cliente de IA lanza `aildb mcp` durante la sesión, manteniendo el modelo GGUF cargado y el archivo `.aildb` mapeado en memoria entre llamadas.

## Modos del servidor

```bash
# Servir un directorio indexado (consultas en palabras, actualiza archivos modificados)
aildb mcp -d /ruta/al/repositorio [--stale] [-t N] [--gpu-layers N] [--device NAME]

# Servir un snapshot .aildb independiente (consultas por vector, o texto con -m)
aildb mcp -s /ruta/a/index.aildb [-m MODELO [--query-prefix TEXTO]] [-t N] [--gpu-layers N] [--device NAME]
```

### Estado persistente entre llamadas

- El modelo GGUF se carga **una sola vez al iniciar**, eliminando la latencia de arranque entre consultas sucesivas del agente.
- Antes de cada llamada, el servidor comprueba el archivo y lo remapea si otro proceso añadió segmentos, lo compactó o lo reconstruyó con otro modelo.
- En modo `-d` (sin `--stale`), cada búsqueda actualiza incrementalmente los archivos cambiados. Si otro proceso mantiene `.aildb.lock`, la llamada no se bloquea y busca en la última raíz publicada.

## Herramienta expuesta: `search`

Versiones de protocolo MCP soportadas: `2025-06-18`, `2025-03-26` y `2024-11-05`.

### Argumentos de entrada

| Argumento | Tipo | Descripción |
|---|---|---|
| `query` | `string` | Consulta en palabras (usado con `-d`, o `-s` con `-m`). |
| `vector` | `number[]` | Vector numérico (usado con `-s` sin `-m`). |
| `limit` | `integer` | Límite de resultados (`1..=100`, por defecto `10`). |
| `filters` | `string[]` | Filtros opcionales (`language=rust`, `path^=src/`, `start>=100`). |
| `recall` | `number` | Fracción de recall opcional en `(0, 1]` para índices agrupados; exacto si se omite. |
| `min_score` | `number` | Puntuación mínima opcional, como `--min-score` (aildb 0.3.2): solo resultados con al menos esa puntuación, que pueden ser ninguno. No vale para un índice `l2`. |

### Respuesta (`structuredContent` + texto)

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

Desde aildb 0.4.0 cada resultado de un directorio tiene `source`, el mismo objeto que imprime `aildb search`: el archivo, el formato con el que se leyó y el lugar en él ([el origen de un resultado](/es/docs/cli/directory-indexing#the-source-of-a-result)). El texto del resultado lo dice con palabras bajo el nombre del registro, por ejemplo `prices.xlsx (xlsx): sheet "Prices", cells A2:F40`. `text` es `null` para una imagen y para una escena de vídeo, que no tienen texto. Ningún byte de un archivo va en un resultado: la imagen, el libro de Excel o el documento está en el índice como su original, que `aildb original` escribe.

Desde aildb 0.3.2, cuando un resultado viene de un PDF con páginas que no se pudieron leer, `structuredContent` también trae `partial`, con cada archivo en esa situación y los números de las páginas (`{"path":"manuals/pump.pdf","pages":[2,17]}`), y el texto lo avisa: una respuesta sacada de ese archivo puede no tener lo que dicen esas páginas. Del mismo modo, desde aildb 0.4.0, un resultado de una grabación o un vídeo del que una pista no se leyó entera viene con `incomplete`: el `path`, la `track` (`sound` o `pictures`) y el `reason` de cada archivo en esa situación.

## Conexión a clientes de IA

Indexa tu repositorio una vez (`aildb index /ruta/al/repositorio -m /ruta/al/modelo.gguf`), o usa la vista **MCP** de `aildb-desktop` para copiar los fragmentos listos para pegar.

::: code-group

```bash [Claude Code]
claude mcp add aildb -- /ruta/a/aildb mcp -d /ruta/al/repositorio
```

```toml [Codex (~/.codex/config.toml)]
[mcp_servers.aildb]
command = "/ruta/a/aildb"
args = ["mcp", "-d", "/ruta/al/repositorio"]
```

```json [JSON genérico (mcpServers)]
{
  "mcpServers": {
    "aildb": {
      "command": "/ruta/a/aildb",
      "args": ["mcp", "-d", "/ruta/al/repositorio"]
    }
  }
}
```

:::

::: tip Ejecuciones no interactivas en Codex (`codex exec`)
Codex solicita aprobación antes de invocar herramientas MCP. En `codex exec`, añade `--approve-for-me` para evitar que rechace la llamada.
:::

## Cliente en Windows con binario Linux en WSL

Si el cliente corre en Windows pero el repositorio y el binario Linux `aildb` están en WSL, utiliza `wsl.exe` como comando:

```bash
claude mcp add aildb -- wsl.exe -d Ubuntu -- /ruta/a/aildb mcp -d /ruta/al/repositorio
```

::: warning Timeout de arranque en frío de WSL
Los clientes con timeout corto (como `startup_timeout_sec` en Codex) pueden descartar el servidor si WSL debe arrancar desde cero. Ajusta el timeout o mantén activa la distribución WSL.
:::

## Registro automático durante la instalación

`aildb-installer` registra `aildb` automáticamente en `claude` y `codex` cuando indicas un directorio en el paso **Options** o con `--mcp DIRECTORIO`:

```bash
./aildb-installer --silent --accept-licences --mcp ~/src/my-project
```

El instalador usa `claude mcp add --scope user` / `codex mcp add` (sin editar archivos internos manualmente) y elimina los registros limpiamente al ejecutar `--uninstall`.
