import React, { useState, useEffect, useRef } from 'react';
import ModelPicker from './ModelPicker';
import MessageBubble from './MessageBubble';
import { calculateCost } from '../../lib/pricing';

interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
  ts: string;
}

interface ChatData {
  id: string;
  title: string;
  model: string;
  provider: string;
  created_at: string;
  updated_at: string;
  messages: Message[];
}

interface ChatWindowProps {
  chatId?: string; // If undefined, this is a new chat session
}

export default function ChatWindow({ chatId: propChatId }: ChatWindowProps) {
  const [chatId, setChatId] = useState<string>(propChatId || '');
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [model, setModel] = useState('gemini-2.0-flash');
  const [provider, setProvider] = useState('google');
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingContent, setStreamingContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Auto-scroll to bottom of messages
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, streamingContent]);

  // Load chat content if chatId exists
  useEffect(() => {
    if (propChatId) {
      setLoading(true);
      setErrorMsg('');
      fetch(`/api/drive/chats/${propChatId}`)
        .then(res => {
          if (!res.ok) throw new Error('Failed to load chat history.');
          return res.json();
        })
        .then((data: ChatData) => {
          setMessages(data.messages || []);
          setModel(data.model);
          setProvider(data.provider);
          setChatId(data.id);
        })
        .catch(err => {
          setErrorMsg(err.message);
        })
        .finally(() => {
          setLoading(false);
        });
    } else {
      // Clear for new chat
      setChatId('');
      setMessages([]);
      setStreamingContent('');
      setErrorMsg('');
    }
  }, [propChatId]);

  // Handle prompt cost estimation
  const promptTokens = Math.max(0, Math.round(input.length / 4));
  const estimatedCost = calculateCost(model, promptTokens, 200); // Estimating a 200-token completion response

  // Handles textarea auto-resizing
  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 140)}px`;
    }
  };

  // Switch model
  const handleSelectModel = (modelId: string, providerId: string) => {
    setModel(modelId);
    setProvider(providerId);
  };

  // Submit message
  const handleSendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isStreaming) return;

    setErrorMsg('');
    const userMessageText = input.trim();
    setInput('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }

    const newUserMessage: Message = {
      role: 'user',
      content: userMessageText,
      ts: new Date().toISOString()
    };

    const updatedMessages = [...messages, newUserMessage];
    setMessages(updatedMessages);

    // If new chat, initialize a chatId
    let currentId = chatId;
    let isFirstMessage = false;
    if (!currentId) {
      currentId = crypto.randomUUID();
      setChatId(currentId);
      isFirstMessage = true;
    }

    setIsStreaming(true);
    setStreamingContent('');

    try {
      const response = await fetch('/api/chat/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: updatedMessages,
          model,
          provider,
          chatId: currentId
        })
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || 'Failed to start response stream.');
      }

      if (!response.body) throw new Error('No response stream available.');

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let streamBuffer = '';
      let assistantText = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        streamBuffer += decoder.decode(value, { stream: true });
        const lines = streamBuffer.split('\n\n');
        
        // Save the last incomplete line back to buffer
        streamBuffer = lines.pop() || '';

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const jsonText = line.substring(6).trim();
            if (!jsonText) continue;

            const parsed = JSON.parse(jsonText);
            if (parsed.error) {
              throw new Error(parsed.error);
            }
            if (parsed.token) {
              assistantText += parsed.token;
              setStreamingContent(assistantText);
            }
          }
        }
      }

      // Add assistant message to messages array
      const newAssistantMessage: Message = {
        role: 'assistant',
        content: assistantText,
        ts: new Date().toISOString()
      };

      const finalMessages = [...updatedMessages, newAssistantMessage];
      setMessages(finalMessages);
      setStreamingContent('');

      // Create new chat file or update the existing one on Google Drive
      const chatPayload: ChatData = {
        id: currentId,
        title: userMessageText.substring(0, 60),
        model,
        provider,
        created_at: isFirstMessage ? new Date().toISOString() : new Date().toISOString(), // keep date clean
        updated_at: new Date().toISOString(),
        messages: finalMessages
      };

      await fetch(`/api/drive/chats/${currentId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(chatPayload)
      });

      // If it is the first message, navigate cleanly to the URL
      if (isFirstMessage) {
        window.location.href = `/dashboard/chat/${currentId}`;
      }

    } catch (err: any) {
      setErrorMsg(err.message || 'An error occurred during chat execution.');
    } finally {
      setIsStreaming(false);
    }
  };

  // Keyboard shortcut Ctrl+Enter to send
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && e.ctrlKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="flex-1 h-screen flex flex-col justify-between bg-void relative overflow-hidden text-star">
      
      {/* Top Header Bar */}
      <div className="flex items-center justify-between px-6 py-3 border-b border-border bg-nebula/80 backdrop-blur-md z-10 select-none">
        <div className="flex items-center gap-4">
          <ModelPicker selectedModel={model} onSelect={handleSelectModel} />
        </div>
        <div className="flex items-center gap-4 text-xs text-dim">
          <span className="font-mono">{provider.toUpperCase()}</span>
          <span className="h-4 w-[1px] bg-border"></span>
          <a href="/dashboard/settings" className="hover:text-star transition-colors cursor-pointer">Settings</a>
        </div>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {loading ? (
          <div className="h-full flex items-center justify-center flex-col gap-3">
            <div className="w-8 h-8 rounded-full border-2 border-t-transparent border-pulsar animate-spin"></div>
            <span className="text-xs text-dim font-mono">RETRIEVING FROM DRIVE...</span>
          </div>
        ) : messages.length === 0 && !streamingContent ? (
          // Empty State
          <div className="h-full flex flex-col items-center justify-center text-center space-y-4 select-none">
            <svg className="h-16 w-16 text-border hover:text-pulsar transition-colors duration-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m0-12.728l.707.707m11.314 11.314l.707.707M12 5a7 7 0 100 14 7 7 0 000-14z" />
            </svg>
            <div className="space-y-1">
              <h3 className="font-inter font-semibold text-sm tracking-tight text-star">Start a new conversation</h3>
              <p className="text-xs text-dim font-inter max-w-xs">Pick a model at the top and type a message below to begin.</p>
            </div>
          </div>
        ) : (
          <>
            {messages.map((msg, i) => (
              <MessageBubble
                key={i}
                role={msg.role}
                content={msg.content}
                timestamp={msg.ts}
              />
            ))}
            
            {/* Active streaming message bubble */}
            {isStreaming && streamingContent && (
              <MessageBubble
                role="assistant"
                content={streamingContent}
                timestamp={new Date().toISOString()}
                isStreaming={true}
              />
            )}
          </>
        )}

        {/* Error message banner */}
        {errorMsg && (
          <div className="p-4 rounded-xl border border-red-500/20 bg-red-500/10 text-red-600 text-xs font-inter flex items-center justify-between">
            <span>{errorMsg}</span>
            <button onClick={() => setErrorMsg('')} className="text-red-600 hover:text-star font-bold cursor-pointer">Dismiss</button>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input bar */}
      <div className="p-6 border-t border-border bg-nebula/40 select-none">
        <form onSubmit={handleSendMessage} className="max-w-4xl mx-auto space-y-2">
          
          <div className="relative flex items-end gap-2 border border-border focus-within:border-pulsar bg-void rounded-2xl overflow-hidden px-4 py-3 transition-colors shadow-sm">
            {/* Textarea */}
            <textarea
              ref={textareaRef}
              rows={1}
              value={input}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              disabled={isStreaming}
              placeholder="Message AfterIntelligence..."
              className="flex-1 bg-transparent border-0 outline-none text-sm text-star resize-none max-h-[140px] focus:ring-0 placeholder-dim"
            />

            {/* Send Button */}
            <button
              type="submit"
              disabled={!input.trim() || isStreaming}
              className="p-2 rounded-xl bg-star text-void hover:opacity-90 disabled:opacity-30 disabled:cursor-not-allowed transition-all cursor-pointer flex-shrink-0"
            >
              {isStreaming ? (
                <div className="h-4 w-4 rounded-full border-2 border-t-transparent border-void animate-spin"></div>
              ) : (
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                </svg>
              )}
            </button>
          </div>

          {/* Pricing Info & Keys */}
          <div className="max-w-4xl mx-auto flex items-center justify-between text-[10px] text-dim font-mono px-2">
            <div>
              {input.trim() && (
                <span>~{promptTokens} tokens · ${estimatedCost.toFixed(5)} est. cost</span>
              )}
            </div>
            <div>
              Ctrl+Enter to send
            </div>
          </div>

        </form>
      </div>

    </div>
  );
}
