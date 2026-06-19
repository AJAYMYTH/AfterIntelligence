import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/cjs/styles/prism';
import StreamingText from './StreamingText';

interface MessageBubbleProps {
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
  isStreaming?: boolean;
}

export default function MessageBubble({ role, content, timestamp, isStreaming = false }: MessageBubbleProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      // Ignore
    }
  };

  const formattedTime = new Date(timestamp).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit'
  });

  if (role === 'system') return null;

  const isUser = role === 'user';

  return (
    <div className={`group relative flex flex-col mb-6 ${isUser ? 'items-end' : 'items-start'}`}>
      
      {/* Message Bubble wrapper */}
      <div
        className={`relative p-4 rounded-2xl transition-all duration-200 ${
          isUser
            ? 'max-w-[75%] bg-pulsar/10 border-l-2 border-pulsar text-star font-medium'
            : 'max-w-[85%] bg-nebula border border-border text-star shadow-sm'
        }`}
      >
        {/* Copy Button for Assistant */}
        {!isUser && content && (
          <button
            onClick={handleCopy}
            className="absolute top-2 right-2 p-1.5 rounded-lg border border-border bg-void text-dim hover:text-star hover:border-star/30 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-all duration-200 cursor-pointer shadow-sm"
            title="Copy message"
          >
            {copied ? (
              <span className="text-xs text-emerald-600 font-semibold px-0.5">✓</span>
            ) : (
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
              </svg>
            )}
          </button>
        )}

        {/* Content Area */}
        <div className="text-sm leading-relaxed overflow-hidden break-words">
          {isUser ? (
            <p className="whitespace-pre-wrap">{content}</p>
          ) : (
            <div className="prose max-w-none text-star">
              {isStreaming ? (
                <StreamingText content={content} isStreaming={isStreaming} />
              ) : (
                <ReactMarkdown
                  components={{
                    code({ node, className, children, ...props }: any) {
                      const match = /language-(\w+)/.exec(className || '');
                      const isInline = !match;
                      return !isInline ? (
                        <div className="my-3 rounded-lg overflow-hidden border border-border shadow-sm">
                          <SyntaxHighlighter
                            style={oneDark}
                            language={match[1]}
                            PreTag="div"
                            customStyle={{ margin: 0, padding: '1rem', background: '#171717' }}
                            {...props}
                          >
                            {String(children).replace(/\n$/, '')}
                          </SyntaxHighlighter>
                        </div>
                      ) : (
                        <code className="bg-nebula border border-border px-1.5 py-0.5 rounded text-xs text-pulsar font-mono font-semibold" {...props}>
                          {children}
                        </code>
                      );
                    },
                    p({ children }) {
                      return <p className="mb-2 last:mb-0">{children}</p>;
                    },
                    ul({ children }) {
                      return <ul className="list-disc pl-5 mb-2">{children}</ul>;
                    },
                    ol({ children }) {
                      return <ol className="list-decimal pl-5 mb-2">{children}</ol>;
                    },
                    li({ children }) {
                      return <li className="mb-1">{children}</li>;
                    }
                  }}
                >
                  {content}
                </ReactMarkdown>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Timestamp under the bubble on hover */}
      <span className="absolute -bottom-5 text-[10px] text-dim opacity-0 group-hover:opacity-100 transition-opacity font-mono mt-1">
        {formattedTime}
      </span>
    </div>
  );
}
