import { readFile } from 'node:fs/promises';
import { imageMetadata } from 'astro/assets/utils';

/** Gives Markdown images from public/ their real width and height, so the page keeps room for them while they load. */
export function imageSizes() {
  return async (tree) => {
    const images = [];
    (function find(node) {
      if (node.tagName === 'img') images.push(node);
      node.children?.forEach(find);
    })(tree);
    for (const { properties } of images) {
      if (!/^\/(?!\/)/.test(properties.src) || properties.width || properties.height) continue;
      const file = new URL(`../../public${properties.src}`, import.meta.url);
      const { width, height } = await imageMetadata(await readFile(file), properties.src);
      Object.assign(properties, { width, height });
    }
  };
}
