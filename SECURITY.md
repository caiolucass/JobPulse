# Segurança e privacidade

## Para onde vão os seus dados

- **Versão instalável:** vagas, currículo e textos ficam no navegador do aparelho. Ao analisar ou gerar, o currículo base e a vaga vão para a IA que você configurou, e para mais ninguém. Não há servidor nosso nem coleta de uso.
- **Dentro do Claude:** ficam no banco do app, na sua conta. Quem você convidar também vê.
- **Kit:** lê e grava na sua pasta do career-ops. As notificações levam só cargo, empresa, nota e link.

## A chave da IA

Na versão instalável, fica na aba aberta; só é guardada no aparelho se você marcar "Lembrar". Quem usa o mesmo perfil do navegador consegue lê-la: use uma chave com limite de gasto. No kit, fica no `.env`, fora do git, e não é passada aos programas do career-ops. Ela não entra na cópia de segurança.

## Proteções

- Todo texto externo é escapado antes de ir para a tela, e links só abrem se forem https.
- A versão instalável tem política de conteúdo que só executa código do próprio site.
- O texto da vaga vai para a IA marcado como dado, sem poder fechar a marca.
- O kit chama programas com argumentos separados, nunca montando comando com texto de fora.
- O instalador confere o commit do career-ops antes de rodar qualquer coisa dele.

## Limites conhecidos

- No computador, dentro do Claude, o app pede acesso total para abrir o kit. É uma permissão ampla; sem ela, só os recursos do career-ops param.
- Marcar o texto da vaga reduz, mas não elimina, o risco de ele influenciar a IA. Releia antes de enviar.
- A conferência de fatos aponta números e tecnologias novos. Não percebe um exagero escrito com palavras comuns.

## Relatar uma falha

Use a aba **Security → Report a vulnerability** do repositório. Não abra issue pública com dados pessoais.
