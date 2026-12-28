# 029 — Relógio no horário do resumo

Caio pediu trocar o dropdown de hora ("8h") por um relógio/seletor de
horário de verdade, usando uma lib do React.

## Decisão

- Lib: `react-time-picker` 8.1.0 (MIT, React 19), que usa `react-clock`
  para o relógio analógico. Leve e com CSS próprio empacotado pelo Vite; os estilos inline dos
  ponteiros são CSSOM via React e não exigem afrouxar a CSP
  (`style-src 'self'` intacto), ao contrário de lib com CSS-in-JS.
- Campo `HH:mm`, mas só a hora vale: a rodada do resumo é de hora em
  hora (`digestHour` 0–23 no servidor e cron horário) e o texto na tela
  diz que sai dentro daquela hora. Formato só-hora da lib não dispara
  `onChange` (ela descarta o primeiro campo ao conferir preenchimento),
  então o minuto fica visível, volta para `00` e a tela avisa "Só a hora
  conta"; mexer só no minuto não salva nada.
- Relógio clicável (pedido do Caio em 2026-12-28): botão de relógio abre
  o mostrador (`react-clock` direto, 6.0.0) com os números como botões de
  44 px — tocar num número escolhe e salva a hora na hora, com o escolhido
  destacado (`aria-pressed`). Dois períodos, 0h–11h e 12h–23h, mostram a
  hora de verdade no mostrador (12 no topo, 15 à direita no segundo
  período), sem ambiguidade de manhã/tarde. Campo digitável continua
  valendo; Esc e clique fora fecham, "Pronto" fecha devolvendo o foco.
- Sem botão de limpar: horário é obrigatório, como no dropdown.
- Rótulos em PT-BR e EN; botão do relógio com 52 px e campos com 48 px
  de altura; relógio nas
  cores do app (roxo, preto e verde) nos temas claro, escuro e contraste.

## Não muda

- Contrato com o servidor: continua `digestHour` inteiro de 0 a 23, no
  fuso detectado, valendo para vaga que combina e resumo do dia.
- Nenhuma migração, nenhuma rota nova, nenhum dado novo guardado.
