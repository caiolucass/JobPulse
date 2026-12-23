# Seletor de idioma na barra superior

Pedido do Caio em 2026-12-23: o botão de tradução (PT-BR | EN) no topo da
tela, como no https://career-ops.org/pt (referência visual apenas, sem copiar
texto nem ativos).

Antes: nas telas de entrada e saída o seletor ficava no fim do cartão; nas
telas internas, nos atalhos da barra (no computador, embaixo do menu lateral);
e duplicado em Ajustes → Idioma.

Agora: uma barra superior fixa em todas as telas, com a marca à esquerda e o
seletor compacto em pílula no canto direito. Entrada, saída (inclusive "Você
saiu de todos os aparelhos") e verificação de entrada ganham essa barra, e o
seletor sai do fim do cartão. Nas telas internas (vagas, currículo, avisos,
ajustes, guia) o seletor fica no topo da barra; no computador a barra
atravessa a largura acima do menu lateral e no celular marca e idioma ficam
na primeira linha, com os atalhos compactos (instalar, cores, conta) na
segunda, sem cobrir o conteúdo. Ajustes → Idioma foi removido: um seletor só
por tela.

Mantidos: acessibilidade (grupo rotulado, aria-pressed, foco visível, alvo de
toque de 44px), temas claro/escuro/contraste pelos tokens existentes, escolha
salva no aparelho e `lang` da página acompanhando.
