import React, { useState, useEffect, useRef } from 'react';
import { getProviderIcon } from '../ui/ProviderIcons';

export interface Model {
  id: string;
  name: string;
  provider: string;
  badge: 'FREE' | 'PAID';
  description: string;
}

interface ModelsData {
  free: Model[];
  paid: Model[];
}

interface ModelPickerProps {
  selectedModel: string;
  onSelect: (modelId: string, provider: string) => void;
}

const DEFAULT_MODELS: ModelsData = {
  free: [
    { id: 'gemini-2.0-flash', name: 'Gemini 2.0 Flash', provider: 'google', badge: 'FREE', description: "Google's next-generation fast multimodal model" },
    { id: 'gpt-4o-mini', name: 'GPT-4o Mini', provider: 'openai', badge: 'FREE', description: 'Cost-efficient high-speed reasoning model' },
    { id: 'openrouter/auto', name: 'OpenRouter Auto', provider: 'openrouter', badge: 'FREE', description: 'Automatically routes to best free model' }
  ],
  paid: [
    { id: 'claude-3-7-sonnet', name: 'Claude 3.7 Sonnet', provider: 'anthropic', badge: 'PAID', description: "Anthropic's flagship hybrid reasoning model" },
    { id: 'o3-mini', name: 'OpenAI o3-mini', provider: 'openai', badge: 'PAID', description: 'Advanced reasoning model for coding and STEM' },
    { id: 'gpt-4o', name: 'GPT-4o', provider: 'openai', badge: 'PAID', description: 'Flagship multimodal reasoning model' },
    { id: 'claude-3-5-sonnet', name: 'Claude 3.5 Sonnet', provider: 'anthropic', badge: 'PAID', description: 'Most intelligent Claude 3.5 model' },
    { id: 'gemini-2.0-pro', name: 'Gemini 2.0 Pro', provider: 'google', badge: 'PAID', description: "Google's latest intelligence-heavy model" },
    { id: 'nvidia/llama-3.1-nemotron-70b', name: 'Llama 3.1 Nemotron 70B', provider: 'nvidia', badge: 'PAID', description: 'Custom open model hosted by NVIDIA' }
  ]
};

export default function ModelPicker({ selectedModel, onSelect }: ModelPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [models, setModels] = useState<ModelsData>(DEFAULT_MODELS);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    async function fetchModels() {
      try {
        const res = await fetch('/api/providers/models');
        if (res.ok) {
          const data = await res.json();
          if (data.free && data.paid) {
            setModels(data);
          }
        }
      } catch (err) {
        // Fall back to default hardcoded models
      }
    }
    fetchModels();
  }, []);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Find currently selected model details
  const allModels = [...models.free, ...models.paid];
  const currentModel = allModels.find(m => m.id === selectedModel) || allModels[0] || DEFAULT_MODELS.free[0];

  const handleSelectModel = (modelId: string, provider: string) => {
    onSelect(modelId, provider);
    setIsOpen(false);
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Dropdown Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-4 py-2 rounded-xl border border-border bg-void hover:bg-nebula text-sm text-star font-medium shadow-sm transition-all cursor-pointer select-none"
      >
        <span className="flex items-center text-star">
          {getProviderIcon(currentModel.provider, "h-4 w-4")}
        </span>
        <span className="font-semibold">{currentModel.name}</span>
        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${currentModel.badge === 'FREE' ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20' : 'bg-amber-500/10 text-amber-600 border border-amber-500/20'}`}>
          {currentModel.badge}
        </span>
        <svg xmlns="http://www.w3.org/2000/svg" className={`h-4 w-4 text-dim transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Dropdown Options Panel */}
      {isOpen && (
        <div className="absolute left-0 mt-2 w-[280px] sm:w-[320px] max-h-[380px] overflow-y-auto rounded-2xl border border-border bg-void shadow-lg z-30 py-2 text-star">
          
          {/* FREE models group */}
          <div className="px-3 py-1 text-[10px] font-mono font-bold tracking-wider text-pulsar uppercase">
            Free Tier Models
          </div>
          <div className="space-y-0.5 mt-1 border-b border-border pb-2 mb-2">
            {models.free.map(model => (
              <button
                key={model.id}
                onClick={() => handleSelectModel(model.id, model.provider)}
                className={`w-full text-left px-3 py-2 flex flex-col gap-0.5 hover:bg-nebula transition-colors rounded-lg cursor-pointer ${selectedModel === model.id ? 'bg-nebula/60' : ''}`}
              >
                <div className="flex items-center gap-2">
                  <span className="text-star/85">{getProviderIcon(model.provider, "h-4 w-4")}</span>
                  <span className="text-sm font-semibold text-star">{model.name}</span>
                  <span className="text-[9px] font-bold px-1.5 py-0.2 bg-emerald-500/10 text-emerald-600 border border-emerald-500/25 rounded-md">FREE</span>
                </div>
                <span className="text-xs text-dim pl-6 truncate">{model.description}</span>
              </button>
            ))}
          </div>

          {/* PAID models group */}
          <div className="px-3 py-1 text-[10px] font-mono font-bold tracking-wider text-aurora uppercase">
            Paid Tier Models
          </div>
          <div className="space-y-0.5 mt-1">
            {models.paid.map(model => (
              <button
                key={model.id}
                onClick={() => handleSelectModel(model.id, model.provider)}
                className={`w-full text-left px-3 py-2 flex flex-col gap-0.5 hover:bg-nebula transition-colors rounded-lg cursor-pointer ${selectedModel === model.id ? 'bg-nebula/60' : ''}`}
              >
                <div className="flex items-center gap-2">
                  <span className="text-star/85">{getProviderIcon(model.provider, "h-4 w-4")}</span>
                  <span className="text-sm font-semibold text-star">{model.name}</span>
                  <span className="text-[9px] font-bold px-1.5 py-0.2 bg-amber-500/10 text-amber-600 border border-amber-500/25 rounded-md">PAID</span>
                </div>
                <span className="text-xs text-dim pl-6 truncate">{model.description}</span>
              </button>
            ))}
          </div>

        </div>
      )}
    </div>
  );
}
