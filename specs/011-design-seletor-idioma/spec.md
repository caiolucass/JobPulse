# Design alinhado à referência e seletor de idioma compacto

Pedido do Caio em 2026-12-23, com captura da tela de saída: o botão PT-BR | EN
estava como caixa larga de largura total, parecendo campo de formulário, em
todas as telas. Ele pediu basear o design do site em https://career-ops.org/pt.

Causa: o seletor era filho de grades (`.porta-cartao`, `.atalhos` em coluna)
que esticam os itens; sem largura própria, a caixa ocupava a linha inteira e
os rótulos ficavam encostados à esquerda.

Correção: seletor compacto em pílula (`width: fit-content`, nunca estica),
rótulos mono maiúsculos, estado ativo invertido, alvo de toque de 44px, foco
visível, temas claro/escuro/contraste pelos tokens existentes. Vale para
entrada, saída, barra e Ajustes, pois é o mesmo componente.

Alinhamento visual aos princípios da referência, sem copiar texto nem ativos:
superfícies planas, bordas finas de 1px, cantos menores, fundo escuro neutro,
títulos com tracking mais fechado e rótulos mono pontuais. Identidade própria
mantida (azul/lima do JobPulse).

Animação de etapa (pedido junto): o select de etapa virou trilha selecionável
(Nova → Analisada → Currículo pronto → Enviada → Entrevista, Arquivada à
parte), com destaque que desliza entre etapas, barra de progresso animada e
confirmação "✓ Etapa: X" anunciada a leitores de tela. Botões nativos com
aria-pressed, alvo de 44px, quebra de linha no celular e menos movimento
respeitado (sem transição nem animação).
