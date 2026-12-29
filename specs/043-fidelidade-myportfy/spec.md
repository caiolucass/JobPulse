# 043 — Fidelidade elemento a elemento ao My-Portfy

Caio: "página por página, tela por tela, botão por botão, campo por campo,
igualzinho à referência". Base: auditoria da referência (rotas, paleta, navbar,
botões, campos, cards, footer, toast, modal, tipografia) e inventário do
JobPulse elemento a elemento (P0/P1/P2). Copiamos a linguagem visual; nenhum
código, texto ou asset da referência entra no repositório.

## Gramática aplicada (camada 043 no fim de `app.css`)

- Container 1100px; navbar branca 60px, borda inferior `#dddddd`, ícone 24px
  sobre rótulo 12px, sem pill/tint de ativo; barra inferior mobile 60px igual.
- Botões pill (raio 5rem), padding 10/22, fonte 16, peso 500, sem borda:
  primário `#a0f3d0` → hover `#5cebae`; neutro `#efefef` → hover `#dddddd`;
  perigo neutro com texto carmesim e anel 2px `#dc143c`.
- Campos pill, borda 2px `#1b1b1b`, ícone interno (busca e auth), fonte 18;
  select igual (inclusive Ordenar); textarea raio 1,25rem mesma borda;
  checkbox/radio nativos 22px com accent verde.
- Entrada: texto/ilustração à esquerda sem painel escuro nem gradiente, form
  centrado máx. 400px, padding 30/50, sem card/sombra; abas de provedor pill;
  Entrar/Criar segmented com ativo menta; links sublinhados.
- Cards brancos, borda 1px `#dddddd`, raio 5px, sem sombra (vaga, detalhe,
  ajustes, guia, avisos, currículo, tutorial, vazios, instalar).
- Footer `#101522` em 4 colunas (marca, Ajuda, Projeto, Desenvolvedor),
  links brancos hover `#5cebae`, linha social com logo, direitos e ícones.
- Toast branco, borda 2px `#5cebae`, raio 10px, ícone check e barrinha que
  encolhe; modal raio 15px, overlay `rgba(0,0,0,.6)`, sem sombra.
- Montserrat 500 no texto (base 18px), Open Sans 500 nos títulos (sem peso
  800); eyebrow verde bold uppercase; sem gradientes em nenhuma tela.
- Estrela de favorito amarela `#ffc107` preenchida mantida.
- Dark (não existe na referência): derivado do `darkBlue #101522`, acentos
  claros, idêntico no automático e no explícito (só `light-dark()`).

## P0/P1/P2 do inventário corrigidos

- `.cv h4` roxo/lilás → verde escuro com filete menta; halo roxo da logo
  removido; pulso `#4ade80` → `#5cebae` (logo, icon.svg, canvas, celebração,
  PNGs regenerados); manifest/theme-color/meta sem roxo/sidebar.
- Provider tiles pill; botão provedor primário sem borda preta; Ordenar 2px;
  guia com padding lateral e índice alinhado/sticky sob a navbar; coluna de
  vagas sticky abaixo da navbar.
- Segmenteds com ativo menta em todo o app (Entrar/Criar, idioma, funil,
  abas do detalhe, relógio, modal); toast da referência; confirmação com
  anel carmesim; ponteiro/marcas do relógio legíveis no dark; relógio com
  borda única; barra Salvar currículo estática (não sobrepõe campos) e sem
  blur; FilePicker tracejado raio 10px; `.discreto` com estilo próprio;
  ilustração morta do currículo removida; Instalar em card; skip link pill;
  tooltip único da estrela (sem `title`); scrollbar da referência; e-mail de
  avisos em menta/darkBlue/Montserrat com botão pill.
- Chip de Ajustes "Sem chave, já funciona" (jargão) → "Já funciona, sem
  conectar nada" / EN "Already works — nothing to connect".

## Desvios conscientes (acessibilidade e marca)

- Foco visível 2px (a referência remove outline); alvos de 44px; texto verde
  escuro `#05603a` sobre branco para AA (menta puro só em fundo de ação com
  texto preto); item atual da navbar com sublinhado menta 3px + negrito (a
  referência não marca ativo; sem isso só cor indicaria a página).
- Selo roxo da logo mantido (marca aprovada); "Pulse" no verde de ação.
- Textarea não vira pill; folha do currículo branca nos dois temas (papel).
- Alto contraste, forced-colors, reduced-motion, 320px, PT-BR/EN preservados.

## Checklist página × elemento

Ver `tasks.md` (marcado item a item) e `validation.md` (testes, capturas,
agentes e nota honesta). Só local: sem push/PR/merge até o Caio aprovar.
