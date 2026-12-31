# Spec 054 - Visual mais próximo da referência e bugs do front

## Contexto

- Pedido do Caio (2026-12-31): corrigir todos os bugs do front e deixar o app igual a `thejaneiro.ag`.
- Problema: a spec 048 usou título condensado e arte em quadro; a referência usa Work Sans Black, Newsreader itálica e hero de borda a borda. A varredura também achou bugs em tablet, celular e tema claro.
- Limite mantido da spec 048: a referência vale como linguagem visual. Logotipo, textos, fotos, vídeos e ilustrações dela não são copiados.

## Requisitos

1. Título em Work Sans 900, palavra de apoio em Newsreader itálica 400, corpo em Helvetica/Arial.
2. Entrada: hero de borda a borda com luz difusa azul e rosa e arte própria (radar e pulso), formulário sobre o hero no computador.
3. Passos como faixas que alternam sans creme e serifada rosa; etiquetas em pílula rosa; menu azul sem linhas nem arte; idioma só em texto.
4. Cabeçalhos internos encostam na barra, com a mesma luz do hero.
5. Bugs corrigidos:
   - etapa atual em preto sobre preto no tema claro;
   - "Trocar conta" e "Sair" fora da tela entre 641 e 1023 px (continuam em Ajustes);
   - provedores de entrada sobrepostos no celular;
   - título da vaga partindo palavra no meio;
   - etapas em 3 + 2 sem rótulo no celular;
   - vaga selecionada sem marca no claro e em azul antigo no escuro;
   - fundo azul antigo atrás do menu no escuro;
   - vão vazio nos cartões da lista;
   - painel "Escolha uma vaga" sobrando no celular;
   - índice de Ajustes estourando em 320 px;
   - balões de tecnologia colados;
   - "Voltar ao guia" por cima do cartão do tutorial no celular;
   - aba "Alerta do LinkedIn" estourando o botão no celular;
   - rótulos da demonstração do Guia invisíveis no claro;
   - classes `cab` e `destaque` com dois significados (diálogo e cartão do Guia).
6. Causa comum: camadas antigas de `app.css` disputando especificidade. `app.css` passa para uma cascade layer e as correções ficam em `editorial.css`.

## Preservado

Rotas, dados, textos, permissões, tutorial, três temas, PT-BR/EN, estrela amarela, rodapé destacado no escuro.
