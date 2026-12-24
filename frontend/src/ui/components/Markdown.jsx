// Markdown mínimo, em elementos do React: texto de fora nunca vira HTML, e links não são criados.
import { Heading } from './basics.jsx';

const EMPHASIS = /(\*\*.+?\*\*|(?<!\w)\*[^*]+\*(?!\w))/;
/** O título da vaga já é h2: os do currículo começam em h3. */
const HEADING_OFFSET = 2;

const Emphasis = ({ text }) =>
  text.split(EMPHASIS).map((part, index) => {
    if (/^\*\*.+\*\*$/.test(part)) return <strong key={index}>{part.slice(2, -2)}</strong>;
    if (/^\*[^*]+\*$/.test(part)) return <em key={index}>{part.slice(1, -1)}</em>;
    return part;
  });

function parseLine(line) {
  const item = /^(\s*)[-*•] (.*)/.exec(line);
  if (item) return { type: 'item', ordered: false, depth: Math.floor(item[1].length / 2), text: item[2] };
  const ordered = /^(\s*)\d+[.)] (.*)/.exec(line);
  if (ordered) return { type: 'item', ordered: true, depth: Math.floor(ordered[1].length / 2), text: ordered[2] };
  const heading = /^(#{1,6}) (.*)/.exec(line);
  if (heading) return { type: 'heading', level: Math.min(6, heading[1].length + HEADING_OFFSET), text: heading[2] };
  return { type: 'paragraph', text: line };
}

/** Itens seguidos formam uma lista só; subitem aninha no item anterior. */
function groupItems(blocks) {
  const groups = [];
  for (const block of blocks) {
    if (block.type !== 'item') groups.push(block);
    else if (groups.at(-1)?.type === 'list' && (block.depth > 0 || groups.at(-1).items[0].ordered === block.ordered))
      groups.at(-1).items.push({ ...block, children: [] });
    else groups.push({ type: 'list', items: [{ ...block, children: [] }] });
  }
  for (const group of groups) {
    if (group.type !== 'list') continue;
    const roots = [];
    for (const item of group.items) {
      const parent = roots.at(-1);
      if (item.depth > 0 && parent && parent.ordered === item.ordered) parent.children.push(item);
      else roots.push(item);
    }
    group.items = roots;
  }
  return groups;
}

function ListItems({ items }) {
  const List = items[0]?.ordered ? 'ol' : 'ul';
  return (
    <List>
      {items.map((item, index) => (
        <li key={index}>
          <Emphasis text={item.text} />
          {item.children.length > 0 && <ListItems items={item.children} />}
        </li>
      ))}
    </List>
  );
}

function Block({ block }) {
  if (block.type === 'list') return <ListItems items={block.items} />;
  const content = <Emphasis text={block.text} />;
  return block.type === 'heading' ? <Heading level={block.level}>{content}</Heading> : <p>{content}</p>;
}

export function Markdown({ text }) {
  const blocks = [];
  let blankBefore = true;
  for (const line of String(text ?? '').split('\n')) {
    if (!line.trim() || /^-{3,}$/.test(line.trim())) {
      blankBefore = true;
      continue;
    }
    const block = parseLine(line);
    const previous = blocks.at(-1);
    // Quebra simples é espaço no mesmo parágrafo, como no Markdown padrão:
    // a frase que o PDF quebrou em linhas volta a ser uma frase só.
    if (block.type === 'paragraph' && previous?.type === 'paragraph' && !blankBefore) previous.text += ' ' + block.text;
    else blocks.push(block);
    blankBefore = false;
  }
  return groupItems(blocks).map((block, index) => <Block key={index} block={block} />);
}
