import { getCollection, type CollectionEntry } from 'astro:content';

export type Post = CollectionEntry<'blog'>;

export const slugOf = (post: Post) => post.id.replace(/\.md$/, '');
export const urlOf = (post: Post) => `/blog/${slugOf(post)}/`;
export const longDate = (date: Date) =>
  date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });

const isRecap = (post: Post) => post.data.tags.includes('Recap');
const titleYear = (post: Post) => post.data.title.match(/^\d{4}/)?.[0];
// A goals post is tagged Goals, or is titled with its year ("2020: Time & habits…").
const isGoals = (post: Post) => !isRecap(post) && (post.data.tags.includes('Goals') || !!titleYear(post));
const yearOf = (post: Post) => titleYear(post) ?? String(post.data.date.getUTCFullYear());

export interface Year { year: string; goals?: Post; recap?: Post }

/** Every post newest first, and the goals and recaps among them paired by year. Any other post is only in `posts`. */
export async function getPosts() {
  const posts = (await getCollection('blog')).sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
  const byYear = new Map<string, Year>();
  for (const post of posts) {
    const kind = isRecap(post) ? 'recap' : isGoals(post) ? 'goals' : null;
    if (!kind) continue;
    const year = yearOf(post);
    const entry = byYear.get(year) ?? { year };
    entry[kind] = post;
    byYear.set(year, entry);
  }
  const years = [...byYear.values()].sort((a, b) => Number(b.year) - Number(a.year));
  return { posts, years };
}
