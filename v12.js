'use strict';
(() => {
  const byId = id => document.getElementById(id);
  const apiCall = async (path, options = {}) => {
    const response = await fetch(path, { credentials: 'same-origin', ...options,
      headers: { ...(options.body && typeof options.body === 'string' ? { 'Content-Type': 'application/json' } : {}), ...(options.headers || {}) } });
    const data = await response.json().catch(() => ({ error: 'Réponse serveur invalide.' }));
    if (!response.ok) throw new Error(data.error || 'Une erreur est survenue.');
    return data;
  };
  const status = (id, value, error = false) => { const el = byId(id); if (el) { el.textContent = value; el.classList.toggle('error', error); } };
  async function loadMusic() {
    const box = byId('gg-music-list');
    if (!box) return;
    try {
      const data = await apiCall('/api/music');
      box.replaceChildren();
      if (!data.tracks.length) { box.textContent = 'Aucun son dans la bibliothèque pour le moment.'; return; }
      for (const track of data.tracks) {
        const item = document.createElement('div'); item.className = 'gg-track';
        const title = document.createElement('strong'); title.textContent = track.title + ' — ' + track.artist;
        const by = document.createElement('div'); by.className = 'small-note'; by.textContent = 'Ajouté par @' + track.author;
        const audio = document.createElement('audio'); audio.controls = true; audio.preload = 'none'; audio.src = track.mediaUrl;
        item.append(title, by, audio); box.append(item);
      }
    } catch (error) { box.textContent = error.message; }
  }

  async function loadSecurityAlerts() {
    const box = byId('gg-security-alerts');
    if (!box) return;
    try {
      const data = await apiCall('/api/security/alerts');
      box.replaceChildren();
      if (!data.alerts.length) { box.textContent = 'Aucune alerte de sécurité pour le moment.'; return; }
      for (const alert of data.alerts) {
        const item = document.createElement('div'); item.className = 'gg-track';
        const title = document.createElement('strong'); title.textContent = alert.title;
        const detail = document.createElement('p'); detail.textContent = alert.detail;
        const date = document.createElement('small'); date.textContent = new Date(alert.createdAt).toLocaleString('fr-FR');
        item.append(title, detail, date); box.append(item);
      }
      await apiCall('/api/security/alerts/read', { method: 'POST', body: '{}' });
    } catch (error) { box.textContent = error.message; }
  }

  async function loadStats() {
    try {
      const data = await apiCall('/api/me/stats');
      for (const [key, value] of Object.entries(data.stats)) {
        const el = byId('gg-stat-' + (key === 'commentsReceived' ? 'comments' : key));
        if (el) el.textContent = String(value);
      }
      status('gg-stats-status', 'Statistiques actualisées.');
    } catch (error) { status('gg-stats-status', error.message, true); }
  }


  async function setupFirebasePush() {
    const cap = window.Capacitor;
    if (!cap?.isNativePlatform?.()) return;
    const messaging = cap.Plugins?.FirebaseMessaging;
    if (!messaging) {
      console.info('Firebase Messaging attend google-services.json et la synchronisation Capacitor.');
      return;
    }
    const saveToken = async token => {
      if (!token) return;
      try { await apiCall('/api/push/register', { method: 'POST', body: JSON.stringify({ token, platform: 'android' }) }); }
      catch (error) { console.info('Jeton FCM non enregistré :', error.message); }
    };
    try {
      const permission = await messaging.requestPermissions();
      if (permission.receive !== 'granted') return;
      const result = await messaging.getToken();
      await saveToken(result.token);
      await messaging.addListener('tokenReceived', event => saveToken(event.token));
      await messaging.addListener('notificationActionPerformed', event => {
        window.dispatchEvent(new CustomEvent('ghostgram:notification', { detail: event.notification || event }));
      });
    } catch (error) { console.info('Notifications Firebase non configurées :', error.message); }
  }

  let activePeer = '';
  let realtimeSocket = null;
  async function loadDirectMessages() {
    const peer = byId('gg-dm-peer')?.value.trim();
    if (!peer) throw new Error('Saisis le pseudo de ton ami.');
    const data = await apiCall('/api/messages?with=' + encodeURIComponent(peer));
    activePeer = data.peer;
    const thread = byId('gg-dm-thread'); thread.replaceChildren();
    if (!data.messages.length) { thread.textContent = 'Aucun message. Commence la conversation !'; return; }
    for (const msg of data.messages) {
      const item = document.createElement('div'); item.className = 'gg-dm-message' + (msg.mine ? ' mine' : '');
      const author = document.createElement('strong'); author.textContent = msg.mine ? 'Toi' : msg.author;
      const body = document.createElement('div'); body.textContent = msg.content || '';
      item.append(author, body);
      if (msg.media) {
        const media = document.createElement(msg.media.type.startsWith('video/') ? 'video' : 'img');
        media.src = msg.media.url; media.className = 'album-media';
        if (media.tagName === 'VIDEO') { media.controls = true; media.playsInline = true; }
        else media.alt = 'Média envoyé en message';
        item.append(media);
      }
      const date = document.createElement('small'); date.textContent = new Date(msg.createdAt).toLocaleString('fr-FR');
      item.append(date); thread.append(item);
    }
    thread.scrollTop = thread.scrollHeight;
  }
  async function uploadAudio() {
    const file = byId('gg-track-file')?.files?.[0];
    const title = byId('gg-track-title')?.value.trim();
    const artist = byId('gg-track-artist')?.value.trim();
    if (!file) throw new Error('Choisis un fichier audio.');
    if (!['audio/webm', 'audio/ogg', 'audio/mp4'].includes(file.type)) throw new Error('Format audio accepté : WEBM, OGG ou M4A.');
    if (file.size > 30 * 1024 * 1024) throw new Error('Le fichier audio dépasse 30 Mo.');
    if (!title) throw new Error('Indique le titre du son.');
    if (!byId('gg-track-rights').checked) throw new Error('Confirme les droits d’utilisation du son.');
    const upload = await fetch('/api/media', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': file.type }, body: file });
    const media = await upload.json().catch(() => ({}));
    if (!upload.ok) throw new Error(media.error || 'Envoi audio impossible.');
    await apiCall('/api/music', { method: 'POST', body: JSON.stringify({ mediaId: media.media.id, title, artist, rightsConfirmed: true }) });
    byId('gg-track-title').value = ''; byId('gg-track-artist').value = ''; byId('gg-track-file').value = ''; byId('gg-track-rights').checked = false;
    status('gg-track-status', 'Son ajouté à la bibliothèque GhostGram.');
    await loadMusic(); await loadStats();
  }
  document.addEventListener('DOMContentLoaded', () => {
    if (typeof window.io === 'function') {
      realtimeSocket = window.io({ transports: ['websocket', 'polling'], withCredentials: true });
      realtimeSocket.on('message:new', payload => {
        if (activePeer && payload.from === activePeer) loadDirectMessages().catch(() => {});
        const event = new CustomEvent('ghostgram:message', { detail: payload });
        window.dispatchEvent(event);
      });
      realtimeSocket.on('connect_error', error => console.info('Messagerie temps réel non connectée:', error.message));
    }
    byId('gg-track-upload')?.addEventListener('click', async () => {
      const button = byId('gg-track-upload'); button.disabled = true;
      try { await uploadAudio(); } catch (error) { status('gg-track-status', error.message, true); }
      finally { button.disabled = false; }
    });
    byId('gg-stats-refresh')?.addEventListener('click', loadStats);
    byId('gg-security-refresh')?.addEventListener('click', loadSecurityAlerts);
    byId('gg-security-revoke')?.addEventListener('click', async () => {
      try {
        const result = await apiCall('/api/security/sessions/revoke-others', { method: 'POST', body: '{}' });
        status('gg-security-status', result.revoked + ' autre(s) session(s) déconnectée(s).');
        await loadSecurityAlerts();
      } catch (error) { status('gg-security-status', error.message, true); }
    });
    loadSecurityAlerts();
    byId('gg-dm-load')?.addEventListener('click', async () => { try { await loadDirectMessages(); status('gg-dm-status', 'Conversation chargée.'); } catch (error) { status('gg-dm-status', error.message, true); } });
    byId('gg-dm-form')?.addEventListener('submit', async event => {
      event.preventDefault();
      try {
        if (!activePeer) await loadDirectMessages();
        const content = byId('gg-dm-text').value.trim();
        await apiCall('/api/messages', { method: 'POST', body: JSON.stringify({ to: activePeer, content }) });
        byId('gg-dm-text').value = ''; await loadDirectMessages(); status('gg-dm-status', 'Message envoyé.');
      } catch (error) { status('gg-dm-status', error.message, true); }
    });
    loadMusic();
    loadStats();
    setupFirebasePush();
  });
})();
