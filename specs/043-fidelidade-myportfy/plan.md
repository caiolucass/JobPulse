# Plano — Spec 043: fidelidade My-Portfy

1. Ler a referência (`jobpulse-myportfy-auditoria/referencia.md`) e o inventário
   elemento a elemento (`jobpulse-inventario.md`) inteiros.
2. Aplicar a gramática como camada final em `frontend/src/ui/app.css` (tokens,
   botões, campos, navbar, cards, footer, toast, modal), sem reverter a árvore
   suja de acesso aberto/tutorial/specs 038–042.
3. Ajustes estruturais mínimos em JSX/copy: footer em 4 colunas, chip sem
   jargão PT/EN, ícone interno nos campos de entrada, toast com check e
   barrinha, remoção da ilustração morta do currículo, pulso da marca
   `#5cebae`, meta/manifest sem roxo, e-mail de avisos na gramática.
4. Travar a composição em teste (`design.spec.js`, spec 043) sem enfraquecer
   as suítes existentes; atualizar expectativas de container/navbar.
5. Gerar capturas de todas as telas (desktop, mobile, 320, dark, EN, vazios,
   modais, tutorial, admin) e conferir uma a uma, corrigindo o que quebrar.
6. Validar: lint, prettier, build e suítes design/entrada/acessibilidade/app/
   layout/motion/agentes. Registrar desvios conscientes e nota em
   `validation.md`. Sem push/PR/merge; commit só se não misturar árvore alheia
   (não deu — ficou em working tree).
