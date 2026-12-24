// English for the shared components (ui/components) and their fixed texts.
// Keyed by the PT-BR source text; {name} parts are filled in by t().
export const EN_COMPONENTS = {
  Idioma: 'Language',

  // Celebration
  'Combina com você': 'Good match for you',
  'Combina pouco': 'Not a great match',
  'Currículo pronto': 'Resume ready',
  'Currículo salvo': 'Resume saved',
  'PDF baixado': 'PDF downloaded',
  Copiado: 'Copied',
  'Candidatura enviada': 'Application sent',

  // ConfirmDialog, JobFormDialog
  Cancelar: 'Cancel',

  // FavoriteButton
  'Favorita: {cargo}': 'Favorite: {cargo}',
  Favorita: 'Favorite',

  // GuideFlow
  'Você envia': 'You send it',
  'Comparação com a vaga': 'Comparison with the job',
  'PDF pronto': 'PDF ready',
  Adicionar: 'Add',
  Todas: 'All',
  Novas: 'New',
  Analisadas: 'Analyzed',
  Nova: 'New',
  Analisada: 'Analyzed',
  Candidatura: 'Application',
  Vaga: 'Job',
  parcial: 'partial',
  'Desenvolvedora backend Java': 'Java backend developer',
  'Resumo profissional': 'Professional summary',
  'APIs e sistemas distribuídos em Java e Spring, com foco em arquitetura orientada a eventos.':
    'APIs and distributed systems in Java and Spring, focused on event-driven architecture.',
  'Competências técnicas': 'Technical skills',

  // JobFormDialog
  'Uma vaga': 'One job',
  'Alerta do LinkedIn': 'LinkedIn alert',
  'Como adicionar': 'How to add',
  'Link da vaga (obrigatório)': 'Job link (required)',
  'Cole primeiro: o app preenche os outros campos sozinho.':
    'Paste this first: the app fills in the other fields for you.',
  'Cargo (obrigatório)': 'Job title (required)',
  'Empresa (obrigatório)': 'Company (required)',
  'Local e modelo de trabalho': 'Location and work type',
  'Descrição completa': 'Full description',
  'Copie do anúncio. Sem ela, a análise fica superficial.':
    'Copy it from the job ad. Without it, the analysis stays shallow.',
  'Página da vaga': 'Job page',
  'O LinkedIn não deixa nenhum app abrir a vaga pelo link. Copie a página, e o app preenche tudo:':
    'LinkedIn does not let any app open the job from the link. Copy the page, and the app fills in everything:',
  'Abrir a vaga': 'Open the job',
  'em outra janela': 'in another window',
  'Lá, aperte Ctrl + A e depois Ctrl + C. No celular, segure um texto e toque em Selecionar tudo e Copiar.':
    'There, press Ctrl + A and then Ctrl + C. On your phone, press and hold some text, then tap Select all and Copy.',
  'Preencher com o que copiei': 'Fill in with what I copied',
  'Texto do alerta': 'Alert text',
  'Abra o e-mail de alerta de vagas, selecione tudo, copie e cole aqui.':
    'Open the job alert email, select everything, copy it, and paste it here.',
  'Editar vaga': 'Edit job',
  'Adicionar vaga': 'Add a job',
  Fechar: 'Close',
  Salvar: 'Save',
  'Salvar e gerar currículo': 'Save and create resume',

  // JobSiteLink
  'Abrir na {source}': 'Open on {source}',
  'Abrir em {source}': 'Open on {source}',
  'Abrir no {source}': 'Open on {source}',
  ': {cargo}, em outra janela': ': {cargo}, in another window',

  // Toast
  'Não consegui desfazer.': 'I could not undo it.',
  Desfazer: 'Undo',
  'Fechar aviso': 'Dismiss',

  // Avaliação dos agentes (spec 024)
  'Cores: {name}. Toque para trocar.': 'Colors: {name}. Tap to change.',
  'Ir para Currículo': 'Go to Resume',
  'Ir para Vagas': 'Go to Jobs',
  'Incluir meu currículo': 'Add my resume',
  'Em Currículo, inclua seus cargos, tecnologias, cidade, preferências e o currículo. Aperte Enter para cada item virar um balão.':
    'In Resume, add your job titles, technologies, city, preferences and your resume. Press Enter to turn each item into a chip.',
  'Em Vagas, toque em Buscar novas ou cole o link de uma vaga. Cada vaga mostra as tecnologias em comum com você.':
    'In Jobs, tap Find new ones or paste a job link. Each job shows the technologies you have in common.',
  'Digite e aperte Enter para virar balão. A busca usa até 4 cargos: os primeiros da lista valem.':
    'Type and press Enter to make a chip. Search uses up to 4 job titles: the first ones count.',
  'Digite e aperte Enter para confirmar. A cidade ajuda a preparar textos e a busca do Indeed no Claude; na busca deste site, vagas remotas e presenciais de qualquer lugar entram — confira o local em cada vaga.':
    'Type and press Enter to confirm. Your city helps prepare texts and the Indeed search in Claude; in this site search, remote and on-site jobs from anywhere are included — check the location on each job.',
  'Digite e aperte Enter para virar balão. Preferências ajudam a preparar textos; elas não escondem vagas da busca.':
    'Type and press Enter to make a chip. Preferences help prepare texts; they do not hide jobs from search.',
  'Cole seu currículo como texto puro; o app organiza sem mudar suas palavras. Se quiser, # é título, ## é seção, ### é emprego e - é item.':
    'Paste your resume as plain text; the app organizes it without changing your words. If you like, # is a title, ## is a section, ### is a job and - is an item.',
  'Desenvolvedor Java Sênior': 'Senior Java Developer',
  Remoto: 'Remote',
  '{item} incluído.': '{item} added.',
  '{item} removido.': '{item} removed.',
  'Diga os cargos que você busca': 'Tell us the job titles you want',
  'É com eles que a busca procura. Até 4 cargos valem.': 'Search looks for these. Up to 4 job titles count.',
  Preencher: 'Fill in',
  'Como isso é feito, sem chave': 'How this is done, with no key',
  '1. Baixar PDF pronto': '1. Download ready PDF',
  '1. Gerar o currículo da vaga': '1. Generate the resume for this job',
  '2. Copiar carta e respostas': '2. Copy letter and answers',
  '3. Abra o site da vaga, cole os textos, revise e envie você.':
    '3. Open the job site, paste the texts, review and send it yourself.',
  '4. Já enviei': '4. I already sent it',
  'Ainda falta responder': 'Something still needs your answer',
  'Há itens em “Só você pode responder”. Você já enviou mesmo assim?':
    'There are items under “Only you can answer”. Did you send it anyway?',
  'O JobPulse nunca envia por você: o clique final é seu, no site da vaga.':
    'JobPulse never sends for you: the final click is yours, on the job site.',
  'Detalhes da busca': 'Search details',
  'No cartão, o número é a nota de 5 quando a vaga já foi analisada, ou quantas tecnologias suas ela pede. Abra a vaga para analisar com calma.':
    'On the card, the number is the score out of 5 once the job has been analyzed, or how many of your technologies it asks for. Open the job to analyze it calmly.',
  'Carregando vagas…': 'Loading jobs…',
  'Nenhuma vaga ainda': 'No jobs yet',
  'Toque em Buscar novas ou adicione uma vaga pelo link. As que combinam com você aparecem aqui.':
    'Tap Find new ones or add a job by link. The ones that match you show up here.',
  'Carregando avisos…': 'Loading alerts…',
  'Nenhuma vaga nova desta vez — tudo bem. As vagas que você já tem continuam aqui; tente de novo mais tarde.':
    'No new jobs this time — that is fine. The jobs you already have are still here; try again later.',
  '1 ficou para a próxima busca, pelo limite de cada fonte': '1 was left for the next search, due to each source limit',
  '{count} ficaram para a próxima busca, pelo limite de cada fonte':
    '{count} were left for the next search, due to each source limit',
  'Como você quer ser chamado.': 'What you would like to be called.',
  'É com este e-mail que você entra se o pedido for aprovado.':
    'This is the email you will sign in with if your request is approved.',
  'Uma frase basta: quem você é e o que procura.': 'One sentence is enough: who you are and what you are looking for.',
};
