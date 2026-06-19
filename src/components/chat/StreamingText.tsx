import React, { useState, useEffect } from 'react';

interface StreamingTextProps {
  content: string;
  isStreaming: boolean;
}

export default function StreamingText({ content, isStreaming }: StreamingTextProps) {
  const [showCursor, setShowCursor] = useState(isStreaming);

  useEffect(() => {
    if (isStreaming) {
      setShowCursor(true);
    } else {
      const timeout = setTimeout(() => {
        setShowCursor(false);
      }, 500); // Fades out 500ms after stream ends
      return () => clearTimeout(timeout);
    }
  }, [isStreaming]);

  return (
    <>
      {content}
      {showCursor && (
        <span className={`text-[#00d4ff] cursor-blink font-mono font-bold ml-0.5 select-none transition-opacity duration-500 ${!isStreaming ? 'opacity-0' : 'opacity-150'}`}>
          ▋
        </span>
      )}
    </>
  );
}
