import React, { useState, useEffect } from "react";
import "./App.css";

function App() {
  const [query, setQuery] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [apiKey, setApiKey] = useState("");
  const [showApiKeyInput, setShowApiKeyInput] = useState(false);


  useEffect(() => {
    const savedMessages = localStorage.getItem("chatMessages");
    if (savedMessages) {
      try {
        const parsedMessages = JSON.parse(savedMessages);
        setMessages(parsedMessages);
      } catch (error) {
        console.error("Error parsing saved messages:", error);
      }
    }

    const savedApiKey = localStorage.getItem("geminiApiKey");
    if (savedApiKey) {
      setApiKey(savedApiKey);
    } else {

      setShowApiKeyInput(true);
    }
  }, []);


  useEffect(() => {
    localStorage.setItem("chatMessages", JSON.stringify(messages));
  }, [messages]);

  const handleQueryChange = (e) => {
    setQuery(e.target.value);
  };

  const handleApiKeyChange = (e) => {
    setApiKey(e.target.value);
  };

  const saveApiKey = () => {
    if (apiKey.trim()) {
      localStorage.setItem("geminiApiKey", apiKey);
      setShowApiKeyInput(false);
    }
  };

  const handleSubmit = async () => {
    if (!query.trim()) return;


    if (!apiKey) {
      setShowApiKeyInput(true);
      return;
    }

    setLoading(true);
    const userMessage = { role: "user", content: query, timestamp: new Date() };
    

    setMessages((prev) => [...prev, userMessage]);
    

    setQuery("");

    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;


      const conversationHistory = messages.map(msg => ({
        role: msg.role === "user" ? "user" : "model",
        parts: [{ text: msg.content }]
      }));
      

      conversationHistory.push({
        role: "user",
        parts: [{ text: query }]
      });

      const payload = {
        contents: conversationHistory,
      };

      const result = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!result.ok) {
        throw new Error(`API request failed with status ${result.status}`);
      }

      const data = await result.json();
      const generatedText =
        data.candidates?.[0]?.content?.parts?.[0]?.text || "No response generated.";

      const pointWiseResponse = generatedText
        .split("\n")
        .filter((line) => line.trim()) 
        .map((line, index) => `${index + 1}. ${line.trim()}`)
        .join("\n");


      const aiMessage = { role: "assistant", content: pointWiseResponse, timestamp: new Date() };
      setMessages((prev) => [...prev, aiMessage]);
    } catch (error) {
      console.error("Error generating response:", error);
      const errorMessage = { 
        role: "assistant", 
        content: `An error occurred: ${error.message}. Please check your API key and try again.`, 
        timestamp: new Date() 
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setMessages([]);
    localStorage.removeItem("chatMessages");
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="app-container">
      <header className="app-header">
        <h1>AI Content Generator</h1>
        <p>Powered by Gemini</p>
      </header>
      
      {showApiKeyInput && (
        <div className="api-key-modal">
          <div className="api-key-form">
            <h2>API Key Required</h2>
            <p>Please enter your Gemini API key to continue</p>
            <input
              type="password"
              value={apiKey}
              onChange={handleApiKeyChange}
              placeholder="Enter your Gemini API key"
              className="api-key-input"
            />
            <div className="api-key-buttons">
              <button onClick={saveApiKey} className="save-api-key-button">
                Save API Key
              </button>
            </div>
            <p className="api-key-help">
              Get your API key from{" "}
              <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer">
                Google AI Studio
              </a>
            </p>
          </div>
        </div>
      )}
      
      <div className="chat-container">
        <div className="messages-container">
          {messages.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">💬</div>
              <h3>Start a conversation</h3>
              <p>Ask anything and I'll remember our conversation!</p>
            </div>
          ) : (
            messages.map((msg, index) => (
              <div key={index} className={`message ${msg.role}-message`}>
                <div className="message-avatar">
                  {msg.role === "user" ? "👤" : "🤖"}
                </div>
                <div className="message-content">
                  <div className="message-text">
                    {msg.role === "assistant" ? (
                      <pre>{msg.content}</pre>
                    ) : (
                      msg.content
                    )}
                  </div>
                  <div className="message-timestamp">
                    {new Date(msg.timestamp).toLocaleTimeString()}
                  </div>
                </div>
              </div>
            ))
          )}
          {loading && (
            <div className="message assistant-message">
              <div className="message-avatar">🤖</div>
              <div className="message-content">
                <div className="typing-indicator">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              </div>
            </div>
          )}
        </div>
        
        <div className="input-container">
          <div className="input-wrapper">
            <textarea
              placeholder="Type your message here..."
              value={query}
              onChange={handleQueryChange}
              onKeyDown={handleKeyPress}
              className="query-input"
              rows="1"
            ></textarea>
            <button 
              onClick={handleSubmit} 
              className="submit-button" 
              disabled={loading || !query.trim()}
            >
              {loading ? "⏳" : "↑"}
            </button>
          </div>
          {messages.length > 0 && (
            <button onClick={handleClear} className="clear-button">
              Clear Chat
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;