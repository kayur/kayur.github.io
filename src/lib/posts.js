import { getCollection } from 'astro:content';
import { slugOf } from './dates.js';

// Most posts are a yearly pair: goals at the start of a year, a recap at the end.
// Work out which year and which half of the pair each post is.
export function classify(post) {
  const title = post.data.title;
  const slug = slugOf(post);
  const named = title.match(/\b(20\d\d)\b/);
  if (/recap/i.test(title)) {
    return { kind: 'recap', year: named ? Number(named[1]) : post.data.date.getUTCFullYear() - 1 };
  }
  if (/goals|habits/i.test(title)) {
    return { kind: 'goals', year: named ? Number(named[1]) : post.data.date.getUTCFullYear() };
  }
  return { kind: 'note', year: post.data.date.getUTCFullYear(), slug };
}

export async function loadPosts() {
  const posts = (await getCollection('blog'))
    .sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf())
    .map((post) => ({
      post,
      slug: slugOf(post),
      url: `/blog/${slugOf(post)}/`,
      thumb: post.data.image ? `/blog/thumbs/${slugOf(post)}.jpg` : null,
      ...classify(post),
    }));

  const years = new Map();
  for (const p of posts) {
    if (p.kind === 'note') continue;
    if (!years.has(p.year)) years.set(p.year, { year: p.year, goals: null, recap: null });
    years.get(p.year)[p.kind] = p;
  }
  const ledger = [...years.values()].sort((a, b) => b.year - a.year);
  const notes = posts.filter((p) => p.kind === 'note');
  return { posts, ledger, notes };
}
