# Validação - Spec 054

## Como foi

1. Primeira passada feita por quem implementou. O relato dela exagerava a varredura: a rodada final não incluía o alto contraste.
2. Depois do primeiro envio, o agente `validator` conferiu a spec com medidas próprias, e o agente `tester` escreveu testes de borda sem ver a implementação como referência.
3. Os achados foram corrigidos por quem implementou. O `validator` não foi chamado de novo; os testes do `tester` passaram sem alteração.

O fluxo SDD não foi seguido à risca: a spec nasceu durante a implementação, e não há `plan.md` nem `tasks.md`.

## Achados e correções

Regressões da spec 054:

- vaga arquivada no celular sem o nome das etapas;
- idioma e etapa atual ilegíveis com cores forçadas e fundo claro;
- Instalar com degradê no alto contraste;
- "Limpar avisos" abaixo de 4,5:1 entre 850 e 1060 px;
- marca com alvo de 32 px abaixo de 360 px;
- números do menu azul pequenos e com pouco contraste.

Outros defeitos corrigidos, vários anteriores a esta spec:

- X do menu azul coberto pela lista em tela baixa: tocar em fechar levava para Vagas;
- botão do menu fora da tela com o maior tamanho de texto;
- rótulos sobrepostos ou cortados com texto ampliado, no celular e no computador;
- buraco na grade com três provedores de entrada;
- "Create account" fora do botão em inglês;
- link "Pular para o conteúdo" aparecendo sem foco com texto ampliado;
- contador do filtro abaixo de 7:1 no alto contraste;
- texto dos primeiros passos sob o botão em 320 px;
- contador de avisos sem limite: acima de 99 mostra "99+";
- passos de instalação em preto sobre preto em Avisos, no claro, em navegador sem notificação (iPhone antes de instalar). Achado no WebKit.

## Evidência

- Lint, formatação, `build` e `build:claude`: verdes.
- `npm run test:ui`: 247/247, com 81 testes novos em `visual-054.spec.js` (16) e `visual-054-bordas.spec.js` (65).
- Varredura final: 18 telas, 3 temas e 4 larguras (1440, 768, 390 e 320), 216 combinações. Único aviso: o rosa do logotipo sobre o azul do menu, isento por ser marca.
- WebKitGTK 2.52, o motor do Safari em versão Linux, com os cabeçalhos de segurança do `vercel.json` (menos HSTS e com quadro liberado para simular larguras): as mesmas 216 combinações, com o mesmo aviso único, sem violação de CSP. Fluxos conferidos: entrar com senha, trocar etapa e aba, abrir e fechar o menu em tela baixa, navegar, abrir e fechar o diálogo, mudar para inglês.
- CI do PR 118, no commit anterior a esta correção: verde, com back-end testado contra PostgreSQL e Redis.

## Decisões com texto ampliado

- Entre 1024 e 1440 px, com o maior tamanho, tema e conta saem da barra e ficam em Ajustes.
- No celular, os rótulos da barra inferior e dos botões de entrada têm teto pela largura da tela.
- No Guia e em Instalar sem login, "Entrar" sai do topo e fica no menu.

## Não verificado

- Firefox, Safari da Apple (macOS e iOS), leitor de tela e aparelhos físicos.
- Front e servidor real juntos: a suíte e o WebKit usam a API simulada.
- Administração, diálogo de confirmação e impressão.
