import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import {
  MessageSquare, Send, ChevronLeft, Search, Clock, CheckCheck,
  Phone, Video, FileText, PhoneOff, PhoneMissed,
} from 'lucide-react';
import VideoCall from './VideoCall';
import './Messages.css';

export default function Messages() {
  const { user, authFetch, API_BASE } = useAuth();
  const navigate = useNavigate();

  const [conversations, setConversations] = useState([]);
  const [activeConvo, setActiveConvo] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMsg, setNewMsg] = useState('');
  const [loading, setLoading] = useState(true);
  const [msgLoading, setMsgLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [callState, setCallState] = useState(null);
  const [incomingCall, setIncomingCall] = useState(null);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const pollRef = useRef(null);
  const incomingPollRef = useRef(null);

  useEffect(() => {
    if (!user) { navigate('/login'); return; }
    fetchConversations();
  }, [user]);

  useEffect(() => {
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
      if (incomingPollRef.current) clearInterval(incomingPollRef.current);
    };
  }, []);

  useEffect(() => {
    if (!user) return;
    const checkIncoming = async () => {
      if (callState || incomingCall) return;
      try {
        const url = activeConvo
          ? `${API_BASE}/calls/incoming/?conversation_id=${activeConvo.id}`
          : `${API_BASE}/calls/incoming/`;
        const res = await authFetch(url);
        if (res.status === 200) {
          const data = await res.json();
          if (data?.id) setIncomingCall(data);
        }
      } catch { /* ignore */ }
    };
    checkIncoming();
    incomingPollRef.current = setInterval(checkIncoming, 3000);
    return () => { if (incomingPollRef.current) clearInterval(incomingPollRef.current); };
  }, [user, activeConvo, callState, incomingCall, authFetch, API_BASE]);

  const fetchConversations = async () => {
    try {
      const res = await authFetch(`${API_BASE}/messages/conversations/`);
      if (res.ok) setConversations(await res.json());
    } catch { /* offline */ }
    setLoading(false);
  };

  const openConversation = async (convo) => {
    setActiveConvo(convo);
    setMsgLoading(true);
    if (pollRef.current) clearInterval(pollRef.current);

    try {
      const res = await authFetch(`${API_BASE}/messages/conversations/${convo.id}/`);
      if (res.ok) {
        setMessages(await res.json());
        setConversations(prev =>
          prev.map(c => c.id === convo.id ? { ...c, unread_count: 0 } : c)
        );
      }
    } catch { /* offline */ }
    setMsgLoading(false);

    pollRef.current = setInterval(async () => {
      try {
        const res = await authFetch(`${API_BASE}/messages/conversations/${convo.id}/`);
        if (res.ok) setMessages(await res.json());
      } catch { /* ignore */ }
    }, 5000);
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (activeConvo && inputRef.current) {
      inputRef.current.focus();
    }
  }, [activeConvo]);

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!newMsg.trim() || !activeConvo || sending) return;
    setSending(true);
    try {
      const res = await authFetch(`${API_BASE}/messages/conversations/${activeConvo.id}/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: newMsg.trim() }),
      });
      if (res.ok) {
        const msg = await res.json();
        setMessages(prev => [...prev, msg]);
        setNewMsg('');
        setConversations(prev =>
          prev.map(c => c.id === activeConvo.id
            ? { ...c, last_message_text: msg.content.slice(0, 80), last_message_time: 'Just now' }
            : c
          )
        );
      }
    } catch { /* offline */ }
    setSending(false);
  };

  const goBack = () => {
    setActiveConvo(null);
    setMessages([]);
    if (pollRef.current) clearInterval(pollRef.current);
    fetchConversations();
  };

  const startCall = (type) => {
    if (!activeConvo) return;
    setCallState({ conversationId: activeConvo.id, callType: type });
  };

  const filtered = conversations.filter(c => {
    if (!searchTerm) return true;
    const name = c.other_user?.name || '';
    return name.toLowerCase().includes(searchTerm.toLowerCase());
  });

  if (loading) {
    return (
      <div className="msg-page">
        <div className="msg-loading"><div className="msg-spinner" /></div>
      </div>
    );
  }

  return (
    <div className="msg-page">
      <div className="msg-container">
        {/* Sidebar */}
        <aside className={`msg-sidebar ${activeConvo ? 'msg-sidebar--hidden' : ''}`}>
          <div className="msg-sidebar__header">
            <div className="msg-sidebar__title-row">
              <MessageSquare size={24} />
              <h2>Messages</h2>
            </div>
            {conversations.length > 0 && (
              <div className="msg-sidebar__search">
                <Search size={16} />
                <input
                  type="text"
                  placeholder="Search conversations..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            )}
          </div>

          <div className="msg-sidebar__list">
            {filtered.length === 0 ? (
              <div className="msg-sidebar__empty">
                <MessageSquare size={40} strokeWidth={1.5} />
                <h3>No conversations yet</h3>
                <p>
                  {user?.role === 'counselor'
                    ? 'Conversations will appear here when patients complete payment for their sessions.'
                    : 'Book a session with a counselor and complete payment to start messaging.'}
                </p>
              </div>
            ) : (
              filtered.map(c => (
                <div
                  key={c.id}
                  className={`msg-sidebar__item ${activeConvo?.id === c.id ? 'msg-sidebar__item--active' : ''} ${c.unread_count > 0 ? 'msg-sidebar__item--unread' : ''}`}
                  onClick={() => openConversation(c)}
                >
                  <div className="msg-sidebar__item-avatar">
                    {c.other_user?.initial || '?'}
                  </div>
                  <div className="msg-sidebar__item-body">
                    <div className="msg-sidebar__item-top">
                      <span className="msg-sidebar__item-name">{c.other_user?.name || 'Unknown'}</span>
                      <span className="msg-sidebar__item-time">{c.last_message_time || ''}</span>
                    </div>
                    <div className="msg-sidebar__item-bottom">
                      <span className="msg-sidebar__item-preview">
                        {c.last_message_text || 'No messages yet'}
                      </span>
                      {c.unread_count > 0 && (
                        <span className="msg-sidebar__item-badge">{c.unread_count}</span>
                      )}
                    </div>
                    {c.session_info && (
                      <span className="msg-sidebar__item-session">
                        Session: {c.session_info.date} &middot; {c.session_info.status}
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </aside>

        {/* Chat Panel */}
        <main className={`msg-chat ${activeConvo ? 'msg-chat--visible' : ''}`}>
          {activeConvo ? (
            <>
              <div className="msg-chat__header">
                <button className="msg-chat__back" onClick={goBack}>
                  <ChevronLeft size={20} />
                </button>
                <div className="msg-chat__header-avatar">
                  {activeConvo.other_user?.initial || '?'}
                </div>
                <div className="msg-chat__header-info">
                  <h3>{activeConvo.other_user?.name || 'Unknown'}</h3>
                  <span className="msg-chat__header-role">
                    {activeConvo.other_user?.role === 'counselor' ? 'Counselor' : 'Patient'}
                    {activeConvo.session_info && ` \u00B7 Session: ${activeConvo.session_info.date}`}
                  </span>
                </div>
                <div className="msg-chat__header-actions">
                  <button
                    className="msg-call-btn"
                    onClick={() => startCall('audio')}
                    title="Audio call"
                  >
                    <Phone size={18} />
                  </button>
                  <button
                    className="msg-call-btn"
                    onClick={() => startCall('video')}
                    title="Video call"
                  >
                    <Video size={18} />
                  </button>
                  {activeConvo.session_info && (
                    <button
                      className="msg-call-btn msg-call-btn--record"
                      onClick={() => navigate(`/sessions/${activeConvo.session_info.id}/record`)}
                      title="Session record"
                    >
                      <FileText size={18} />
                    </button>
                  )}
                </div>
              </div>

              <div className="msg-chat__body">
                {msgLoading ? (
                  <div className="msg-loading"><div className="msg-spinner" /></div>
                ) : messages.length === 0 ? (
                  <div className="msg-chat__empty">
                    <MessageSquare size={48} strokeWidth={1.2} />
                    <p>No messages yet. Say hello!</p>
                  </div>
                ) : (
                  <div className="msg-chat__messages">
                    {messages.map((m, i) => {
                      const showDate = i === 0 || messages[i - 1].created_at?.slice(0, 10) !== m.created_at?.slice(0, 10);
                      const isCall = m.message_type === 'call';
                      return (
                        <React.Fragment key={m.id}>
                          {showDate && (
                            <div className="msg-chat__date-sep">
                              {new Date(m.created_at).toLocaleDateString('en-US', {
                                weekday: 'short', month: 'short', day: 'numeric',
                              })}
                            </div>
                          )}
                          {isCall ? (
                            <div className="msg-call-record">
                              <div className={`msg-call-record__icon ${
                                m.call_info?.status === 'completed' ? 'msg-call-record__icon--completed' :
                                m.call_info?.status === 'missed' ? 'msg-call-record__icon--missed' :
                                'msg-call-record__icon--declined'
                              }`}>
                                {m.call_info?.status === 'completed'
                                  ? (m.call_info?.call_type === 'video' ? <Video size={16} /> : <Phone size={16} />)
                                  : m.call_info?.status === 'missed'
                                    ? <PhoneMissed size={16} />
                                    : <PhoneOff size={16} />
                                }
                              </div>
                              <div className="msg-call-record__info">
                                <span className="msg-call-record__text">{m.content}</span>
                                <span className="msg-call-record__time">
                                  {new Date(m.created_at).toLocaleTimeString('en-US', {
                                    hour: 'numeric', minute: '2-digit',
                                  })}
                                </span>
                              </div>
                            </div>
                          ) : (
                            <div className={`msg-bubble ${m.is_mine ? 'msg-bubble--mine' : 'msg-bubble--theirs'}`}>
                              <p className="msg-bubble__text">{m.content}</p>
                              <span className="msg-bubble__meta">
                                {new Date(m.created_at).toLocaleTimeString('en-US', {
                                  hour: 'numeric', minute: '2-digit',
                                })}
                                {m.is_mine && m.is_read && <CheckCheck size={14} />}
                              </span>
                            </div>
                          )}
                        </React.Fragment>
                      );
                    })}
                    <div ref={messagesEndRef} />
                  </div>
                )}
              </div>

              <form className="msg-chat__input" onSubmit={sendMessage}>
                <input
                  ref={inputRef}
                  type="text"
                  placeholder="Type a message..."
                  value={newMsg}
                  onChange={(e) => setNewMsg(e.target.value)}
                />
                <button type="submit" disabled={!newMsg.trim() || sending}>
                  <Send size={18} />
                </button>
              </form>
            </>
          ) : (
            <div className="msg-chat__placeholder">
              <MessageSquare size={56} strokeWidth={1.2} />
              <h3>Select a conversation</h3>
              <p>Choose a conversation from the sidebar to start messaging</p>
            </div>
          )}
        </main>
      </div>

      {/* Active call overlay */}
      {callState && (
        <VideoCall
          conversationId={callState.conversationId}
          callType={callState.callType}
          otherUserName={activeConvo?.other_user?.name || 'User'}
          onClose={() => {
            setCallState(null);
            if (activeConvo) openConversation(activeConvo);
          }}
        />
      )}

      {/* Incoming call overlay */}
      {incomingCall && !callState && (
        <VideoCall
          conversationId={incomingCall.conversation}
          callType={incomingCall.call_type}
          incomingCall={incomingCall}
          otherUserName={incomingCall.caller_name || 'User'}
          onClose={() => {
            setIncomingCall(null);
            if (activeConvo) openConversation(activeConvo);
          }}
        />
      )}
    </div>
  );
}
