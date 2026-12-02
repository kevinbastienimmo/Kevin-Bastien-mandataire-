(() => {
  'use strict';
  const endpoint = 'https://script.google.com/macros/s/AKfycbx0mKRiZs3-1hr-ksz9dfZVOevmHF8nm9Q4bdm0I9FM5tFGchqqKSUuz53XTJycS648/exec';
  let key = 'kb-noel-2026-officiel';
  const day = new Intl.DateTimeFormat('fr-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  const voteAction = document.getElementById('vote-action');
  const section = document.getElementById('galerie');
  const status = document.getElementById('gallery-status');
  const grid = document.getElementById('gallery-grid');
  const dialog = document.getElementById('drawing-dialog');
  const large = document.getElementById('large-drawing');
  const action = document.getElementById('action');
  const heroStatus = document.getElementById('status');
  const buttons = [];
  let busy = false, finished = false;
  const el = (tag, text) => {
    const e = document.createElement(tag);
    if (text !== undefined) e.textContent = text;
    return e;
  };
  document.getElementById('close-drawing').onclick = () => dialog.close();
  function identifier() {
    let id = localStorage.getItem(key);
    if (!/^[a-f0-9]{64}$/.test(id || '')) {
      id = Array.from(crypto.getRandomValues(new Uint8Array(32)), b => b.toString(16).padStart(2, '0')).join('');
      localStorage.setItem(key, id);
    }
    if (localStorage.getItem(key) !== id) throw Error('Stockage indisponible');
    return id;
  }
  function lockButtons() {
    buttons.forEach(b => { b.disabled = busy || finished; });
  }
  async function vote(numero, button) {
    if (busy || finished) return;
    let id;
    try { id = identifier(); }
    catch (_) { status.textContent = 'Le stockage de votre navigateur doit être autorisé pour voter.'; return; }
    busy = true;
    lockButtons();
    status.textContent = 'Enregistrement de votre vote…';
    const original = button.textContent;
    button.textContent = 'En cours…';
    try {
      const response = await fetch(endpoint, {
        method: 'POST', credentials: 'omit', redirect: 'follow',
        headers: {'Content-Type': 'text/plain;charset=UTF-8'},
        body: JSON.stringify({action: 'voter', numero, identifiant: id})
      });
      if (!response.ok) throw Error('HTTP ' + response.status);
      const data = await response.json();
      if (data.statut === 'OK') {
        finished = true;
        try { localStorage.setItem(key+'-confirmed', String(numero)); } catch (_) {}
        button.textContent = 'Vote enregistré ✓';
        status.textContent = data.message || 'Merci ! Votre vote a été enregistré.';
      } else if (data.statut === 'DEJA_VOTE') {
        finished = true;
        try { localStorage.setItem(key+'-confirmed', 'oui'); } catch (_) {}
        button.textContent = original;
        status.textContent = 'Un vote a déjà été enregistré depuis ce navigateur.';
      } else if (data.statut === 'FERME') {
        finished = true;
        button.textContent = original;
        status.textContent = 'Les votes sont fermés.';
      } else {
        button.textContent = original;
        status.textContent = data.message || 'Vote non confirmé. Veuillez réessayer.';
      }
    } catch (_) {
      button.textContent = original;
      status.textContent = 'Vote non confirmé. Réessayez : un vote déjà reçu ne sera pas compté deux fois avec le même identifiant.';
    } finally { busy = false; lockButtons(); }
  }
  function render(items, voting) {
    const seen = new Set();
    grid.replaceChildren();
    for (const item of items) {
      if (!item || !Number.isSafeInteger(item.numero) || item.numero < 1 || seen.has(item.numero) || !Number.isInteger(item.age) || item.age < 3 || item.age > 10 || typeof item.image !== 'string' || !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(item.image)) continue;
      seen.add(item.numero);
      const card = el('article'); card.className = 'drawing';
      const img = el('img'); img.src = item.image; img.alt = 'Dessin numéro ' + item.numero; img.loading = 'lazy';
      const zoom = el('button'); zoom.type = 'button'; zoom.className = 'zoom-drawing';
      zoom.setAttribute('aria-label', 'Agrandir le dessin ' + item.numero);
      zoom.append(img);
      zoom.onclick = () => { large.src = img.src; large.alt = img.alt; dialog.showModal(); };
      card.append(zoom, el('h3', 'Dessin n°' + String(item.numero).padStart(3, '0')), el('p', item.age + ' ans'));
      if (voting) {
        const b = el('button', '♥ Je vote'); b.type = 'button'; b.className = 'btn vote-btn';
        b.setAttribute('aria-label', 'Voter pour le dessin ' + item.numero);
        b.onclick = () => vote(item.numero, b);
        buttons.push(b); card.append(b);
      }
      grid.append(card);
    }
    status.textContent = seen.size ? (voting ? 'Choisissez votre dessin préféré. Un vote par navigateur, sans formulaire.' : 'Retrouvez les dessins du concours. Les votes sont fermés.') : 'Les dessins validés et publiés apparaîtront ici.';
  }
  async function load() {
    try {
      const response = await fetch(endpoint, {cache: 'no-store', credentials: 'omit', redirect: 'follow'});
      if (!response.ok) throw Error('HTTP ' + response.status);
      const data = await response.json();
      if (data.statut !== 'OK' || !Array.isArray(data.dessins) || typeof data.galerieOuverte !== 'boolean' || typeof data.votesOuverts !== 'boolean') throw Error('Serveur incompatible');
      if (!data.galerieOuverte) return;
      section.hidden = false;
      // Le serveur reste l'autorité pour l'ouverture et le comptage.
      const test = data.mode === 'TEST' || (data.mode === undefined && (day < '2026-12-15' || day > '2026-12-22'));
      key = test ? 'kb-noel-2026-test' : 'kb-noel-2026-officiel';
      if (test) {
        heroStatus.textContent = 'Essai technique — inscriptions et votes de test.';
        action.textContent = 'Participer au concours'; action.href = 'https://tally.so/r/xVaYq5'; action.hidden = false;
      }
      if (data.votesOuverts) {
        if (!test) { action.hidden = true; heroStatus.textContent = 'À vous de choisir votre dessin préféré !'; }
        voteAction.hidden = false;
      } else if (day === '2026-12-22') {
        voteAction.textContent = 'Voir les dessins'; voteAction.hidden = false;
      }
      render(data.dessins, data.votesOuverts === true);
      if (data.votesOuverts) {
        try {
          const previous = localStorage.getItem(key+'-confirmed');
          if (previous) { finished = true; lockButtons(); status.textContent = 'Un vote a déjà été enregistré depuis ce navigateur.'; }
        } catch (_) {}
      }
    } catch (_) {
      section.hidden = false;
      status.textContent = 'La galerie est temporairement indisponible.';
    }
  }
  load();
})();
