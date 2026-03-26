import React, { useState, useEffect, useRef, useCallback } from 'react';
import Peer from 'peerjs';
import { useAuth } from '../contexts/AuthContext';
import {
  Phone, PhoneOff, Video, VideoOff, Mic, MicOff,
  Maximize2, Minimize2, X,
} from 'lucide-react';
import './VideoCall.css';

const POLL_MS = 2000;
const RING_TIMEOUT_MS = 45000;

function makePeer() {
  return new Peer(undefined, {
    host: 'localhost',
    port: 9000,
    path: '/',
    secure: false,
    debug: 2,
    config: {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
      ],
    },
  });
}

function waitForPeerOpen(peer) {
  return new Promise((resolve, reject) => {
    if (peer.open) { resolve(peer.id); return; }
    peer.on('open', (id) => resolve(id));
    peer.on('error', (err) => reject(err));
    setTimeout(() => reject(new Error('Peer server timeout')), 10000);
  });
}

export default function VideoCall({
  conversationId,
  callType: initialCallType = 'audio',
  incomingCall = null,
  otherUserName = 'User',
  onClose,
}) {
  const { authFetch, API_BASE } = useAuth();

  const [status, setStatus] = useState(incomingCall ? 'incoming' : 'initializing');
  const [callRecord, setCallRecord] = useState(incomingCall || null);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(initialCallType === 'audio');
  const [callDuration, setCallDuration] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const peerRef = useRef(null);
  const localStreamRef = useRef(null);
  const remoteStreamRef = useRef(null);
  const peerCallRef = useRef(null);
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const remoteAudioRef = useRef(null);
  const pollRef = useRef(null);
  const timerRef = useRef(null);
  const containerRef = useRef(null);
  const callRecordRef = useRef(incomingCall || null);
  const alive = useRef(true);
  const streamsAttached = useRef({ local: null, remote: null, remoteAudio: null });

  const callType = callRecord?.call_type || initialCallType;

  useEffect(() => { callRecordRef.current = callRecord; }, [callRecord]);

  const fmt = (s) => {
    const m = Math.floor(s / 60), sec = s % 60;
    return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  };

  const stopAll = useCallback(() => {
    if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    if (peerCallRef.current) { try { peerCallRef.current.close(); } catch {} peerCallRef.current = null; }
    if (localStreamRef.current) { localStreamRef.current.getTracks().forEach(t => t.stop()); localStreamRef.current = null; }
    if (peerRef.current) { try { peerRef.current.destroy(); } catch {} peerRef.current = null; }
    streamsAttached.current = { local: null, remote: null, remoteAudio: null };
  }, []);

  const doClose = useCallback(() => { onClose?.(); }, [onClose]);

  const startTimer = useCallback(() => {
    if (timerRef.current) return;
    timerRef.current = setInterval(() => setCallDuration(p => p + 1), 1000);
  }, []);

  // ─── End / Cancel ─────────────────────────────
  const endCall = useCallback(async () => {
    alive.current = false;
    const rec = callRecordRef.current;
    if (rec?.id) try { await authFetch(`${API_BASE}/calls/${rec.id}/end/`, { method: 'POST' }); } catch {}
    stopAll();
    setStatus('ended');
    setTimeout(doClose, 1200);
  }, [authFetch, API_BASE, stopAll, doClose]);

  const cancelCall = useCallback(() => {
    alive.current = false;
    const rec = callRecordRef.current;
    if (rec?.id) authFetch(`${API_BASE}/calls/${rec.id}/end/`, { method: 'POST' }).catch(() => {});
    stopAll();
    doClose();
  }, [authFetch, API_BASE, stopAll, doClose]);

  const attachStream = useCallback((el, stream, key) => {
    if (!el || !stream) return;
    if (streamsAttached.current[key] === stream) return;
    el.srcObject = stream;
    streamsAttached.current[key] = stream;
  }, []);

  // ─── Connect remote stream ────────────────────
  const onRemoteStream = useCallback((stream) => {
    if (!alive.current) return;
    remoteStreamRef.current = stream;
    attachStream(remoteVideoRef.current, stream, 'remote');
    attachStream(remoteAudioRef.current, stream, 'remoteAudio');
    setStatus('active');
    startTimer();
  }, [startTimer, attachStream]);

  // ═══════════════════════════════════════════════
  //  CALLER FLOW
  // ═══════════════════════════════════════════════
  useEffect(() => {
    if (incomingCall) return;
    alive.current = true;

    let peer = null;
    let stream = null;
    let poll = null;

    (async () => {
      // Step 1: Create backend call record immediately (no PeerJS needed)
      setStatus('initializing');
      let peerId = '';
      try {
        peer = makePeer();
        peerRef.current = peer;
        peerId = await waitForPeerOpen(peer);
        console.log('[Call] Peer ready:', peerId);
      } catch (err) {
        console.error('[Call] Peer server failed:', err);
        if (alive.current) { setStatus('error'); setErrorMsg('Cannot reach call server. Make sure PeerJS server is running on port 9000.'); }
        return;
      }
      if (!alive.current) return;

      // Step 2: Register call in backend
      let record;
      try {
        const res = await authFetch(`${API_BASE}/calls/initiate/`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ conversation_id: conversationId, call_type: initialCallType, peer_id: peerId }),
        });
        if (!res.ok) {
          const d = await res.json().catch(() => ({}));
          if (alive.current) { setStatus('error'); setErrorMsg(d.error || 'Failed to start call'); }
          return;
        }
        record = await res.json();
      } catch {
        if (alive.current) { setStatus('error'); setErrorMsg('Network error'); }
        return;
      }
      if (!alive.current) return;

      setCallRecord(record);
      callRecordRef.current = record;
      setStatus('ringing');
      console.log('[Call] Ringing, call id:', record.id);

      // Step 3: Get media while waiting for answer
      try {
        const constraints = { audio: true };
        if (initialCallType === 'video') constraints.video = { width: { ideal: 1280 }, height: { ideal: 720 } };
        stream = await navigator.mediaDevices.getUserMedia(constraints);
        localStreamRef.current = stream;
        attachStream(localVideoRef.current, stream, 'local');
      } catch (err) {
        console.error('[Call] Media error:', err);
        if (alive.current) { setStatus('error'); setErrorMsg('Camera/mic access denied'); }
        try { await authFetch(`${API_BASE}/calls/${record.id}/end/`, { method: 'POST' }); } catch {}
        return;
      }
      if (!alive.current) { stream.getTracks().forEach(t => t.stop()); return; }

      // Step 4: Poll for callee answer
      const ringStart = Date.now();
      poll = setInterval(async () => {
        if (!alive.current) { clearInterval(poll); return; }
        if (Date.now() - ringStart > RING_TIMEOUT_MS) {
          clearInterval(poll);
          try { await authFetch(`${API_BASE}/calls/${record.id}/end/`, { method: 'POST' }); } catch {}
          if (alive.current) { setStatus('ended'); setErrorMsg('No answer'); }
          setTimeout(doClose, 2000);
          return;
        }
        try {
          const r = await authFetch(`${API_BASE}/calls/${record.id}/`);
          if (!r.ok || !alive.current) return;
          const data = await r.json();
          const prev = callRecordRef.current;
          callRecordRef.current = data;
          if (data.status !== prev?.status) setCallRecord(data);

          if (data.status === 'active' && data.callee_peer_id) {
            clearInterval(poll); poll = null;
            console.log('[Call] Answered! Calling peer:', data.callee_peer_id);
            const mediaConn = peer.call(data.callee_peer_id, stream);
            if (!mediaConn) { if (alive.current) { setStatus('error'); setErrorMsg('Peer connection failed'); } return; }
            peerCallRef.current = mediaConn;
            mediaConn.on('stream', onRemoteStream);
            mediaConn.on('close', () => { if (alive.current) endCall(); });
            mediaConn.on('error', (e) => console.error('[Call] media err:', e));
          } else if (data.status === 'declined' || data.status === 'missed') {
            clearInterval(poll); poll = null;
            if (alive.current) { setStatus('ended'); setErrorMsg(data.status === 'declined' ? 'Call declined' : 'Missed'); }
            setTimeout(doClose, 2000);
          }
        } catch {}
      }, POLL_MS);
      pollRef.current = poll;
    })();

    return () => {
      alive.current = false;
      if (poll) clearInterval(poll);
      if (stream) stream.getTracks().forEach(t => t.stop());
      if (peer) try { peer.destroy(); } catch {}
      pollRef.current = null; peerRef.current = null; localStreamRef.current = null;
    };
  }, []);

  // ═══════════════════════════════════════════════
  //  CALLEE: answer
  // ═══════════════════════════════════════════════
  const answerCall = useCallback(async () => {
    if (!incomingCall) return;
    alive.current = true;
    setStatus('connecting');

    let peer, stream;
    try {
      peer = makePeer();
      peerRef.current = peer;
      const peerId = await waitForPeerOpen(peer);
      console.log('[Call] Answerer peer:', peerId);

      const res = await authFetch(`${API_BASE}/calls/${incomingCall.id}/answer/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ peer_id: peerId }),
      });
      if (!res.ok) { setStatus('error'); setErrorMsg('Failed to answer'); return; }
      const data = await res.json();
      setCallRecord(data); callRecordRef.current = data;
    } catch (err) {
      console.error('[Call] Answer error:', err);
      setStatus('error'); setErrorMsg('Connection error');
      return;
    }

    try {
      const constraints = { audio: true };
      if (incomingCall.call_type === 'video') constraints.video = { width: { ideal: 1280 }, height: { ideal: 720 } };
      stream = await navigator.mediaDevices.getUserMedia(constraints);
      localStreamRef.current = stream;
    } catch {
      setStatus('error'); setErrorMsg('Camera/mic denied');
      return;
    }

    peer.on('call', (call) => {
      if (!alive.current) return;
      console.log('[Call] Incoming peer call, answering...');
      call.answer(stream);
      peerCallRef.current = call;
      call.on('stream', onRemoteStream);
      call.on('close', () => { if (alive.current) endCall(); });
    });
  }, [incomingCall, authFetch, API_BASE, onRemoteStream, endCall]);

  const declineCall = useCallback(async () => {
    alive.current = false;
    if (incomingCall?.id) try { await authFetch(`${API_BASE}/calls/${incomingCall.id}/decline/`, { method: 'POST' }); } catch {}
    doClose();
  }, [incomingCall, authFetch, API_BASE, doClose]);

  // Cleanup for incoming calls
  useEffect(() => {
    if (!incomingCall) return;
    return () => { alive.current = false; stopAll(); };
  }, []);

  // ─── Controls ─────────────────────────────────
  const toggleMute = () => {
    const s = localStreamRef.current;
    if (s) { s.getAudioTracks().forEach(t => { t.enabled = !t.enabled; }); setIsMuted(p => !p); }
  };
  const toggleVideo = () => {
    const s = localStreamRef.current;
    if (s) { s.getVideoTracks().forEach(t => { t.enabled = !t.enabled; }); setIsVideoOff(p => !p); }
  };
  const toggleFullscreen = () => {
    if (!isFullscreen) containerRef.current?.requestFullscreen?.();
    else document.exitFullscreen?.();
  };
  useEffect(() => {
    const h = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', h);
    return () => document.removeEventListener('fullscreenchange', h);
  }, []);

  const otherName = callRecord
    ? (callRecord.is_caller ? callRecord.callee_name : callRecord.caller_name)
    : otherUserName;

  const statusText = {
    incoming: `Incoming ${callType} call...`,
    initializing: 'Connecting to call server...',
    connecting: 'Connecting...',
    ringing: 'Ringing...',
    active: callType === 'audio' ? fmt(callDuration) : '',
    ended: errorMsg || 'Call ended',
    error: errorMsg || 'Connection failed',
  }[status] || '';

  return (
    <div className={`vc-overlay ${isFullscreen ? 'vc-overlay--fs' : ''}`} ref={containerRef}>
      <div className={`vc-container ${callType === 'video' ? 'vc-container--video' : 'vc-container--audio'}`}>
        <div className="vc-remote">
          <video
            ref={(el) => {
              remoteVideoRef.current = el;
              if (el && remoteStreamRef.current) attachStream(el, remoteStreamRef.current, 'remote');
            }}
            autoPlay playsInline
            className="vc-remote__video"
            style={{ display: callType === 'video' && status === 'active' ? 'block' : 'none' }}
          />
          {!(callType === 'video' && status === 'active') && (
            <div className="vc-remote__avatar-area">
              <div className="vc-remote__avatar">{otherName?.[0]?.toUpperCase() || '?'}</div>
              <h3 className="vc-remote__name">{otherName}</h3>
              <p className="vc-remote__status">{statusText}</p>
              {(status === 'ringing' || status === 'connecting' || status === 'initializing') && <div className="vc-pulse-ring" />}
            </div>
          )}
          {status === 'active' && callType === 'video' && <div className="vc-duration-badge">{fmt(callDuration)}</div>}
        </div>

        <audio
          ref={(el) => {
            remoteAudioRef.current = el;
            if (el && remoteStreamRef.current) attachStream(el, remoteStreamRef.current, 'remoteAudio');
          }}
          autoPlay
          style={{ display: 'none' }}
        />

        {callType === 'video' && (
          <div className="vc-local" style={{ display: (!isVideoOff && (status === 'active' || status === 'ringing')) ? undefined : 'none' }}>
            <video
              ref={(el) => {
                localVideoRef.current = el;
                if (el && localStreamRef.current) attachStream(el, localStreamRef.current, 'local');
              }}
              autoPlay playsInline muted
              className="vc-local__video"
            />
          </div>
        )}

        <div className="vc-controls">
          {status === 'incoming' ? (
            <>
              <button className="vc-ctrl vc-ctrl--accept" onClick={answerCall}><Phone size={22} /> Answer</button>
              <button className="vc-ctrl vc-ctrl--end" onClick={declineCall}><PhoneOff size={22} /> Decline</button>
            </>
          ) : status === 'active' ? (
            <>
              <button className={`vc-ctrl ${isMuted ? 'vc-ctrl--off' : ''}`} onClick={toggleMute}>{isMuted ? <MicOff size={20} /> : <Mic size={20} />}</button>
              {callType === 'video' && <button className={`vc-ctrl ${isVideoOff ? 'vc-ctrl--off' : ''}`} onClick={toggleVideo}>{isVideoOff ? <VideoOff size={20} /> : <Video size={20} />}</button>}
              <button className="vc-ctrl" onClick={toggleFullscreen}>{isFullscreen ? <Minimize2 size={20} /> : <Maximize2 size={20} />}</button>
              <button className="vc-ctrl vc-ctrl--end" onClick={endCall}><PhoneOff size={22} /></button>
            </>
          ) : status === 'ended' || status === 'error' ? (
            <button className="vc-ctrl" onClick={doClose}><X size={20} /> Close</button>
          ) : (
            <button className="vc-ctrl vc-ctrl--end" onClick={cancelCall}><PhoneOff size={22} /> Cancel</button>
          )}
        </div>
      </div>
    </div>
  );
}
