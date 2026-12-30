---
title: "aildb-desktop: espacio de trabajo, fuentes y ajustes"
description: "Cómo se organiza la ventana de aildb-desktop, cómo se añaden carpetas y archivos .aildb como fuentes, y qué guarda el archivo de ajustes gui.json."
---

# Espacio de Trabajo y Ajustes

`aildb-desktop` es una aplicación de escritorio nativa creada con `iced`. Enlaza la librería Rust `aildb` directamente dentro del binario — no lanza servidores en segundo plano y ejecuta indexación, búsquedas, comprobaciones y compilaciones en hilos dedicados.

## Inicio y distribución

- **Siempre abre en Search**: Haya o no una fuente activa, la ventana se abre en la vista **Search** lista para escribir.
- **Apertura rápida por ruta**: Sin fuente activa, pegar una ruta válida de carpeta o archivo `.aildb` en el campo de la pregunta la abre directamente.
- **Barra lateral plegable**: Se muestra u oculta desde la barra superior e incluye:
  - **Tools**: las cinco vistas, `Search`, `Index`, `Browser`, `Build` y `MCP`.
  - **Sources**: las carpetas y los archivos abiertos, con iconos para abrir carpeta, abrir archivo `.aildb` o escribir una ruta inline.
  - Conmutador de tema al pie, entre **Dark mode** y **Light mode**, sobre las versiones de la ventana y del motor.
- **Barra superior**: El nombre y la ruta de la fuente activa y, a la derecha, lo que se está haciendo o cómo terminó. Cuando algo falla, el motivo completo aparece bajo la barra.

## Gestión de fuentes (Sources)

Cada fuente en **Sources** es:
- **Un directorio** (icono de carpeta): Indexado con `aildb index` en `DIRECTORIO/.aildb` y buscado con palabras.
- **Un archivo de índice** (icono de base de datos): Cualquier `.aildb` independiente (creado por ejemplo con `aildb build`), buscado mediante vector numérico.

Acciones en cada fuente:
- **Clic** para activarla.
- **Pin** para fijarla arriba.
- **Quitar (`×`)** para sacarla de la lista — **nunca borra archivos del disco**.

::: info Control de concurrencia
Mientras una indexación o compilación está en curso, los botones de nuevas operaciones se desactivan. Cambiar de fuente o quitar la fuente activa detiene limpiamente el trabajo antes del siguiente lote, conservando todos los segmentos ya publicados.
:::

## Archivo de configuración (`gui.json`)

`aildb-desktop` guarda tu lista de fuentes, la fuente activa, el tema y el modelo predeterminado en `gui.json`:

| Sistema | Ruta |
|---|---|
| **Linux** | `$XDG_CONFIG_HOME/aildb/gui.json` o `~/.config/aildb/gui.json` |
| **Windows** | `%APPDATA%\aildb\gui.json` |
| **macOS** | `~/Library/Application Support/aildb/gui.json` |

### Qué guarda `gui.json`

- Todos los objetivos **fijados (pinned)** más los **12 abiertos más recientemente**.
- La fuente activa y el tema (`light: true | false`).
- Una entrada opcional `model` (`file`, `document_prefix`, `query_prefix` y, cuando el instalador los escribió, `name` y `card`) escrita por `aildb-installer` para el modelo que descargó o recibió. También tiene `projector`, el proyector de un modelo que calcula embeddings de imágenes, y `speech_model`, el modelo de voz que descargó el instalador.
- `still`: escribe `"still": true` a mano para que la luz no pase sobre las palabras de un trabajo en curso ni sobre el conmutador de tema. La ventana no tiene control para ello.
- `last`, el modelo y los prefijos de la carpeta indexada por última vez, y `device`, el dispositivo elegido en **Index**.
  - Para carpetas sin índice, la vista **Index** rellena los campos desde `model` (si el archivo existe en disco) y, si no, desde `last`, y dice cuál de los dos es.
  - Para carpetas que ya tienen `.aildb`, la vista **Index** refleja la configuración almacenada en ese índice.

Las actualizaciones de `gui.json` se escriben de forma atómica mediante un archivo temporal contiguo. Si falta o está dañado, la aplicación inicia limpiamente como primera ejecución.

## Opciones de línea de comandos

`aildb-desktop` es un ejecutable puramente gráfico y admite solo dos opciones informativas:

```bash
aildb-desktop --version   # imprime la versión y sale con 0
aildb-desktop --help      # imprime el uso y sale con 0
```

Cualquier otro argumento termina con código `2`. En Windows se compila como aplicación de subsistema gráfico y no abre consola.
