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
  const item = /^\s*[-*•] (.*)/.exec(line);
  if (item) return { type: 'item', text: item[1] };
  const heading = /^(#{1,3}) (.*)/.exec(line);
  if (heading) return { type: 'heading', level: heading[1].length + HEADING_OFFSET, text: heading[2] };
  return { type: 'paragraph', text: line };
}

/** Itens seguidos formam uma lista só. */
function groupItems(blocks) {
  const groups = [];
  for (const block of blocks) {
    if (block.type !== 'item') groups.push(block);
    else if (groups.at(-1)?.type === 'list') groups.at(-1).items.push(block.text);
    else groups.push({ type: 'list', items: [block.text] });
  }
  return groups;
}

function Block({ block }) {
  if (block.type === 'list') {
    return (
      <ul>
        {block.items.map((item, index) => (
          <li key={index}>
            <Emphasis text={item} />
          </li>
        ))}
      </ul>
    );
  }
  const content = <Emphasis text={block.text} />;
  return block.type === 'heading' ? <Heading level={block.level}>{content}</Heading> : <p>{content}</p>;
}

export function Markdown({ text }) {
  const lines = String(text ?? '').split('\n');
  const blocks = lines.filter((line) => line.trim() && !/^-{3,}$/.test(line.trim())).map(parseLine);
  return groupItems(blocks).map((block, index) => <Block key={index} block={block} />);
}
