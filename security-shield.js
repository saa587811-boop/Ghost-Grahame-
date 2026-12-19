'use strict';
(() => {
  const install = () => {
    const menu = document.getElementById('sb13-menu-grid');
    const panel = document.getElementById('graphene-shield') ||
      document.getElementById('sb13-graphene-shield');

    // index.html already provides the Graphene Shield menu entry and main panel.
    // Avoid creating a second menu item or a duplicate security panel.
    if (!panel) return;

    const menuLink = menu?.querySelector('a[href="#graphene-shield"], a[href="#sb13-graphene-shield"]');
    if (menuLink) {
      menuLink.addEventListener('click', () => {
        setTimeout(() => panel.scrollIntoView({ behavior: 'smooth', block: 'start' }), 0);
      }, { once: true });
    }

    if (panel.querySelector('#sb13-shield-checks')) return;

    const card = document.createElement('div');
    card.className = 'v3-box';
    card.style.marginTop = '12px';

    const heading = document.createElement('h3');
    heading.textContent = 'Ma vérification de sécurité';
    card.append(heading);

    const note = document.createElement('p');
    note.className = 'small-note';
    note.textContent = 'Coche les réglages que tu as vérifiés sur ton téléphone. Ces coches sont un pense-bête local, pas un scan automatique.';
    card.append(note);

    const list = document.createElement('div');
    list.id = 'sb13-shield-checks';
    const items = [
      ['updates', 'Mon téléphone est à jour', 'Vérifier les mises à jour Android et de sécurité.'],
      ['screenlock', 'Verrouillage écran activé', 'Utiliser un code robuste et une méthode de verrouillage adaptée.'],
      ['permissions', 'Autorisations vérifiées', 'Contrôler caméra, micro, photos et localisation.'],
      ['notifications', 'Notifications sensibles masquées', 'Vérifier le contenu affiché sur l’écran verrouillé.'],
      ['password', 'Mot de passe unique utilisé', 'Ne pas réutiliser le mot de passe d’un autre site.']
    ];

    let saved = {};
    const storageKey = 'sb13-graphene-shield-checks-v1';
    try {
      saved = JSON.parse(localStorage.getItem(storageKey) || '{}') || {};
    } catch {
      saved = {};
    }

    const inputs = [];
    for (const [key, title, description] of items) {
      const label = document.createElement('label');
      label.className = 'privacy-row';

      const textWrap = document.createElement('span');
      const strong = document.createElement('strong');
      strong.textContent = title;
      const detail = document.createElement('span');
      detail.className = 'small-note';
      detail.textContent = description;
      textWrap.append(strong, detail);

      const input = document.createElement('input');
      input.type = 'checkbox';
      input.dataset.shieldCheck = key;
      input.checked = saved[key] === true;
      inputs.push(input);
      label.append(textWrap, input);
      list.append(label);
    }
    card.append(list);

    const status = document.createElement('p');
    status.id = 'sb13-shield-status';
    status.className = 'status';
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    card.append(status);

    const disclaimer = document.createElement('p');
    disclaimer.className = 'small-note';
    disclaimer.textContent = 'Ces vérifications ne certifient pas la sécurité du téléphone. SB13 ne peut pas activer les protections Android ni confirmer que GrapheneOS est installé.';
    card.append(disclaimer);

    const controls = panel.querySelector('.v3-box');
    if (controls) controls.insertAdjacentElement('afterend', card);
    else panel.append(card);

    const updateStatus = () => {
      const done = inputs.filter(input => input.checked).length;
      status.textContent = done + ' vérification(s) cochée(s) sur ' + inputs.length + '. Ce résultat ne certifie pas la sécurité du téléphone ou du compte.';
    };

    for (const input of inputs) {
      input.addEventListener('change', () => {
        const state = {};
        for (const checkbox of inputs) {
          state[checkbox.dataset.shieldCheck] = checkbox.checked;
        }
        try {
          localStorage.setItem(storageKey, JSON.stringify(state));
        } catch {
          // The checklist remains usable for this page session if storage is blocked.
        }
        updateStatus();
      });
    }
    updateStatus();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', install, { once: true });
  } else {
    install();
  }
})();