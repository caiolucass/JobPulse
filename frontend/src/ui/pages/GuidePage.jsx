import { isEnglish } from '../../application/i18n.js';
import { GuideFlow } from '../components/GuideFlow.jsx';
import { t } from '../../application/i18n.js';
import { IS_CLAUDE, setState, useStore } from '../../application/store.js';

// Guia rápido: índice, passos e dúvidas, no padrão de uma página de ajuda.
// O texto é do JobPulse, nos dois idiomas; nada aqui envia candidatura.
const GUIDE = {
  'pt-BR': {
    title: 'Guia rápido',
    intro:
      'O JobPulse separa vagas que combinam com você e ajuda a preparar cada candidatura. Você não precisa entender de tecnologia: siga os passos abaixo e pare sempre antes de enviar — quem envia é você.',
    index: 'Nesta página',
    sections: [
      {
        id: 'primeiros-passos',
        title: 'Primeiros passos',
        steps: [
          'Entre com a sua conta (veja “Entrar”, abaixo).',
          'Em Currículo, preencha primeiro os cargos que você busca (até 4 valem), suas tecnologias, cidade e preferências — aperte Enter para cada item virar um balão. Depois inclua o currículo: cole o texto puro ou envie o arquivo.',
          'Em Vagas, toque em Buscar novas, ou adicione uma vaga por um link ou colando a descrição.',
          'Abra a vaga, veja a nota e o que combina ou falta, e prepare a candidatura.',
        ],
        note: 'Você não precisa conectar nada: o JobPulse já faz o trabalho, de graça.',
      },
      {
        id: 'entrar',
        title: 'Entrar',
        steps: [
          'Escolha como entrar: Google, GitHub ou e-mail e senha. Com Google ou GitHub, recebemos só seu nome e seu e-mail confirmado. Com e-mail e senha, você confirma o e-mail com um código que enviamos.',
          'Use a mesma conta no celular e no computador: suas vagas e textos acompanham você.',
          'Por enquanto, só entra quem já foi liberado. Se ainda não foi, toque em Pedir acesso na tela de entrada e conte quem você é.',
        ],
      },
      {
        id: 'vagas',
        title: 'Vagas',
        steps: [
          'Em Vagas, toque em Buscar novas, cole um link ou adicione uma vaga à mão.',
          'No cartão, o número é a nota de 5 quando a vaga já foi analisada, ou quantas tecnologias suas ela pede (em comum). Abra a vaga para analisar: nota baixa é sinal de que talvez não valha o seu tempo.',
          'Favorite as que interessam, mude a etapa conforme o processo anda e arquive as que não servem.',
          'Sem internet, você ainda vê o que já estava salvo neste aparelho; as mudanças vão para a conta quando a conexão voltar.',
        ],
      },
      {
        id: 'candidatura',
        title: 'Preparar a candidatura',
        steps: [
          'Abra a vaga e peça a análise: ela mostra, requisito a requisito, o que o seu currículo atende e o que falta.',
          'Gere o currículo para essa vaga. Ele só reorganiza fatos que já existem no seu currículo base — nada é inventado, e lacuna aparece como lacuna.',
          'Prepare as respostas do formulário e revise tudo com calma.',
          'O JobPulse para antes do envio. Você confere, decide e clica em enviar no site da vaga.',
        ],
      },
      {
        id: 'assistente',
        title: 'Preciso conectar alguma coisa?',
        steps: [
          'Sem conectar nada (o padrão): em Ajustes → Textos mais elaborados, deixe “Deixar como está — grátis, sem conectar nada”. Os mesmos botões funcionam dentro do app, de graça.',
          'O career-ops é a fonte do projeto: guarda seus fatos e vagas em arquivos no seu computador. No site, o app usa o método dele com o currículo salvo na conta; varrer portais e sincronizar com esses arquivos só roda no computador, com o programa do JobPulse aberto no computador.',
          'Conectando um serviço (avançado): se você já tem uma chave de um serviço de assistente, conecte em Ajustes → Textos mais elaborados. Ele alimenta o mesmo caminho, com as mesmas travas: nada inventado, nada enviado sem você.',
          'Assinatura de um serviço não é a mesma coisa que chave: a chave é criada no site do serviço e pode ter custo próprio.',
        ],
      },
      {
        id: 'pdf',
        title: 'Currículo em PDF',
        steps: [
          'Na vaga, gere o currículo e toque em Baixar PDF pronto: o PDF já vem compilado, pronto para anexar.',
          'Ele é feito para ser lido pelos sistemas de triagem das empresas: texto de verdade, ordem certa e seus dados de contato.',
          'Se quiser o arquivo-fonte, baixe também o .tex. Se a compilação falhar, o app baixa o PDF padrão e avisa.',
          'Revise o PDF antes de enviar. Ele só traz fatos do seu currículo base.',
        ],
      },
      {
        id: 'avisos',
        title: 'Notificações',
        steps: [
          'A aba Notificações guarda o histórico: vaga nova que combina com você, currículo pronto e outros avisos, lidos e não lidos.',
          'Na mesma aba, embaixo do histórico, ligue as notificações neste aparelho, escolha o que receber e se quer som com o app aberto. Ajustes é outra aba, para conta, assistente e acessibilidade.',
          'Se o WhatsApp estiver disponível, ele só liga com a sua permissão: informe o número, marque que quer receber e confirme o código enviado para ele. Para parar, desligue na mesma aba ou responda PARAR no WhatsApp.',
          'Com o app fechado, quem decide o som é o aparelho. Você pode desligar quando quiser, no mesmo lugar.',
        ],
      },
      {
        id: 'acesso',
        title: 'Quem pode entrar',
        steps: [
          'Só e-mails liberados conseguem entrar. Quem administra o app libera e remove e-mails em Ajustes → Administração. Usuário comum não vê a lista de e-mails liberados.',
          'Remover um e-mail vale na hora, inclusive para quem já está dentro.',
          'Se o seu e-mail ainda não foi liberado, peça acesso na tela de entrada. Quem administra avalia o pedido e aprova ou recusa no mesmo painel.',
        ],
      },
      {
        id: 'duvidas',
        title: 'Dúvidas comuns',
        faq: [
          [
            'Preciso pagar ou conectar alguma coisa?',
            'Não. O JobPulse já faz tudo de graça, sem conectar nada. Conectar um serviço é opcional, só para textos mais elaborados.',
          ],
          [
            'O JobPulse envia minha candidatura?',
            'Nunca. Ele prepara e para antes do envio. Quem revisa e envia é você.',
          ],
          [
            'Ele inventa experiência no currículo?',
            'Não. Só usa fatos do seu currículo base e do que você disser. O que falta aparece como lacuna.',
          ],
          [
            'Minhas vagas ficam onde?',
            'Na sua conta e em cada aparelho em que você entrou. Sair apaga a cópia deste aparelho.',
          ],
          [
            'Posso usar em inglês?',
            'Sim. Toque em EN no topo da tela; PT-BR volta ao português. A escolha fica salva neste aparelho.',
          ],
          [
            'Algo não funcionou. E agora?',
            'Confira a internet e tente de novo. Se continuar, feche e abra o app; suas mudanças ficam salvas neste aparelho.',
          ],
        ],
      },
    ],
  },
  en: {
    title: 'Quick guide',
    intro:
      'JobPulse picks out jobs that match you and helps you prepare each application. You do not need to understand technology: follow the steps below and always stop before sending — you are the one who sends it.',
    index: 'On this page',
    sections: [
      {
        id: 'primeiros-passos',
        title: 'First steps',
        steps: [
          'Sign in with your account (see “Sign in” below).',
          'Under Resume, first fill in the job titles you are looking for (up to 4 count), your technologies, city and preferences — press Enter to turn each item into a chip. Then add your resume: paste plain text or upload the file.',
          'Under Jobs, tap Find new jobs, or add a job by link or by pasting the description.',
          'Open the job, check the score and what matches or is missing, and prepare your application.',
        ],
        note: 'The assistant is optional. With no key at all, career-ops already does the work, for free.',
      },
      {
        id: 'entrar',
        title: 'Sign in',
        steps: [
          'Choose how to sign in: Google, GitHub, or a personal account with email and password. With Google or GitHub, we only get your name and your verified email. With a personal account, you confirm your email with a code we send.',
          'Use the same account on your phone and computer: your jobs and texts follow you.',
          'For now, only people who were already allowed in can sign in. If you have not been allowed in yet, tap Ask for access on the sign-in screen and say who you are.',
        ],
      },
      {
        id: 'vagas',
        title: 'Jobs',
        steps: [
          'Under Jobs, tap Find new jobs, paste a link, or add a job by hand.',
          'On the card, the number is the score out of 5 once the job has been analyzed, or how many of your technologies it asks for (in common). Open the job to analyze it: a low score means it may not be worth your time.',
          'Favorite the ones you like, move them along as the process goes, and archive the rest.',
          'Offline, you still see what was already saved on this device; changes go to your account when the connection is back.',
        ],
      },
      {
        id: 'candidatura',
        title: 'Prepare your application',
        steps: [
          'Open the job and ask for the analysis: it shows, requirement by requirement, what your resume covers and what is missing.',
          'Generate the resume for that job. It only rearranges facts that already exist in your base resume — nothing is made up, and gaps show as gaps.',
          'Prepare the form answers and review everything calmly.',
          'JobPulse stops before sending. You check, decide, and click send on the job site.',
        ],
      },
      {
        id: 'assistente',
        title: 'Do I need to connect anything?',
        steps: [
          'Nothing to connect (the default): under Settings → More elaborate texts, keep “Leave it as is — free, nothing to connect”. The same buttons work inside the app, for free.',
          'career-ops is the source of this project: it keeps your facts and jobs in files on your computer. On the website, the app uses its method with the resume saved in your account; scanning job boards and syncing with those files only run on your computer, with the JobPulse program open on the computer.',
          'With a key (advanced): if you already have a key from an assistant service, connect it under Settings → My assistant. It feeds the same path, with the same safeguards: nothing made up, nothing sent without you.',
          'A subscription is not the same as a key: the key is created on the service website and may have its own cost.',
        ],
      },
      {
        id: 'pdf',
        title: 'Resume PDF',
        steps: [
          'On the job, generate the resume and tap Download ready PDF: the PDF comes ready to attach.',
          'It is made to be read by company screening systems: real text, the right order, and your contact details.',
          'If you want the source file, download the .tex too. If building it fails, the app downloads the standard PDF and tells you.',
          'Review the PDF before sending. It only carries facts from your base resume.',
        ],
      },
      {
        id: 'avisos',
        title: 'Notifications',
        steps: [
          'The Notifications tab keeps the history: new jobs that match you, finished resumes and other alerts, read and unread.',
          'On the same tab, below the history, turn on notifications on this device, choose what to receive and whether you want sound while the app is open. Settings is a separate tab, for account, assistant and accessibility.',
          'If WhatsApp is available, it only turns on with your permission: enter your number, tick that you want the alerts and confirm the code sent to it. To stop, turn it off on the same tab or reply STOP on WhatsApp.',
          'With the app closed, your device decides the sound. You can turn it off anytime, in the same place.',
        ],
      },
      {
        id: 'acesso',
        title: 'Who can sign in',
        steps: [
          'Only allowed emails can sign in. Whoever runs the app allows and removes emails under Settings → Administration. Regular users do not see the allowed-email list.',
          'Removing an email takes effect right away, even for someone already signed in.',
          'If your email is not allowed yet, ask for access on the sign-in screen. Whoever runs the app reviews the request and approves or declines it in the same panel.',
        ],
      },
      {
        id: 'duvidas',
        title: 'Common questions',
        faq: [
          [
            'Do I need to pay or have a key?',
            'No. With no key, career-ops does everything for free. A key is only for people who want more elaborate texts.',
          ],
          [
            'Does JobPulse send my application?',
            'Never. It prepares and stops before sending. You review and send it.',
          ],
          [
            'Does it make up experience on my resume?',
            'No. It only uses facts from your base resume and what you tell it. What is missing shows as a gap.',
          ],
          [
            'Where do my jobs live?',
            'In your account and on each device where you signed in. Signing out erases the copy on this device.',
          ],
          [
            'Can I use it in Portuguese?',
            'Yes. Tap PT-BR at the top of the screen; EN switches back to English. The choice is saved on this device.',
          ],
          [
            'Something did not work. Now what?',
            'Check your connection and try again. If it keeps failing, close and reopen the app; your changes stay saved on this device.',
          ],
        ],
      },
    ],
  },
};

const goToSection = (id) => {
  document.getElementById('guia-' + id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  document.getElementById('h-guia-' + id)?.focus({ preventScroll: true });
};

export function GuidePage() {
  const { account } = useStore();
  const guide = GUIDE[isEnglish() ? 'en' : 'pt-BR'];
  return (
    <section className="guia-rapido" aria-labelledby="h-guia">
      <div className="guia-cabecalho">
        <h1 id="h-guia" tabIndex={-1}>
          {guide.title}
        </h1>
        <p className="abre">{guide.intro}</p>
        <GuideFlow />
        {(IS_CLAUDE || account?.user) && (
          <p>
            <button type="button" onClick={() => setState({ tutorialReaberto: true })}>
              {t('Rever tutorial')}
            </button>
          </p>
        )}
      </div>
      <nav className="guia-indice" aria-label={guide.index}>
        <h2>{guide.index}</h2>
        <ol>
          {guide.sections.map((section) => (
            <li key={section.id}>
              <button type="button" onClick={() => goToSection(section.id)}>
                {section.title}
              </button>
            </li>
          ))}
        </ol>
      </nav>
      <div className="pagina">
        {guide.sections.map((section) => (
          <section
            key={section.id}
            id={'guia-' + section.id}
            className="guia-secao"
            aria-labelledby={'h-guia-' + section.id}
          >
            <h2 id={'h-guia-' + section.id} tabIndex={-1}>
              {section.title}
            </h2>
            {section.steps && (
              <ol className="passos">
                {section.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            )}
            {section.note && <p>{section.note}</p>}
            {section.faq &&
              section.faq.map(([question, answer]) => (
                <div key={question}>
                  <h3>{question}</h3>
                  <p>{answer}</p>
                </div>
              ))}
          </section>
        ))}
      </div>
    </section>
  );
}
