# Índice de specs

Specs vigentes e substituídas. Spec substituída continua no repositório como
histórico, com a marca no topo do `spec.md`; quem vale é a spec que a
substituiu, citada na marca. Números repetidos (005, 006, 010) são débito
documentado em `docs/avaliacao-agentes.md`: não renumerar sem atualizar este
índice e as referências.

## Vigentes

| Spec | Assunto |
|---|---|
| [002-open-app](002-open-app/spec.md) | App instalável, acessível e com qualquer IA |
| [003-account-and-server](003-account-and-server/spec.md) | Conta e servidor |
| [005-pdf-ats-latex](005-pdf-ats-latex/spec.md) | PDF de currículo aprovado por ATS, com caminho LaTeX |
| [006-guardrails-conteudo-externo](006-guardrails-conteudo-externo/spec.md) | Conteúdo externo é dado, nunca instrução |
| [006-meu-assistente](006-meu-assistente/spec.md) | Meu assistente (opcional), sem jargão |
| [007-sem-chave-career-ops](007-sem-chave-career-ops/spec.md) | Sem chave, quem trabalha é o career-ops |
| [008-guia-rapido-idiomas](008-guia-rapido-idiomas/spec.md) | Guia rápido e site em PT-BR e EN |
| [009-perfil-career-ops](009-perfil-career-ops/spec.md) | Perfil conversa com o career-ops |
| [010-avisos-claros](010-avisos-claros/spec.md) | Avisos claros: preferências, instalação guiada e diagnóstico |
| [010-mcp-reverso-sem-chave](010-mcp-reverso-sem-chave/spec.md) | JobPulse como servidor MCP (integração reversa) |
| [010-pedir-acesso](010-pedir-acesso/spec.md) | Pedir acesso sem abrir a porta |
| [011-design-seletor-idioma](011-design-seletor-idioma/spec.md) | Design alinhado à referência e seletor de idioma compacto |
| [012-curriculo-formatacao](012-curriculo-formatacao/spec.md) | Currículo completo: formatação ao salvar |
| [013-seletor-idioma-topo](013-seletor-idioma-topo/spec.md) | Seletor de idioma na barra superior |
| [014-bugs-development](014-bugs-development/spec.md) | Bugs em desenvolvimento |
| [015-design-referencia](015-design-referencia/spec.md) | Design alinhado à referência |
| [016-design-roxo-preto-verde](016-design-roxo-preto-verde/spec.md) | Design da referência em roxo, preto e verde |
| [017-icones-idioma-tema-git](017-icones-idioma-tema-git/spec.md) | Ícones de idioma, tema e GitHub |
| [018-barra-cookie-tipografia-hero](018-barra-cookie-tipografia-hero/spec.md) | Barra compacta, cookie em pop-up, tipografia e frase inicial |
| [019-curriculo-fonte-moderna](019-curriculo-fonte-moderna/spec.md) | Currículo formatado e fonte moderna |
| [020-ajustes-guia-curriculo](020-ajustes-guia-curriculo/spec.md) | Ajustes do guia, currículo e barra |
| [021-fontes-himalayas-ats](021-fontes-himalayas-ats/spec.md) | Fontes Himalayas e ATS curados |
| [022-visao-admin-usuario](022-visao-admin-usuario/spec.md) | Visão de administrador e de usuário comum |
| [023-tutorial-baloes](023-tutorial-baloes/spec.md) | Tutorial de primeiro acesso e balões |
| [024-avaliacao-agentes](024-avaliacao-agentes/spec.md) | Avaliação dos agentes: correções e documentação |
| [025-dedup-entre-fontes](025-dedup-entre-fontes/spec.md) | Deduplicação entre fontes |
| [027-abas-ajustes-notificacoes](027-abas-ajustes-notificacoes/spec.md) | Abas separadas: Ajustes e Notificações |
| [028-curriculo-duplicado](028-curriculo-duplicado/spec.md) | Currículo completo duplicando e sem atualizar |
| [029-relogio-resumo](029-relogio-resumo/spec.md) | Relógio no horário do resumo (react-time-picker) |
| [030-login-cadastro-pipelines](030-login-cadastro-pipelines/spec.md) | Login/cadastro Google, GitHub e conta pessoal; pipelines PRD/development |
| [038-acesso-aberto-admin](038-acesso-aberto-admin/spec.md) | Acesso aberto para qualquer conta confirmada; dono como único administrador |
| [039-tutorial-obrigatorio-acao](039-tutorial-obrigatorio-acao/spec.md) | Tutorial obrigatório guiado por ação, com progresso salvo |
| [040-layout-vagas-curriculo](040-layout-vagas-curriculo/spec.md) | Layout de Vagas e Currículo: largura útil e alinhamento |
| [041-design-premium](041-design-premium/spec.md) | Design premium (substituído visualmente pela 042) |
| [042-front-myportfy](042-front-myportfy/spec.md) | Front na linguagem do My-Portfy: menta, pill, navbar no topo, estrela amarela (substituído visualmente pela 048) |
| [048-design-thejaneiro](048-design-thejaneiro/spec.md) | Design editorial preto/creme/rosa/azul/amarelo, menu overlay azul, cursor rosa e marquee |
| [048-design-thejaneiro](048-design-thejaneiro/spec.md) | Design editorial preto/creme/rosa/azul/amarelo, menu overlay azul, cursor rosa e marquee |
| [049-conta-lembrada-sessao](049-conta-lembrada-sessao/spec.md) | Conta lembrada só depois da sessão confirmada |
| [050-conflitos-pr114](050-conflitos-pr114/spec.md) | Conflitos do PR #114 (development → main) |
| [051-teste-overlay-estavel](051-teste-overlay-estavel/spec.md) | Teste do overlay logado estável (corrida com a verificação de sessão) |
| [052-bugs-visuais-avisos](052-bugs-visuais-avisos/spec.md) | Bugs visuais das capturas de 2026-12-31: avisos, toast, relógio, atalhos e cursor |
| [053-conflitos-pr117](053-conflitos-pr117/spec.md) | Conflitos do PR #117 (development → main) |

## Substituídas (histórico, não apagar)

| Spec | Substituída por |
|---|---|
| [001-radar](001-radar/spec.md) | 002, 003, 007 e 021 (fontes, conta/servidor, motor sem chave e fontes atuais) |
| [004-allowed-emails](004-allowed-emails/spec.md) | 010-pedir-acesso e 022; lista/pedidos removidos pela 038 |
| [010-pedir-acesso](010-pedir-acesso/spec.md) | 038 (pedidos de acesso removidos; entrada aberta) |
| [005-notification-center](005-notification-center/spec.md) | 010-avisos-claros e 024 (preferências, rodada pelas preferências e central) |
