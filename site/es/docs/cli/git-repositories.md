---
title: "Indexar un repositorio Git sin clonarlo antes"
description: "aildb index -r crea un índice de búsqueda de un repositorio Git a partir de su dirección, lo actualiza en el siguiente commit y guarda los archivos."
---

# Repositorios Git

```bash
aildb index -r https://github.com/nighttware/aildb -m /ruta/al/modelo.gguf
aildb search aildb.aildb --text "where is the file lock acquired?" -k 5 --data
```

El primer comando escribe `aildb.aildb` en el directorio actual; el segundo busca en él con palabras.

## Qué se necesita

- **Git** instalado.
- **Un modelo de embeddings** en GGUF, como para un [directorio](/es/docs/cli/directory-indexing). Las demás opciones de `aildb index` son las mismas.

## La dirección

`-r` acepta lo que acepta `git clone`:

| Forma | Ejemplo |
|---|---|
| HTTPS | `https://github.com/nighttware/aildb` |
| SSH | `git@github.com:nighttware/aildb.git` |
| Una ruta | `/ruta/al/repositorio` |

En un repositorio privado, Git usa la clave SSH o el gestor de credenciales que ya tiene, o pregunta en la terminal. El nombre y la contraseña de una dirección `https` no se guardan en el índice ni se imprimen.

## El archivo

El índice es `NOMBRE.aildb`, con el nombre del repositorio. `-o` indica otro:

```bash
aildb index -r https://github.com/nighttware/aildb -o /ruta/al/indice.aildb -m /ruta/al/modelo.gguf
```

Git descarga el último commit de la rama por defecto a un directorio temporal, que se elimina al terminar la ejecución. Los bytes son los del commit: un archivo de Git LFS es su puntero, y los submódulos no se descargan.

## Actualizar

El mismo comando actualiza el índice, y `-m` se puede omitir:

```bash
aildb index -r https://github.com/nighttware/aildb
```

Cuando el índice ya es del último commit, no se descarga nada. Si no, solo los archivos que cambiaron pasan por el modelo. Una búsqueda no lo actualiza.

## Recuperar los archivos

```bash
aildb restore aildb.aildb -o /tmp/aildb
```

El índice guarda los archivos del commit, salvo que se haya creado con `--store off`. El directorio debe ser nuevo o estar vacío.

## En la ventana

En aildb-desktop, el icono de rama sobre las fuentes hace lo mismo: consulta [la vista Index](/es/docs/desktop/views#un-repositorio-git).
