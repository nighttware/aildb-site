---
title: "RAG local: de un modelo GGUF a una respuesta con fuente"
description: "Un recorrido de RAG local con aildb: indexa con los prefijos correctos, entiende la puntuación y obtén respuestas que citan su fuente, o que dicen no saber."
---

# De un archivo de modelo a una respuesta con fuente

aildb recupera: calcula el embedding de una pregunta, encuentra los pasajes más cercanos y los devuelve diciendo dónde está cada uno. No escribe respuestas. Este recorrido va de un archivo de modelo GGUF a una respuesta que cita su fuente, con la respuesta escrita por tu cliente de IA o por un modelo que ejecutas tú mismo.

## 1. Indexa con los prefijos de tu modelo

Un modelo de embeddings se entrena con un texto antes de cada documento y de cada consulta, y aildb no añade ninguno por su cuenta: los das una vez, al crear el índice, y quedan guardados en él. Los dos modelos que ofrece `aildb-installer` piden prefijos distintos ([Embeddings y GPU](/es/docs/guides/embeddings-gpu)):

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

Qwen3-Embedding no tiene nada antes de un documento, por eso no se pasa `--document-prefix`, y su prefijo de consulta tiene dos líneas: el salto de línea va dentro de las comillas. Un prefijo equivocado o ausente no produce un error: empeora en silencio la calidad de cada búsqueda.

## 2. Busca, y lee la puntuación por lo que es

```bash
aildb search ~/notes --text "how long are the daily backups kept?" -k 4 --data
```

```json
{"rank":1,"score":0.8731268,"name":"backup.md:9-14","fields":{"end":14,"language":"markdown","path":"backup.md","start":9},"source":{"path":"backup.md","format":"text","lines":[9,14]},"data":"..."}
```

Un resultado tiene un `name` (`ruta:inicio-fin`: líneas de un texto, o la página de un PDF), sus `fields`, su `source` (aildb 0.4.0: el archivo y el lugar en él, sea cual sea su formato) y el texto del pasaje en `data` (`text` en los resultados de la herramienta MCP). El `score` es la similitud coseno entre el pasaje y la pregunta: cuanto mayor, más cercano. En teoría el máximo es 1; el motor suma en números de 32 bits, así que un score puede salir un último dígito por encima, como `1.0000001`, y sigue siendo un resultado válido: no rechaces un score por pasar de 1.

**No es una probabilidad**. Compara resultados de un mismo modelo en una misma colección: el mismo número significa otra cosa con otro modelo. En la evaluación del motor, ningún umbral separó las preguntas que nada responde de las que tienen respuesta; por eso `--min-score` (aildb 0.3.2) es opcional y no tiene valor por defecto. Úsalo solo con un valor que hayas medido con tus propias preguntas.

## 3. Entrega la búsqueda a un cliente de IA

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

El servidor expone una herramienta, `search`, que actualiza el índice y devuelve los mismos resultados ([Integración del Servidor MCP](/es/docs/guides/mcp-integration)). El modelo queda cargado entre llamadas.

## 4. Pide la fuente, y pide el "no lo sé"

El modelo del cliente escribe la respuesta a partir de los pasajes. Dile, en sus instrucciones o en tu pregunta, que:

- responda **solo** con los pasajes que devolvió `search`;
- cite el pasaje de cada afirmación por su `name`, por ejemplo `[backup.md:9-14]`;
- diga que no lo sabe cuando ningún pasaje tenga la respuesta.

Un nombre entre corchetes dice de dónde se tomó una afirmación, no que el pasaje la afirme: abre el archivo en esas líneas para comprobar lo que importa. Cuando un resultado viene de un PDF con páginas que no se pudieron leer, la herramienta dice qué páginas faltan.

## 5. O genera con un modelo propio

Los mismos pasajes se pueden entregar a cualquier modelo que genere texto. El repositorio del motor lo tiene como ejemplo: `make answer MODEL=… GENERATOR=… LLAMA=…` indexa 24 notas técnicas en portugués, busca en ellas siete preguntas, tres de las cuales ninguna nota responde, entrega los cuatro pasajes más cercanos a `llama-completion` de llama.cpp y comprueba que cada respuesta cite el pasaje correcto o, donde el generador no tiene evidencia, sea "no lo sé" y nada más, como piden las instrucciones.

Con Qwen3-4B (4 bits) como generador en el procesador, en un Intel Core i7-12700H con una NVIDIA GeForce RTX 3050 Laptop GPU de 4 GB (`docs/evaluation.md` de aildb, 2026-12-15):

| Modelo de embeddings | La búsqueda encontró el pasaje de | Respuestas que siguieron las instrucciones | Una búsqueda | Una generación |
|---|---|---|---|---|
| nomic-embed-text, 4 bits, procesador | 2 de 4 | 3 de 7 | 16.0 ms | 33.7 s |
| nomic-embed-text, 4 bits, procesador, generador instruido a no pensar antes | 2 de 4 | 6 de 7 | 14.4 ms | 12.2 s |
| Qwen3-Embedding, 8 bits, tarjeta gráfica | 4 de 4 | 4 de 7 | 48.6 ms | 24.7 s |

La recuperación tarda milisegundos y la generación tarda segundos. Las dos columnas miden cosas distintas. La primera es la búsqueda: si el pasaje que responde estaba entre los cuatro dados al generador. La segunda es el generador: si hizo lo que se le pidió. Toda pregunta cuyo pasaje encontró la búsqueda se respondió con el nombre de ese pasaje, en todas las ejecuciones. Donde no tenía evidencia, el generador nunca dio un dato por su cuenta, salvo una vez; pero el que piensa antes de responder casi siempre escribió "no lo sé" seguido de una frase que explica por qué, algo que las instrucciones no piden y la verificación no lee, y esas respuestas cuentan en su contra: es lo único que les falta a los 3 de 7 y a los 4 de 7. Lo que la búsqueda no encuentra, ningún generador lo responde: en el mejor caso lo dice, y en una ejecución respondió a partir de un pasaje sin relación y lo citó.
