(()=>{
'use strict';
const test=ESSAI_REEL;
const today=new Intl.DateTimeFormat('fr-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
if(!test&&(today<'2026-12-15'||today>'2026-12-22'))return;
const section=document.getElementById('galerie'),status=document.getElementById('gallery-status'),grid=document.getElementById('gallery-grid'),dialog=document.getElementById('drawing-dialog'),large=document.getElementById('large-drawing');
section.hidden=false;status.textContent='Chargement des dessins…';document.getElementById('close-drawing').onclick=()=>dialog.close();
const voting=test||today<'2026-12-22';
const el=(tag,txt)=>{const e=document.createElement(tag);if(txt)e.textContent=txt;return e;};
function render(items){
const seen=new Set();let count=0;
for(const item of items){if(!item||!Number.isInteger(item.numero)||item.numero<1||seen.has(item.numero)||!Number.isInteger(item.age)||item.age<3||item.age>10||typeof item.image!=='string'||!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(item.image))continue;seen.add(item.numero);count++;
const card=el('article');card.className='drawing';const img=el('img');img.src=item.image;img.alt='Dessin numéro '+item.numero;img.loading='lazy';const zoom=el('button');zoom.type='button';zoom.style.cssText='border:0;background:none;padding:0;width:100%';zoom.setAttribute('aria-label','Agrandir le dessin '+item.numero);zoom.append(img);zoom.onclick=()=>{large.src=img.src;large.alt=img.alt;dialog.showModal();};card.append(zoom,el('h3','Dessin n°'+String(item.numero).padStart(3,'0')),el('p',item.age+' ans'));
if(voting){const a=el('a','Voter pour le dessin n°'+item.numero);a.className='btn';a.href='https://tally.so/r/WJ552P';card.append(a,el('p','Indiquez le numéro '+item.numero+' dans le formulaire.'));}grid.append(card);
}status.textContent=count?(voting?'Choisissez votre dessin préféré.':'Retrouvez les dessins du concours.'):'Les dessins validés et publiés apparaîtront ici.';
}
const endpoint='https://script.google.com/macros/s/AKfycbx0mKRiZs3-1hr-ksz9dfZVOevmHF8nm9Q4bdm0I9FM5tFGchqqKSUuz53XTJycS648/exec';
fetch(endpoint,{cache:'no-store',credentials:'omit',redirect:'follow'}).then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json();}).then(data=>{if(!data||data.statut!=='OK'||!Array.isArray(data.dessins))throw Error('Format');if(data.galerieOuverte!==true){status.textContent=test?'Galerie encore fermée côté serveur : activer le test dans Apps Script.':'La galerie ouvrira le 15 décembre 2026.';return;}render(data.dessins);}).catch(()=>{status.textContent='La galerie est temporairement indisponible.';});
})();
