import { importResumeFromCareerOps } from '../../application/careerOps.js';
import { editProfile, getProfileField, importResumeFile, saveProfile } from '../../application/profile.js';
import { IS_CLAUDE, useStore } from '../../application/store.js';
import { Field, Message, hintId } from '../components/basics.jsx';
import { onFileChosen } from '../fileInput.js';

const bind = (field) => ({
  id: field,
  value: getProfileField(field),
  onChange: (event) => editProfile({ [field]: event.target.value }),
});

const TextField = ({ name, label, hint, ...props }) => (
  <Field id={name} label={label} hint={hint}>
    <input aria-describedby={hintId(name)} {...props} {...bind(name)} />
  </Field>
);

const Preferences = () => (
  <div className="dois">
    <TextField
      name="alvo"
      label="Cargos que você busca"
      hint="Separe por vírgula"
      placeholder="Desenvolvedor Java Sênior, Backend Sênior"
    />
    <TextField
      name="tecs"
      label="Suas tecnologias principais"
      hint="Separe por vírgula"
      placeholder="Java, Spring, AWS"
    />
    <TextField name="cidade" label="Cidade" hint="Vagas remotas entram sempre" autoComplete="address-level2" />
    <TextField name="pref" label="Preferências" hint="Modelo de trabalho, idioma, setor" />
    <Field id="minimo" label="Avisar a partir de quantas tecnologias em comum">
      <input type="number" inputMode="numeric" min="1" max="15" {...bind('minimo')} />
    </Field>
  </div>
);

export function ResumePage() {
  useStore(); // redesenha a cada mudança do rascunho
  const handleSubmit = (event) => {
    event.preventDefault();
    saveProfile();
  };
  return (
    <section className="pagina" aria-labelledby="h-curriculo">
      <h1 id="h-curriculo" tabIndex={-1}>
        Seu currículo base
      </h1>
      <p className="abre">
        Todo currículo gerado aqui sai só deste texto. O que não estiver nele aparece como lacuna, nunca como
        experiência.
      </p>
      <form id="fPerfil" className="pilha" onSubmit={handleSubmit}>
        <Field
          id="pdf"
          label="Enviar arquivo"
          hint="PDF, .md ou .txt. No LinkedIn, abra seu perfil, toque em Mais e em Salvar como PDF."
        >
          <input
            id="pdf"
            type="file"
            accept=".pdf,.md,.txt"
            aria-describedby={hintId('pdf')}
            onChange={onFileChosen(importResumeFile)}
          />
        </Field>
        <Field
          id="cv"
          label="Currículo completo"
          hint="Revise e complete aqui. Quanto mais resultados com número, melhor."
        >
          <textarea rows="18" aria-describedby={hintId('cv')} {...bind('cv')} />
        </Field>
        <Preferences />
        <div className="fixa">
          <button className="p">Salvar currículo</button>
          {IS_CLAUDE && (
            <button type="button" onClick={importResumeFromCareerOps}>
              Trazer do career-ops
            </button>
          )}
          <Message place="profile" id="msgPerfil" className="s" />
        </div>
      </form>
    </section>
  );
}
