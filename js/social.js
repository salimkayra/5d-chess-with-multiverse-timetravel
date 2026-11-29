/* ============================================================================
 * 8-Bit 5D Chess — Friend System, Player Profile & Challenge-a-Friend Manager
 * Works on both static GitHub Pages (localStorage + Shareable Challenge Links
 * + BroadcastChannel) and localhost:8000 (live /api/challenges sync).
 * ============================================================================ */

const STORAGE_KEY = '5d_chess_social_v1';
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k)
  };
}

function getStorage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Fallback below
  }
  return createMemoryStorage();
}

export function generateFriendCode(prefix = 'CHRONO') {
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return `${prefix}-${suffix}`;
}

export function encodePayloadBase64Url(obj) {
  const json = JSON.stringify(obj);
  if (typeof TextEncoder !== 'undefined' && typeof btoa === 'function') {
    const bytes = new TextEncoder().encode(json);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  }
  return Buffer.from(json, 'utf8').toString('base64url');
}

export function decodePayloadBase64Url(token) {
  const padded = token.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((token.length + 3) % 4);
  if (typeof TextDecoder !== 'undefined' && typeof atob === 'function') {
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return JSON.parse(new TextDecoder().decode(bytes));
  }
  return JSON.parse(Buffer.from(token, 'base64url').toString('utf8'));
}

export function buildChallengeShareUrl(challenge, baseUrl = '') {
  const compact = {
    id: challenge.id,
    fromName: challenge.fromName,
    fromCode: challenge.fromCode,
    toName: challenge.toName,
    toCode: challenge.toCode,
    variant: challenge.variant || 'standard',
    challengerSide: challenge.challengerSide || 'w',
    clockMinutes: Number(challenge.clockMinutes || 0),
    note: challenge.note || '',
    roomCode: challenge.roomCode || ''
  };
  const encoded = encodePayloadBase64Url(compact);
  const origin =
    baseUrl ||
    (typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : 'http://localhost:8000/');
  return `${origin}#challenge=${encoded}`;
}

export function parseChallengeFromHash(hash) {
  if (!hash || typeof hash !== 'string') return null;
  const idx = hash.indexOf('challenge=');
  if (idx === -1) return null;
  const raw = hash.slice(idx + 'challenge='.length).split('&')[0];
  if (!raw) return null;
  try {
    const parsed = decodePayloadBase64Url(raw);
    if (!parsed || !parsed.fromName) return null;
    return {
      id: parsed.id || `CH-${Date.now().toString(36).toUpperCase()}`,
      fromName: String(parsed.fromName).slice(0, 24),
      fromCode: String(parsed.fromCode || 'FRIEND').slice(0, 24),
      toName: String(parsed.toName || 'You').slice(0, 24),
      toCode: String(parsed.toCode || '').slice(0, 24),
      variant: String(parsed.variant || 'standard'),
      challengerSide: parsed.challengerSide === 'b' ? 'b' : 'w',
      clockMinutes: Number(parsed.clockMinutes || 0),
      note: String(parsed.note || '').slice(0, 120),
      roomCode: String(parsed.roomCode || '').slice(0, 12),
      status: 'pending',
      incoming: true,
      createdAt: Date.now()
    };
  } catch {
    return null;
  }
}

export class SocialManager {
  constructor(storage = null) {
    this.storage = storage || getStorage();
    this.channel =
      typeof window !== 'undefined' && typeof BroadcastChannel !== 'undefined'
        ? new BroadcastChannel('5d-chess-social')
        : null;
    this.listeners = new Set();
    this.state = this._load();

    if (this.channel) {
      this.channel.onmessage = (ev) => {
        if (!ev.data || ev.data.type !== 'challenge') return;
        this.receiveChallenge(ev.data.challenge, false);
      };
    }
  }

  dispose() {
    if (this.channel) {
      this.channel.close();
      this.channel = null;
    }
  }

  _defaultState() {
    return {
      profile: {
        name: 'ChronoPlayer',
        code: generateFriendCode('CHRONO'),
        avatarPiece: 'N',
        wins: 0,
        losses: 0,
        draws: 0
      },
      friends: [
        {
          name: 'Ada (5D Rival)',
          code: 'CHRONO-ADA5',
          avatarPiece: 'Q',
          note: 'Sample friend — challenge anytime or add your own friends!',
          wins: 0,
          losses: 0,
          draws: 0,
          addedAt: Date.now()
        }
      ],
      challenges: []
    };
  }

  _load() {
    try {
      const raw = this.storage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.profile && Array.isArray(parsed.friends)) {
          return {
            profile: { ...this._defaultState().profile, ...parsed.profile },
            friends: parsed.friends,
            challenges: Array.isArray(parsed.challenges) ? parsed.challenges : []
          };
        }
      }
    } catch {
      // Ignore corrupt storage
    }
    const fresh = this._defaultState();
    this._save(fresh);
    return fresh;
  }

  _save(next = this.state) {
    try {
      this.storage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  _emit() {
    this._save();
    for (const fn of this.listeners) fn(this.state);
  }

  getProfile() {
    return { ...this.state.profile };
  }

  updateProfile({ name, avatarPiece }) {
    if (typeof name === 'string' && name.trim()) {
      this.state.profile.name = name.trim().slice(0, 24);
    }
    if (avatarPiece && ['K', 'Q', 'R', 'B', 'N', 'P', 'U', 'D'].includes(avatarPiece)) {
      this.state.profile.avatarPiece = avatarPiece;
    }
    this._emit();
    return this.getProfile();
  }

  regenerateFriendCode() {
    this.state.profile.code = generateFriendCode('CHRONO');
    this._emit();
    return this.state.profile.code;
  }

  getFriends(query = '') {
    const q = query.trim().toLowerCase();
    if (!q) return [...this.state.friends];
    return this.state.friends.filter(
      (f) => f.name.toLowerCase().includes(q) || f.code.toLowerCase().includes(q)
    );
  }

  addFriend({ name, code, note = '', avatarPiece = 'R' }) {
    const cleanName = String(name || '').trim().slice(0, 24);
    const cleanCode = String(code || '').trim().toUpperCase().slice(0, 24) || generateFriendCode('PAL');
    if (!cleanName) {
      throw new Error('Friend name is required.');
    }
    if (cleanCode === this.state.profile.code) {
      throw new Error('You cannot add your own Friend Code.');
    }
    const existing = this.state.friends.find((f) => f.code.toUpperCase() === cleanCode);
    if (existing) {
      existing.name = cleanName;
      if (note) existing.note = String(note).slice(0, 80);
      this._emit();
      return { ...existing };
    }
    const entry = {
      name: cleanName,
      code: cleanCode,
      avatarPiece,
      note: String(note || '').slice(0, 80),
      wins: 0,
      losses: 0,
      draws: 0,
      addedAt: Date.now()
    };
    this.state.friends.unshift(entry);
    this._emit();
    return { ...entry };
  }

  removeFriend(code) {
    const target = String(code || '').toUpperCase();
    this.state.friends = this.state.friends.filter((f) => f.code.toUpperCase() !== target);
    this._emit();
  }

  recordMatchOutcome(friendCode, outcome) {
    if (outcome === 'win') this.state.profile.wins += 1;
    else if (outcome === 'loss') this.state.profile.losses += 1;
    else if (outcome === 'draw') this.state.profile.draws += 1;

    if (friendCode) {
      const fr = this.state.friends.find((f) => f.code.toUpperCase() === friendCode.toUpperCase());
      if (fr) {
        if (outcome === 'win') fr.wins += 1;
        else if (outcome === 'loss') fr.losses += 1;
        else if (outcome === 'draw') fr.draws += 1;
      }
    }
    this._emit();
  }

  getChallenges() {
    return [...this.state.challenges].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  }

  createChallenge({ toName, toCode = '', variant = 'standard', challengerSide = 'w', clockMinutes = 0, note = '', roomCode = '' }) {
    const profile = this.state.profile;
    const challenge = {
      id: `CH-${Date.now().toString(36).toUpperCase().slice(-6)}`,
      fromName: profile.name,
      fromCode: profile.code,
      toName: String(toName || 'Friend').trim().slice(0, 24) || 'Friend',
      toCode: String(toCode || '').trim().toUpperCase().slice(0, 24),
      variant,
      challengerSide: challengerSide === 'b' ? 'b' : 'w',
      clockMinutes: Number(clockMinutes || 0),
      note: String(note || '').trim().slice(0, 120),
      roomCode: String(roomCode || '').trim().toUpperCase().slice(0, 12),
      status: 'pending',
      incoming: false,
      createdAt: Date.now()
    };

    this.state.challenges.unshift(challenge);
    this.state.challenges = this.state.challenges.slice(0, 30);
    this._emit();

    if (this.channel) {
      this.channel.postMessage({ type: 'challenge', challenge: { ...challenge, incoming: true } });
    }
    return challenge;
  }

  receiveChallenge(challenge, notify = true) {
    if (!challenge || !challenge.id) return null;
    const exists = this.state.challenges.find((c) => c.id === challenge.id);
    if (exists) {
      exists.status = challenge.status || exists.status;
      if (challenge.roomCode) exists.roomCode = challenge.roomCode;
      if (notify) this._emit();
      return exists;
    }
    const entry = {
      ...challenge,
      incoming: challenge.fromCode !== this.state.profile.code,
      createdAt: challenge.createdAt || Date.now()
    };
    this.state.challenges.unshift(entry);
    this.state.challenges = this.state.challenges.slice(0, 30);
    this._emit();
    return entry;
  }

  respondChallenge(id, status) {
    const ch = this.state.challenges.find((c) => c.id === id);
    if (!ch) return null;
    ch.status = status === 'accepted' ? 'accepted' : 'declined';
    this._emit();
    return { ...ch };
  }

  async syncChallengesWithLanServer() {
    if (typeof fetch !== 'function') return [];
    try {
      const resp = await fetch(`/api/challenges?for=${encodeURIComponent(this.state.profile.code)}`);
      if (!resp.ok) return [];
      const data = await resp.json();
      if (Array.isArray(data.challenges)) {
        for (const ch of data.challenges) {
          this.receiveChallenge(ch, false);
        }
        this._emit();
        return data.challenges;
      }
    } catch {
      // Static GitHub Pages mode — silently ignore
    }
    return [];
  }

  async publishChallengeToLanServer(challenge) {
    if (typeof fetch !== 'function') return null;
    try {
      const resp = await fetch('/api/challenges', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(challenge)
      });
      if (!resp.ok) return null;
      const data = await resp.json();
      return data.challenge || null;
    } catch {
      return null;
    }
  }
}
