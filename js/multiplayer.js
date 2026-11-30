/* ============================================================================
 * 8-Bit 5D Chess — Unified Multiplayer Transport Engine
 * Supports:
 *   1. Localhost / LAN Live Server Rooms (via Python serve.py /api/rooms)
 *   2. Instant Same-Browser Multi-Tab Sync (BroadcastChannel)
 *   3. Serverless Direct WebRTC P2P (RTCDataChannel Offer/Answer for GitHub Pages)
 *   4. Async Turn-Share Token / URL (#turn=... for GitHub Pages or chat apps)
 * ============================================================================ */

import { decodePayloadBase64Url, encodePayloadBase64Url } from './social.js';

export function encodeTurnToken(serializedState, meta = {}) {
  return encodePayloadBase64Url({
    kind: '5d-turn',
    v: 1,
    meta: {
      whiteName: meta.whiteName || 'White',
      blackName: meta.blackName || 'Black',
      variant: meta.variant || serializedState.variant || 'standard',
      summary: meta.summary || ''
    },
    state: serializedState
  });
}

export function decodeTurnToken(token) {
  const clean = String(token || '').trim();
  const raw = clean.includes('turn=') ? clean.split('turn=').pop().split('&')[0] : clean;
  const parsed = decodePayloadBase64Url(raw);
  if (!parsed || parsed.kind !== '5d-turn' || !parsed.state) {
    throw new Error('Invalid 5D Chess turn code.');
  }
  return parsed;
}

export function buildTurnShareUrl(serializedState, meta = {}, baseUrl = '') {
  const token = encodeTurnToken(serializedState, meta);
  const origin =
    baseUrl ||
    (typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : 'http://localhost:8000/');
  return `${origin}#turn=${token}`;
}

export function parseTurnFromHash(hash) {
  if (!hash || typeof hash !== 'string' || !hash.includes('turn=')) return null;
  try {
    return decodeTurnToken(hash);
  } catch {
    return null;
  }
}

export class MultiplayerClient {
  constructor(callbacks = {}) {
    this.onRemoteState = callbacks.onRemoteState || (() => {});
    this.onStatusChange = callbacks.onStatusChange || (() => {});
    this.onChat = callbacks.onChat || (() => {});

    this.lanAvailable = false;
    this.transport = 'none'; // 'none' | 'lan' | 'local-tab' | 'webrtc'
    this.roomCode = null;
    this.localSide = null; // 'w' | 'b' | 'spectator'
    this.roomVersion = 0;
    this.players = { w: null, b: null };
    this.chatLog = [];

    this._pollTimer = null;
    this._bc = null;
    this._pc = null;
    this._dc = null;
  }

  getStatus() {
    return {
      lanAvailable: this.lanAvailable,
      transport: this.transport,
      roomCode: this.roomCode,
      localSide: this.localSide,
      roomVersion: this.roomVersion,
      players: { ...this.players },
      chatLog: [...this.chatLog]
    };
  }

  _notifyStatus(message = '') {
    this.onStatusChange({ ...this.getStatus(), message });
  }

  disconnect() {
    if (this._pollTimer) {
      clearInterval(this._pollTimer);
      this._pollTimer = null;
    }
    if (this._bc) {
      this._bc.close();
      this._bc = null;
    }
    if (this._dc) {
      try {
        this._dc.close();
      } catch {
        // ignore
      }
      this._dc = null;
    }
    if (this._pc) {
      try {
        this._pc.close();
      } catch {
        // ignore
      }
      this._pc = null;
    }
    this.transport = 'none';
    this.roomCode = null;
    this.localSide = null;
    this.roomVersion = 0;
    this.players = { w: null, b: null };
    this.chatLog = [];
    this._notifyStatus('Disconnected from multiplayer room.');
  }

  /* ---------------------- 1. Localhost / LAN REST Rooms ---------------------- */

  async detectLanServer() {
    if (typeof fetch !== 'function') {
      this.lanAvailable = false;
      return false;
    }
    try {
      const resp = await fetch('/api/health', { cache: 'no-store' });
      if (!resp.ok) {
        this.lanAvailable = false;
        return false;
      }
      const data = await resp.json();
      this.lanAvailable = Boolean(data && data.ok);
    } catch {
      this.lanAvailable = false;
    }
    this._notifyStatus();
    return this.lanAvailable;
  }

  async listLanRooms() {
    if (!this.lanAvailable) return [];
    try {
      const resp = await fetch('/api/rooms', { cache: 'no-store' });
      if (!resp.ok) return [];
      const data = await resp.json();
      return Array.isArray(data.rooms) ? data.rooms : [];
    } catch {
      return [];
    }
  }

  async hostLanRoom({ variant, hostSide = 'w', initialState, profile, preferredCode = '' }) {
    this.disconnect();
    const resp = await fetch('/api/rooms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: preferredCode,
        variant,
        hostSide,
        hostName: profile?.name || 'Host',
        hostCode: profile?.code || '',
        hostRating: profile?.rating || 1200,
        initialState
      })
    });
    const data = await resp.json();
    if (!resp.ok) throw new Error(data.error || 'Could not create LAN room.');

    this.transport = 'lan';
    this.roomCode = data.room.code;
    this.localSide = data.assignedSide;
    this.roomVersion = data.room.version;
    this.players = data.room.players;
    this.chatLog = data.room.chat || [];
    this._startLanPolling();
    this._notifyStatus(`Hosted LAN room ${this.roomCode} as ${this.localSide === 'w' ? 'White' : 'Black'}.`);
    this.onChat(this.chatLog);
    return data;
  }

  async joinLanRoom({ code, profile }) {
    this.disconnect();
    const clean = String(code || '').trim().toUpperCase();
    if (!clean) throw new Error('Enter a valid Room Code.');
    const resp = await fetch(`/api/rooms/${encodeURIComponent(clean)}/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        guestName: profile?.name || 'Guest',
        guestCode: profile?.code || '',
        guestRating: profile?.rating || 1200
      })
    });
    const data = await resp.json();
    if (!resp.ok) throw new Error(data.error || 'Could not join LAN room.');

    this.transport = 'lan';
    this.roomCode = data.room.code;
    this.localSide = data.assignedSide;
    this.roomVersion = data.room.version;
    this.players = data.room.players;
    this.chatLog = data.room.chat || [];
    this._startLanPolling();
    this._notifyStatus(`Joined LAN room ${this.roomCode} as ${this.localSide.toUpperCase()}.`);
    this.onChat(this.chatLog);
    if (data.room.state) {
      this.onRemoteState(data.room.state, data.room);
    }
    return data;
  }

  _startLanPolling() {
    if (this._pollTimer) clearInterval(this._pollTimer);
    this._pollTimer = setInterval(async () => {
      if (this.transport !== 'lan' || !this.roomCode) return;
      try {
        const resp = await fetch(`/api/rooms/${encodeURIComponent(this.roomCode)}`, { cache: 'no-store' });
        if (!resp.ok) return;
        const data = await resp.json();
        const room = data.room;
        if (!room) return;

        const playersChanged = JSON.stringify(room.players) !== JSON.stringify(this.players);
        const chatChanged = (room.chat || []).length !== this.chatLog.length;
        this.players = room.players;

        if (chatChanged) {
          this.chatLog = room.chat || [];
          this.onChat(this.chatLog);
        }

        if (room.version > this.roomVersion && room.state) {
          this.roomVersion = room.version;
          this.onRemoteState(room.state, room);
          this._notifyStatus('Synced opponent turn!');
        } else if (playersChanged) {
          this._notifyStatus('Opponent joined room!');
        }
      } catch {
        // Temporary network hiccup — keep polling
      }
    }, 900);
  }

  /* ---------------------- 2. Same-Browser Tab Sync Room ---------------------- */

  openLocalTabRoom({ code, side = 'w', profile, initialState = null }) {
    if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') {
      throw new Error('BroadcastChannel is not supported in this browser.');
    }
    this.disconnect();
    const clean = String(code || 'LOCAL5D').trim().toUpperCase();
    this.transport = 'local-tab';
    this.roomCode = clean;
    this.localSide = side === 'b' ? 'b' : 'w';
    this.roomVersion = 1;
    this.players = { w: null, b: null };
    this.players[this.localSide] = { name: profile?.name || 'Player', code: profile?.code || '' };
    this.chatLog = [{ sender: 'SYSTEM', text: `Tab-Sync Room ${clean} ready (${this.localSide === 'w' ? 'White' : 'Black'}).` }];

    this._bc = new BroadcastChannel(`5d-chess-room-${clean}`);
    this._bc.onmessage = (ev) => {
      const msg = ev.data;
      if (!msg) return;
      if (msg.type === 'hello') {
        this.players[msg.side] = msg.player;
        this._bc.postMessage({
          type: 'welcome',
          side: this.localSide,
          player: this.players[this.localSide],
          state: initialState
        });
        this._notifyStatus(`${msg.player.name} connected in another tab!`);
      } else if (msg.type === 'welcome') {
        this.players[msg.side] = msg.player;
        if (msg.state) this.onRemoteState(msg.state, this.getStatus());
        this._notifyStatus(`Connected to ${msg.player.name}!`);
      } else if (msg.type === 'turn' && msg.state) {
        this.roomVersion += 1;
        this.onRemoteState(msg.state, this.getStatus());
      } else if (msg.type === 'chat') {
        this.chatLog.push(msg.entry);
        this.chatLog = this.chatLog.slice(-40);
        this.onChat(this.chatLog);
      }
    };

    this._bc.postMessage({
      type: 'hello',
      side: this.localSide,
      player: this.players[this.localSide]
    });
    this.onChat(this.chatLog);
    this._notifyStatus(`Tab-Sync Room ${clean} open.`);
  }

  /* ---------------------- 3. Serverless Direct WebRTC P2P -------------------- */

  _waitForIceGathering(pc, timeoutMs = 2500) {
    if (pc.iceGatheringState === 'complete') return Promise.resolve();
    return new Promise((resolve) => {
      const timer = setTimeout(resolve, timeoutMs);
      pc.onicegatheringstatechange = () => {
        if (pc.iceGatheringState === 'complete') {
          clearTimeout(timer);
          resolve();
        }
      };
    });
  }

  _wireDataChannel(dc, profile) {
    this._dc = dc;
    dc.onopen = () => {
      this._notifyStatus('WebRTC P2P connected! Live 5D match active.');
      dc.send(
        JSON.stringify({
          type: 'hello',
          side: this.localSide,
          player: { name: profile?.name || 'Peer', code: profile?.code || '' }
        })
      );
    };
    dc.onclose = () => {
      this._notifyStatus('WebRTC peer disconnected.');
    };
    dc.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.type === 'hello') {
          this.players[msg.side] = msg.player;
          this._notifyStatus(`P2P peer ${msg.player.name} connected!`);
        } else if (msg.type === 'turn' && msg.state) {
          this.roomVersion += 1;
          this.onRemoteState(msg.state, this.getStatus());
        } else if (msg.type === 'chat' && msg.entry) {
          this.chatLog.push(msg.entry);
          this.chatLog = this.chatLog.slice(-40);
          this.onChat(this.chatLog);
        }
      } catch {
        // Ignore malformed messages
      }
    };
  }

  async createWebRTCOffer({ variant = 'standard', hostSide = 'w', initialState, profile }) {
    if (typeof RTCPeerConnection === 'undefined') {
      throw new Error('WebRTC is not available in this browser.');
    }
    this.disconnect();
    this.transport = 'webrtc';
    this.roomCode = 'P2P-DIRECT';
    this.localSide = hostSide === 'b' ? 'b' : 'w';
    this.players = { w: null, b: null };
    this.players[this.localSide] = { name: profile?.name || 'Host', code: profile?.code || '' };

    const pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
    this._pc = pc;
    const dc = pc.createDataChannel('5d-chess');
    this._wireDataChannel(dc, profile);

    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    await this._waitForIceGathering(pc);

    this._notifyStatus('P2P Offer ready — copy and send to your friend!');
    return encodePayloadBase64Url({
      kind: '5d-rtc-offer',
      variant,
      hostSide: this.localSide,
      hostName: profile?.name || 'Host',
      sdp: pc.localDescription,
      initialState
    });
  }

  async acceptWebRTCOffer(offerCode, profile) {
    if (typeof RTCPeerConnection === 'undefined') {
      throw new Error('WebRTC is not available in this browser.');
    }
    const parsed = decodePayloadBase64Url(String(offerCode || '').trim());
    if (!parsed || parsed.kind !== '5d-rtc-offer' || !parsed.sdp) {
      throw new Error('Invalid WebRTC Offer Code.');
    }

    this.disconnect();
    this.transport = 'webrtc';
    this.roomCode = 'P2P-DIRECT';
    this.localSide = parsed.hostSide === 'w' ? 'b' : 'w';
    this.players = { w: null, b: null };
    this.players[parsed.hostSide] = { name: parsed.hostName || 'Host', code: '' };
    this.players[this.localSide] = { name: profile?.name || 'Guest', code: profile?.code || '' };

    const pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
    this._pc = pc;
    pc.ondatachannel = (ev) => this._wireDataChannel(ev.channel, profile);

    await pc.setRemoteDescription(parsed.sdp);
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    await this._waitForIceGathering(pc);

    if (parsed.initialState) {
      this.onRemoteState(parsed.initialState, this.getStatus());
    }

    this._notifyStatus('P2P Answer ready — send back to host to connect!');
    return {
      answerCode: encodePayloadBase64Url({
        kind: '5d-rtc-answer',
        guestName: profile?.name || 'Guest',
        sdp: pc.localDescription
      }),
      variant: parsed.variant || 'standard',
      initialState: parsed.initialState
    };
  }

  async applyWebRTCAnswer(answerCode) {
    if (!this._pc) throw new Error('Create a P2P Offer first.');
    const parsed = decodePayloadBase64Url(String(answerCode || '').trim());
    if (!parsed || parsed.kind !== '5d-rtc-answer' || !parsed.sdp) {
      throw new Error('Invalid WebRTC Answer Code.');
    }
    await this._pc.setRemoteDescription(parsed.sdp);
    const oppSide = this.localSide === 'w' ? 'b' : 'w';
    this.players[oppSide] = { name: parsed.guestName || 'Guest', code: '' };
    this._notifyStatus('P2P handshake complete — connecting...');
  }

  /* ---------------------- Shared Turn, Chat & Rematch API -------------------- */

  async pushTurn(serializedState, summary = '', senderName = 'Player') {
    if (this.transport === 'lan' && this.roomCode) {
      const resp = await fetch(`/api/rooms/${encodeURIComponent(this.roomCode)}/move`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          expectedVersion: this.roomVersion,
          senderName,
          summary,
          state: serializedState
        })
      });
      const data = await resp.json();
      if (data.room) {
        this.roomVersion = data.room.version;
        this.chatLog = data.room.chat || this.chatLog;
        this.onChat(this.chatLog);
      }
      if (!resp.ok) throw new Error(data.error || 'Could not sync turn.');
      return data.room;
    }

    if (this.transport === 'local-tab' && this._bc) {
      this.roomVersion += 1;
      this._bc.postMessage({ type: 'turn', state: serializedState, summary });
      return this.getStatus();
    }

    if (this.transport === 'webrtc' && this._dc && this._dc.readyState === 'open') {
      this.roomVersion += 1;
      this._dc.send(JSON.stringify({ type: 'turn', state: serializedState, summary }));
      return this.getStatus();
    }

    return null;
  }

  async sendChat(sender, text) {
    const clean = String(text || '').trim();
    if (!clean) return;
    const entry = { sender, text: clean, ts: Date.now() };

    if (this.transport === 'lan' && this.roomCode) {
      const resp = await fetch(`/api/rooms/${encodeURIComponent(this.roomCode)}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sender, text: clean })
      });
      if (resp.ok) {
        const data = await resp.json();
        this.chatLog = data.room.chat || [];
        this.onChat(this.chatLog);
      }
      return;
    }

    this.chatLog.push(entry);
    this.chatLog = this.chatLog.slice(-40);
    this.onChat(this.chatLog);

    if (this.transport === 'local-tab' && this._bc) {
      this._bc.postMessage({ type: 'chat', entry });
    } else if (this.transport === 'webrtc' && this._dc && this._dc.readyState === 'open') {
      this._dc.send(JSON.stringify({ type: 'chat', entry }));
    }
  }

  async requestRematch(freshSerializedState) {
    if (this.transport === 'lan' && this.roomCode) {
      const resp = await fetch(`/api/rooms/${encodeURIComponent(this.roomCode)}/rematch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ initialState: freshSerializedState })
      });
      const data = await resp.json();
      if (resp.ok && data.room) {
        this.roomVersion = data.room.version;
        this.players = data.room.players;
        if (this.localSide === 'w') this.localSide = 'b';
        else if (this.localSide === 'b') this.localSide = 'w';
        this.chatLog = data.room.chat || [];
        this.onChat(this.chatLog);
        this.onRemoteState(data.room.state, data.room);
        this._notifyStatus('Rematch started! Sides swapped.');
      }
      return;
    }
    await this.pushTurn(freshSerializedState, 'Rematch reset', 'SYSTEM');
  }
}
