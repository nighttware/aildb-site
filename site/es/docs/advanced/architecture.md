---
title: "Arquitectura de aildb: cómo el motor indexa y busca"
description: "Las partes del motor aildb y qué hace cada una: cómo un archivo se vuelve vectores, cómo el índice queda en un archivo y cómo una búsqueda halla los registros cercanos."
---

# Arquitectura

El motor de embeddings y el de voz están enlazados en el ejecutable, y un índice es un solo archivo. Ninguna parte queda en ejecución: un comando abre el índice, hace su trabajo y termina, y el servidor MCP vive mientras viva el agente que lo inició.

## Componentes

Elige un componente para ver qué hace, o una ejecución para ver en qué orden pasa por ellos.

<ArchitectureMap />

## Una indexación

1. Se listan los archivos del directorio. Se omiten los que tienen el mismo tamaño y la misma fecha, y de los otros los que tienen el mismo SHA-256.
2. El lector del formato corta cada archivo en fragmentos. Un PDF da páginas, un libro de Excel da filas, un video da sus escenas y lo que se dice en él.
3. El modelo da un vector para cada fragmento. Con la medida `cosine`, que es la del índice de un directorio, se guarda con longitud 1.
4. Cada 1.024 fragmentos, aproximadamente, el escritor añade un segmento al archivo y después una raíz que lo nombra. Una ejecución interrumpida conserva lo que publicó.
5. Los registros de archivos modificados o borrados los retira la raíz, y sus bytes quedan en el archivo hasta una compactación.

[Indexación de Directorios](/es/docs/cli/directory-indexing) tiene las opciones y los formatos.

## El archivo

Un archivo es una cabecera y después bloques, uno tras otro. Este lo escribió una primera ejecución y lo amplió una segunda, y una tercera terminó antes de completar su raíz.

<FileBlocks />

Nada de lo publicado se reescribe: una ejecución añade al final, y un lector conserva el índice que abrió. [Formato de Archivo y Durabilidad](/es/docs/advanced/format-durability) tiene la estructura y lo que deja una interrupción.

## Una búsqueda

La figura es un índice pequeño, calculado en esta página con las reglas del motor: la medida es `l2`, los vectores tienen dos dimensiones, y se piden los 5 registros más cercanos. Un círculo es un grupo, dibujado con su radio alrededor de su media.

<SearchSteps />

- **Exacta** es la búsqueda sin ninguna opción. Los grupos y los enteros cambian cuánto del archivo lee, y no el resultado.
- **`--recall`** lee menos grupos y puede perder registros. Lee más grupos para una pregunta distinta de los registros.
- **`--probes`** lee de cada segmento un número de grupos que no depende de la pregunta.

Un índice sin grupos se lee entero, y uno sin enteros se puntúa por sus vectores. [Rendimiento y Benchmarks](/es/docs/advanced/performance) tiene los tiempos de cada uno.
