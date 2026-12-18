'use strict';
(()=> {
 const $=id=>document.getElementById(id);
 const api=async path=>{const r=await fetch(path,{credentials:'same-origin'});const d=await r.json().catch(()=>({error:'Réponse serveur invalide.'}));if(!r.ok)throw new Error(d.error||'Une erreur est survenue.');return d;};
 function item(parent,title,meta,href,tag){const card=document.createElement('article');card.className='gg-v4-item';if(tag){const badge=document.createElement('span');badge.className='gg-v4-tag';badge.textContent=tag;card.append(badge);}const heading=document.createElement(href?'a':'strong');heading.textContent=title;if(href){heading.href=href;heading.target='_blank';heading.rel='noopener noreferrer';}card.append(heading);if(meta){const small=document.createElement('span');small.className='gg-v4-meta';small.textContent=meta;card.append(small);}parent.append(card);}
 function empty(parent,text){parent.replaceChildren();const p=document.createElement('p');p.className='gg-v4-empty';p.textContent=text;parent.append(p);}
 async function loadNews(){const list=$('gg-news-list');if(!list)return;empty(list,'Chargement des actualités…');try{const d=await api('/api/v4/news?category='+encodeURIComponent($('gg-news-category').value));list.replaceChildren();if(!d.items.length)return empty(list,'Aucun article disponible pour le moment.');d.items.forEach(n=>{
   const card=document.createElement('article');card.className='gg-v4-item gg-v4-news-card';
   const copy=document.createElement('div');copy.className='gg-v4-news-copy';
   const badge=document.createElement('span');badge.className='gg-v4-tag';badge.textContent='ACTUALITÉ';copy.append(badge);
   const heading=document.createElement('a');heading.textContent=n.title;heading.href=n.link;heading.target='_blank';heading.rel='noopener noreferrer';copy.append(heading);
   const meta=document.createElement('span');meta.className='gg-v4-meta';meta.textContent=(n.source||'Google Actualités')+(n.publishedAt?' · '+new Date(n.publishedAt).toLocaleString('fr-FR'):'');copy.append(meta);
   if(n.video){
    const video=document.createElement('video');video.className='gg-v4-news-video';video.src=n.video;video.controls=true;video.playsInline=true;video.preload='metadata';video.setAttribute('aria-label','Vidéo liée à cette actualité');card.append(video);
   }else if(n.image){
    const image=document.createElement('img');image.className='gg-v4-news-image';image.src=n.image;image.alt='Illustration de : '+n.title;image.loading='lazy';image.referrerPolicy='no-referrer';image.onerror=()=>image.remove();card.append(image);
   }
   card.append(copy);list.append(card);
  });}catch(e){empty(list,e.message+' Réessaie dans quelques instants.');}}
 async function loadTrends(){const list=$('gg-trends-list');if(!list)return;try{const d=await api('/api/posts');const counts=new Map();(d.posts||[]).forEach(p=>(p.content.match(/#[\p{L}\p{N}_]{2,}/gu)||[]).forEach(t=>counts.set(t.toLowerCase(),(counts.get(t.toLowerCase())||0)+1)));const top=[...counts].sort((a,b)=>b[1]-a[1]).slice(0,12);list.replaceChildren();if(!top.length)return empty(list,'Pas encore de hashtags dans les publications visibles.');top.forEach(([tag,count])=>item(list,tag,count+' publication(s) visible(s)',null,'TENDANCE'));}catch(e){empty(list,e.message);}}
 async function loadNotifications(){const list=$('gg-notifications-list');if(!list)return;try{const d=await api('/api/v4/notifications');list.replaceChildren();if(!d.notifications.length)return empty(list,'Tu es à jour : aucune notification.');d.notifications.forEach(n=>item(list,n.text,new Date(n.createdAt).toLocaleString('fr-FR'),null,n.type==='friend'?'AMITIÉ':'COMMENTAIRE'));}catch(e){empty(list,e.message);}}
 $('gg-news-refresh')?.addEventListener('click',loadNews);$('gg-news-category')?.addEventListener('change',loadNews);$('gg-notifications-refresh')?.addEventListener('click',loadNotifications);
 $('gg-search-form')?.addEventListener('submit',async e=>{e.preventDefault();const q=$('gg-search-query').value.trim(),list=$('gg-search-results');empty(list,'Recherche en cours…');try{const d=await api('/api/v4/search?q='+encodeURIComponent(q));list.replaceChildren();d.users.forEach(u=>item(list,'@'+u.username,u.bio,'/?member='+encodeURIComponent(u.username),'MEMBRE'));d.posts.forEach(p=>item(list,p.content||'Publication de @'+p.author,'@'+p.author+' · '+new Date(p.createdAt).toLocaleString('fr-FR'),null,'PUBLICATION'));if(!d.users.length&&!d.posts.length)empty(list,'Aucun résultat trouvé.');}catch(err){empty(list,err.message);}});
 const nav=$('gg-v4-nav');
 nav?.addEventListener('click',e=>{const a=e.target.closest('a');if(!a)return;const target=document.querySelector(a.getAttribute('href'));if(a.getAttribute('href')==='#gg-notifications')loadNotifications();if(target?.hidden){e.preventDefault();const auth=$('auth-card');auth?.scrollIntoView({behavior:'smooth',block:'center'});const status=$('auth-status');if(status)status.textContent='Connecte-toi pour accéder à ton profil et aux communautés.';return;}if(target)setTimeout(()=>target.scrollIntoView({behavior:'smooth',block:'start'}),0);});
 const member=$('member-area');if(member&&typeof MutationObserver!=='undefined'){new MutationObserver(()=>{if(!member.hidden){loadNotifications();loadTrends();}}).observe(member,{attributes:true,attributeFilter:['hidden']});}
 loadNews();loadTrends();loadNotifications();
})();