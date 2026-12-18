// A thin "core sample" down the left edge on wide screens: one segment per band
// on the homepage, in that band's color, with the band you're reading marked.

export function startCore(nav) {
  if (!nav) return;
  const bands = [...document.querySelectorAll('[data-stratum]')];
  const segs = bands.map((band) => {
    const seg = document.createElement('a');
    seg.href = `#${band.id || ''}`;
    seg.className = 'core-seg';
    seg.style.background = getComputedStyle(band).backgroundColor;
    seg.innerHTML = `<span>${band.dataset.stratum}</span>`;
    seg.addEventListener('click', (e) => {
      e.preventDefault();
      band.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    nav.appendChild(seg);
    return seg;
  });

  const sizes = () => {
    const total = document.documentElement.scrollHeight;
    bands.forEach((b, i) => { segs[i].style.flexGrow = String(b.offsetHeight / total); });
  };

  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const i = bands.indexOf(e.target);
      if (i >= 0) segs[i].classList.toggle('is-on', e.isIntersecting);
    }
  }, { rootMargin: '-45% 0px -45% 0px' });
  bands.forEach((b) => io.observe(b));

  // Stay out of the way while the headline is on screen.
  const hero = document.querySelector('.hero');
  if (hero) {
    new IntersectionObserver(([e]) => nav.classList.toggle('is-hidden', e.isIntersecting), { threshold: 0.35 }).observe(hero);
  }
  sizes();
  window.addEventListener('resize', sizes);
  window.addEventListener('load', sizes);
}
