import bibtexParse from './bibtexParse.cjs';
import text from '../data/papers.bib?raw';

const SELF = 'Kayur Patel';

function clean(value = '') {
  return value.replace(/^\{|\}$/g, '').replace(/\{\\_\}/g, '_').trim();
}

function authorList(raw = '') {
  return raw.split(/\s+and\s+/).map((name) => {
    const [last, first] = name.split(/,\s*/);
    return first ? `${first.trim()} ${last.trim()}` : name.trim();
  });
}

export function loadPapers() {
  const entries = bibtexParse.toJSON(text).map((item) => {
    const tags = item.entryTags;
    const [file, external] = (tags.url || '').split(/\s+/);
    const type = item.entryType.toLowerCase();
    const venue = clean(tags.booktitle || tags.journal || tags.school || '');
    let group = 'Journal';
    if (type === 'phdthesis') group = 'Thesis';
    else if (type === 'inproceedings') group = venue.includes('(') ? 'Other' : 'Conference';
    return {
      authors: authorList(tags.author),
      title: clean(tags.title),
      venue,
      year: Number(tags.year),
      href: file ? `/papers/${file}` : null,
      external: external || null,
      group,
    };
  });
  entries.sort((a, b) => b.year - a.year);
  const order = ['Thesis', 'Conference', 'Journal', 'Other'];
  return order.map((name) => ({ name, papers: entries.filter((p) => p.group === name) }));
}

export { SELF };
