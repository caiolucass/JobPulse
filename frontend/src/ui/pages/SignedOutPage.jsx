import { useEffect } from 'react';
import { setState, useStore } from '../../application/store.js';
import { EntryLayout } from '../components/EntryLayout.jsx';
import { Providers } from './LoginPage.jsx';

const KEPT = 'Suas vagas e seus currículos continuam guardados na conta.';
const CLEANED = 'A cópia que estava neste aparelho foi apagada, e ele não recebe mais notificações.';
const FAREWELLS = {
  conta: { title: 'Você saiu', items: [KEPT, CLEANED] },
  todos: { title: 'Você saiu de todos os aparelhos', items: ['Todas as sessões acabaram.', KEPT, CLEANED] },
  apagada: {
    title: 'Conta apagada',
    items: ['Vagas, currículos, textos e avisos foram apagados da sua conta e deste aparelho.'],
  },
};

/** Confirma a saída, diz o que aconteceu com os dados e deixa voltar com um toque. */
export function SignedOutPage() {
  const { account, signedOut } = useStore();
  const { title, items } = FAREWELLS[signedOut];
  useEffect(() => {
    document.title = title + ' · JobPulse';
    document.getElementById('h-saida').focus(); // a página recarregou: o leitor de tela começa por aqui
  }, [title]);
  return (
    <EntryLayout blips={0}>
      <h1 id="h-saida" tabIndex={-1}>
        {title}
      </h1>
      <ul className="itens">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      {account?.providers && (
        <Providers
          providers={account.providers}
          action={signedOut === 'apagada' ? 'Criar conta nova' : 'Entrar de novo'}
        />
      )}
      <button onClick={() => setState({ signedOut: '' })}>Ir para a tela de entrada</button>
      <p className="s">
        Está num computador que outras pessoas usam? Saia também da sua conta do Google: sair daqui não sai dela.
      </p>
    </EntryLayout>
  );
}
