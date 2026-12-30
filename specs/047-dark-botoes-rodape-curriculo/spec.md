# Spec 047 — bugs do modo escuro: botões, rodapé e currículo

Pedido do Caio (2026-12-29, com capturas): legenda invisível no fundo
verde dos botões; rodapés invisíveis nos modos escuros; currículo
escuro também nos modos escuros.

## Causas

1. `.entrada-aba.ativa` ganhava fundo menta nas camadas finais sem
   cor própria: herdava o texto branco do tema escuro.
2. Rodapé `#101522` é o mesmo fundo da página no escuro: sem borda,
   a faixa some (o texto branco flutua no fundo).
3. `.cv` era folha branca fixa nos dois temas.

## Correção (só CSS, camada spec 047 no fim de `app.css`)

- Aba ativa: `color: var(--on-brand)` (escuro sobre menta).
- Rodapé: `light-dark(#101522, #1a2334)` + borda no escuro;
  contraste `#111` com borda branca.
- Currículo na tela: `light-dark(#fff, #1a2334)`, texto e títulos
  claros no escuro; contraste preto/branco. PDF não muda.

## Validação

`frontend/tests/dark-bugs.spec.js`: cores computadas no escuro
(aba ativa, rodapé ≠ fundo, folha escura) + capturas.
