/** O que a pessoa copiou, em texto e em HTML. Falha se ela ou o navegador não permitir. */
export async function readClipboard() {
  const read = async (type) => {
    const item = items.find(({ types }) => types.includes(type));
    return item ? (await item.getType(type)).text() : '';
  };
  const items = await navigator.clipboard.read();
  return { text: await read('text/plain'), html: await read('text/html') };
}
