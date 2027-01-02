---
title: "El formato del archivo .aildb y la durabilidad"
description: "Cómo es el formato .aildb, de un solo archivo append-only, cómo cada parte se verifica con CRC-32 y cómo la escritura resiste fallos sin bloquear lectores."
---

# Formato de Archivo y Durabilidad

Un índice aildb es un único **archivo binario append-only alineado a 8 bytes** (formato versión `1` o `2`). Ningún bloque publicado se sobrescribe jamás en el sitio; las actualizaciones añaden nuevos segmentos y una nueva raíz verificada con CRC-32, y `aildb compact` reescribe una copia limpia de forma atómica.

## Disposición binaria de archivo único

```text
+------------------------------------------------------------------+
| File Header (32 bytes)                                           |
|  magic: 89 "AILDB" \r\n | version: 2 | dimension | measure | CRC |
+------------------------------------------------------------------+
| Block 1 — Segment (cabecera ABLK 32 B + cuerpo alineado a 8 B)   |
|  head: recuento + tabla de partes (kind, CRC-32, offset, len)    |
|  parts: [1: vectors] [2: records] [3: data] [4: int8] [5: groups]|
+------------------------------------------------------------------+
| Block 2 — Root (cabecera ABLK 32 B + cuerpo con CRC-32)          |
|  segmentos activos + intervalos retirados + secciones con nombre |
+------------------------------------------------------------------+
| Block 3 — Segmento añadido (ejecución futura de `aildb index`)   |
+------------------------------------------------------------------+
| Block 4 — Raíz más reciente (activa atómicamente al último byte) |
+------------------------------------------------------------------+
```

Un archivo también puede tener bloques de **adjunto**: los bytes de cada archivo que un índice de directorio guarda como su original, cada uno con su CRC-32, nombrados por una sección de la raíz.

Las dos versiones difieren solo en los adjuntos. En la versión `2` pueden estar comprimidos, en tramas de Zstandard de 256 KiB cada una, y los archivos iguales comparten un bloque. Un índice de directorio nuevo que guarda sus archivos es de la versión `2`, y `aildb build` escribe la versión `1`. Un archivo conserva su versión hasta que `aildb compact --compress` lo escribe en la versión `2`; un aildb más antiguo, que solo lee la versión `1`, lo rechaza.

### Cabecera y bloques

- **File Header (32 bytes)**: Magic `89 41 49 4C 44 42 0D 0A` (`0x89`, `AILDB`, `\r\n`), versión (`1` o `2`), dimensión (`1..=65536`), métrica (`0` = `cosine`, `1` = `l2`, `2` = `dot`) y CRC-32 sobre los bytes `0..24`.
- **Block Header (32 bytes)**: Magic `ABLK`, tipo (`1` = segmento, `2` = raíz), longitud del cuerpo (múltiplo de 8), longitud de head, CRC-32 de head y CRC-32 de los bytes `0..28`.
- **Partes de un Segmento** (en orden de tipo, alineadas a 8 bytes, cada una con su propio CRC-32):
  1. `vectors` *(siempre)*: IEEE-754 `binary32` little-endian contiguo (`4 * dimensión * registros` bytes; normalizado a norma 1 para `cosine`).
  2. `records` *(siempre)*: Diccionario ordenado de claves, tabla de offsets, nombres y campos tipados (`Text`, `Integer`, `Real`).
  3. `data` *(opcional)*: Datos de texto de cada registro (ej. fragmentos de código).
  4. `integers` *(opcional)*: Escala y vectores `int8` para poda exacta por cotas.
  5. `groups` *(opcional)*: Centroides de clusters, rangos de registros y tablas calibradas de recall→probes.

## Garantías de validación

`Index::open` valida la cabecera del archivo, encuentra la última raíz válida y comprueba la cabecera de cada segmento referenciado antes de responder una sola consulta. `aildb check` (y `Index::verify`) comprueba además el CRC-32 de todos los bytes de cada parte activa.

## Modelo de bloqueo y concurrencia

- **Escritor único**: Todo escritor adquiere un bloqueo exclusivo consultivo del SO en `<index>.lock` antes de leer o escribir. Un segundo escritor simultáneo falla de inmediato con código `5` sin bloquear ni corromper datos.
- **Lectores sin bloqueo**: Los lectores (`search`, `check`, `mcp`, `aildb-desktop`) **no toman bloqueos** y mapean el archivo con `mmap`. Como las escrituras solo añaden tras la raíz activa, cada lector observa siempre una instantánea consistente.

## Recuperación ante fallos y cortes de energía

### Creación o compactación (`build`, `compact`, primer `index`)

1. Escribe cabecera, segmentos y raíz completos en un archivo nuevo junto al índice, `.aildb-new.<proceso>.<número>`.
2. Ejecuta `fsync` sobre ese archivo.
3. Ejecuta `rename` atómico de él sobre `<index>`. El primer `index` solo le da el nombre si nadie lo tiene para entonces.
4. Ejecuta `fsync` en el directorio padre.

Hasta el paso 3 los lectores siguen viendo el índice previo (o nada). En Linux, macOS y Windows NTFS, los lectores con mapeo activo continúan leyendo el archivo anterior sin errores hasta liberar su mapeo.

### Append en archivo existente (`index` incremental)

1. Recorta bytes sobrantes tras la raíz activa dejados por un escritor interrumpido (en Windows, si un `mmap` activo impide truncar, los bytes sobrantes se rellenan con ceros y se sincronizan).
2. Añade los nuevos segmentos y ejecuta `fsync`.
3. Añade el nuevo bloque raíz (con CRC-32) y ejecuta `fsync` nuevamente.

Ante un corte eléctrico o `SIGKILL` antes del último byte de la nueva raíz, los bytes incompletos se ignoran al abrir, se informan sin error como `tail` en `aildb check` y son limpiados automáticamente por el siguiente escritor.
