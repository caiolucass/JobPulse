# 040 — Layout de Vagas e Currículo: largura útil e alinhamento

Correção visual pedida a partir de capturas reais: vagas estreita/torta
no desktop e currículo com folha desalinhada.

## Vagas

- Desktop usa a largura útil de verdade: conteúdo até **88rem**
  (sidebar + respiro), lista com coluna fixa legível (26rem) e detalhe
  ocupando o resto, tops alinhados, mesmo gap. Nada de coluna estreita
  flutuando no meio de tela larga.
- Cabeçalho, lista e detalhe compartilham a mesma grade; detalhe não
  estica além do necessário em telas muito largas (texto legível).
- Mobile (<64rem) intacto: lista OU detalhe, sem rolagem horizontal,
  320px ok. Faixa intermediária (56–64rem) mantém duas colunas sem
  espremer o detalhe abaixo de ~28rem.

## Currículo

- Folha (`.cv`) alinhada à coluna do formulário: mesma largura, mesmo
  eixo esquerdo, cabeçalho da folha (nome/contato) e seções com ritmo
  consistente; editor e prévia lado a lado no desktop largo, empilhados
  no mobile, sem larguras desencontradas.
- Grupos "valendo agora" em grade regular (colunas iguais), ações
  fixas alinhadas à mesma largura do conteúdo.

## Aceitação (geometria, teste automatizado)

- Em 1440px: lista+detalhe ocupam ≥80% da largura útil; topo da lista
  e do detalhe alinhados (±2px); sem overflow horizontal.
- Em 390px e 320px: uma coluna, sem overflow, alvos ≥44px.
- Currículo em 1440/390: folha e formulário com mesmo x/largura
  (±2px) quando empilhados; prévia alinhada ao editor no desktop.
- Capturas antes/depois desktop+mobile das duas telas.
