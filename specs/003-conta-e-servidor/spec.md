# 003: conta e servidor

Pedido em 22/12/2026: currículo em PDF, hospedagem gratuita, e-mail de vagas compatíveis, login com Google ou LinkedIn, back-end em Java, front em React, Redis para as sessões, cores novas, pipelines e segurança em camadas.

| # | Requisito | Como se confere |
|---|---|---|
| R1 | O currículo de cada vaga baixa em PDF A4, com texto selecionável | `test/pdf.test.mjs`, teste de tela do download |
| R2 | Sem login, o site mostra só a porta de entrada, e a API não entrega dado | `FluxoTest.semLoginNadaAbre`, tela "sem login só aparece a porta" |
| R3 | Entram apenas e-mails confirmados e liberados; Google e LinkedIn levam à mesma conta | `loginRecusado`, `linkedinSemNonceChegaNaMesmaConta` |
| R4 | A sessão vive no Redis, cifrada, e pode ser encerrada em todos os aparelhos | `sessaoFicaNoRedisCifradaEAcabaQuandoDeve` |
| R5 | Uma conta nunca vê dados de outra; o que é pessoal fica cifrado no banco | `cadaContaSoVeOQueESeuENadaSensivelFicaAberto` |
| R6 | Toda gravação exige token CSRF; há limite por endereço, por conta e de tamanho | `csrfObrigatorioParaGravar`, `entradaEstranhaERecusada` |
| R7 | Os dados acompanham a pessoa entre aparelhos; sem internet, o app continua e envia depois | tela "sem internet continua, e envia quando volta" |
| R8 | Um e-mail por dia útil, só com vagas compatíveis e ainda não enviadas, só para quem ligou, com link para parar | `rodadaDiariaEnviaSoOQueCombinaEUmaVez` |
| R9 | A chave da IA do servidor nunca chega ao navegador | `iaRepassaSemMostrarAChaveERespeitaOLimite` |
| R10 | A pessoa apaga a conta e tudo some | `emailDeTesteEApagarConta` |
| R11 | Todas as telas passam em WCAG 2.2 AA nas regras automáticas, claro e escuro, de 320 a 1280 px | telas "acessibilidade e encaixe" |

Fora do escopo: enviar candidatura, senha própria, cadastro aberto ao público.
