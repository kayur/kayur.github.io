import { getCollection } from 'astro:content';
import { slugOf } from '../../lib/dates.js';

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export async function GET(context) {
  const posts = (await getCollection('blog'))
    .sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
  const site = context.site;
  const items = posts.map((post) => {
    const link = new URL(`/blog/${slugOf(post)}/`, site).href;
    return `<item><title>${esc(post.data.title)}</title><link>${link}</link><guid>${link}</guid><pubDate>${post.data.date.toUTCString()}</pubDate><description>${esc(post.data.description)}</description></item>`;
  }).join('');
  const body = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Kayur Patel</title><link>${new URL('/blog/', site).href}</link><description>Yearly goals, recaps, and notes from Kayur Patel.</description>${items}</channel></rss>`;
  return new Response(body, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
}
