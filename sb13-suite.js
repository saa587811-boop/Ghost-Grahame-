(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const create = (tag, cls, value) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (value !== undefined) node.textContent = value;
    return node;
  };
  const style = document.createElement('style');
  style.textContent = '.sb13-suite-panel{background:linear-gradient(145deg,#160707,#0c0c0c);border:1px solid #571414;border-radius:18px;padding:17px;margin:16px 0;color:#f7eeee}.sb13-suite-panel h2{margin:0 0 6px;font-size:21px}.sb13-suite-panel p{color:#c4adad;font-size:13px}.sb13-suite-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.sb13-suite-row input{flex:1;min-width:160px}.sb13-suite-result{border-top:1px solid #4a2222;padding:12px 0;overflow-wrap:anywhere}.sb13-suite-result audio,.sb13-suite-result video{display:block;width:100%;max-height:300px;margin:8px 0}.sb13-suite-result a{color:#ff8585}.sb13-suite-status{font-size:13px;color:#d7bebe;min-height:20px}.sb13-suite-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px}.sb13-suite-mini{border:1px solid #4a2222;border-radius:13px;padding:12px;background:#ffffff08}.sb13-suite-mini strong{display:block}.sb13-suite-panel button{margin:4px 4px 4px 0}';
  document.head.append(style);
  const menu = $('sb13-menu-grid');
  if (menu && !menu.querySelector('[href="#sb13-music"]')) {
    const entries = [
      ['♫','SB13 Music','Musique libre et sous licence','#sb13-music'],
      ['▣','SB13 Video','Vidéos et médias','#sb13-video'],
      ['⌁','SB13 System','État du service et diagnostic','#sb13-system']
    ];
    for (const [icon,title,sub,href] of entries) {
      const a=create('a','sb13-menu-tile'); a.href=href;
      const ico=create('span','sb13-menu-icon',icon), wrap=create('span');
      wrap.append(create('strong','',title),create('small','',sub));
      a.append(ico,wrap,create('b','','›')); menu.append(a);
    }
    const foot=menu.parentElement?.querySelector('.sb13-menu-foot');
    if(foot) foot.textContent='16 espaces pour partager, créer, découvrir et protéger ton univers.';
  }
  const menuSection=menu?.closest('section');
  if(!menuSection || $('sb13-music')) return;
  const panels=document.createElement('div');
  panels.innerHTML='<section class="sb13-suite-panel" id="sb13-music"><h2>♫ SB13 Music</h2><p>Recherche des fichiers audio publiés sur Wikimedia Commons. Consulte la licence et les conditions d’attribution avant toute réutilisation.</p><form class="sb13-suite-row" id="sb13-music-form"><input id="sb13-music-query" type="search" placeholder="Artiste, titre ou style musical" required maxlength="100"><button>Rechercher</button></form><div class="sb13-suite-status" id="sb13-music-status" role="status" aria-live="polite"></div><div id="sb13-music-results"></div></section><section class="sb13-suite-panel" id="sb13-video"><h2>▣ SB13 Video</h2><p>Recherche et lecture de vidéos disponibles sur Wikimedia Commons. Vérifie les droits de chaque fichier avant de le republier.</p><form class="sb13-suite-row" id="sb13-video-form"><input id="sb13-video-query" type="search" placeholder="Rechercher une vidéo" required maxlength="100"><button>Rechercher</button></form><div class="sb13-suite-status" id="sb13-video-status" role="status" aria-live="polite"></div><div id="sb13-video-results"></div></section><section class="sb13-suite-panel" id="sb13-system"><h2>⌁ SB13 System</h2><p>État du serveur et contrôles accessibles depuis ce navigateur. Ce diagnostic ne remplace pas un audit de sécurité.</p><div class="sb13-suite-grid"><div class="sb13-suite-mini"><strong>Serveur SB13</strong><span id="sb13-system-server">Vérification en attente…</span></div><div class="sb13-suite-mini"><strong>Connexion</strong><span id="sb13-system-connection">—</span></div><div class="sb13-suite-mini"><strong>HTTPS</strong><span id="sb13-system-https">—</span></div><div class="sb13-suite-mini"><strong>Stockage navigateur</strong><span id="sb13-system-storage">—</span></div></div><p class="sb13-suite-status" id="sb13-system-status" role="status" aria-live="polite"></p><button type="button" id="sb13-system-refresh">Actualiser le diagnostic</button></section>';
  menuSection.insertAdjacentElement('afterend',panels);
  function externalSearch(q,engine){
    const urls={Google:'https://www.google.com/search?q=',DuckDuckGo:'https://duckduckgo.com/?q=',Bing:'https://www.bing.com/search?q='};
    window.open(urls[engine]+encodeURIComponent(q),'_blank','noopener,noreferrer');
  }
  const searchPanel=$('gg-search');
  if(searchPanel && !searchPanel.querySelector('[data-sb13-web-search]')){
    const box=create('div','v3-box');box.append(create('h3','','Recherche Internet'));
    const form=create('form','sb13-suite-row'),input=create('input');
    input.type='search';input.placeholder='Rechercher sur Internet';input.maxLength=180;input.required=true;
    const select=create('select');select.setAttribute('aria-label','Moteur de recherche');
    for(const name of ['Google','DuckDuckGo','Bing']){const o=create('option','',name);o.value=name;select.append(o);}
    const btn=create('button','','Rechercher');form.append(input,select,btn);
    form.addEventListener('submit',e=>{e.preventDefault();externalSearch(input.value.trim(),select.value);});
    box.append(form,create('p','small-note','La recherche s’ouvre sur le moteur choisi. SB13 ne contourne pas les accès privés et ne collecte pas les données des sites.'));
    searchPanel.append(box);
  }
  async function searchCommons(query,kind,resultsId,statusId){
    const status=$(statusId),results=$(resultsId);results.replaceChildren();status.textContent='Recherche en cours…';
    const mediaType=kind==='audio'?'audio':'video';
    const params=new URLSearchParams({action:'query',format:'json',origin:'*',generator:'search',gsrsearch:'filetype:'+mediaType+' '+query,gsrnamespace:'6',gsrlimit:'8',prop:'imageinfo',iiprop:'url|extmetadata'});
    try{
      const response=await fetch('https://commons.wikimedia.org/w/api.php?'+params.toString());
      if(!response.ok)throw new Error('Le catalogue multimédia ne répond pas.');
      const data=await response.json(),pages=Object.values(data.query?.pages||{});
      if(!pages.length){status.textContent='Aucun résultat trouvé. Essaie un autre terme.';return;}
      for(const page of pages){
        const info=page.imageinfo?.[0];if(!info?.url)continue;
        const card=create('article','sb13-suite-result');
        card.append(create('strong','',page.title.replace(/^File:/,'')));
        const license=info.extmetadata?.LicenseShortName?.value||'Licence non précisée';
         const author=info.extmetadata?.Artist?.value||'Auteur non précisé';
         const authorText=new DOMParser().parseFromString(String(author),'text/html').body.textContent||'';
         card.append(create('p','small-note','Licence : '+license+' · Auteur : '+authorText.slice(0,160)));
        if(kind==='audio'){const player=create('audio');player.controls=true;player.preload='none';player.src=info.url;card.append(player);}
        else{const player=create('video');player.controls=true;player.preload='none';player.playsInline=true;player.src=info.url;card.append(player);}
        const link=create('a');link.href=page.fullurl||('https://commons.wikimedia.org/wiki/'+encodeURIComponent(page.title));link.target='_blank';link.rel='noopener noreferrer';link.textContent='Voir la fiche et les conditions de licence';card.append(link);results.append(card);
      }
      status.textContent=results.children.length+' résultat(s). Les licences doivent être vérifiées individuellement.';
    }catch(error){status.textContent=error.message+' Vérifie ta connexion puis réessaie.';}
  }
  $('sb13-music-form')?.addEventListener('submit',e=>{e.preventDefault();searchCommons($('sb13-music-query').value.trim(),'audio','sb13-music-results','sb13-music-status');});
  $('sb13-video-form')?.addEventListener('submit',e=>{e.preventDefault();searchCommons($('sb13-video-query').value.trim(),'video','sb13-video-results','sb13-video-status');});
  async function systemCheck(){
    $('sb13-system-server').textContent='Test en cours…';
    $('sb13-system-connection').textContent=navigator.onLine?'En ligne':'Hors ligne';
    $('sb13-system-https').textContent=location.protocol==='https:'?'HTTPS actif':'HTTPS absent';
    try{const r=await fetch('/api/health',{cache:'no-store',credentials:'same-origin'}),data=await r.json();$('sb13-system-server').textContent=r.ok&&data.ok?'Disponible':'Réponse inattendue';$('sb13-system-status').textContent='Contrôle effectué : '+new Date().toLocaleString();}
    catch{$('sb13-system-server').textContent='Injoignable';$('sb13-system-status').textContent='Impossible de joindre /api/health. Vérifie le déploiement.';}
    try{const estimate=await navigator.storage?.estimate?.();$('sb13-system-storage').textContent=estimate?.quota?Math.round(estimate.usage/1024/1024)+' Mo utilisés sur '+Math.round(estimate.quota/1024/1024)+' Mo':'Non disponible';}
    catch{$('sb13-system-storage').textContent='Non disponible';}
  }
  $('sb13-system-refresh')?.addEventListener('click',systemCheck);systemCheck();
})();