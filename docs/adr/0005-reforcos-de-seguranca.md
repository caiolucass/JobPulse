# 0005 — Reforços de segurança: limites, tokens e confiança no proxy

- **Estado:** Proposto — [PR #30](https://github.com/caiolucass/JobPulse/pull/30) aberto, ainda não publicado (22/12/2026)
- **Relacionado:** [SECURITY.md](../../SECURITY.md), [0003](0003-conteudo-externo-e-dado-nao-instrucao.md)

## Contexto

Uma revisão de segurança do código e da configuração encontrou pontos para apertar, mesmo sem nenhum deles ser, sozinho, uma porta aberta: respostas de serviços externos sem teto de tamanho, corpo de pedido contado só pelo cabeçalho, confiança implícita em cabeçalho de endereço vindo de fora, resumo de endereço reversível, inscrição de notificação que podia trocar de conta conhecendo só o endereço dela, link de cancelamento de e-mail reutilizável, cabeçalhos de segurança diferentes entre os dois jeitos de publicar, ambiente inteiro do computador passando para scripts filhos, imagens de banco e Redis fora da revisão automática de dependências e teto de uso de IA só por conta.

## Decisão proposta

Corrigir todos os pontos encontrados, independente do nível, seguindo três ideias:

- **Limite explícito em tudo que vem de fora:** tamanho de resposta e de pedido com teto contado durante a leitura, e uso de IA com teto também no total, não só por conta.
- **Confiança só onde ela foi combinada:** cabeçalho de endereço real só vale atrás de proxy confiável declarado; inscrição de aparelho só troca de conta com as chaves dela; link de cancelamento troca a cada uso.
- **Erro simples para a pessoa, detalhe nenhum do servidor:** mensagem genérica na tela, como já vale desde a correção dos erros que vazavam detalhe interno. O que a pessoa precisa saber é o que aconteceu e o que fazer — não como o servidor funciona por dentro.

Os dois jeitos de publicar (Vercel e servidor próprio) passam a ter os mesmos cabeçalhos de segurança, com teste comparando os dois. Antes de publicar, as variáveis de confiança no proxy precisam ser ligadas no ambiente de produção, como o PR registra.

## Alternativas consideradas

- **Corrigir só o que parece grave:** os pontos menores são justamente os que se combinam depois. A revisão foi feita para fechar todos de uma vez.
- **Deixar a configuração como está e confiar na plataforma:** a confiança implícita quebra no dia em que o app roda fora da plataforma esperada.

## Consequências

- Menos superfície para abuso e para vazamento, sem mudar nada do uso normal.
- Quem publica a própria cópia precisa declarar quando está atrás de proxy confiável; o README e o PR dizem onde.
- Enquanto o PR não for aprovado e publicado, vale a configuração atual descrita no `SECURITY.md`.
