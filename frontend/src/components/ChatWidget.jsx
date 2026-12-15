import { useEffect, useRef, useState } from 'react';
import { Bot, MessageCircle, Send, Trash2, X } from 'lucide-react';
import apiClient from '../api/client';
import { getErrorMessage } from '../utils/format';

const STARTER_QUESTIONS = [
  'What is my monthly spend?',
  'Which renewals are coming up?',
  'What is my most expensive plan?',
  'Predict my 6 month cost',
];

const createWelcomeMessage = () => ({
  id: 'welcome',
  role: 'assistant',
  text: 'Hi! I am SubWatch Assistant. Ask me anything about your recurring subscriptions, upcoming renewals, category totals, or future forecasts.',
  timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
});

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([createWelcomeMessage()]);
  const [suggestions, setSuggestions] = useState(STARTER_QUESTIONS);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (open) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, sending, open]);

  const sendMessage = async (textToSend) => {
    const trimmed = (textToSend ?? input).trim();
    if (!trimmed || sending) return;

    if (trimmed.length > 300) {
      setError('Message cannot exceed 300 characters.');
      return;
    }

    setError('');
    setInput('');

    const userMsg = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setSending(true);

    try {
      const res = await apiClient.post('/chatbot', { message: trimmed });
      const { reply, suggestions: nextSuggestions, source } = res.data;

      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          text: reply,
          source,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);

      if (Array.isArray(nextSuggestions) && nextSuggestions.length > 0) {
        setSuggestions(nextSuggestions);
      }
    } catch (err) {
      const msg = getErrorMessage(err, 'Could not reach SubWatch Assistant. Please try again.');
      setError(msg);
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text: `Sorry, I ran into an issue: ${msg}`,
          isError: true,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const handleClear = () => {
    setMessages([createWelcomeMessage()]);
    setSuggestions(STARTER_QUESTIONS);
    setError('');
    setInput('');
  };

  return (
    <>
      {open && (
        <section className="chat-panel" aria-label="SubWatch Spending Assistant">
          <header className="chat-header">
            <div className="chat-header-info">
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 8,
                  background: 'rgba(99, 102, 241, 0.25)',
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                <Bot size={18} />
              </div>
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.94rem' }}>SubWatch Assistant</div>
                <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>
                  Ask about spend, renewals &amp; forecasts
                </div>
              </div>
            </div>

            <div className="chat-header-actions">
              <button
                type="button"
                className="chat-icon-btn"
                onClick={handleClear}
                title="Clear conversation"
                aria-label="Clear conversation"
              >
                <Trash2 size={15} />
              </button>
              <button
                type="button"
                className="chat-icon-btn"
                onClick={() => setOpen(false)}
                title="Close chat"
                aria-label="Close chat"
              >
                <X size={16} />
              </button>
            </div>
          </header>

          <div className="chat-messages">
            {messages.map((msg) => (
              <div key={msg.id} className={`chat-bubble-wrap ${msg.role}`}>
                <div
                  className="chat-bubble"
                  style={
                    msg.isError
                      ? {
                          borderColor: '#fecaca',
                          background: '#fef2f2',
                          color: '#dc2626',
                        }
                      : undefined
                  }
                >
                  {msg.text}
                </div>
                <div className="chat-meta">
                  {msg.timestamp}
                  {msg.source ? ` • ${msg.source === 'openai' ? 'ChatGPT' : 'Instant'}` : ''}
                </div>
              </div>
            ))}

            {sending && (
              <div className="chat-bubble-wrap assistant">
                <div className="chat-bubble">
                  <div className="typing-dots" aria-label="Assistant is typing">
                    <span />
                    <span />
                    <span />
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {error && (
            <div
              style={{
                padding: '6px 14px',
                fontSize: '0.76rem',
                color: 'var(--danger)',
                background: 'var(--danger-soft)',
                borderTop: '1px solid #fecaca',
              }}
            >
              {error}
            </div>
          )}

          {suggestions.length > 0 && (
            <div className="chat-suggestions">
              {suggestions.slice(0, 4).map((chip) => (
                <button
                  key={chip}
                  type="button"
                  className="suggestion-chip"
                  disabled={sending}
                  onClick={() => sendMessage(chip)}
                >
                  {chip}
                </button>
              ))}
            </div>
          )}

          <div className="chat-input-bar">
            <input
              type="text"
              value={input}
              maxLength={300}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask about your subscriptions..."
              disabled={sending}
              aria-label="Chat message"
            />
            <button
              type="button"
              className="btn btn-primary btn-icon"
              onClick={() => sendMessage()}
              disabled={sending || !input.trim()}
              aria-label="Send message"
            >
              <Send size={16} />
            </button>
          </div>
        </section>
      )}

      <button
        type="button"
        className="chat-fab"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={open ? 'Close SubWatch Assistant' : 'Open SubWatch Assistant'}
        title="Ask SubWatch Assistant"
      >
        {open ? <X size={24} /> : <MessageCircle size={24} />}
      </button>
    </>
  );
}
