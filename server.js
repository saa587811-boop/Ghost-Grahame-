// GhostGram — comptes, profils, amis et publications persistants (Node.js 18+)
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { OAuth2Client } = require('google-auth-library');
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const PORT = Number(process.env.PORT) || 3000;
const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, '.ghostgram-storage');
const DATA_FILE = path.join(DATA_DIR, 'ghostgram-data.json');
const MAX_BODY = 20 * 1024;
const MAX_MEDIA = 30 * 1024 * 1024;
const MEDIA_DIR = path.join(DATA_DIR, 'media');
const SESSION_MS = 7 * 24 * 60 * 60 * 1000;
const sessions = new Map();
const authAttempts = new Map();
let db = { users: [], posts: [], requests: [], media: [], stories: [], comments: [], messages: [], notifications: [], blocks: [], reports: [], groups: [], groupMessages: [], calls: [] };

try {
  const saved = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  if (saved && Array.isArray(saved.users) && Array.isArray(saved.posts) && Array.isArray(saved.requests)) db = { media: [], stories: [], comments: [], messages: [], notifications: [], blocks: [], reports: [], groups: [], groupMessages: [], calls: [], ...saved };
} catch (error) {
  if (error.code !== 'ENOENT') console.error('Lecture des données impossible:', error.message);
}
function saveDb() {
  fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
  const temp = DATA_FILE + '.tmp';
  fs.writeFileSync(temp, JSON.stringify(db), { mode: 0o600 });
  fs.renameSync(temp, DATA_FILE);
}
function json(res, status, value, headers = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers });
  res.end(JSON.stringify(value));
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      if (Buffer.byteLength(body) > MAX_BODY) {
        reject(Object.assign(new Error('Requête trop volumineuse.'), { status: 413 }));
        req.destroy();
      }
    });
    req.on('end', () => {
      try { resolve(body ? JSON.parse(body) : {}); }
      catch { reject(Object.assign(new Error('JSON invalide.'), { status: 400 })); }
    });
    req.on('error', reject);
  });
}
function readBinary(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = []; let size = 0;
    req.on('data', chunk => { size += chunk.length; if (size > limit) { reject(Object.assign(new Error('Fichier trop volumineux (30 Mo maximum).'), { status: 413 })); req.destroy(); return; } chunks.push(chunk); });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}
function canSeeMedia(media, viewer) {
  const post = db.posts.find(p => p.mediaId === media.id);
  const story = db.stories.find(x => x.mediaId === media.id && x.expiresAt > Date.now());
  const message = (db.messages || []).find(m => m.mediaId === media.id && viewer && (m.from === viewer.id || m.to === viewer.id));
  const owner = db.users.find(u => u.id === media.ownerId);
  return !!owner && (!owner.private || (viewer && (viewer.id === media.ownerId || isFriend(viewer.id, media.ownerId)))) && (!!post || !!story || !!message || media.ownerId === (viewer && viewer.id));
}
function clean(value, max) { return typeof value === 'string' ? value.trim().slice(0, max) : ''; }
function publicUser(user) {
  return { username: user.username, bio: user.bio, avatar: user.avatar, private: user.private, createdAt: user.createdAt };
}
function isFriend(a, b) {
  return db.users.some(u => u.id === a && u.friends.includes(b));
}
function getSession(req) {
  const cookies = Object.fromEntries((req.headers.cookie || '').split(';').map(v => v.trim().split('=').map(decodeURIComponent)).filter(v => v.length === 2));
  const sid = cookies.ghostgram_session;
  const session = sid && sessions.get(sid);
  if (!session || session.expires < Date.now()) {
    if (sid) sessions.delete(sid);
    return null;
  }
  session.expires = Date.now() + SESSION_MS;
  return db.users.find(u => u.id === session.userId) || null;
}
function sessionCookie(sid, maxAge) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return 'ghostgram_session=' + encodeURIComponent(sid) + '; HttpOnly; SameSite=Lax; Path=/; Max-Age=' + maxAge + secure;
}
function issueSession(user, res) {
  const sid = crypto.randomBytes(32).toString('hex');
  sessions.set(sid, { userId: user.id, expires: Date.now() + SESSION_MS });
  res.setHeader('Set-Cookie', sessionCookie(sid, SESSION_MS / 1000));
}
function passwordHash(password, salt) {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}
function limited(ip) {
  const entry = authAttempts.get(ip) || { count: 0, reset: Date.now() + 15 * 60 * 1000 };
  if (entry.reset < Date.now()) { entry.count = 0; entry.reset = Date.now() + 15 * 60 * 1000; }
  entry.count++;
  authAttempts.set(ip, entry);
  return entry.count > 12;
}

const server = http.createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Content-Security-Policy', "default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline' https://accounts.google.com; frame-src https://accounts.google.com; img-src 'self' data: https://api.qrserver.com https://*.googleusercontent.com; connect-src 'self' https://accounts.google.com; base-uri 'self'; frame-ancestors 'none'; form-action 'self'");
  res.setHeader('Cache-Control', 'no-store');
  const url = new URL(req.url, 'http://localhost');
  const me = getSession(req);
  // Reject cross-site state-changing requests to reduce CSRF risk.
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    const origin = req.headers.origin;
    const fetchSite = req.headers['sec-fetch-site'];
    if (fetchSite === 'cross-site') return json(res, 403, { error: 'Requête externe refusée.' });
    if (!origin) return json(res, 403, { error: 'Origine de requête manquante.' });
    try {
      if (new URL(origin).host !== req.headers.host) return json(res, 403, { error: 'Origine de requête refusée.' });
    } catch {
      return json(res, 403, { error: 'Origine de requête invalide.' });
    }
  }
  try {
    if (req.method === 'GET' && url.pathname === '/api/health') return json(res, 200, { ok: true, service: 'GhostGram' });

    if (req.method === 'GET' && url.pathname === '/api/auth/google/config') {
      return json(res, 200, { enabled: !!process.env.GOOGLE_CLIENT_ID, clientId: process.env.GOOGLE_CLIENT_ID || '' });
    }
    if (req.method === 'POST' && url.pathname === '/api/auth/google') {
      const host = req.headers.host;
      const origin = req.headers.origin;
      if (!origin || new URL(origin).host !== host) return json(res, 403, { error: 'Origine de connexion refusée.' });
      if (!process.env.GOOGLE_CLIENT_ID) return json(res, 503, { error: 'La connexion Google n’est pas encore configurée.' });
      const ip = req.socket.remoteAddress || 'unknown';
      if (limited(ip)) return json(res, 429, { error: 'Trop de tentatives. Réessaie dans 15 minutes.' });
      const data = await readBody(req);
      if (typeof data.credential !== 'string' || data.credential.length > 10000) return json(res, 400, { error: 'Jeton Google manquant ou invalide.' });
      const ticket = await googleClient.verifyIdToken({ idToken: data.credential, audience: process.env.GOOGLE_CLIENT_ID });
      const profile = ticket.getPayload();
      if (!profile || !profile.sub || !profile.email || profile.email_verified !== true) return json(res, 401, { error: 'Le compte Google n’a pas pu être vérifié.' });
      let user = db.users.find(u => u.googleSub === profile.sub);
      if (!user) {
        const base = clean((profile.name || profile.email.split('@')[0]).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9_]/g, '_'), 18).replace(/^_+|_+$/g, '') || 'GoogleUser';
        let username = base.slice(0, 24);
        while (db.users.some(u => u.username.toLowerCase() === username.toLowerCase())) {
          username = (base.slice(0, 15) + '_' + crypto.randomBytes(3).toString('hex')).slice(0, 24);
        }
        user = { id: crypto.randomUUID(), username, googleSub: profile.sub, email: profile.email, salt: null, passwordHash: null, bio: 'Nouveau membre GhostGram', avatar: '👤', private: false, friends: [], createdAt: new Date().toISOString() };
        db.users.push(user); saveDb();
      }
      issueSession(user, res);
      return json(res, 200, { user: publicUser(user) });
    }
    if (req.method === 'POST' && (url.pathname === '/api/auth/register' || url.pathname === '/api/auth/login')) {
      const ip = req.socket.remoteAddress || 'unknown';
      if (limited(ip)) return json(res, 429, { error: 'Trop de tentatives. Réessaie dans 15 minutes.' });
      const data = await readBody(req);
      const username = clean(data.username, 24);
      const password = typeof data.password === 'string' ? data.password : '';
      if (!/^[a-zA-Z0-9_]{3,24}$/.test(username)) return json(res, 400, { error: 'Le pseudo doit contenir 3 à 24 lettres, chiffres ou _.' });
      if (password.length < 10 || password.length > 200) return json(res, 400, { error: 'Le mot de passe doit contenir au moins 10 caractères.' });
      let user = db.users.find(u => u.username.toLowerCase() === username.toLowerCase());
      if (url.pathname.endsWith('/register')) {
        if (user) return json(res, 409, { error: 'Ce pseudo est déjà utilisé.' });
        const salt = crypto.randomBytes(16).toString('hex');
        user = { id: crypto.randomUUID(), username, salt, passwordHash: passwordHash(password, salt), bio: 'Nouveau membre GhostGram', avatar: '👤', private: false, friends: [], createdAt: new Date().toISOString() };
        db.users.push(user); saveDb();
      } else {
        if (!user || !crypto.timingSafeEqual(Buffer.from(passwordHash(password, user.salt), 'hex'), Buffer.from(user.passwordHash, 'hex'))) {
          return json(res, 401, { error: 'Pseudo ou mot de passe incorrect.' });
        }
      }
      issueSession(user, res);
      return json(res, 200, { user: publicUser(user) });
    }
    if (req.method === 'POST' && url.pathname === '/api/auth/logout') {
      const sid = (req.headers.cookie || '').split(';').map(x => x.trim()).find(x => x.startsWith('ghostgram_session='));
      if (sid) sessions.delete(decodeURIComponent(sid.slice('ghostgram_session='.length)));
      return json(res, 200, { ok: true }, { 'Set-Cookie': sessionCookie('', 0) });
    }
    if (req.method === 'GET' && url.pathname === '/api/me') {
      if (!me) return json(res, 401, { error: 'Connecte-toi pour continuer.' });
      return json(res, 200, { user: publicUser(me), friendCount: me.friends.length, postCount: db.posts.filter(p => p.userId === me.id).length });
    }
    if (req.method === 'PUT' && url.pathname === '/api/me/profile') {
      if (!me) return json(res, 401, { error: 'Connexion obligatoire.' });
      const data = await readBody(req);
      const bio = clean(data.bio, 90);
      const avatar = clean(data.avatar, 8) || '👤';
      if (typeof data.private !== 'boolean') return json(res, 400, { error: 'Réglage de confidentialité invalide.' });
      me.bio = bio; me.avatar = avatar; me.private = data.private; saveDb();
      return json(res, 200, { user: publicUser(me) });
    }
    if (req.method === 'GET' && url.pathname.startsWith('/api/users/')) {
      const username = decodeURIComponent(url.pathname.slice('/api/users/'.length));
      const user = db.users.find(u => u.username.toLowerCase() === username.toLowerCase());
      if (!user) return json(res, 404, { error: 'Membre introuvable.' });
      const allowed = !user.private || (me && (me.id === user.id || isFriend(me.id, user.id)));
      if (!allowed) return json(res, 403, { error: 'Ce profil est privé. Envoie une demande d’ami.' });
      return json(res, 200, { user: publicUser(user), friendCount: user.friends.length, postCount: db.posts.filter(p => p.userId === user.id).length });
    }
    if (req.method === 'POST' && url.pathname === '/api/friends/request') {
      if (!me) return json(res, 401, { error: 'Connecte-toi pour ajouter un ami.' });
      const data = await readBody(req), targetName = clean(data.username, 24);
      const target = db.users.find(u => u.username.toLowerCase() === targetName.toLowerCase());
      if (!target) return json(res, 404, { error: 'Aucun membre trouvé avec ce pseudo.' });
      if (target.id === me.id) return json(res, 400, { error: 'Tu ne peux pas t’ajouter toi-même.' });
      if (isFriend(me.id, target.id)) return json(res, 409, { error: 'Vous êtes déjà amis.' });
      const exists = db.requests.some(r => r.from === me.id && r.to === target.id);
      if (exists) return json(res, 409, { error: 'Demande déjà envoyée.' });
      const reverse = db.requests.find(r => r.from === target.id && r.to === me.id);
      if (reverse) {
        db.requests = db.requests.filter(r => r !== reverse);
        me.friends.push(target.id); target.friends.push(me.id); saveDb();
        return json(res, 200, { message: 'Vous êtes maintenant amis.' });
      }
      db.requests.push({ from: me.id, to: target.id, createdAt: new Date().toISOString() }); saveDb();
      return json(res, 201, { message: 'Demande d’ami envoyée.' });
    }
    if (req.method === 'GET' && url.pathname === '/api/friends') {
      if (!me) return json(res, 401, { error: 'Connexion obligatoire.' });
      const friends = me.friends.map(id => db.users.find(u => u.id === id)).filter(Boolean).map(publicUser);
      const incoming = db.requests.filter(r => r.to === me.id).map(r => ({ username: db.users.find(u => u.id === r.from)?.username, createdAt: r.createdAt }));
      return json(res, 200, { friends, incoming });
    }
    if (req.method === 'POST' && url.pathname === '/api/friends/accept') {
      if (!me) return json(res, 401, { error: 'Connexion obligatoire.' });
      const data = await readBody(req), from = db.users.find(u => u.username.toLowerCase() === clean(data.username,24).toLowerCase());
      const request = from && db.requests.find(r => r.from === from.id && r.to === me.id);
      if (!request) return json(res, 404, { error: 'Demande introuvable.' });
      db.requests = db.requests.filter(r => r !== request);
      if (!me.friends.includes(from.id)) me.friends.push(from.id);
      if (!from.friends.includes(me.id)) from.friends.push(me.id);
      saveDb(); return json(res, 200, { message: 'Demande acceptée.' });
    }
    if (req.method === 'GET' && url.pathname === '/api/messages') {
      if (!me) return json(res, 401, { error: 'Connexion obligatoire.' });
      const peerName = clean(url.searchParams.get('with'), 24).toLowerCase();
      const peer = db.users.find(u => u.username.toLowerCase() === peerName);
      if (!peer || (!isFriend(me.id, peer.id) && peer.id !== me.id)) return json(res, 403, { error: 'Les messages sont réservés aux amis confirmés.' });
      if (db.blocks.some(b => (b.ownerId === me.id && b.blockedId === peer.id) || (b.ownerId === peer.id && b.blockedId === me.id))) return json(res, 403, { error: 'Cette conversation est indisponible.' });
      db.messages = db.messages.filter(m => !m.expiresAt || m.expiresAt > Date.now());
      const messages = db.messages.filter(m => (m.from === me.id && m.to === peer.id) || (m.from === peer.id && m.to === me.id))
        .map(m => { const media = m.mediaId && db.media.find(x => x.id === m.mediaId); return { id:m.id, from:db.users.find(u=>u.id===m.from)?.username||'Membre', to:db.users.find(u=>u.id===m.to)?.username||'Membre', content:m.content, createdAt:m.createdAt, expiresAt:m.expiresAt, media:media?{url:'/media/'+media.id,type:media.type}:null }; });
      return json(res, 200, { messages });
    }
    if (req.method === 'POST' && url.pathname === '/api/messages') {
      if (!me) return json(res, 401, { error: 'Connexion obligatoire.' });
      const data = await readBody(req), peerName = clean(data.to, 24).toLowerCase(), content = clean(data.content, 1000);
      const peer = db.users.find(u => u.username.toLowerCase() === peerName);
      if (!peer || peer.id === me.id || !isFriend(me.id, peer.id)) return json(res, 403, { error: 'Tu peux écrire uniquement à un ami confirmé.' });
      if (db.blocks.some(b => (b.ownerId === me.id && b.blockedId === peer.id) || (b.ownerId === peer.id && b.blockedId === me.id))) return json(res, 403, { error: 'Cette personne ne peut pas recevoir tes messages.' });
      const media = data.mediaId ? db.media.find(m => m.id === clean(data.mediaId,64) && m.ownerId === me.id) : null;
      if (!content && !media) return json(res, 400, { error: 'Écris un message ou joins un fichier audio.' });
      if (data.mediaId && !media) return json(res, 400, { error: 'Fichier audio introuvable.' });
      const ttl = [0, 86400000, 604800000].includes(Number(data.ttl)) ? Number(data.ttl) : 0;
      const item = { id:crypto.randomUUID(), from:me.id, to:peer.id, content:content || '🎙️ Message vocal', mediaId:media?media.id:null, createdAt:new Date().toISOString(), expiresAt:ttl?Date.now()+ttl:null };
      db.messages.push(item);
      db.notifications.push({ id:crypto.randomUUID(), userId:peer.id, type:'message', text:'Nouveau message de '+me.username, createdAt:new Date().toISOString(), read:false });
      if (db.messages.length > 5000) db.messages = db.messages.slice(-5000);
      if (db.notifications.length > 5000) db.notifications = db.notifications.slice(-5000);
      saveDb();
      return json(res, 201, { message:{id:item.id,from:me.username,to:peer.username,content:item.content,createdAt:item.createdAt,expiresAt:item.expiresAt,media:media?{url:'/media/'+media.id,type:media.type}:null} });
    }
    if (req.method === 'GET' && url.pathname === '/api/notifications') {
      if (!me) return json(res, 401, { error: 'Connexion obligatoire.' });
      return json(res, 200, { notifications:db.notifications.filter(n=>n.userId===me.id).slice(-50).reverse() });
    }
    if (req.method === 'POST' && url.pathname.startsWith('/api/blocks/')) {
      if (!me) return json(res, 401, { error: 'Connexion obligatoire.' });
      const username=decodeURIComponent(url.pathname.slice('/api/blocks/'.length)).toLowerCase(), target=db.users.find(u=>u.username.toLowerCase()===username);
      if (!target || target.id===me.id) return json(res,404,{error:'Membre introuvable.'});
      if (!db.blocks.some(b=>b.ownerId===me.id&&b.blockedId===target.id)) db.blocks.push({ownerId:me.id,blockedId:target.id,createdAt:new Date().toISOString()});
      me.friends=me.friends.filter(id=>id!==target.id);target.friends=target.friends.filter(id=>id!==me.id);
      db.requests=db.requests.filter(r=>!((r.from===me.id&&r.to===target.id)||(r.from===target.id&&r.to===me.id)));
      saveDb();return json(res,200,{message:target.username+' a été bloqué.'});
    }
    if (req.method === 'POST' && url.pathname === '/api/reports') {
      if (!me) return json(res,401,{error:'Connexion obligatoire.'});
      const data=await readBody(req),target=db.users.find(u=>u.username.toLowerCase()===clean(data.username,24).toLowerCase()),reason=clean(data.reason,300);
      if(!target||target.id===me.id)return json(res,404,{error:'Membre introuvable.'});
      if(!reason)return json(res,400,{error:'Indique brièvement le motif du signalement.'});
      db.reports.push({id:crypto.randomUUID(),reporterId:me.id,reportedId:target.id,reason,createdAt:new Date().toISOString(),status:'pending'});
      saveDb();return json(res,201,{message:'Signalement transmis. Merci de nous aider à protéger GhostGram.'});
    }
    if (req.method === 'GET' && url.pathname === '/api/groups') {
      if (!me) return json(res,401,{error:'Connexion obligatoire.'});
      const groups=db.groups.filter(g=>!g.isPrivate||g.members.includes(me.id)).map(g=>({id:g.id,name:g.name,description:g.description,isPrivate:g.isPrivate,members:g.members.length,joined:g.members.includes(me.id)}));
      return json(res,200,{groups});
    }
    if (req.method === 'POST' && url.pathname === '/api/groups') {
      if (!me) return json(res,401,{error:'Connexion obligatoire.'});
      const data=await readBody(req),name=clean(data.name,48),description=clean(data.description,240);
      if(name.length<3)return json(res,400,{error:'Le nom du groupe doit contenir au moins 3 caractères.'});
      const group={id:crypto.randomUUID(),name,description,ownerId:me.id,members:[me.id],isPrivate:!!data.isPrivate,createdAt:new Date().toISOString()};
      db.groups.unshift(group);saveDb();return json(res,201,{group:{id:group.id,name:group.name,description:group.description,isPrivate:group.isPrivate,members:1,joined:true}});
    }
    if (req.method === 'POST' && url.pathname.match(/^\/api\/groups\/[^/]+\/join$/)) {
      if (!me) return json(res,401,{error:'Connexion obligatoire.'});
      const id=url.pathname.split('/')[3],group=db.groups.find(g=>g.id===id);
      if(!group||group.isPrivate)return json(res,404,{error:'Groupe public introuvable.'});
      if(!group.members.includes(me.id))group.members.push(me.id);
      saveDb();return json(res,200,{message:'Tu as rejoint '+group.name+'.'});
    }
    if (req.method === 'GET' && url.pathname.match(/^\/api\/groups\/[^/]+\/messages$/)) {
      if (!me) return json(res,401,{error:'Connexion obligatoire.'});
      const id=url.pathname.split('/')[3],group=db.groups.find(g=>g.id===id);
      if(!group||!group.members.includes(me.id))return json(res,403,{error:'Accès réservé aux membres du groupe.'});
      const messages=db.groupMessages.filter(m=>m.groupId===id).slice(-100).map(m=>({id:m.id,author:m.author,content:m.content,createdAt:m.createdAt}));
      return json(res,200,{messages});
    }
    if (req.method === 'POST' && url.pathname.match(/^\/api\/groups\/[^/]+\/messages$/)) {
      if (!me) return json(res,401,{error:'Connexion obligatoire.'});
      const id=url.pathname.split('/')[3],group=db.groups.find(g=>g.id===id);
      if(!group||!group.members.includes(me.id))return json(res,403,{error:'Accès réservé aux membres du groupe.'});
      const data=await readBody(req),content=clean(data.content,1000);
      if(!content)return json(res,400,{error:'Écris un message.'});
      const item={id:crypto.randomUUID(),groupId:id,userId:me.id,author:me.username,content,createdAt:new Date().toISOString()};
      db.groupMessages.push(item);if(db.groupMessages.length>10000)db.groupMessages=db.groupMessages.slice(-10000);
      saveDb();return json(res,201,{message:item});
    }
    if (req.method === 'POST' && url.pathname === '/api/calls') {
      if (!me) return json(res,401,{error:'Connexion obligatoire.'});
      const data=await readBody(req),peer=db.users.find(u=>u.username.toLowerCase()===clean(data.to,24).toLowerCase());
      if(!peer||peer.id===me.id||!isFriend(me.id,peer.id))return json(res,403,{error:'Les appels sont réservés aux amis confirmés.'});
      if(db.blocks.some(b=>(b.ownerId===me.id&&b.blockedId===peer.id)||(b.ownerId===peer.id&&b.blockedId===me.id)))return json(res,403,{error:'Cet appel est indisponible.'});
      db.calls=db.calls.filter(c=>c.expiresAt>Date.now()&&c.status!=='ended');
      const call={id:crypto.randomUUID(),callerId:me.id,calleeId:peer.id,mode:data.mode==='video'?'video':'audio',status:'ringing',signals:[],createdAt:Date.now(),expiresAt:Date.now()+10*60*1000};
      db.calls.push(call);saveDb();return json(res,201,{call:{id:call.id,mode:call.mode}});
    }
    if (req.method === 'GET' && url.pathname === '/api/calls/incoming') {
      if (!me) return json(res,401,{error:'Connexion obligatoire.'});
      const calls=db.calls.filter(c=>c.calleeId===me.id&&c.status==='ringing'&&c.expiresAt>Date.now()).map(c=>({id:c.id,from:db.users.find(u=>u.id===c.callerId)?.username||'Membre',mode:c.mode}));
      return json(res,200,{calls});
    }
    if (req.method === 'GET' && url.pathname.match(/^\/api\/calls\/[^/]+\/signals$/)) {
      if (!me) return json(res,401,{error:'Connexion obligatoire.'});
      const id=url.pathname.split('/')[3],call=db.calls.find(c=>c.id===id&&(c.callerId===me.id||c.calleeId===me.id)&&c.expiresAt>Date.now());
      if(!call)return json(res,404,{error:'Appel introuvable ou expiré.'});
      const after=Math.max(0,Number(url.searchParams.get('after'))||0);
      return json(res,200,{signals:call.signals.slice(after).map(s=>({...s,fromUsername:db.users.find(u=>u.id===s.from)?.username||''})),status:call.status});
    }
    if (req.method === 'POST' && url.pathname.match(/^\/api\/calls\/[^/]+\/signals$/)) {
      if (!me) return json(res,401,{error:'Connexion obligatoire.'});
      const id=url.pathname.split('/')[3],call=db.calls.find(c=>c.id===id&&(c.callerId===me.id||c.calleeId===me.id)&&c.expiresAt>Date.now());
      if(!call)return json(res,404,{error:'Appel introuvable ou expiré.'});
      const data=await readBody(req);
      if(!['offer','answer','ice','accepted','hangup'].includes(data.type))return json(res,400,{error:'Signal d’appel invalide.'});
      if(data.type==='accepted')call.status='active';
      if(data.type==='hangup')call.status='ended';
      const payload={type:data.type,from:me.id,createdAt:Date.now()};
      if(data.type==='offer'||data.type==='answer')payload.description=data.description;
      if(data.type==='ice')payload.candidate=data.candidate;
      call.signals.push(payload);if(call.signals.length>200)call.signals=call.signals.slice(-200);
      saveDb();return json(res,201,{ok:true});
    }
    if (req.method === 'POST' && url.pathname === '/api/translate') {
      if (!me) return json(res,401,{error:'Connexion obligatoire.'});
      const data=await readBody(req),text=clean(data.text,2000),target=clean(data.target,8).toLowerCase();
      const allowed=['fr','en','es','de','it','pt','nl','ar','ja','ko','zh','hi','tr','ru'];
      if(!text||!allowed.includes(target))return json(res,400,{error:'Texte ou langue cible invalide.'});
      const endpoint=process.env.TRANSLATE_URL;
      if(!endpoint)return json(res,503,{error:'Traduction non configurée : ajoute TRANSLATE_URL et éventuellement TRANSLATE_API_KEY dans Render.'});
      try{
        const response=await fetch(endpoint.replace(/\/$/, '')+'/translate',{method:'POST',headers:{'Content-Type':'application/json',...(process.env.TRANSLATE_API_KEY?{'Authorization':'Bearer '+process.env.TRANSLATE_API_KEY}:{})},body:JSON.stringify({q:text,source:'auto',target,format:'text',api_key:process.env.TRANSLATE_API_KEY||undefined}),signal:AbortSignal.timeout(10000)});
        if(!response.ok)throw new Error('Service de traduction indisponible.');
        const result=await response.json();if(!result.translatedText)throw new Error('Réponse de traduction invalide.');
        return json(res,200,{translatedText:clean(result.translatedText,4000),target});
      }catch(error){return json(res,502,{error:error.message||'Traduction impossible.'});}
    }
    if (req.method === 'POST' && url.pathname === '/api/media') {
      if (!me) return json(res, 401, { error: 'Connecte-toi pour envoyer une photo ou vidéo.' });
      const type = String(req.headers['content-type'] || '').split(';')[0].toLowerCase();
      const extensions = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'video/mp4': '.mp4', 'video/webm': '.webm', 'audio/webm': '.webm', 'audio/mp4': '.m4a', 'audio/ogg': '.ogg', 'audio/mpeg': '.mp3' };
      if (!extensions[type]) return json(res, 415, { error: 'Format accepté : JPG, PNG, WEBP, MP4 ou WEBM.' });
      const buffer = await readBinary(req, MAX_MEDIA);
      if (!buffer.length) return json(res, 400, { error: 'Fichier vide.' });
      fs.mkdirSync(MEDIA_DIR, { recursive: true, mode: 0o700 });
      const id = crypto.randomUUID();
      fs.writeFileSync(path.join(MEDIA_DIR, id + extensions[type]), buffer, { flag: 'wx', mode: 0o600 });
      db.media.push({ id, ownerId: me.id, type, ext: extensions[type], size: buffer.length, createdAt: new Date().toISOString() }); saveDb();
      return json(res, 201, { media: { id, type, url: '/media/' + id } });
    }
    if (req.method === 'GET' && url.pathname.startsWith('/media/')) {
      const id = url.pathname.slice('/media/'.length), media = db.media.find(m => m.id === id);
      if (!media || !canSeeMedia(media, me)) return json(res, 404, { error: 'Média introuvable.' });
      return fs.readFile(path.join(MEDIA_DIR, media.id + media.ext), (err, data) => {
        if (err) return json(res, 404, { error: 'Fichier introuvable.' });
        res.writeHead(200, { 'Content-Type': media.type, 'Content-Length': data.length, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' }); res.end(data);
      });
    }
    if (req.method === 'POST' && url.pathname === '/api/stories') {
      if (!me) return json(res, 401, { error: 'Connecte-toi pour publier une story.' });
      const data = await readBody(req), media = db.media.find(m => m.id === clean(data.mediaId, 64) && m.ownerId === me.id);
      if (!media) return json(res, 400, { error: 'Photo ou vidéo introuvable.' });
      const story = { id: crypto.randomUUID(), userId: me.id, author: me.username, mediaId: media.id, createdAt: Date.now(), expiresAt: Date.now() + 86400000 };
      db.stories = db.stories.filter(x => x.expiresAt > Date.now()); db.stories.unshift(story); saveDb();
      return json(res, 201, { story: { author: story.author, media: { url: '/media/' + media.id, type: media.type }, expiresAt: story.expiresAt } });
    }
    if (req.method === 'GET' && url.pathname === '/api/stories') {
      db.stories = db.stories.filter(x => x.expiresAt > Date.now());
      const stories = db.stories.filter(x => { const owner = db.users.find(u => u.id === x.userId); return owner && (!owner.private || (me && (me.id === owner.id || isFriend(me.id, owner.id)))); }).map(x => { const media = db.media.find(m => m.id === x.mediaId); return { id:x.id, author:x.author, createdAt:x.createdAt, expiresAt:x.expiresAt, media:media?{url:'/media/'+media.id,type:media.type}:null }; }).filter(x=>x.media);
      return json(res, 200, { stories });
    }
    if (req.method === 'POST' && url.pathname.startsWith('/api/posts/') && url.pathname.endsWith('/comments')) {
      if (!me) return json(res, 401, { error: 'Connecte-toi pour commenter.' });
      const postId=url.pathname.split('/')[3], post=db.posts.find(p=>p.id===postId);
      if (!post) return json(res,404,{error:'Publication introuvable.'});
      const owner=db.users.find(u=>u.id===post.userId);
      if (owner && owner.private && owner.id!==me.id && !isFriend(me.id,owner.id)) return json(res,403,{error:'Publication privée.'});
      const data=await readBody(req), content=clean(data.content,500);
      if (!content) return json(res,400,{error:'Écris un commentaire.'});
      const comment={id:crypto.randomUUID(),postId,userId:me.id,author:me.username,content,createdAt:new Date().toISOString()};
      db.comments.push(comment); saveDb(); return json(res,201,{comment});
    }
    if (req.method === 'GET' && url.pathname === '/api/posts') {
      const visible = db.posts.filter(p => {
        const owner = db.users.find(u => u.id === p.userId);
        return owner && (!owner.private || (me && (me.id === owner.id || isFriend(me.id, owner.id))));
      }).slice(0, 100).map(p => { const media=db.media.find(m=>m.id===p.mediaId); return {id:p.id,author:p.author,content:p.content,createdAt:p.createdAt,media:media?{url:'/media/'+media.id,type:media.type}:null,comments:db.comments.filter(c=>c.postId===p.id).map(c=>({author:c.author,content:c.content,createdAt:c.createdAt}))}; });
      return json(res, 200, { posts: visible });
    }
    if (req.method === 'POST' && url.pathname === '/api/posts') {
      if (!me) return json(res, 401, { error: 'Connecte-toi pour publier.' });
      const data = await readBody(req), content = clean(data.content, 1000);
      const media = data.mediaId ? db.media.find(m => m.id === clean(data.mediaId, 64) && m.ownerId === me.id) : null;
      if (!content && !media) return json(res, 400, { error: 'Ajoute un texte, une photo ou une vidéo.' });
      if (data.mediaId && !media) return json(res, 400, { error: 'Média introuvable ou non autorisé.' });
      db.posts.unshift({ id: crypto.randomUUID(), userId: me.id, author: me.username, content, mediaId: media ? media.id : null, createdAt: new Date().toISOString() });
      if (db.posts.length > 500) db.posts.length = 500;
      saveDb();
      return json(res, 201, { posts: db.posts.filter(p => { const owner = db.users.find(u => u.id === p.userId); return owner && (!owner.private || owner.id === me.id || isFriend(me.id, owner.id)); }).slice(0,100).map(p => { const m=db.media.find(x=>x.id===p.mediaId); return {id:p.id,author:p.author,content:p.content,createdAt:p.createdAt,media:m?{url:'/media/'+m.id,type:m.type}:null,comments:db.comments.filter(c=>c.postId===p.id).map(c=>({author:c.author,content:c.content,createdAt:c.createdAt}))}; }) });
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return json(res, 405, { error: 'Méthode non autorisée.' });
    const requested = url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname);
    const filePath = path.resolve(ROOT, '.' + requested);
    if (!filePath.startsWith(ROOT + path.sep) || filePath.startsWith(DATA_DIR + path.sep)) return json(res, 403, { error: 'Accès interdit.' });
    fs.readFile(filePath, (error, content) => {
      if (error) return json(res, 404, { error: 'Page introuvable.' });
      const ext = path.extname(filePath);
      const types = { '.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.webmanifest':'application/manifest+json; charset=utf-8' };
      res.statusCode = 200; res.setHeader('Content-Type', types[ext] || 'application/octet-stream');
      if (req.method === 'HEAD') return res.end();
      res.end(content);
    });
  } catch (error) {
    if (!res.headersSent) json(res, error.status || 500, { error: error.status ? error.message : 'Erreur interne du serveur.' });
    if (!error.status) console.error(error);
  }
});
server.listen(PORT, '0.0.0.0', () => console.log('GhostGram prêt sur le port ' + PORT));
