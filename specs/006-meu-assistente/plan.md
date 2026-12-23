# Plano

Só front. Nenhuma rota, campo de banco ou formato salvo novo: a escolha do
caminho viaja dentro da configuração do assistente que já é gravada no
aparelho (`path: 'solo' | 'own' | 'key'`), e configuração antiga sem esse
campo é lida pelo caminho que a fonte salva já indica.

- `ui/pages/settings/AiPanel.jsx`: título novo, três rádios por efeito,
  passos do copiar/colar no caminho sem chave, campos atuais só dentro do
  caminho avançado, nomes de campo pelo efeito.
- `application/aiSettings.js`: validação guiada ao salvar/testar/listar
  versões, sempre com a saída simples; mensagens sem jargão.
- `application/errors.js` + `infrastructure/aiProviders.js`: textos de falha
  e ajudas dos serviços pelo efeito, com saída; detalhe interno do serviço
  não aparece para a pessoa.
- `ui/pages/jobTabs/OwnAi.jsx` e `AiRequirements.jsx`: mesmo vocabulário
  ("meu assistente", "só o JobPulse") na vaga, onde o copiar/colar acontece.
- `application/onboarding.js` + `ui/pages/SetupGuide.jsx`: passo opcional
  do assistente, fora da conta dos obrigatórios.
- `ui/pages/SettingsPage.jsx`: índice das seções com o nome novo.
- `ui/app.css`: cartões dos três caminhos, reaproveitando cores e bordas.
- Testes de tela atualizados para o caminho novo (abrir o avançado antes de
  escolher o serviço) e casos novos: padrão grátis, copiar/colar sem chave,
  validação guiada e passo opcional que não trava o guia.
