import { useState } from 'react';
import { Bot, MessageSquare, Send, Sparkles, X } from 'lucide-react';
import { useWorkspace } from '../lib/workspace';

export function ChatAssistant({ route }: { route: string }) {
  const [open, setOpen] = useState(false);
  const { analysis, resumeText } = useWorkspace();

  // Show on all pages after upload (e.g. /job-description, /dashboard, /jobs, /skills) or if analysis exists
  const isAfterUpload = route !== '/' && route !== '/upload' && (Boolean(analysis) || Boolean(resumeText));

  if (!isAfterUpload) return null;

  return (
    <div className="chat-assistant-wrapper">
      {open && (
        <aside className="chat-assistant-card" aria-label="AI Career Assistant Preview">
          <div className="chat-assistant-header">
            <div className="chat-assistant-title">
              <span className="chat-assistant-avatar">
                <Bot size={18} />
              </span>
              <div>
                <strong>Llama Career Coach</strong>
                <span className="chat-assistant-badge">
                  <span className="status-dot" style={{ background: '#22c55e' }} />
                  Local AI Assistant
                </span>
              </div>
            </div>
            <button
              className="chat-assistant-close"
              onClick={() => setOpen(false)}
              aria-label="Close assistant preview"
            >
              <X size={16} />
            </button>
          </div>

          <div className="chat-assistant-body">
            <div className="chat-bubble bot-bubble">
              <p>
                👋 <strong>Hi there!</strong> I’m your upcoming <strong>AI Career Assistant</strong>, running privately on your PC via <strong>Ollama (Llama 3.2)</strong>.
              </p>
              <p style={{ marginTop: '8px' }}>
                Soon you will be able to chat with me directly to:
              </p>
              <ul style={{ margin: '8px 0 0 16px', padding: 0, fontSize: '11px', lineHeight: '1.6' }}>
                <li>🎯 Practice tailored mock interview questions</li>
                <li>✍️ Generate targeted cover letters for specific roles</li>
                <li>⚡ Rewrite resume bullet points with high-impact metrics</li>
              </ul>
            </div>

            <div className="chat-assistant-preview-tag">
              <Sparkles size={12} style={{ color: '#eab308' }} />
              <span>Full chat functionality coming in next update</span>
            </div>
          </div>

          <div className="chat-assistant-footer">
            <div className="chat-assistant-input-fake">
              <span>Ask Llama about your resume…</span>
              <button disabled aria-label="Send message (Coming soon)">
                <Send size={13} />
              </button>
            </div>
          </div>
        </aside>
      )}

      {/* Sticky circular floating logo button */}
      <button
        className="chat-assistant-trigger"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Open AI Career Assistant preview"
        title="AI Career Assistant (Chat with Llama)"
        aria-expanded={open}
      >
        <span className="chat-assistant-icon-ring">
          {open ? <X size={22} /> : <MessageSquare size={22} />}
        </span>
        <span className="chat-assistant-online-indicator" aria-hidden="true" />
      </button>
    </div>
  );
}
