# Spec 055 - Estados legíveis depois do clique

## Contexto

- Pedido do Caio (2026-12-31): avaliar o site de novo e corrigir os bugs. A captura mostrava o resultado de "Buscar novas" e "Detalhes da busca" em texto creme sobre caixa creme.
- As varreduras da spec 054 só olhavam telas paradas. O que nasce depois de um clique ficou de fora.

## Causa principal

Os blocos pretos e azuis usam texto claro nos dois temas, mas as caixas criadas dentro deles pegavam o fundo do tema claro. Agora essas caixas declaram a paleta escura.

`color-scheme: dark` sozinho não basta: o build converte `light-dark()` para navegadores sem suporte, e o token já chega resolvido pela raiz. Funciona no modo dev e falha no site publicado.

## Requisitos

1. Toda mensagem, detalhe e aviso dentro de bloco escuro tem contraste de 4,5:1, e de 7:1 no alto contraste. Vale também para o alerta do perfil e a confirmação da etapa.
2. Relógio do resumo: texto de ajuda legível, período e hora escolhidos em amarelo, "Pronto" com texto preto também com o mouse em cima.
3. Diálogos saem direto no `body`: o de instalar herdava o estilo dos ícones da barra. O foco volta a quem abriu, e o de instalar abre no título.
4. Falha da IA aparece em vermelho, e aviso comum em borda neutra. Os dois usavam a borda verde de sucesso.
5. Passos da candidatura com o número ao lado da ação, e radar visível durante a análise. As regras dos dois se perderam nas specs 032 a 037.
6. Etiqueta do requisito acompanha o texto; lista vazia sem o número "01"; primeiros passos com texto na largura toda no celular; "✓" legível no verde; nota com cantos de 1 rem.
7. Nenhuma palavra partida em título, botão ou destaque, de 320 a 2560 px. Casos corrigidos: "JobPulse" na tela de verificação, nomes das etapas entre 1024 e 1272 px (só a atual aparece, como no tablet), "Acessibilidade" em 320 px e títulos dos avisos com letra muito grande.
8. O ponto rosa do mouse não deixa riscos por onde passa: o desenho fica afastado do limite da camada, e a posição cai sempre em pixel inteiro. Ele só cresce sobre link, botão e afins; antes crescia na página toda.

## Preservado

Rotas, dados, textos, permissões, três temas e as cores das telas paradas (exceto os ajustes de tamanho do requisito 7).
