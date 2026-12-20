---
title: "Criar um índice vetorial próprio com JSONL e filtros"
description: "Crie um índice vetorial em um único arquivo a partir de registros JSON Lines e vetores próprios com aildb build, escolha cosseno, L2 ou dot e filtre por metadados."
---

# Índices Vetoriais Customizados e Filtros

Além da indexação de diretórios, o `aildb` atua como um banco de dados vetorial de uso geral em arquivo único para qualquer conjunto de dados — embeddings externos, vetores multimodais, catálogos de produtos ou pipelines de documentos.

## Compilando um índice (`aildb build`)

Forneça um arquivo JSON Lines com um registro por linha:

```bash
printf '%s\n' \
  '{"name":"east","vector":[1,0],"fields":{"kind":"wind","n":1},"data":"the east wind"}' \
  '{"name":"north","vector":[0,1],"fields":{"kind":"wind","n":2}}' \
  '{"name":"north-east","vector":[1,1],"fields":{"kind":"point","n":3}}' > records.jsonl

aildb build index.aildb -r records.jsonl
```

Saída:

```json
{"records":3,"dimension":2,"measure":"cosine","bytes":456}
```

### Esquema JSON dos registros

| Membro | Obrigatório | Descrição |
|---|---|---|
| `name` | Sim | String UTF-8 (1 a 65.535 bytes). Nomes não precisam ser únicos. |
| `vector` | Condicional | Array de números finitos. Presente em todos os registros, ou omitido em todos usando `-v VETORES`. |
| `fields` | Não | Objeto JSON plano com metadados filtráveis: strings (`Text`), inteiros de 64 bits com sinal (`Integer`) ou reais (`Real`). |
| `data` | Não | Texto UTF-8 arbitrário retornado quando a busca usa `--data`. |

### Vetores externos em binary32 (`-v`)

Para grandes volumes, evite o custo de parsing JSON armazenando os vetores em um arquivo binário `f32` little-endian contíguo (`4 * dimensão * registros` bytes) com `-v` e `-d`:

```bash
aildb build index.aildb \
  -r metadata.jsonl \
  -v vectors.f32 \
  -d 768 \
  -m cosine \
  --int8 \
  -g
```

O consumo de memória do `build` permanece constante independentemente do tamanho da base: os dados são processados via arquivos temporários vizinhos (`*.tmp.*`) removidos ao final.

## Métricas de distância (`-m`)

| Métrica | Ordenação | Normalização |
|---|---|---|
| `cosine` *(padrão)* | Maior pontuação é mais próximo | Vetores são normalizados para norma 1; vetores nulos são recusados. |
| `l2` | Menor pontuação é mais próximo | Armazenado sem alteração; distância euclidiana. |
| `dot` | Maior pontuação é mais próximo | Produto interno; armazenado sem alteração. |

## Otimizando índices grandes (`--int8` e `-g`)

- **`--int8`**: Grava quantização escalar de 8 bits junto aos vetores (~25% a mais no arquivo). Buscas exatas varrem os inteiros compactos primeiro e leem vetores `f32` completos apenas para candidatos capazes de entrar no top-`k`. O resultado continua **100% idêntico** à busca exata tradicional.
- **`-g [N]` (`--groups`)**: Particiona vetores em `N` grupos (padrão `sqrt(registros)`). Buscas exatas pulam grupos inteiros matematicamente fora de alcance; buscas aproximadas com `--probes N` ou `--recall FRACAO` leem apenas os grupos mais próximos.

## Buscando por vetor

Informe um vetor inline separado por vírgulas (`-x`) ou um arquivo binário `f32` (`-q`, ou `-q -` via stdin):

```bash
# Vetor inline com filtro de metadados e retorno de dados
aildb search index.aildb -x 2,1 -f 'kind=wind' -k 2 --data

# Vetor binary32 via stdin com alvo de recall 0.95
aildb search index.aildb -q - -r 0.95 -k 10
```

## Filtros de metadados (`-f`)

Passe `-f FILTRO` uma ou mais vezes (combinados com AND lógico). Registros sem o campo referenciado não passam.

| Sintaxe | Aprova quando o campo é... |
|---|---|
| `CHAVE=VALOR` | Texto igual byte a byte, ou número igual (`start=10` casa com `10`, `10.0` e `"10"`) |
| `CHAVE^=PREFIXO` | Texto que começa com `PREFIXO` (ex.: `path^=src/store/`) |
| `CHAVE<N`, `CHAVE<=N` | Inteiro ou real menor ou menor/igual a `N` |
| `CHAVE>N`, `CHAVE>=N` | Inteiro ou real maior ou maior/igual a `N` |

Combine dois filtros para intervalos numéricos:

```bash
aildb search project/.aildb -x ... -f 'language=rust' -f 'start>=10' -f 'start<=80'
```

Inteiros de 64 bits e reais são comparados numericamente sem arredondamento de inteiros.

## Verificação de integridade e compactação

```bash
# Valida cabeçalho, segmentos, offsets e todos os checksums CRC-32
aildb check index.aildb

# Reescreve em um único segmento limpo, liberando registros removidos e tail
aildb compact index.aildb
```

`aildb compact` valida o arquivo antes, adquire `.aildb.lock`, grava o arquivo compactado atomicamente e substitui o antigo sem bloquear leitores ativos.
