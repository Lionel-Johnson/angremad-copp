// Navigation, scènes 3D, simulateur, globe et fiches des membres.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* Entête et menu */
  const entete = $('.entete'), menu = $('#menu'), bouton = $('.menu-bouton');
  const ouvrir = o => { menu.classList.toggle('ouvert', o); bouton.setAttribute('aria-expanded', o); bouton.textContent = o ? 'Fermer' : 'Menu'; if (o) entete.classList.add('pose'); };
  bouton.addEventListener('click', () => ouvrir(!menu.classList.contains('ouvert')));
  menu.addEventListener('click', e => e.target.closest('a') && ouvrir(false));

  /* Colonne de forage : progression et section courante */
  const forage = $('.forage'), liens = $$('.forage a'), sections = liens.map(a => $(a.hash)); let prevu = false;
  const suivre = () => {
    prevu = false; const y = scrollY; entete.classList.toggle('pose', y > 40 || menu.classList.contains('ouvert'));
    const milieu = y + innerHeight / 2; let i = -1; sections.forEach((s, n) => { if (s.offsetTop <= milieu) i = n; });
    const s = sections[i], part = s ? Math.min(1, (milieu - s.offsetTop) / s.offsetHeight) : 0;
    forage.style.setProperty('--p', Math.max(0, Math.min(1, (i + part) / (sections.length - 1))));
    liens.forEach((a, n) => n === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    const sombre = !s || s.classList.contains('plein') || (() => { const b = $('.bandeau', s)?.getBoundingClientRect(); return b && b.bottom > innerHeight * .62; })(); forage.classList.toggle('nuit', sombre);
  };
  const demander = () => { if (!prevu) { prevu = true; requestAnimationFrame(suivre); } };
  addEventListener('scroll', demander, { passive: true }); addEventListener('resize', demander); suivre();

  /* Scènes 3D : chargées après la page, remplacées par une image si besoin */
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches; let globe = null; const hoteGlobe = $('[data-scene=juridique]');
  const figer = () => hoteGlobe.classList.add('globe-fixe', 'prete');
  const webgl = (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })();
  const lancer = () => {
    window.Scene3D.monter($('[data-scene=couverture]'), 'couverture') || 0;
    const o = new IntersectionObserver(e => { if (e[0].isIntersecting) { o.disconnect(); globe = window.Scene3D.monter(hoteGlobe, 'juridique'); globe ? globe.viser(24, 10) : figer(); } }, { rootMargin: '400px' }); o.observe(hoteGlobe);
  };
  if (calme || !webgl) figer();
  else if (window.Scene3D) lancer();
  else addEventListener('load', () => { const s = document.createElement('script'); s.src = 'js/scene.js?v=4'; s.onload = lancer; s.onerror = figer; document.body.append(s); });

  $$('.liste-pays button').forEach(b => b.addEventListener('click', () => {
    const actif = b.getAttribute('aria-pressed') === 'true'; $$('.liste-pays button').forEach(x => x.setAttribute('aria-pressed', 'false'));
    b.setAttribute('aria-pressed', !actif); globe?.viser(...(actif ? [24, 10] : [+b.dataset.lon, +b.dataset.lat]));
  }));

  /* Simulateur de recettes publiques */
  const champs = { emplois: '#s-emplois', salaire: '#s-salaire', parts: '#s-parts', frais: '#s-frais', cout: '#s-cout', reverse: '#s-reverse' };
  const nf = (n, d = 0) => n.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d }), pct = v => nf(v) + '\u00a0%';
  const unite = { emplois: v => nf(v), fcfa: v => nf(v) + '\u00a0FCFA', parts: v => nf(v, v % 1 ? 1 : 0), pct };
  const calculer = () => {
    const v = Object.fromEntries(Object.entries(champs).map(([k, s]) => { const i = $(s); $(s + '-v').textContent = unite[i.dataset.unite](+i.value); return [k, +i.value]; }));
    const r = window.Gains.simuler({ ...v, frais: v.frais / 100, cout: v.cout / 100, reverse: v.reverse / 100 });
    $('#r-total').textContent = r.total >= 1e9 ? nf(r.total / 1e9, 2) + ' milliards de FCFA' : nf(r.total / 1e6, 1) + ' millions de FCFA';
    for (const k of ['cnss', 'cnam', 'tcts', 'irpp', 'part', 'cfp']) $('#r-' + k).textContent = nf(r[k] / 1e6, 1); $('#r-somme').textContent = nf(r.total / 1e6, 1);
    $('#r-base-part').textContent = `${pct(v.reverse)} du résultat, frais de gestion de ${pct(v.frais)}`; $('#r-base-irpp').textContent = `Barème progressif, ${nf(v.parts, v.parts % 1 ? 1 : 0)} part${v.parts >= 2 ? 's' : ''}`;
    const blocs = [['CNSS', r.cnss], ['CNAMGS', r.cnam], ['Budget de l’État', r.irpp + r.tcts + r.part], ['Formation', r.cfp]]; const b = $('#r-barre');
    b.setAttribute('aria-label', 'Répartition : ' + blocs.map(([n, x]) => `${n} ${pct(Math.round(x / r.total * 100))}`).join(', '));
    b.innerHTML = blocs.map(([n, x], i) => { const p = x / r.total; return `<span class="b${i}" style="flex:${p} 1 0" title="${n} : ${nf(x / 1e6, 1)} millions de FCFA">${p > .13 ? `<b>${n}</b>${pct(Math.round(p * 100))}` : ''}</span>`; }).join('');
  };
  const reglages = $('.reglages'); reglages.addEventListener('input', calculer); reglages.addEventListener('reset', () => setTimeout(calculer)); reglages.addEventListener('submit', e => e.preventDefault()); calculer();

  /* Verre : reflet qui suit le pointeur, et carte ouverte refermée par un clic n'importe où dessus */
  const VERRE = '.carte, .reglages, .bleu, .swot > div, .reperes > div, .annees li, .contact > div, .liste-pays, .poles > div, #plateforme .trois > div, #impacts .trois > div';
  if (matchMedia('(hover: hover)').matches) document.addEventListener('pointermove', e => { const v = e.target.closest?.(VERRE); if (!v) return; const r = v.getBoundingClientRect(); v.style.setProperty('--x', e.clientX - r.left + 'px'); v.style.setProperty('--y', e.clientY - r.top + 'px'); }, { passive: true });
  $$('.carte .bio').forEach(b => b.addEventListener('click', () => { if (!getSelection().toString()) b.parentElement.open = false; }));

  /* Justification sans grands espaces : on ajuste à peine l'interlettrage de chaque paragraphe, sans couper les mots */
  const TEXTES = 'main .corps p, main .lecture p, main .demi > p, main .note, main .source, main dd, main .bleu p, main .monde p, main .annees p, main .lots p, main .bio, main .puces li, main .decision li, main .objet';
  const lignes = el => { const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), g = document.createRange(), t = parseFloat(getComputedStyle(el).fontSize), n = new Set(); let avant = null, max = 0; while (w.nextNode()) { for (const m of w.currentNode.data.matchAll(/[^\s\u00a0\u202f]+/g)) { g.setStart(w.currentNode, m.index); g.setEnd(w.currentNode, m.index + m[0].length); const q = g.getBoundingClientRect(); if (!q.width) continue; if (avant && Math.abs(avant.bottom - q.bottom) < 5) max = Math.max(max, (q.left - avant.right) / t); n.add(Math.round(q.bottom / 6)); avant = q; } } return { n: n.size, max }; };
  const regler = el => { const s = el.style, vider = () => { s.textAlign = s.letterSpacing = s.textWrap = s.fontSize = ''; }; vider(); const n0 = lignes(el).n; if (n0 < 2) return; const cs = getComputedStyle(el), px = parseFloat(cs.fontSize), impose = cs.textAlign === 'justify' && el.clientWidth > px * 13.5; s.textAlign = 'justify'; let choix = [99]; essais: for (const k of [1, .985, .97, .955]) for (const tw of ['wrap', 'pretty']) for (const ls of [0, -6, 6, -12, 12, 18, 24]) { s.fontSize = k * px + 'px'; s.textWrap = tw; s.letterSpacing = ls / 1000 + 'em'; const { n, max } = lignes(el), note = max + Math.abs(ls) * .003 + (1 - k) * 2 + (n > n0 ? .1 : 0); if (note < choix[0]) choix = [note, k, tw, ls, max]; if (choix[4] < .5) break essais; } if (choix[4] > (impose ? 1.6 : .8)) { vider(); s.textAlign = 'left'; return; } s.fontSize = choix[1] === 1 ? '' : choix[1] * px + 'px'; s.textWrap = choix[2]; s.letterSpacing = choix[3] / 1000 + 'em'; };
  const vus = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { vus.unobserve(e.target); regler(e.target); } }), { rootMargin: '500px 0px' });
  const justifier = () => $$(TEXTES).forEach(e => { if (!e.querySelector('p, li, svg, button')) vus.observe(e); });
  document.fonts.ready.then(justifier); let largeur = innerWidth, attente; addEventListener('resize', () => { if (innerWidth === largeur) return; largeur = innerWidth; clearTimeout(attente); attente = setTimeout(justifier, 250); });

  /* Fiches des membres depuis l'organigramme */
  const fiche = $('#fiche-membre'), corps = $('div', fiche);
  const montrer = id => { const c = $('#m-' + id); corps.replaceChildren(...['img', 'h3', '.fct', '.bio'].map(s => $(s, c).cloneNode(true))); fiche.showModal(); };
  $$('g.membre').forEach(g => { const li = $('#m-' + g.dataset.membre); g.setAttribute('tabindex', '0'); g.setAttribute('role', 'button'); g.setAttribute('aria-label', 'Présentation de ' + $('h3', li).textContent); g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); montrer(g.dataset.membre); } }); });
  document.addEventListener('click', e => { const m = e.target.closest('[data-membre]'); if (m) montrer(m.dataset.membre); if (e.target === fiche || (e.target.closest('.fermer') && fiche.contains(e.target))) fiche.close(); });
})();
