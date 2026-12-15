import { useState, useRef, useEffect } from "react";
import api from "../services/api";
import "./AIAssistant.css";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export default function AIAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([
    {
      role: "ai",
      text: "Hi! I'm your NexStock AI assistant. Ask me about inventory, sales, revenue or low-stock products."
    }
  ]);
const [loading, setLoading] = useState(false);
const messagesEndRef = useRef(null);

useEffect(() => {
  messagesEndRef.current?.scrollIntoView({
    behavior: "smooth"
  });
}, [messages, loading]);

  const sendMessage = async () => {
    if (!message.trim() || loading) return;

    const userMessage = message.trim();

    setMessages(prev => [
      ...prev,
      { role: "user", text: userMessage }
    ]);

    setMessage("");
    setLoading(true);

    try {
      const response = await api.post("/ai/chat", {
        message: userMessage
      });

      setMessages(prev => [
        ...prev,
        { role: "ai", text: response.data.response }
      ]);
    } catch (error) {
      setMessages(prev => [
        ...prev,
        { role: "ai", text: "Sorry, something went wrong. Please try again." }
      ]);
      console.error(error);
    } finally {
      setLoading(false);
    }
  };
  const clearChat = () => {
  setMessages([
    {
      role: "ai",
      text: "Hi! I'm your NexStock AI assistant. Ask me about inventory, sales, revenue or low-stock products."
    }
  ]);
};

  return (
    <>
      <button
        className="ai-floating-button"
        onClick={() => setIsOpen(!isOpen)}
      >
        ✨ Ask AI
      </button>

      {isOpen && (
        <div className="ai-chat-panel">
          <div className="ai-chat-header">
  <div>
    <h3>NexStock AI</h3>
    <span>Your inventory assistant</span>
  </div>

  <div className="ai-header-actions">
    <button onClick={clearChat} title="Clear chat">
      ↻
    </button>

    <button onClick={() => setIsOpen(false)} title="Close">
      ×
    </button>
  </div>
</div>

           <div className="ai-chat-messages">
  {messages.map((msg, index) => (
    <div
      key={index}
      className={`ai-message ${msg.role === "user" ? "user-message" : ""}`}
    >
      {msg.role === "ai" ? (
         <ReactMarkdown remarkPlugins={[remarkGfm]}>
  {msg.text}
</ReactMarkdown>
      ) : (
        msg.text
      )}
    </div>
  ))}

  {loading && (
    <div className="ai-message">Thinking...</div>
  )}
  <div ref={messagesEndRef} />
</div>

          <div className="ai-chat-input">
            <input
              type="text"
              placeholder="Ask about your inventory..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") sendMessage();
              }}
            />

            <button onClick={sendMessage} disabled={loading || !message.trim()}>
              ➤
            </button>
          </div>
        </div>
      )}
    </>
  );
}
