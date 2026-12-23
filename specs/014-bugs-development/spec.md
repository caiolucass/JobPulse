# Bugs em desenvolvimento

Arrumar em desenvolvimento e só depois, com aprovação, mandar para produção.

1. **Guia sem login é tela apartada.** Quem ainda não entrou vê só marca, idioma, o guia, a volta para a entrada e o rodapé — sem menu do app nem caminho para telas internas. Logado, o guia continua dentro do app.
2. **Entrada formatada e design alinhado à referência** (career-ops.org/pt, sem copiar texto nem ativos): plano, borda fina de 1px, cantos menores, rótulo mono, promessa grande na arte e cartão de login à parte. Vale para o site inteiro, não só o login.
3. **Animação em toda etapa da vaga**, no mesmo espírito do pop de avião do envio: trilha acendendo com pop e o nome da etapa; enviada mantém o avião. Menos movimento continua sem animação, só com o aviso.
4. **Rodapé em todas as telas**: marca, a regra “quem envia é você”, guia rápido, career-ops e GitHub.
5. **Limpar a tela de avisos**: botão “Limpar avisos” com confirmação e apagar por item, nas duas fontes (app e histórico do servidor). Apaga só avisos da própria conta; vagas, currículos e preferências ficam. Rota nova exige login e filtra pela conta da sessão.
