'use strict';
(()=> {
  const install = () => {
    const menu = document.getElementById('sb13-menu-grid');
    if (menu && !document.getElementById('sb13-graphene-menu-link')) {
      const a = document.createElement('a');
      a.id = 'sb13-graphene-menu-link';
      a.className = 'sb13-menu-tile';
      a.href = '#sb13-graphene-shield';
      a.innerHTML = '<span class="sb13-menu-icon">🛡</span><span><strong>Graphene Shield</strong><small>Confidentialité & sécurité</small></span><b>›</b>';
      menu.append(a);
    }
    if (document.getElementById('sb13-graphene-shield')) return;
    const panel = document.createElement('section');
    panel.id = 'sb13-graphene-shield';
    panel.className = 'card';
    panel.setAttribute('aria-labelledby','sb13-graphene-title');
    panel.innerHTML = [
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap"><div><span class="small-note">SB13 · MODE CONFIDENTIALITÉ</span><h2 id="sb13-graphene-title" style="margin:4px 0">🛡️ SB13 Graphene Shield</h2></div><span class="pill">CONSEILS DE PROTECTION</span></div>',
      '<p class="intro">Un espace de contrôle inspiré des principes de GrapheneOS. Il t’aide à vérifier tes réglages, mais ne remplace pas GrapheneOS et ne modifie pas les protections Android à ta place.</p>',
      '<div class="trust-grid"><div class="trust-item"><div class="trust-icon">🔑</div><strong>Compte SB13</strong><p>Utilise un mot de passe unique et long. Active la double authentification si elle est proposée par le service.</p></div><div class="trust-item"><div class="trust-icon">📷</div><strong>Caméra & micro</strong><p>Dans les paramètres Android, autorise la caméra et le micro uniquement lorsque c’est nécessaire.</p></div><div class="trust-item"><div class="trust-icon">📍</div><strong>Localisation GPS</strong><p>Choisis un accès ponctuel ou approximatif lorsque l’application et Android le permettent.</p></div><div class="trust-item"><div class="trust-icon">🔔</div><strong>Notifications privées</strong><p>Masque le contenu sensible des notifications sur l’écran verrouillé.</p></div></div>',
      '<h3 style="margin:20px 0 8px">Ma vérification de sécurité</h3><p class="small-note">Coche les réglages que tu as vérifiés sur ton téléphone. Ces coches sont un pense-bête local, pas un scan automatique.</p>',
      '<div id="sb13-shield-checks"><label class="privacy-row"><span><strong>Mon téléphone est à jour</strong><span class="small-note">Vérifier les mises à jour Android et de sécurité.</span></span><input type="checkbox" data-shield-check="updates"></label><label class="privacy-row"><span><strong>Verrouillage écran activé</strong><span class="small-note">Code robuste, empreinte ou autre méthode disponible.</span></span><input type="checkbox" data-shield-check="screenlock"></label><label class="privacy-row"><span><strong>Autorisations vérifiées</strong><span class="small-note">Caméra, micro, photos et localisation.</span></span><input type="checkbox" data-shield-check="permissions"></label><label class="privacy-row"><span><strong>Notifications sensibles masquées</strong><span class="small-note">Vérifier l’écran verrouillé.</span></span><input type="checkbox" data-shield-check="notifications"></label><label class="privacy-row"><span><strong>Mot de passe unique utilisé</strong><span class="small-note">Ne jamais réutiliser le mot de passe d’un autre site.</span></span><input type="checkbox" data-shield-check="password"></label></div>',
      '<p id="sb13-shield-status" class="status" role="status" aria-live="polite">Aucune vérification enregistrée.</p>',
      '<p class="small-note">Important : cette version n’active pas le chiffrement supplémentaire, la biométrie, le MFA ni le blocage des captures d’écran. Ces protections nécessitent des fonctions Android natives et/ou des changements côté serveur.</p>'
    ].join('');
    const trust = document.querySelector('.trust-panel');
    if (trust?.parentNode) trust.parentNode.insertBefore(panel, trust.nextSibling);
    else document.querySelector('main')?.append(panel);
    const checks = [...panel.querySelectorAll('[data-shield-check]')];
    const key = 'sb13-graphene-shield-checks-v1';
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch {}
    checks.forEach(input => {
      input.checked = saved[input.dataset.shieldCheck] === true;
      input.addEventListener('change', () => {
        saved[input.dataset.shieldCheck] = input.checked;
        try { localStorage.setItem(key, JSON.stringify(saved)); } catch {}
        updateStatus();
      });
    });
    function updateStatus() {
      const done = checks.filter(x => x.checked).length;
      const status = document.getElementById('sb13-shield-status');
      if (status) status.textContent = done + ' vérification(s) cochée(s) sur ' + checks.length + '. Ce résultat ne certifie pas la sécurité du téléphone ou du compte.';
    }
    updateStatus();
    menu?.addEventListener('click', e => {
      const link = e.target.closest('a[href="#sb13-graphene-shield"]');
      if (link) setTimeout(() => panel.scrollIntoView({behavior:'smooth',block:'start'}), 0);
    });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install, {once:true});
  else install();
})();