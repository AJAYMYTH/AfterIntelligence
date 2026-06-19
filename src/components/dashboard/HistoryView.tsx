import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

interface ChatItem {
  id: string;
  googleFileId: string;
  title: string;
  model: string;
  provider: string;
  modifiedTime: string;
  preview?: string;
}

export default function HistoryView() {
  const [chats, setChats] = useState<ChatItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    async function fetchChats() {
      try {
        const res = await fetch('/api/drive/chats');
        if (res.ok) {
          const data = await res.json();
          setChats(data);
        }
      } catch (err) {
        // Ignore
      } finally {
        setLoading(false);
      }
    }
    fetchChats();
  }, []);

  const filteredChats = chats.filter(chat =>
    chat.title.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-8 select-none">
      {/* Top Header Row */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="font-inter text-2xl font-bold tracking-tight text-star">
            EXPLORATION HISTORY
          </h1>
          <p className="text-xs text-dim font-inter mt-1">
            Browse and search your past conversations stored in Google Drive.
          </p>
        </div>

        <a
          href="/dashboard/chat"
          className="px-5 py-2.5 rounded-lg bg-star text-void text-xs font-mono font-bold tracking-wider transition-all cursor-pointer shadow-sm hover:bg-star/90"
        >
          NEW CHAT
        </a>
      </div>

      {/* Search and Filters */}
      <div className="w-full max-w-md">
        <div className="relative">
          <input
            type="text"
            placeholder="Search conversations by title..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-void text-star text-sm focus:border-pulsar outline-none transition-colors shadow-sm"
          />
          <div className="absolute left-3.5 top-3 text-dim">
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
        </div>
      </div>

      {/* Grid of cards */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="skeleton-shimmer h-[160px] rounded-2xl border border-border opacity-60"></div>
          ))}
        </div>
      ) : filteredChats.length === 0 ? (
        <div className="flex flex-col items-center justify-center text-center p-12 rounded-2xl border border-border bg-nebula shadow-sm">
          <svg className="h-12 w-12 text-dim mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
          <h3 className="font-inter text-sm font-semibold text-star">No logs found</h3>
          <p className="text-xs text-dim max-w-xs mt-1">
            {search ? 'Try clearing your search term or searching another word.' : 'Get started by creating your first chat session!'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredChats.map((chat) => {
            const date = new Date(chat.modifiedTime).toLocaleDateString([], {
              year: 'numeric',
              month: 'short',
              day: 'numeric'
            });

            return (
              <a
                key={chat.id}
                href={`/dashboard/chat/${chat.id}`}
                className="hover-glow block p-6 rounded-2xl border border-border bg-nebula text-left transition-all duration-200 shadow-sm hover:border-star/20"
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-[10px] font-mono text-pulsar bg-pulsar/10 border border-pulsar/20 px-2 py-0.5 rounded-md uppercase tracking-wider font-semibold">
                    {chat.model.includes('/') ? chat.model.split('/')[1] : chat.model}
                  </span>
                  <span className="text-[10px] font-mono text-dim">{date}</span>
                </div>

                <h3 className="font-inter font-semibold text-star tracking-tight text-sm mb-3 line-clamp-1">
                  {chat.title}
                </h3>

                <p className="text-xs text-dim font-inter leading-relaxed line-clamp-3">
                  {chat.preview || 'No messages in this chat conversation yet.'}
                </p>
              </a>
            );
          })}
        </div>
      )}
    </div>
  );
}
