import * as A from '../acoes.js';
import { NO_CLAUDE, useRadar } from '../estado.js';
import { Campo, Mensagem } from '../componentes/basicos.jsx';

export function Curriculo() {
  const { perfil, rascunho: r } = useRadar(), lig = (k) => ({ id: k, value: r?.[k] ?? perfil?.[k] ?? '', onChange: (e) => A.rascunho({ [k]: e.target.value }) });
  const linha = (k, rotulo, dica, extra) => <Campo id={k} rotulo={rotulo} dica={dica}><input aria-describedby={'d-' + k} {...extra} {...lig(k)} /></Campo>;
  return <section className="pagina" aria-labelledby="h-curriculo">
    <h1 id="h-curriculo" tabIndex={-1}>Seu currículo base</h1>
    <p className="abre">Todo currículo gerado aqui sai só deste texto. O que não estiver nele aparece como lacuna, nunca como experiência.</p>
    <form id="fPerfil" className="pilha" onSubmit={(e) => { e.preventDefault(); A.salvarPerfil(); }}>
      <Campo id="pdf" rotulo="Enviar arquivo" dica="PDF, .md ou .txt. No LinkedIn, abra seu perfil, toque em Mais e em Salvar como PDF."><input id="pdf" type="file" accept=".pdf,.md,.txt" aria-describedby="d-pdf" onChange={(e) => { const f = e.target.files[0]; e.target.value = ''; if (f) A.lerArquivoCv(f); }} /></Campo>
      <Campo id="cv" rotulo="Currículo completo" dica="Revise e complete aqui. Quanto mais resultados com número, melhor."><textarea rows="18" aria-describedby="d-cv" {...lig('cv')} /></Campo>
      <div className="dois">
        {linha('alvo', 'Cargos que você busca', 'Separe por vírgula', { placeholder: 'Desenvolvedor Java Sênior, Backend Sênior' })}
        {linha('tecs', 'Suas tecnologias principais', 'Separe por vírgula', { placeholder: 'Java, Spring, AWS' })}
        {linha('cidade', 'Cidade', 'Vagas remotas entram sempre', { autoComplete: 'address-level2' })}
        {linha('pref', 'Preferências', 'Modelo de trabalho, idioma, setor')}
        <Campo id="minimo" rotulo="Avisar a partir de quantas tecnologias em comum"><input type="number" inputMode="numeric" min="1" max="15" {...lig('minimo')} /></Campo>
      </div>
      <div className="fixa"><button className="p">Salvar currículo</button>{NO_CLAUDE && <button type="button" onClick={A.trazerCv}>Trazer do career-ops</button>}<Mensagem de="perfil" id="msgPerfil" className="s" /></div>
    </form>
  </section>;
}
