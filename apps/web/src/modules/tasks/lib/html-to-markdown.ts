const HTML_TAG = /<\/?[a-z][a-z0-9]*[^>]*>/i;

const WRAPPERS: Record<string, [string, string]> = {
  STRONG: ['**', '**'],
  B: ['**', '**'],
  EM: ['_', '_'],
  I: ['_', '_'],
  S: ['~~', '~~'],
  DEL: ['~~', '~~'],
  CODE: ['`', '`'],
  H1: ['# ', '\n\n'],
  H2: ['## ', '\n\n'],
  H3: ['### ', '\n\n'],
  P: ['', '\n\n'],
  DIV: ['', '\n'],
  BLOCKQUOTE: ['> ', '\n\n'],
  PRE: ['```\n', '\n```\n\n'],
};

export function looksLikeHtml(text: string): boolean {
  return HTML_TAG.test(text);
}

function listItem(element: Element, children: string): string {
  const parent = element.parentElement;
  if (parent?.tagName !== 'OL') return `- ${children.trim()}\n`;
  const position = [...parent.children].indexOf(element) + 1;
  return `${position}. ${children.trim()}\n`;
}

function convertElement(element: Element): string {
  const children = [...element.childNodes].map(convertNode).join('');
  const tag = element.tagName;
  if (tag === 'BR') return '\n';
  if (tag === 'LI') return listItem(element, children);
  if (tag === 'UL' || tag === 'OL') return `${children}\n`;
  if (tag === 'A') return `[${children}](${element.getAttribute('href') ?? ''})`;
  const wrapper = WRAPPERS[tag];
  return wrapper ? `${wrapper[0]}${children}${wrapper[1]}` : children;
}

function convertNode(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? '';
  if (node.nodeType === Node.ELEMENT_NODE) return convertElement(node as Element);
  return '';
}

export function htmlToMarkdown(html: string): string {
  const document = new DOMParser().parseFromString(html, 'text/html');
  return convertNode(document.body)
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function descriptionMarkdown(description: string): string {
  return looksLikeHtml(description) ? htmlToMarkdown(description) : description;
}
