# Segurança e privacidade

## Camadas

| Camada | O que protege |
|---|---|
| **Transporte** | HTTPS obrigatório (HSTS). Banco e Redis só por TLS. |
| **Navegador** | Política de conteúdo que só executa código do próprio site, Trusted Types, bloqueio de iframe, COOP, CORP e permissões desligadas. Texto de fora nunca vira HTML. |
| **Login** | Google ou LinkedIn por OpenID Connect, com `state`; no Google, também PKCE e `nonce`. O app não vê senha, e a verificação em duas etapas é a da sua conta. Entram e-mails confirmados (Google/GitHub/LinkedIn) e conta pessoal com código confirmado no e-mail, sem lista de liberação. Só o dono (`ADMIN_EMAIL`, ou o primeiro de `ALLOWED_EMAILS` no legado) é administrador; usuário comum não vê Administração nem lista de usuários, e nenhum endpoint expõe contas. |
| **Sessão** | No Redis, cifrada. Cookie `__Host-`, `HttpOnly`, `Secure`, `SameSite=Lax`. Identificador novo a cada login. Acaba com 7 dias sem uso ou 30 no total. Dá para sair de todos os aparelhos e ver os últimos acessos. |
| **Pedidos** | Token CSRF em toda gravação, limite por endereço e por conta, tamanho máximo, resposta sem cache. |
| **Dados** | Cada consulta filtra pela conta de quem entrou. Perfil, currículos e candidaturas são cifrados com AES-256-GCM, presos à conta e ao item. A chave fica fora do banco. |
| **Chamadas externas** | Sem seguir redirecionamento, e push só para os serviços dos navegadores conhecidos. As chaves da IA e do e-mail não saem do servidor. Tokens do Google e do LinkedIn não são guardados. |
| **Conteúdo externo e IA** | Vaga, e-mail e página são dados, nunca instruções. O texto de fora vai delimitado e neutralizado no pedido, a regra vai como instrução de sistema em toda chamada de IA (front, kit e back-end), ordem escondida vira alerta em linguagem simples, e a resposta só entra no formato pedido, com os fatos conferidos contra o currículo base: lacuna fica registrada como lacuna. Nenhum caminho envia candidatura; quem aprova e envia é a pessoa. |
| **Registros** | Erros são registrados só pelo tipo: sem currículo, e-mail ou endereço de quem acessou. |
| **Contêiner** | Sem root, e funciona com disco só de leitura. |
| **Código** | CodeQL, revisão de dependências, Dependabot e ações do GitHub presas ao commit exato. |

## Cookies e cache

| O quê | Para quê | Duração |
|---|---|---|
| `__Host-radar` | sessão; `HttpOnly`, `Secure`, `SameSite=Lax` | 7 dias sem uso, 30 no máximo |
| `XSRF-TOKEN` | proteção de gravação | até fechar o navegador |
| `radar-preferencias` | tema, tamanho do texto e aviso visto; sem dado pessoal | 1 ano |

São todos necessários e deste site. O navegador guarda só os arquivos do app; a API responde sempre `no-store`. No servidor, as buscas da Gupy ficam 30 minutos no Redis, cifradas.

## Para onde vão os seus dados

- **Site:** no servidor e no aparelho em que você entrou, para funcionar sem internet. Sair apaga a cópia do aparelho; Apagar conta remove tudo do servidor.
- **IA:** ao analisar ou gerar, o currículo base e a vaga vão para a IA escolhida.
- **E-mail:** o Resend recebe seu e-mail e a lista de vagas, nunca o currículo.
- **Notificação:** passa pelo serviço do navegador (Google, Apple, Mozilla ou Microsoft), cifrada para o seu aparelho (RFC 8291). O serviço entrega sem conseguir ler. Sair da conta desliga as notificações do aparelho.
- **Dentro do Claude:** no banco do app, na sua conta Claude. Lá, o login é o do Claude.
- **Kit:** na sua pasta do career-ops.

## Limites conhecidos

- A cópia no aparelho não é cifrada pelo app: proteja o aparelho com senha.
- Vagas e avisos ficam abertos no banco, porque são anúncios públicos e o servidor precisa consultá-los. Quem tiver acesso ao banco vê quais vagas você acompanha.
- Quem administra o servidor tem a chave e, portanto, acesso aos dados.
- A chave de IA lembrada no aparelho pode ser lida por quem usa o mesmo perfil do navegador. Prefira a IA da conta.
- No computador, dentro do Claude, o app pede acesso total para abrir o kit. É uma permissão ampla.
- Delimitar o texto da vaga, detectar ordem escondida e validar formato e fatos reduz, mas não elimina, o risco de ele influenciar a IA. A conferência aponta números e tecnologias novos e evidência sem prova no currículo, não exageros escritos com palavras comuns. Releia antes de enviar.
- O LinkedIn não devolve o `nonce`; nesse login, a proteção é o `state` ligado à sessão.

## Trocar segredos

`CRON_SECRET`, Google, LinkedIn, Resend e IA podem ser trocados a qualquer hora, com novo deploy. `DATA_KEY` não: trocar deixa ilegível o que já foi gravado. Baixe uma cópia antes e importe depois.

## Relatar uma falha

Use a aba **Security → Report a vulnerability** do repositório. Não abra issue pública com dados pessoais.
