# 030 — Login/cadastro (Google, GitHub, conta pessoal) e pipelines por ambiente

Caio pediu (2026-12-28): pipeline separada para PRD e para development no
GitHub, com values por ambiente; e front/back com login e cadastro
(Google, conta pessoal ou GitHub), com tela animada para cada opção,
inspirada em https://dev-myportfy.netlify.app/signin (referência visual;
nenhum texto/ativo copiado — a página é SPA e não expôs texto legível na
leitura feita).

## Decisões

- **Liberação continua valendo.** Cadastro não abre o app para qualquer
  pessoa: quem se cadastra com conta pessoal e confirma o e-mail, mas
  ainda não foi liberado, vira pedido de acesso para o administrador
  aprovar (mesmo fluxo do "Pedir acesso"). Google/GitHub com e-mail não
  liberado continuam recusados como hoje. O administrador segue sendo o
  dono; usuário comum não vê lista de usuários.
- **Google**: já existia (OIDC, e-mail verificado). Ganha tela própria
  animada e botão de cadastro (mesmo fluxo OAuth: cadastro e login são a
  mesma porta).
- **GitHub**: OAuth2 (não é OIDC). Escopo mínimo `user:email`; o e-mail que vale é o primário **verificado** de
  `/user/emails` — e-mail público do perfil não basta. PKCE ligado.
  Precisa de OAuth App do GitHub por ambiente (callback
  `/api/callback/github`), com `GITHUB_CLIENT_ID/SECRET` nas variáveis
  do ambiente; sem isso o botão não aparece.
- **Conta pessoal**: nome + e-mail + senha (mín. 10, máx. 72 bytes), senha só
  como hash BCrypt. Cadastro exige código de 6 dígitos enviado ao e-mail
  (hash guardado, validade 15 min, máx. 5 tentativas, reenvio com espera
  de 60 s) — sem confirmar o e-mail não entra, para ninguém cadastrar o
  e-mail liberado de outra pessoa. "Esqueci minha senha" usa o mesmo
  código; trocar a senha encerra as outras sessões. Confirmar o cadastro
  exige código + a senha daquele cadastro. Respostas de
  cadastro/recuperação são genéricas e o e-mail sai fora do pedido (não
  enumeram quem já tem conta nem pelo tempo de resposta);
  erro de login é genérico. Limites por IP nas rotas abertas e teto de
  códigos por e-mail/dia.
- **Sessão única**: os três caminhos caem na mesma sessão (Redis, cookie
  `__Host-`), mesmo `AuthenticatedUser`, mesmo registro de acessos
  (`sign_in.provider`: google/github/pessoal/linkedin).
- **Tela animada por opção**: seletor Google | GitHub | Conta pessoal;
  cada painel entra com animação própria (deslize/escala suaves, cores
  roxo/preto/verde), respeitando `prefers-reduced-motion`. Conta pessoal
  alterna Entrar/Criar conta/Confirmar código/Recuperar senha. PT-BR e
  EN, teclado, foco visível, alvos de 44 px, 320 px sem quebrar.
- **Pipelines**: workflow reutilizável de CI chamado por
  `pipeline-development.yml` (push/PR em `development`, environment
  `development`) e `pipeline-prd.yml` (push/PR em `main`, environment
  `production`); values vêm dos GitHub Environments (`vars.APP_URL` de
  cada ambiente). Security também roda em `development`. Check pós-deploy
  cobre Production e Preview/development. Nenhum segredo no repositório;
  values de CI são efêmeros (banco/Redis de teste).

- **Logo nova** (pedido do Caio em 2026-12-28; opção 1 + ícone 5
  aprovados por ele no mesmo dia, depois de rejeitar o radar): wordmark
  com o nome inteiro — "Job" na cor do texto, "Pulse" em roxo e a linha
  verde do pulso atravessando o P (pulse = batimento, o sinal vivo da
  busca). Ícone/favicon/instalável: selo roxo com o P branco cortado pelo
  mesmo pulso verde, que também aparece na barra quando o nome não cabe
  (320 px). Frase "seu radar de vagas" mantida.

## Não muda

- LinkedIn continua existindo quando configurado (botão na tela do
  Google? não — segue como opção extra quando o servidor oferece).
- Erros para a pessoa são genéricos, sem detalhe interno.
- Nenhuma candidatura automática; nada de Kafka.

- **Nova interface (proposta UI/UX aprovada por Caio em 2026-12-28)**:
  home com hero (promessa, resumo e passos Encontre/Prepare/Envie,
  deixando claro que nada é enviado sem a pessoa) ao lado do cartão de
  acesso dividido em **Entrar | Criar conta**; dentro de cada metade,
  Google, conta pessoal e GitHub (LinkedIn quando configurado), cada
  opção com sua tela animada. Cadastro pessoal pede código; quem ainda
  não foi liberado vira pedido de acesso e é avisado por e-mail quando
  o administrador aprovar. Reenvio de código na tela, validade de
  15 minutos e aviso de spam.
- **Segurança da conta pessoal**: a senha do cadastro só vale depois
  do código e fica amarrada a ele; confirmar exige a senha do cadastro,
  então recadastrar o e-mail alheio (pré-hijacking) não faz a conta
  nascer com a senha de quem recadastrou. A cota diária de códigos é
  consumida antes de gravar o código novo (estourada, o anterior segue
  válido) e devolvida quando a espera de reenvio impede o envio; refund
  de contador no Redis tem piso zero e não cria chave sem TTL. Sem
  `DATA_KEY` válida de 32 bytes (nem zerada) o servidor não sobe — sem
  chave HMAC de reserva conhecida. Tentativas e consumo do código são
  atômicos; apagar a
  conta ou sair da lista de liberados apaga credencial e códigos;
  falha do provedor de e-mail não muda a resposta genérica. PR roda
  sem o environment do ambiente (só push na branch o usa).

- **Ajuste de 2026-12-28 (Caio)**: botões da tela de login alinhados numa
  grade só (opções de entrada com a mesma largura e altura, ações em
  largura inteira); os botões de guia e de instalação saem da tela de
  login — guia segue na tela apartada `#guia` e instalação ganha tela
  apartada `#instalar`, ambas alcançáveis pelo rodapé, com ou sem login.
