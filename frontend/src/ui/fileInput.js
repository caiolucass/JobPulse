/** Entrega o arquivo escolhido e limpa o campo, para o mesmo arquivo poder ser escolhido de novo. */
export const onFileChosen = (handle) => (event) => {
  const [file] = event.target.files;
  event.target.value = '';
  if (file) handle(file);
};
