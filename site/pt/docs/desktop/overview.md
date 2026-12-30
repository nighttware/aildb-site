---
title: "aildb-desktop: workspace, fontes e configurações"
description: "Como a janela do aildb-desktop é organizada, como pastas e arquivos .aildb viram fontes, e o que o arquivo de configurações gui.json guarda em cada sistema."
---

# Workspace e Configurações

O `aildb-desktop` é um aplicativo nativo que traz a biblioteca `aildb` dentro dele: não inicia servidor e não precisa da linha de comando instalada.

## Inicialização e layout

A janela abre em **Search**. Sem nenhuma fonte aberta, cole o caminho de uma pasta ou de um arquivo `.aildb` no campo da pergunta para abri-lo.

- **Barra lateral**, que a barra superior oculta e mostra:
  - **Tools**: as cinco telas.
  - **Sources**: as pastas e os arquivos abertos, com botões para abrir pasta, abrir arquivo `.aildb` ou digitar um caminho.
  - O alternador de tema e, abaixo dele, as versões da janela e do motor.
- **Barra superior**: a fonte ativa à esquerda e o estado do trabalho à direita. Um erro aparece inteiro abaixo dela.

## Gerenciando fontes (Sources)

Cada item em **Sources** é:
- **Um diretório** (ícone de pasta): Indexado com `aildb index` em `DIRETORIO/.aildb` e pesquisado por palavras.
- **Um arquivo de índice** (ícone de banco de dados): Qualquer `.aildb` avulso (como um gerado via `aildb build`), pesquisado por vetor numérico.

Ações disponíveis por fonte:
- **Clique** para ativar a fonte.
- **Pin** para fixar no topo da lista.
- **Remover (`×`)** para retirar da lista lateral — **nunca apaga arquivos do disco**.

::: info Proteção de concorrência
Enquanto uma indexação ou build está em andamento, botões de novas operações ficam desabilitados. Trocar de fonte ou remover a fonte ativa interrompe a indexação antes do próximo lote, preservando os segmentos já publicados.
:::

## Arquivo de configuração (`gui.json`)

O `aildb-desktop` persiste a lista de fontes, a fonte ativa, o tema e o modelo padrão no arquivo `gui.json`:

| Sistema | Caminho |
|---|---|
| **Linux** | `$XDG_CONFIG_HOME/aildb/gui.json` ou `~/.config/aildb/gui.json` |
| **Windows** | `%APPDATA%\aildb\gui.json` |
| **macOS** | `~/Library/Application Support/aildb/gui.json` |

### O que o `gui.json` guarda

- Todos os alvos **fixados (pinned)** mais os **12 alvos abertos mais recentemente**.
- O alvo ativo e o tema (`light: true | false`).
- Uma entrada opcional `model` (`file`, `document_prefix`, `query_prefix` e, quando o instalador os gravou, `name` e `card`) gravada pelo `aildb-installer` para o modelo que ele baixou ou recebeu. Ela também tem `projector`, o projetor de um modelo que calcula embeddings de imagens, e `speech_model`, o modelo de fala que o instalador baixou.
- `still`: escreva `"still": true` à mão para a luz não passar sobre as palavras de um trabalho em andamento nem sobre o alternador de tema. A janela não tem controle para isso.
- `last`, o modelo e os prefixos da pasta indexada por último, e `device`, o dispositivo escolhido em **Index**.
  - Para pastas sem índice, a tela **Index** pré-preenche os campos usando `model` (se o arquivo ainda existir no disco) e, se não, `last`, e diz qual dos dois é.
  - Para pastas que já possuem `.aildb`, a tela **Index** exibe a configuração gravada dentro do próprio índice.

As atualizações no `gui.json` são escritas atomicamente via arquivo temporário vizinho. Se o arquivo estiver ausente ou inválido, a janela abre como na primeira execução.

## Flags de linha de comando

O `aildb-desktop` aceita duas flags:

```bash
aildb-desktop --version   # imprime a versão e sai com 0
aildb-desktop --help      # imprime o uso e sai com 0
```

Qualquer outro argumento termina com status `2`. No Windows, o executável usa subsistema gráfico e não abre janela de console.
