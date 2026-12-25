// Remarques des collaborateurs : par section ou sur un passage sélectionné.
// Envoi direct par js/envoi.js ; à défaut, ouverture de la messagerie avec le texte prêt.
(() => {
  const $ = (s, r = document) => r.querySelector(s); const CLE = 'angremad-remarques';
  const volet = $('#volet-remarque'), form = $('#form-remarque'), retour = $('.retour', form), citation = $('#r-passage'), nomSection = $('#r-section'), attente = $('.attente'), compteur = $('.gardees'), citer = $('.citer');
  let section = '', passage = '', gardees = [], selection = null;
  const lire = () => { try { return JSON.parse(localStorage.getItem(CLE)) || {}; } catch { return {}; } };
  const ecrire = o => { try { localStorage.setItem(CLE, JSON.stringify({ ...lire(), ...o })); } catch { /* stockage indisponible : la page garde tout en mémoire */ } };
  const memoire = lire(); gardees = Array.isArray(memoire.gardees) ? memoire.gardees : []; form.nom.value = memoire.nom || ''; form.courriel.value = memoire.courriel || '';

  const dire = (t, genre = '') => { retour.className = 'retour ' + genre; retour.textContent = t; };
  const afficher = () => {
    const n = gardees.length; compteur.hidden = !n; $('b', compteur).textContent = n; $('span', compteur).textContent = n > 1 ? 'remarques à envoyer' : 'remarque à envoyer'; attente.hidden = !n;
    const ul = $('ul', attente); ul.replaceChildren(...gardees.map((r, i) => { const li = document.createElement('li'), b = document.createElement('b'), s = document.createElement('button'); b.textContent = `${r.type}, ${r.section}`; s.type = 'button'; s.textContent = 'Retirer'; s.onclick = () => { gardees.splice(i, 1); ecrire({ gardees }); afficher(); }; li.append(b, r.texte.length > 140 ? r.texte.slice(0, 140) + '…' : r.texte, ' ', s); return li; }));
  };
  const ouvrir = (nom, extrait = '') => { section = nom || section || 'Ensemble du dossier'; passage = extrait; nomSection.textContent = section; citation.hidden = !extrait; citation.textContent = extrait; dire(''); if (!volet.open) volet.showModal(); (form.nom.value ? form.texte : form.nom).focus(); };
  const fermer = () => volet.close();

  document.addEventListener('click', e => { const b = e.target.closest('[data-commenter]'); if (b) ouvrir(b.closest('[data-section]').dataset.section); if (e.target === volet || (volet.contains(e.target) && e.target.closest('.fermer'))) fermer(); });
  compteur.addEventListener('click', () => { ouvrir(section); attente.scrollIntoView({ block: 'nearest' }); });

  /* Bouton sur le texte sélectionné */
  document.addEventListener('selectionchange', () => {
    const s = getSelection(), t = s.toString().trim(); const zone = s.rangeCount && s.anchorNode && (s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentElement)?.closest('[data-section]');
    if (t.length < 3 || !zone || volet.open) { citer.hidden = true; return; }
    const r = s.getRangeAt(0).getBoundingClientRect(); selection = { nom: zone.dataset.section, texte: t.slice(0, 600) }; citer.hidden = false;
    citer.style.left = Math.max(12, Math.min(innerWidth - 200, r.left + r.width / 2 - citer.offsetWidth / 2)) + scrollX + 'px'; citer.style.top = Math.max(scrollY + 74, r.top + scrollY - citer.offsetHeight - 14) + 'px';
  });
  citer.addEventListener('pointerdown', e => e.preventDefault());
  citer.addEventListener('click', () => { citer.hidden = true; if (selection) ouvrir(selection.nom, selection.texte); });

  /* Contrôle et mise en forme */
  const valide = () => { let premier = null; for (const c of [form.nom, form.texte, form.courriel]) { const ko = c.required ? !c.value.trim() : !c.checkValidity(); c.setAttribute('aria-invalid', ko); if (ko) premier ||= c; } if (premier) { dire(premier === form.nom ? 'Indiquez votre nom.' : premier === form.texte ? 'Décrivez la modification à appliquer.' : 'Vérifiez votre adresse e-mail.', 'ko'); premier.focus(); return false; } return true; };
  form.addEventListener('input', e => { if (e.target.getAttribute('aria-invalid') === 'true') { e.target.setAttribute('aria-invalid', 'false'); dire(''); } });
  const courante = () => ({ section, type: form.type.value, passage, texte: form.texte.value.trim() });
  const retenir = () => ecrire({ nom: form.nom.value.trim(), courriel: form.courriel.value.trim(), gardees });
  const enTexte = l => [`Remarques sur le projet ANGREMAD-COPP`, `De : ${form.nom.value.trim()}${form.courriel.value.trim() ? ` (${form.courriel.value.trim()})` : ''}`, '', ...l.flatMap((r, i) => [`${i + 1}. ${r.type}, section « ${r.section} »`, ...(r.passage ? [`Passage : « ${r.passage} »`] : []), r.texte, ''])].join('\r\n');

  const envoyer = async liste => {
    retenir(); dire('Envoi en cours.'); const boutons = [...volet.querySelectorAll('button')]; boutons.forEach(b => b.disabled = true); let ok = false;
    const etat = await window.transmettre({ nom: form.nom.value.trim(), courriel: form.courriel.value.trim(), piege: form.site_web.value, remarques: liste }); ok = etat === 'envoye';
    boutons.forEach(b => b.disabled = false);
    if (ok) return true;
    if (etat === 'activation') { dire(`Premier envoi : un message de confirmation vient de partir vers ${window.CONFIG.courrielRemarques}. Il faut l’ouvrir et valider, puis envoyer la remarque à nouveau.`, 'ko'); return false; }
    const t = enTexte(liste); const sujet = `Modifications ANGREMAD-COPP, ${form.nom.value.trim()}`; const long = encodeURIComponent(t).length > 1800;
    dire(long ? 'Le texte est trop long pour être placé tout seul dans un e-mail. Copiez-le, puis collez-le dans le message qui s’ouvre.' : 'Votre messagerie s’ouvre avec le texte prêt : il reste à appuyer sur Envoyer. Si rien ne s’ouvre, copiez le texte.', 'ko');
    const c = document.createElement('button'); c.type = 'button'; c.className = 'bouton'; c.textContent = 'Copier le texte'; c.onclick = async () => { try { await navigator.clipboard.writeText(t); } catch { const a = document.createElement('textarea'); a.value = t; volet.append(a); a.select(); document.execCommand('copy'); a.remove(); } c.textContent = 'Texte copié'; }; retour.append(c);
    const a = document.createElement('a'); a.href = `mailto:${window.CONFIG.courrielRemarques}?subject=${encodeURIComponent(sujet)}&body=${encodeURIComponent(long ? 'Collez ici le texte copié.' : t)}`; a.click(); return false;
  };
  form.addEventListener('submit', async e => { e.preventDefault(); if (!valide()) return; if (await envoyer([courante()])) { form.texte.value = ''; citation.hidden = true; passage = ''; dire('Remarque envoyée. Merci pour votre contribution.', 'ok'); } });
  $('#garder').addEventListener('click', () => { if (!valide()) return; gardees.push(courante()); form.texte.value = ''; passage = ''; retenir(); afficher(); fermer(); });
  $('#tout-envoyer').addEventListener('click', async () => { if (!form.nom.value.trim()) { form.nom.setAttribute('aria-invalid', true); dire('Indiquez votre nom.', 'ko'); form.nom.focus(); return; } if (await envoyer(gardees)) { const n = gardees.length; gardees = []; ecrire({ gardees }); afficher(); dire(n > 1 ? `${n} remarques envoyées. Merci pour votre contribution.` : 'Remarque envoyée. Merci pour votre contribution.', 'ok'); } });
  afficher();
})();
