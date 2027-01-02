---
title: "Arquitetura do aildb: como o motor indexa e busca"
description: "As partes do motor aildb e o que cada uma faz: como um arquivo vira vetores, como o índice fica em um único arquivo e como uma busca encontra os registros mais próximos."
---

# Arquitetura

O motor de embeddings e o de fala são ligados ao executável, e um índice é um único arquivo. Nenhuma parte fica em execução: um comando abre o índice, faz seu trabalho e termina, e o servidor MCP vive enquanto viver o agente que o iniciou.

## Componentes

Escolha um componente para ver o que ele faz, ou uma execução para ver em que ordem passa por eles.

<ArchitectureMap />

## Uma indexação

1. Os arquivos do diretório são listados. São pulados os que têm o mesmo tamanho e a mesma data, e dos outros os que têm o mesmo SHA-256.
2. O leitor do formato corta cada arquivo em trechos. Um PDF dá páginas, uma planilha dá linhas, um vídeo dá suas cenas e o que é dito nele.
3. O modelo dá um vetor para cada trecho. Com a medida `cosine`, que é a do índice de um diretório, ele é guardado com comprimento 1.
4. A cada 1.024 trechos, aproximadamente, o escritor acrescenta um segmento ao arquivo e depois uma raiz que o nomeia. Uma execução interrompida mantém o que publicou.
5. Os registros de arquivos alterados ou apagados são retirados pela raiz, e seus bytes ficam no arquivo até uma compactação.

[Indexação de Diretórios](/pt/docs/cli/directory-indexing) tem as opções e os formatos.

## O arquivo

Um arquivo é um cabeçalho e depois blocos, um após o outro. Este foi escrito por uma primeira execução e acrescido por uma segunda, e uma terceira foi encerrada antes de completar sua raiz.

<FileBlocks />

Nada do que foi publicado é reescrito: uma execução acrescenta ao fim, e um leitor mantém o índice que abriu. [Formato de Arquivo e Durabilidade](/pt/docs/advanced/format-durability) tem a estrutura e o que uma interrupção deixa.

## Uma busca

A figura é um índice pequeno, calculado nesta página pelas regras do motor: a medida é `l2`, os vetores têm duas dimensões, e são pedidos os 5 registros mais próximos. Um círculo é um grupo, desenhado com seu raio em torno da sua média.

<SearchSteps />

- **Exata** é a busca sem nenhuma opção. Grupos e inteiros mudam quanto do arquivo ela lê, e não o resultado.
- **`--recall`** lê menos grupos e pode perder registros. Lê mais grupos para uma pergunta diferente dos registros.
- **`--probes`** lê de cada segmento um número de grupos que não depende da pergunta.

Um índice sem grupos é lido inteiro, e um sem inteiros é pontuado pelos vetores. [Performance e Benchmarks](/pt/docs/advanced/performance) tem os tempos de cada um.
