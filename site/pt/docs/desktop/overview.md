---
title: "aildb-desktop: workspace, fontes e configurações"
description: "Como a janela do aildb-desktop é organizada, como pastas e arquivos .aildb viram fontes, e o que o arquivo de configurações gui.json guarda em cada sistema."
---

# Workspace e Configurações

O `aildb-desktop` é um aplicativo desktop nativo construído com `iced`. Ele compila a biblioteca Rust `aildb` diretamente no executável — não inicia servidores em segundo plano e executa indexação, buscas, verificações e builds em threads dedicadas.

## Inicialização e layout

- **Abre sempre em Search**: Com ou sem fonte selecionada, o aplicativo abre na tela **Search** pronto para digitar.
- **Abertura rápida por caminho**: Quando não há nenhuma fonte selecionada, colar o caminho de uma pasta ou arquivo `.aildb` no campo da pergunta abre o alvo diretamente.
- **Barra lateral retrátil**: Pode ser ocultada/exibida pela barra superior. Reúne:
  - **Tools**: as cinco telas, `Search`, `Index`, `Browser`, `Build` e `MCP`.
  - **Sources**: as pastas e os arquivos abertos, com botões para abrir pasta, abrir arquivo `.aildb` ou digitar um caminho inline.
  - Alternador de tema no rodapé, entre **Dark mode** e **Light mode**, acima das versões da janela e do motor.
- **Barra superior**: O nome e o caminho da fonte ativa e, à direita, o que está sendo feito ou como terminou. Quando algo falha, o motivo inteiro aparece abaixo da barra.

## Gerenciando fontes (Sources)

Cada item em **Sources** é:
- **Um diretório** (ícone de pasta): Indexado com `aildb index` em `DIRETORIO/.aildb` e pesquisado por palavras.
- **Um arquivo de índice** (ícone de banco de dados): Qualquer `.aildb` avulso (como um gerado via `aildb build`), pesquisado por vetor numérico.

Ações disponíveis por fonte:
- **Clique** para ativar a fonte.
- **Pin** para fixar no topo da lista.
- **Remover (`×`)** para retirar da lista lateral — **nunca apaga arquivos do disco**.

::: info Proteção de concorrência
Enquanto uma indexação ou build está em andamento, botões de novas operações ficam desabilitados. Trocar de fonte ou remover a fonte ativa interrompe a indexação de forma limpa antes do próximo lote, preservando os segmentos já publicados.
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

As atualizações no `gui.json` são escritas atomicamente via arquivo temporário vizinho. Se o arquivo estiver ausente ou inválido, o app inicia de forma segura como primeira execução.

## Flags de linha de comando

O `aildb-desktop` é exclusivamente gráfico e aceita apenas duas flags informativas:

```bash
aildb-desktop --version   # imprime a versão e sai com 0
aildb-desktop --help      # imprime o uso e sai com 0
```

Qualquer outro argumento termina com status `2`. No Windows, o executável usa subsistema gráfico e não abre janela de console.
