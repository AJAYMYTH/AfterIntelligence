import React from 'react';
import { getProviderIcon } from '../ui/ProviderIcons';

export interface ProviderConfig {
  id: string;
  name: string;
  icon: string;
  freeTierInfo: string;
  getKeyUrl: string;
}

export interface SavedKey {
  id: string;
  key_hint: string;
  is_active: boolean;
}

interface KeyCardProps {
  provider: ProviderConfig;
  savedKey?: SavedKey;
  onEdit: () => void;
  onTest: () => void;
  onToggleActive: () => void;
  onDelete: () => void;
}

export default function KeyCard({
  provider,
  savedKey,
  onEdit,
  onTest,
  onToggleActive,
  onDelete
}: KeyCardProps) {
  const isAdded = !!savedKey;

  return (
    <div className="hover-glow p-6 rounded-2xl border border-border bg-nebula flex flex-col justify-between min-h-[190px] relative transition-all duration-200 text-star shadow-sm hover:border-star/20">
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <span className="flex items-center text-star">
              {getProviderIcon(provider.id, "h-5 w-5")}
            </span>
            <h3 className="font-inter font-semibold text-star tracking-tight text-sm">
              {provider.name}
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${isAdded && savedKey.is_active ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.4)]' : 'bg-dim'}`}></span>
            <span className="text-[9px] font-mono font-medium text-dim uppercase">
              {isAdded ? (savedKey.is_active ? 'Active' : 'Disabled') : 'No Key'}
            </span>
          </div>
        </div>

        <div className="font-mono text-xs text-dim bg-void p-2.5 rounded-lg border border-border select-text">
          {isAdded ? savedKey.key_hint : 'No key added yet'}
        </div>

        <div className="text-[10px] text-dim font-inter mt-3 flex items-center justify-between">
          <span>Free: {provider.freeTierInfo}</span>
          <a
            href={provider.getKeyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-pulsar hover:underline transition-all font-medium"
          >
            Get Key
          </a>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 mt-4 pt-4 border-t border-border/60">
        <div className="flex gap-2">
          <button
            onClick={onEdit}
            className="px-3 py-1.5 rounded-lg border border-border bg-void hover:bg-nebula text-[10px] font-mono font-bold text-star tracking-wide cursor-pointer transition-colors shadow-sm"
          >
            {isAdded ? 'EDIT' : 'ADD KEY'}
          </button>

          {isAdded && (
            <button
              onClick={onTest}
              className="px-3 py-1.5 rounded-lg border border-border hover:border-pulsar text-[10px] font-mono font-bold text-pulsar tracking-wide cursor-pointer transition-colors shadow-sm bg-void"
            >
              TEST
            </button>
          )}
        </div>

        <div className="flex items-center gap-3">
          {isAdded && (
            <button
              onClick={onToggleActive}
              className="text-[10px] text-dim hover:text-star transition-colors cursor-pointer"
              title={savedKey.is_active ? 'Disable Key' : 'Enable Key'}
            >
              {savedKey.is_active ? 'Deactivate' : 'Activate'}
            </button>
          )}

          {isAdded && (
            <button
              onClick={onDelete}
              className="text-dim hover:text-red-500 transition-colors cursor-pointer"
              title="Delete key"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
