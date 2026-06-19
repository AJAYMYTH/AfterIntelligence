import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const EXCHANGES = [
  {
    user: "Write a quick hello message in Python.",
    assistant: "Here is a quick script to say hello:\n\n```python\nprint(\"Hello from Deep Space!\")\n```\n\nYour API key was retrieved locally and chats were saved directly to your Google Drive folder.",
    model: "gpt-4o-mini",
    provider: "OpenAI"
  },
  {
    user: "Is my chat history stored on your servers?",
    assistant: "No. AfterIntelligence is designed with zero-knowledge architecture. Chats are saved directly to your personal Google Drive in the `/AfterIntelligence/chats/` directory. We never store your history or keys.",
    model: "claude-3-7-sonnet",
    provider: "Anthropic"
  },
  {
    user: "How do I start using the platform for free?",
    assistant: "You can sign up, select Gemini 2.0 Flash or OpenRouter Auto, and bring a free key. Since these models offer generous free tiers, you won't pay a single cent to chat!",
    model: "gemini-2.0-flash",
    provider: "Google"
  }
];

export default function MockChat() {
  const [index, setIndex] = useState(0);
  const [assistantText, setAssistantText] = useState("");
  const [isTyping, setIsTyping] = useState(true);

  const exchange = EXCHANGES[index];

  useEffect(() => {
    let isMounted = true;
    setIsTyping(true);
    setAssistantText("");
    
    let currentIdx = 0;
    const fullText = exchange.assistant;
    
    const timer = setInterval(() => {
      if (!isMounted) return;
      if (currentIdx < fullText.length) {
        setAssistantText(fullText.slice(0, currentIdx + 1));
        currentIdx += 2; // type slightly faster to avoid cutting off
      } else {
        setAssistantText(fullText);
        setIsTyping(false);
        clearInterval(timer);
      }
    }, 15);

    return () => {
      isMounted = false;
      clearInterval(timer);
    };
  }, [index]);

  useEffect(() => {
    const cycleTimer = setInterval(() => {
      setIndex(prev => (prev + 1) % EXCHANGES.length);
    }, 8000);

    return () => clearInterval(cycleTimer);
  }, []);

  return (
    <div className="w-full max-w-2xl mx-auto rounded-2xl border border-border bg-nebula overflow-hidden shadow-md select-none text-star">
      {/* Mock Header / Top Bar */}
      <div className="flex items-center justify-between px-4 py-3 bg-void border-b border-border">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-red-500/80"></div>
          <div className="w-3 h-3 rounded-full bg-yellow-500/80"></div>
          <div className="w-3 h-3 rounded-full bg-green-500/80"></div>
        </div>
        <div className="flex items-center gap-2 text-xs font-mono text-dim">
          <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block"></span>
          <span>{exchange.provider} · {exchange.model}</span>
        </div>
        <div className="w-10"></div>
      </div>

      {/* Chat Area */}
      <div className="p-6 space-y-4 min-h-[260px] flex flex-col justify-end text-sm">
        <AnimatePresence mode="wait">
          <motion.div
            key={index}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3 }}
            className="space-y-4"
          >
            {/* User Message */}
            <div className="flex justify-end">
              <div className="max-w-[80%] rounded-2xl bg-pulsar/10 border-l-2 border-pulsar px-4 py-2.5 text-star font-medium">
                {exchange.user}
              </div>
            </div>

            {/* Assistant Message */}
            <div className="flex justify-start">
              <div className="max-w-[90%] rounded-2xl bg-void border border-border px-4 py-3 text-star font-inter leading-relaxed shadow-sm">
                {assistantText.split('\n\n').map((para, i) => {
                  if (para.startsWith('```')) {
                    const code = para.replace(/```[a-z]*/g, '').trim();
                    return (
                      <pre key={i} className="bg-star p-3 rounded-lg border border-border font-mono text-xs text-void my-2 overflow-x-auto">
                        <code>{code}</code>
                      </pre>
                    );
                  }
                  return (
                    <p key={i} className="mb-2 last:mb-0">
                      {para}
                    </p>
                  );
                })}
                {isTyping && (
                  <span className="text-pulsar cursor-blink font-mono font-bold ml-0.5">▋</span>
                )}
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
