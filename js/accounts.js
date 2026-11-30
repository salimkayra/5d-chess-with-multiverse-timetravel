/* ============================================================================
 * 5D Chess — Dual-Mode Account Manager (SQLite Server on localhost:8000 +
 * Salted Local Browser Account Vault on Static GitHub Pages)
 * ============================================================================ */

import {
  STARTING_RATING,
  buildRankedLeaderboard,
  calculateEloDelta,
  getRankTier
} from './ranking.js';
import { generateFriendCode } from './social.js';

const VAULT_STORAGE_KEY = '5d_chess_accounts_vault_v1';
const SESSION_STORAGE_KEY = '5d_chess_auth_session_v1';
const USERNAME_RE = /^[A-Za-z0-9_-]{3,20}$/;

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
    if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
  } catch {
    // Fallback below
  }
  return createMemoryStorage();
}

function randomHex(bytes = 16) {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const arr = new Uint8Array(bytes);
    crypto.getRandomValues(arr);
    return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  let out = '';
  for (let i = 0; i < bytes * 2; i++) out += Math.floor(Math.random() * 16).toString(16);
  return out;
}

async function hashSaltedPassword(password, salt) {
  const input = `${salt}:${password}:5d-chess-v1`;
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
      const data = new TextEncoder().encode(input);
      const buf = await crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
    }
  } catch {
    // Fallback below
  }
  // Fallback multi-round 64-bit mixing hash for non-WebCrypto test environments
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let round = 0; round < 64; round++) {
    for (let i = 0; i < input.length; i++) {
      const ch = input.charCodeAt(i) ^ round;
      h1 = Math.imul(h1 ^ ch, 0x01000193) >>> 0;
      h2 = Math.imul(h2 ^ (ch + i), 0x85ebca6b) >>> 0;
    }
  }
  return h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0');
}

function stripSecrets(acc) {
  if (!acc) return null;
  const { salt: _s, pwHash: _h, ...pub } = acc;
  return {
    ...pub,
    matchHistory: Array.isArray(pub.matchHistory) ? pub.matchHistory.map((m) => ({ ...m })) : []
  };
}

export class AccountManager {
  constructor(storage = null) {
    this.storage = storage || getStorage();
    this.serverAvailable = false;
    this.token = null;
    this.currentAccount = null;
    this.guestState = {
      isGuest: true,
      username: 'guest',
      displayName: 'Guest',
      friendCode: generateFriendCode('GUEST'),
      avatarPiece: 'N',
      rating: STARTING_RATING,
      peakRating: STARTING_RATING,
      wins: 0,
      losses: 0,
      draws: 0,
      streak: 0,
      bestStreak: 0,
      matchHistory: []
    };
    this.listeners = new Set();

    this._vault = this._loadVault();
    this._restoreSessionLocal();
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  _emit() {
    for (const fn of this.listeners) fn(this.getActivePlayer());
  }

  _loadVault() {
    try {
      const raw = this.storage.getItem(VAULT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.accounts)) return parsed;
      }
    } catch {
      // ignore
    }
    return { accounts: [] };
  }

  _saveVault() {
    try {
      this.storage.setItem(VAULT_STORAGE_KEY, JSON.stringify(this._vault));
    } catch {
      // ignore
    }
  }

  _saveSessionMeta(meta) {
    try {
      if (meta) this.storage.setItem(SESSION_STORAGE_KEY, JSON.stringify(meta));
      else this.storage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // ignore
    }
  }

  _loadSessionMeta() {
    try {
      const raw = this.storage.getItem(SESSION_STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  _restoreSessionLocal() {
    const sess = this._loadSessionMeta();
    if (!sess) return;
    if (sess.mode === 'server' && sess.token) {
      this.token = sess.token;
    } else if (sess.mode === 'local' && sess.username) {
      const found = this._vault.accounts.find(
        (a) => a.username.toLowerCase() === String(sess.username).toLowerCase()
      );
      if (found) this.currentAccount = stripSecrets(found);
    }
  }

  async syncWithServer(available) {
    this.serverAvailable = Boolean(available);
    if (this.serverAvailable && this.token && typeof fetch === 'function') {
      try {
        const resp = await fetch('/api/auth/me', {
          headers: { Authorization: `Bearer ${this.token}` },
          cache: 'no-store'
        });
        if (resp.ok) {
          const data = await resp.json();
          if (data.account) {
            this.currentAccount = data.account;
            this._emit();
            return this.currentAccount;
          }
        } else {
          this.token = null;
          this._saveSessionMeta(null);
        }
      } catch {
        // Stay gracefully signed out if unreachable
      }
    }
    this._emit();
    return this.currentAccount;
  }

  isSignedIn() {
    return Boolean(this.currentAccount);
  }

  isAdmin() {
    return Boolean(this.currentAccount && this.currentAccount.role === 'admin');
  }

  getBackendMode() {
    return this.serverAvailable ? 'server' : 'local';
  }

  getActivePlayer() {
    if (this.currentAccount) {
      return {
        ...this.currentAccount,
        role: this.currentAccount.role || 'user',
        isGuest: false,
        tier: getRankTier(this.currentAccount.rating)
      };
    }
    return {
      ...this.guestState,
      role: 'guest',
      isGuest: true,
      tier: getRankTier(this.guestState.rating)
    };
  }

  async register({ username, password, displayName = '', avatarPiece = 'N', friendCode = '' }) {
    const cleanUser = String(username || '').trim();
    const cleanPass = String(password || '');
    const cleanDisplay = String(displayName || cleanUser).trim().slice(0, 24) || cleanUser;

    if (!USERNAME_RE.test(cleanUser)) {
      throw new Error('Username must be 3–20 characters (letters, numbers, _ or -).');
    }
    if (cleanPass.length < 4) {
      throw new Error('Password must be at least 4 characters long.');
    }

    if (this.serverAvailable && typeof fetch === 'function') {
      const resp = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: cleanUser,
          password: cleanPass,
          displayName: cleanDisplay,
          avatarPiece,
          friendCode
        })
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Registration failed.');
      this.token = data.token;
      this.currentAccount = data.account;
      this._saveSessionMeta({ mode: 'server', token: data.token, username: data.account.username });
      this._emit();
      return this.getActivePlayer();
    }

    // Local browser account vault (GitHub Pages static mode)
    const exists = this._vault.accounts.some(
      (a) => a.username.toLowerCase() === cleanUser.toLowerCase()
    );
    if (exists) {
      throw new Error(`Username '${cleanUser}' is already taken.`);
    }

    const salt = randomHex(16);
    const pwHash = await hashSaltedPassword(cleanPass, salt);
    const isFirstLocal = this._vault.accounts.length === 0;
    const record = {
      id: Date.now(),
      username: cleanUser,
      displayName: cleanDisplay,
      friendCode: String(friendCode || '').trim().toUpperCase() || generateFriendCode(isFirstLocal ? 'ADMIN' : 'CHRONO'),
      avatarPiece: avatarPiece || 'N',
      role: isFirstLocal ? 'admin' : 'user',
      salt,
      pwHash,
      rating: STARTING_RATING,
      peakRating: STARTING_RATING,
      wins: 0,
      losses: 0,
      draws: 0,
      streak: 0,
      bestStreak: 0,
      matchHistory: [],
      createdAt: Date.now()
    };

    this._vault.accounts.push(record);
    this._saveVault();
    this.currentAccount = stripSecrets(record);
    this._saveSessionMeta({ mode: 'local', username: record.username });
    this._emit();
    return this.getActivePlayer();
  }

  async login({ username, password }) {
    const cleanUser = String(username || '').trim();
    const cleanPass = String(password || '');
    if (!cleanUser || !cleanPass) {
      throw new Error('Username and password are required.');
    }

    if (this.serverAvailable && typeof fetch === 'function') {
      const resp = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: cleanUser, password: cleanPass })
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Invalid username or password.');
      this.token = data.token;
      this.currentAccount = data.account;
      this._saveSessionMeta({ mode: 'server', token: data.token, username: data.account.username });
      this._emit();
      return this.getActivePlayer();
    }

    const record = this._vault.accounts.find(
      (a) => a.username.toLowerCase() === cleanUser.toLowerCase()
    );
    if (!record) {
      throw new Error('Invalid username or password.');
    }
    const candidateHash = await hashSaltedPassword(cleanPass, record.salt);
    if (candidateHash !== record.pwHash) {
      throw new Error('Invalid username or password.');
    }

    this.currentAccount = stripSecrets(record);
    this._saveSessionMeta({ mode: 'local', username: record.username });
    this._emit();
    return this.getActivePlayer();
  }

  async logout() {
    if (this.serverAvailable && this.token && typeof fetch === 'function') {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${this.token}` },
          body: '{}'
        });
      } catch {
        // ignore network errors on logout
      }
    }
    this.token = null;
    this.currentAccount = null;
    this._saveSessionMeta(null);
    this._emit();
  }

  async deleteOwnAccount(password) {
    if (!this.currentAccount) {
      throw new Error('You must be signed in to delete an account.');
    }
    const cleanPass = String(password || '');
    if (!cleanPass) {
      throw new Error('Enter your password to confirm account deletion.');
    }

    const deletedUsername = this.currentAccount.username;

    if (this.serverAvailable && this.token && typeof fetch === 'function') {
      const resp = await fetch('/api/auth/delete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.token}`
        },
        body: JSON.stringify({ password: cleanPass })
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Could not delete account.');
      this.token = null;
      this.currentAccount = null;
      this._saveSessionMeta(null);
      this._emit();
      return { ok: true, deleted: data.deleted || deletedUsername };
    }

    // Local browser account vault (GitHub Pages static mode)
    const idx = this._vault.accounts.findIndex(
      (a) => a.username.toLowerCase() === deletedUsername.toLowerCase()
    );
    if (idx === -1) {
      throw new Error('Account record not found.');
    }
    const record = this._vault.accounts[idx];
    const candidateHash = await hashSaltedPassword(cleanPass, record.salt);
    if (candidateHash !== record.pwHash) {
      throw new Error('Incorrect password. Account was not deleted.');
    }

    this._vault.accounts.splice(idx, 1);
    this._saveVault();
    this.currentAccount = null;
    this._saveSessionMeta(null);
    this._emit();
    return { ok: true, deleted: deletedUsername };
  }

  resetLocalVault() {
    this._vault = { accounts: [] };
    this._saveVault();
    this.token = null;
    this.currentAccount = null;
    this._saveSessionMeta(null);
    this._emit();
  }

  async updateProfile({ displayName, avatarPiece, friendCode }) {
    if (!this.currentAccount) {
      if (displayName) this.guestState.displayName = String(displayName).trim().slice(0, 24) || 'Guest';
      if (avatarPiece) this.guestState.avatarPiece = avatarPiece;
      if (friendCode) this.guestState.friendCode = String(friendCode).trim().toUpperCase();
      this._emit();
      return this.getActivePlayer();
    }

    if (this.serverAvailable && this.token && typeof fetch === 'function') {
      const resp = await fetch('/api/auth/profile', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.token}`
        },
        body: JSON.stringify({ displayName, avatarPiece, friendCode })
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Could not update profile.');
      this.currentAccount = data.account;
      this._emit();
      return this.getActivePlayer();
    }

    const record = this._vault.accounts.find(
      (a) => a.username.toLowerCase() === this.currentAccount.username.toLowerCase()
    );
    if (record) {
      if (displayName && String(displayName).trim()) {
        record.displayName = String(displayName).trim().slice(0, 24);
      }
      if (avatarPiece) record.avatarPiece = avatarPiece;
      if (friendCode) record.friendCode = String(friendCode).trim().toUpperCase();
      this._saveVault();
      this.currentAccount = stripSecrets(record);
      this._emit();
    }
    return this.getActivePlayer();
  }

  async recordRatedMatch({ opponentName, opponentRating = STARTING_RATING, mode = 'ai', variant = 'standard', outcome }) {
    if (!['win', 'loss', 'draw'].includes(outcome)) {
      throw new Error('Invalid match outcome.');
    }

    if (this.currentAccount && this.serverAvailable && this.token && typeof fetch === 'function') {
      const resp = await fetch('/api/matches/report', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.token}`
        },
        body: JSON.stringify({ opponentName, opponentRating, mode, variant, outcome })
      });
      const data = await resp.json();
      if (resp.ok && data.account) {
        const oldTier = getRankTier(data.ratingChange.oldRating);
        const newTier = getRankTier(data.ratingChange.newRating);
        const tierChange =
          newTier.min > oldTier.min ? 'promoted' : newTier.min < oldTier.min ? 'demoted' : 'same';
        this.currentAccount = data.account;
        this._emit();
        return {
          account: this.getActivePlayer(),
          ratingChange: { ...data.ratingChange, oldTier, newTier, tierChange }
        };
      }
    }

    // Apply locally to signed-in local vault account OR active guest session
    const target = this.currentAccount
      ? this._vault.accounts.find((a) => a.username.toLowerCase() === this.currentAccount.username.toLowerCase())
      : this.guestState;

    const gamesPlayed = (target.wins || 0) + (target.losses || 0) + (target.draws || 0);
    const elo = calculateEloDelta(target.rating, opponentRating, outcome, gamesPlayed);

    target.rating = elo.newRating;
    target.peakRating = Math.max(target.peakRating || STARTING_RATING, elo.newRating);
    if (outcome === 'win') {
      target.wins += 1;
      target.streak = (target.streak || 0) + 1;
      target.bestStreak = Math.max(target.bestStreak || 0, target.streak);
    } else if (outcome === 'loss') {
      target.losses += 1;
      target.streak = 0;
    } else {
      target.draws += 1;
      target.streak = 0;
    }

    target.matchHistory = [
      {
        opponentName: String(opponentName || 'Opponent').slice(0, 28),
        opponentRating: Math.round(Number(opponentRating) || STARTING_RATING),
        mode,
        variant,
        outcome,
        ratingBefore: elo.oldRating,
        ratingAfter: elo.newRating,
        ratingDelta: elo.delta,
        ts: Date.now()
      },
      ...(target.matchHistory || [])
    ].slice(0, 30);

    if (this.currentAccount) {
      this._saveVault();
      this.currentAccount = stripSecrets(target);
    }
    this._emit();
    return {
      account: this.getActivePlayer(),
      ratingChange: elo
    };
  }

  async fetchLeaderboard(includeAI = true) {
    if (this.serverAvailable && typeof fetch === 'function') {
      try {
        const resp = await fetch('/api/leaderboard', { cache: 'no-store' });
        if (resp.ok) {
          const data = await resp.json();
          if (Array.isArray(data.accounts)) {
            return buildRankedLeaderboard(data.accounts, includeAI);
          }
        }
      } catch {
        // Fallback to local vault below
      }
    }

    const localAccounts = this._vault.accounts.map((a) => stripSecrets(a));
    if (!this.currentAccount && (this.guestState.wins + this.guestState.losses + this.guestState.draws > 0)) {
      localAccounts.push({ ...this.guestState });
    }
    return buildRankedLeaderboard(localAccounts, includeAI);
  }

  /* ---------------------- Admin Management Operations ---------------------- */

  async adminListAccounts() {
    if (!this.isAdmin()) throw new Error('Admin privileges required.');
    if (this.serverAvailable && this.token && typeof fetch === 'function') {
      const resp = await fetch('/api/admin/accounts', {
        headers: { Authorization: `Bearer ${this.token}` },
        cache: 'no-store'
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Could not load accounts.');
      return data.accounts || [];
    }
    return this._vault.accounts.map((a) => stripSecrets(a));
  }

  async adminUpdateAccount({ username, rating, role, resetStats = false }) {
    if (!this.isAdmin()) throw new Error('Admin privileges required.');
    if (this.serverAvailable && this.token && typeof fetch === 'function') {
      const resp = await fetch('/api/admin/accounts/update', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.token}`
        },
        body: JSON.stringify({ username, rating, role, resetStats })
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Could not update account.');
      if (data.account && this.currentAccount && data.account.username.toLowerCase() === this.currentAccount.username.toLowerCase()) {
        this.currentAccount = { ...this.currentAccount, ...data.account };
        this._emit();
      }
      return data.account;
    }

    const record = this._vault.accounts.find(
      (a) => a.username.toLowerCase() === String(username || '').toLowerCase()
    );
    if (!record) throw new Error(`Account '${username}' not found.`);
    if (record.username.toLowerCase() === this.currentAccount.username.toLowerCase() && role && role !== 'admin') {
      throw new Error('You cannot demote your own active admin account.');
    }
    if (rating !== undefined) {
      const clamped = Math.max(400, Math.min(4000, Math.round(Number(rating) || STARTING_RATING)));
      record.rating = clamped;
      record.peakRating = resetStats ? clamped : Math.max(record.peakRating || clamped, clamped);
    }
    if (role === 'admin' || role === 'user') record.role = role;
    if (resetStats) {
      record.wins = 0;
      record.losses = 0;
      record.draws = 0;
      record.streak = 0;
      record.bestStreak = 0;
      record.matchHistory = [];
    }
    this._saveVault();
    if (record.username.toLowerCase() === this.currentAccount.username.toLowerCase()) {
      this.currentAccount = stripSecrets(record);
      this._emit();
    }
    return stripSecrets(record);
  }

  async adminDeleteAccount(username) {
    if (!this.isAdmin()) throw new Error('Admin privileges required.');
    if (this.serverAvailable && this.token && typeof fetch === 'function') {
      const resp = await fetch('/api/admin/accounts/delete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.token}`
        },
        body: JSON.stringify({ username })
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Could not delete account.');
      return data;
    }
    const clean = String(username || '').toLowerCase();
    if (clean === this.currentAccount.username.toLowerCase()) {
      throw new Error('You cannot delete your own active admin account.');
    }
    this._vault.accounts = this._vault.accounts.filter((a) => a.username.toLowerCase() !== clean);
    this._saveVault();
    return { ok: true, deleted: username };
  }

  async adminClearLanRooms() {
    if (!this.isAdmin()) throw new Error('Admin privileges required.');
    if (!this.serverAvailable || !this.token || typeof fetch !== 'function') {
      return { ok: true, cleared: 0 };
    }
    const resp = await fetch('/api/admin/rooms/clear', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.token}`
      },
      body: '{}'
    });
    const data = await resp.json();
    if (!resp.ok) throw new Error(data.error || 'Could not clear rooms.');
    return data;
  }
}
