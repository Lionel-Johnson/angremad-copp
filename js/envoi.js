// Transmet les remarques par FormSubmit, sans ouvrir la messagerie.
// Renvoie 'envoye', 'activation' (adresse pas encore confirmée) ou 'echec'.
window.transmettre = async ({ nom, courriel, piege, remarques }) => {
  if (!location.protocol.startsWith('http')) return 'echec';
  const champs = { _subject: `Modifications ANGREMAD-COPP, ${nom}`, _template: 'box', _captcha: 'false', _honey: piege, Nom: nom };
  if (courriel) champs.email = champs._replyto = courriel;
  remarques.forEach((r, i) => {
    champs[`Remarque ${i + 1}`] = `${r.type}, section « ${r.section} ».${r.passage ? ` Passage : « ${r.passage} ».` : ''} Modification proposée : ${r.texte}`;
  });
  const arret = new AbortController(), minuterie = setTimeout(() => arret.abort(), 25000);
  try {
    const reponse = await fetch(`https://formsubmit.co/ajax/${window.CONFIG.courrielRemarques}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(champs),
      signal: arret.signal,
    });
    const d = await reponse.json();
    if (reponse.ok && String(d.success) === 'true') return 'envoye';
    return /activat/i.test(d.message || '') ? 'activation' : 'echec';
  } catch {
    return 'echec';
  } finally {
    clearTimeout(minuterie);
  }
};
