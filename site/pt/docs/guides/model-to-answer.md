---
title: "RAG local: de um modelo GGUF a uma resposta com fonte"
description: "Um passo a passo de RAG local com o aildb: indexe com os prefixos certos, entenda a pontuação e obtenha respostas que citam a fonte, ou que dizem não saber."
---

# De um arquivo de modelo a uma resposta com fonte

O aildb recupera: ele calcula o embedding de uma pergunta, acha os trechos mais próximos e os devolve dizendo onde cada um está. Ele não escreve respostas. Este passo a passo vai de um arquivo de modelo GGUF até uma resposta que cita sua fonte, com a resposta escrita pelo seu cliente de IA ou por um modelo que você mesmo roda.

## 1. Indexe com os prefixos do seu modelo

Um modelo de embedding é treinado com um texto antes de cada documento e de cada consulta, e o aildb não acrescenta nenhum por conta própria: você os informa uma vez, ao criar o índice, e eles ficam gravados nele. Os dois modelos que o `aildb-installer` oferece pedem prefixos diferentes ([Embeddings e GPU](/pt/docs/guides/embeddings-gpu)):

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

O Qwen3-Embedding não tem nada antes de um documento, por isso `--document-prefix` não é passado, e seu prefixo de consulta tem duas linhas: a quebra de linha fica dentro das aspas. Um prefixo errado ou ausente não causa erro: ele piora em silêncio a qualidade de toda busca.

## 2. Busque, e leia a pontuação pelo que ela é

```bash
aildb search ~/notes --text "how long are the daily backups kept?" -k 4 --data
```

```json
{"rank":1,"score":0.8731268,"name":"backup.md:9-14","fields":{"end":14,"language":"markdown","path":"backup.md","start":9},"source":{"path":"backup.md","format":"text","lines":[9,14]},"data":"..."}
```

Um resultado tem um `name` (`caminho:início-fim`: linhas de um texto, ou a página de um PDF), seus `fields`, seu `source` (aildb 0.4.0: o arquivo e o lugar nele, qualquer que seja o formato) e o texto do trecho em `data` (`text` nos resultados da ferramenta MCP). O `score` é a similaridade de cosseno entre o trecho e a pergunta: quanto maior, mais próximo. Em teoria o máximo é 1; o motor soma em números de 32 bits, então um score pode sair um último dígito acima disso, como `1.0000001`, e continua sendo um resultado válido: não rejeite um score por passar de 1.

Ele **não é uma probabilidade**. Ele compara resultados de um mesmo modelo em uma mesma coleção: o mesmo número significa outra coisa com outro modelo. Na avaliação do motor, nenhum limiar separou as perguntas que nada responde das que têm resposta; por isso `--min-score` (aildb 0.3.2) é opcional e não tem valor padrão. Use-o apenas com um valor que você mediu nas suas próprias perguntas.

## 3. Entregue a busca a um cliente de IA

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

O servidor expõe uma ferramenta, `search`, que atualiza o índice e devolve os mesmos resultados ([Servidor MCP](/pt/docs/guides/mcp-integration)). O modelo fica carregado entre as chamadas.

## 4. Peça a fonte, e peça o "não sei"

O modelo do cliente escreve a resposta a partir dos trechos. Diga a ele, nas instruções ou na pergunta, para:

- responder **somente** com base nos trechos que `search` devolveu;
- citar o trecho de cada afirmação pelo seu `name`, por exemplo `[backup.md:9-14]`;
- dizer que não sabe quando nenhum trecho tem a resposta.

Um nome entre colchetes diz de onde uma afirmação foi tirada, não que o trecho a afirma: abra o arquivo nessas linhas para conferir o que importa. Quando um resultado vem de um PDF com páginas que não puderam ser lidas, a ferramenta diz quais páginas faltam.

## 5. Ou gere com um modelo seu

Os mesmos trechos podem ser entregues a qualquer modelo que gera texto. O repositório do motor tem isso como exemplo: `make answer MODEL=… GENERATOR=… LLAMA=…` indexa 24 notas técnicas em português, busca nelas sete perguntas, três das quais nenhuma nota responde, entrega os quatro trechos mais próximos ao `llama-completion` do llama.cpp e confere se cada resposta cita o trecho certo ou, onde o gerador não tem evidência, é "não sei" e nada mais, como pedem as instruções.

Com o Qwen3-4B (4 bits) como gerador no processador, em um Intel Core i7-12700H com uma NVIDIA GeForce RTX 3050 Laptop GPU de 4 GB (`docs/evaluation.md` do aildb, 2026-12-15):

| Modelo de embedding | A busca achou o trecho de | Respostas que seguiram as instruções | Uma busca | Uma geração |
|---|---|---|---|---|
| nomic-embed-text, 4 bits, processador | 2 de 4 | 3 de 7 | 16,0 ms | 33,7 s |
| nomic-embed-text, 4 bits, processador, gerador instruído a não pensar antes | 2 de 4 | 6 de 7 | 14,4 ms | 12,2 s |
| Qwen3-Embedding, 8 bits, placa de vídeo | 4 de 4 | 4 de 7 | 48,6 ms | 24,7 s |

A recuperação leva milissegundos e a geração leva segundos. As duas colunas medem coisas diferentes. A primeira é a busca: se o trecho que responde estava entre os quatro dados ao gerador. A segunda é o gerador: se ele fez o que lhe foi pedido. Toda pergunta cujo trecho a busca achou foi respondida com o nome desse trecho, em todas as execuções. Onde não tinha evidência, o gerador nunca deu um fato por conta própria, a não ser uma vez; mas o que pensa antes de responder quase sempre escreveu "não sei" seguido de uma frase explicando por quê, o que as instruções não pedem e a verificação não lê, e essas respostas contam contra ele: é só isso que falta aos 3 de 7 e aos 4 de 7. O que a busca não acha, nenhum gerador responde: no melhor caso ele diz isso, e em uma execução ele respondeu a partir de um trecho sem relação e o citou.
