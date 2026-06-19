import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

interface ChatHistoryItem {
  id: string;
  googleFileId: string;
  title: string;
  model: string;
  provider: string;
  modifiedTime: string;
}

interface UsageStats {
  totalTokensMonth: number;
  totalCostMonth: number;
  monthlyCap: number;
}

interface ChatSidebarProps {
  activeChatId?: string;
}

export default function ChatSidebar({ activeChatId }: ChatSidebarProps) {
  const [chats, setChats] = useState<ChatHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [usage, setUsage] = useState<UsageStats>({
    totalTokensMonth: 0,
    totalCostMonth: 0,
    monthlyCap: 10.00
  });

  useEffect(() => {
    async function loadData() {
      try {
        const [chatsRes, usageRes] = await Promise.all([
          fetch('/api/drive/chats'),
          fetch('/api/usage')
        ]);

        if (chatsRes.ok) {
          const chatsData = await chatsRes.json();
          setChats(chatsData);
        }
        if (usageRes.ok) {
          const usageData = await usageRes.json();
          setUsage(usageData.stats);
        }
      } catch (err) {
        // Handle error
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [activeChatId]);

  // Format token counts to human readable format (e.g. 12.4K)
  const formatTokens = (num: number) => {
    if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
  };

  const tokenCap = 100000; // 100K token cap for sidebar widget
  const tokenPercentage = Math.min(100, (usage.totalTokensMonth / tokenCap) * 100);

  // SVG Progress Ring Configurations
  const radius = 32;
  const stroke = 6;
  const normalizedRadius = radius - stroke * 2;
  const circumference = normalizedRadius * 2 * Math.PI;
  const strokeDashoffset = circumference - (tokenPercentage / 100) * circumference;

  return (
    <div className="w-[260px] h-screen bg-nebula border-r border-border flex flex-col justify-between select-none text-star">
      
      {/* Top Section */}
      <div className="flex flex-col flex-1 overflow-hidden p-4 space-y-6">
        
        {/* Logo */}
        <div className="flex items-center gap-2">
          <svg className="h-5 w-5 text-star" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
            <circle cx="12" cy="12" r="6" />
            <ellipse cx="12" cy="12" rx="10" ry="3" transform="rotate(-30 12 12)" />
          </svg>
          <a href="/" className="font-mono font-extrabold tracking-wider text-star text-xs hover:opacity-85 transition-opacity">
            AFTERINTELLIGENCE
          </a>
        </div>

        {/* New Chat Button */}
        <a
          href="/dashboard/chat"
          className="w-full py-2.5 rounded-lg bg-star text-void hover:bg-star/90 text-xs font-mono font-bold tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
          </svg>
          <span>NEW CHAT</span>
        </a>

        {/* Chat History List */}
        <div className="flex-1 overflow-y-auto flex flex-col min-h-0 pr-1 space-y-1">
          <div className="text-[10px] font-mono font-semibold tracking-wider text-dim uppercase pl-2 mb-2">
            Recent Logs
          </div>

          {loading ? (
            // Skeleton Loader
            Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="skeleton-shimmer h-12 w-full rounded-xl mb-2 opacity-50"></div>
            ))
          ) : chats.length === 0 ? (
            <div className="text-xs text-dim font-inter text-center py-8">
              No conversations.
            </div>
          ) : (
            chats.map((chat, idx) => {
              const isActive = activeChatId === chat.id;
              const date = new Date(chat.modifiedTime).toLocaleDateString([], {
                month: 'short',
                day: 'numeric'
              });

              return (
                <motion.a
                  key={chat.id}
                  href={`/dashboard/chat/${chat.id}`}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className={`w-full flex items-center justify-between p-2.5 rounded-lg border text-left transition-all ${
                    isActive
                      ? 'bg-void border-border text-star font-medium shadow-sm'
                      : 'border-transparent text-dim hover:text-star hover:bg-void/40'
                  }`}
                >
                  <div className="flex-1 min-w-0 pr-2">
                    <div className={`text-xs font-semibold truncate leading-normal ${isActive ? 'text-star' : 'text-star/85'}`}>
                      {chat.title}
                    </div>
                    <div className="text-[10px] text-dim font-mono mt-0.5 truncate uppercase">
                      {chat.model.includes('/') ? chat.model.split('/')[1] : chat.model}
                    </div>
                  </div>
                  <span className="text-[9px] text-dim font-mono font-medium self-start mt-0.5">{date}</span>
                </motion.a>
              );
            })
          )}
        </div>

      </div>

      {/* Bottom Mini Usage Widget */}
      <div className="p-4 border-t border-border bg-void flex items-center gap-4">
        
        {/* Progress Ring */}
        <div className="relative flex items-center justify-center">
          <svg className="w-16 h-16 transform -rotate-90">
            <circle
              className="text-border"
              strokeWidth={stroke}
              stroke="currentColor"
              fill="transparent"
              r={normalizedRadius}
              cx={radius}
              cy={radius}
            />
            <circle
              className="text-pulsar transition-all duration-500 ease-out"
              strokeWidth={stroke}
              strokeDasharray={circumference + ' ' + circumference}
              style={{ strokeDashoffset }}
              strokeLinecap="round"
              stroke="currentColor"
              fill="transparent"
              r={normalizedRadius}
              cx={radius}
              cy={radius}
            />
          </svg>
          <div className="absolute text-[8px] font-mono text-center leading-none text-star font-bold">
            {formatTokens(usage.totalTokensMonth)}
          </div>
        </div>

        {/* Info */}
        <div className="flex flex-col gap-0.5">
          <div className="text-[10px] font-mono font-bold text-dim uppercase tracking-wider">
            USAGE LIMIT
          </div>
          <div className="text-xs font-bold text-star leading-none">
            {formatTokens(usage.totalTokensMonth)} / {formatTokens(tokenCap)}
          </div>
          <div className="text-[10px] font-mono text-dim mt-0.5">
            ~${usage.totalCostMonth.toFixed(2)} this month
          </div>
        </div>

      </div>

    </div>
  );
}
