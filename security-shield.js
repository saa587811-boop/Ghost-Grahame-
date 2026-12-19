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

  // Native Android diagnostics: real read-only values supplied by MainActivity.kt.
  const installNativeScanner = () => {
    const panel = document.getElementById('graphene-shield') ||
      document.getElementById('sb13-graphene-shield');
    if (!panel || panel.querySelector('#sb13-native-scan')) return;

    const card = document.createElement('section');
    card.id = 'sb13-native-scan';
    card.className = 'v3-box';
    card.style.marginTop = '14px';

    const title = document.createElement('h3');
    title.textContent = 'Scan réel du téléphone Android';
    const intro = document.createElement('p');
    intro.className = 'small-note';
    intro.textContent = 'Contrôle local des réglages Android accessibles à SB13. Aucune donnée personnelle n’est envoyée.';
    const button = document.createElement('button');
    button.type = 'button';
    button.id = 'sb13-native-scan-button';
    button.textContent = '🔥 Lancer le scan Android';
    const summary = document.createElement('p');
    summary.id = 'sb13-native-scan-summary';
    summary.className = 'status';
    summary.setAttribute('role', 'status');
    summary.setAttribute('aria-live', 'polite');
    const results = document.createElement('ul');
    results.id = 'sb13-native-scan-results';
    const disclaimer = document.createElement('p');
    disclaimer.className = 'small-note';
    disclaimer.textContent = 'Limites : ce contrôle ne fouille pas les données privées des autres applications et ne remplace pas un antivirus. Les indices de root ne sont pas une preuve.';

    card.append(title, intro, button, summary, results, disclaimer);
    panel.append(card);

    const addResult = (label, detail, state) => {
      const item = document.createElement('li');
      item.textContent = (state === 'ok' ? '✓ ' : state === 'warning' ? '⚠ ' : '• ') + label + ' : ' + detail;
      results.append(item);
    };
    const dateText = value => {
      if (!value || value === '0000-00-00') return 'non communiqué';
      const date = new Date(value + 'T00:00:00');
      return Number.isNaN(date.valueOf()) ? value : date.toLocaleDateString('fr-FR');
    };

    button.addEventListener('click', () => {
      results.replaceChildren();
      summary.textContent = 'Analyse en cours…';
      button.disabled = true;
      try {
        if (!window.SB13Security || typeof window.SB13Security.getDeviceSecurityReport !== 'function') {
          throw new Error('Scan natif disponible uniquement dans l’application Android SB13 à jour.');
        }
        const report = JSON.parse(window.SB13Security.getDeviceSecurityReport());
        if (!report.available) throw new Error(report.error || 'Diagnostic indisponible.');

        addResult('Version Android', report.androidRelease + ' (API ' + report.androidSdk + ')', 'ok');
        addResult('Correctif de sécurité', dateText(report.securityPatch),
          report.securityPatch && report.securityPatch !== '0000-00-00' ? 'ok' : 'unknown');
        addResult('Verrouillage écran', report.screenLock ? 'activé' : 'non détecté',
          report.screenLock ? 'ok' : 'warning');

        const encryption = {
          active: 'chiffrement actif',
          active_per_user: 'chiffrement actif par utilisateur',
          inactive: 'chiffrement inactif',
          activating: 'activation en cours',
          unsupported_or_unknown: 'non pris en charge ou statut inconnu',
          unknown: 'statut inconnu'
        }[report.encryption] || 'statut inconnu';
        addResult('Chiffrement', encryption,
          report.encryption === 'active' || report.encryption === 'active_per_user' ? 'ok' :
          report.encryption === 'inactive' ? 'warning' : 'unknown');

        addResult('Options développeur', report.developerOptions ? 'activées' : 'désactivées',
          report.developerOptions ? 'warning' : 'ok');
        addResult('Débogage USB (ADB)', report.adbEnabled ? 'activé' : 'désactivé',
          report.adbEnabled ? 'warning' : 'ok');
        addResult('Indices de root', report.rootIndicators ?
          'indice détecté (à vérifier, faux positifs possibles)' : 'aucun indice courant détecté',
          report.rootIndicators ? 'warning' : 'ok');
        addResult('Connexion réseau', report.networkValidated ? 'connectivité validée' :
          report.networkConnected ? 'réseau présent, validation indisponible' : 'pas de réseau validé',
          report.networkValidated ? 'ok' : 'warning');
        addResult('Version de l’application', report.appDebuggable ?
          'build de débogage détecté' : 'build non marqué débogable',
          report.appDebuggable ? 'warning' : 'ok');

        const warnings = [
          !report.screenLock,
          report.encryption === 'inactive',
          report.developerOptions,
          report.adbEnabled,
          report.rootIndicators,
          !report.networkValidated,
          report.appDebuggable
        ].filter(Boolean).length;
        summary.textContent = warnings === 0 ?
          'Contrôles terminés : aucun avertissement parmi les contrôles disponibles.' :
          'Contrôles terminés : ' + warnings + ' point(s) à vérifier. Consulte les détails ci-dessous.';
        const time = new Date(report.checkedAt).toLocaleString('fr-FR');
        const footer = document.createElement('li');
        footer.textContent = 'Analyse locale terminée le ' + time + '. ' + report.privacy;
        results.append(footer);
      } catch (error) {
        summary.textContent = error && error.message ? error.message : 'Impossible de lancer le diagnostic.';
        addResult('Disponibilité', summary.textContent, 'warning');
      } finally {
        button.disabled = false;
      }
    });
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', installNativeScanner, { once: true });
  } else {
    installNativeScanner();
  };

})();