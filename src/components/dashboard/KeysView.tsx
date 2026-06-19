import React, { useState, useEffect } from 'react';
import Modal from '../ui/Modal';
import { toast } from '../ui/Toast';
import KeyCard from './KeyCard';

interface ApiKey {
  id: string;
  provider: string;
  key_hint: string;
  is_active: boolean;
  created_at: string;
}

interface ProviderConfig {
  id: string;
  name: string;
  icon: string;
  freeTierInfo: string;
  getKeyUrl: string;
}

const PROVIDERS: ProviderConfig[] = [
  { id: 'openai', name: 'OpenAI', icon: '🤖', freeTierInfo: 'Platform trial credits', getKeyUrl: 'https://platform.openai.com/api-keys' },
  { id: 'anthropic', name: 'Anthropic', icon: '🧬', freeTierInfo: 'Trial developer credits', getKeyUrl: 'https://console.anthropic.com/' },
  { id: 'google', name: 'Google AI Studio', icon: '✨', freeTierInfo: '15 RPM / 1M tokens/day', getKeyUrl: 'https://aistudio.google.com/' },
  { id: 'openrouter', name: 'OpenRouter', icon: '🌐', freeTierInfo: '$5 free trial credits', getKeyUrl: 'https://openrouter.ai/keys' },
  { id: 'nvidia', name: 'NVIDIA NIM', icon: '⚡', freeTierInfo: '1000 free build credits', getKeyUrl: 'https://build.nvidia.com/' },
  { id: 'mistral', name: 'Mistral AI', icon: '🍊', freeTierInfo: 'Console rate limits apply', getKeyUrl: 'https://console.mistral.ai/' },
  { id: 'cohere', name: 'Cohere', icon: '🔮', freeTierInfo: 'Free trial key allowed', getKeyUrl: 'https://dashboard.cohere.com/' }
];

export default function KeysView() {
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Modals state
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState<ProviderConfig | null>(null);
  const [selectedKey, setSelectedKey] = useState<ApiKey | null>(null);
  
  // Form input state
  const [keyValue, setKeyValue] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [testResult, setTestResult] = useState<{ status: 'idle' | 'testing' | 'valid' | 'invalid'; message?: string }>({ status: 'idle' });

  // Fetch keys
  async function loadKeys() {
    try {
      const res = await fetch('/api/keys');
      if (res.ok) {
        const data = await res.json();
        setKeys(data);
      }
    } catch (e) {
      toast.error('Failed to load API keys.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadKeys();
  }, []);

  const getSavedKeyForProvider = (providerId: string) => {
    return keys.find(k => k.provider === providerId);
  };

  // Open edit modal
  const openEditModal = (provider: ProviderConfig) => {
    setSelectedProvider(provider);
    setKeyValue('');
    setTestResult({ status: 'idle' });
    setIsEditOpen(true);
  };

  // Open delete modal
  const openDeleteModal = (key: ApiKey, providerName: string) => {
    setSelectedKey(key);
    setSelectedProvider({ name: providerName } as any);
    setIsDeleteOpen(false); // Clear older state
    setIsDeleteOpen(true);
  };

  // Test the unsaved key
  const handleTestUnsavedKey = async () => {
    if (!keyValue.trim() || !selectedProvider) return;
    setTestResult({ status: 'testing' });
    
    try {
      const res = await fetch('/api/keys/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider: selectedProvider.id, key: keyValue.trim() })
      });
      const data = await res.json();
      if (data.valid) {
        setTestResult({ status: 'valid' });
        toast.success('API Key is valid!');
      } else {
        setTestResult({ status: 'invalid', message: data.error });
        toast.error('API Key is invalid.');
      }
    } catch (err: any) {
      setTestResult({ status: 'invalid', message: err.message });
      toast.error('Failed to test key.');
    }
  };

  // Test already saved key from the dashboard list
  const handleTestSavedKey = async (keyId: string) => {
    toast.info('Testing saved key...');
    try {
      const res = await fetch('/api/keys/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: keyId })
      });
      const data = await res.json();
      if (data.valid) {
        toast.success('Key is valid ✅');
      } else {
        toast.error(`Key is invalid ❌: ${data.error || 'Check details'}`);
      }
    } catch (err) {
      toast.error('Failed to verify saved key.');
    }
  };

  // Save key
  const handleSaveKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!keyValue.trim() || !selectedProvider) return;
    setIsSubmitting(true);

    try {
      const res = await fetch('/api/keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider: selectedProvider.id, key: keyValue.trim() })
      });
      if (res.ok) {
        toast.success('API Key saved successfully.');
        setIsEditOpen(false);
        loadKeys();
      } else {
        const data = await res.json();
        toast.error(`Failed to save key: ${data.error}`);
      }
    } catch (err) {
      toast.error('Failed to submit API key.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete key
  const handleDeleteKey = async () => {
    if (!selectedKey) return;
    setIsSubmitting(true);

    try {
      const res = await fetch(`/api/keys?id=${selectedKey.id}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        toast.success('API Key removed.');
        setIsDeleteOpen(false);
        loadKeys();
      } else {
        const data = await res.json();
        toast.error(`Error deleting key: ${data.error}`);
      }
    } catch (err) {
      toast.error('Failed to delete key.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Toggle active switch
  const handleToggleActive = async (keyId: string, currentStatus: boolean) => {
    try {
      const res = await fetch('/api/keys', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: keyId, is_active: !currentStatus })
      });
      if (res.ok) {
        toast.success(`Key ${!currentStatus ? 'enabled' : 'disabled'}.`);
        loadKeys();
      } else {
        toast.error('Failed to toggle key status.');
      }
    } catch (err) {
      toast.error('Failed to update status.');
    }
  };

  return (
    <div className="space-y-8 select-none">
      
      {/* Title */}
      <div>
        <h1 className="font-inter text-2xl font-bold tracking-tight text-star">
          API KEYS MANAGER
        </h1>
        <p className="text-xs text-dim font-inter mt-1">
          Store your API keys locally on the server using AES-256-GCM encryption. Keys are sent directly to providers.
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="skeleton-shimmer h-[180px] rounded-2xl border border-border opacity-60"></div>
          ))}
        </div>
      ) : (
        /* Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {PROVIDERS.map((provider) => {
            const savedKey = getSavedKeyForProvider(provider.id);
            return (
              <KeyCard
                key={provider.id}
                provider={provider}
                savedKey={savedKey}
                onEdit={() => openEditModal(provider)}
                onTest={() => savedKey && handleTestSavedKey(savedKey.id)}
                onToggleActive={() => savedKey && handleToggleActive(savedKey.id, savedKey.is_active)}
                onDelete={() => savedKey && openDeleteModal(savedKey, provider.name)}
              />
            );
          })}
        </div>
      )}

      {/* Edit/Add Key Modal */}
      <Modal
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        title={selectedProvider ? `ADD KEY FOR ${selectedProvider.name.toUpperCase()}` : 'ADD KEY'}
      >
        <form onSubmit={handleSaveKey} className="space-y-4">
          <div className="space-y-1">
            <label className="text-[10px] font-mono font-bold tracking-wider text-dim uppercase">
              API key value
            </label>
            <input
              type="password"
              placeholder="Paste your key here..."
              value={keyValue}
              onChange={(e) => setKeyValue(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-border bg-void text-star text-sm focus:border-pulsar outline-none font-mono shadow-sm"
              required
            />
          </div>

          {/* Test connection panel */}
          {testResult.status !== 'idle' && (
            <div className={`p-3 rounded-xl text-xs font-mono border ${
              testResult.status === 'testing'
                ? 'bg-blue-500/10 border-blue-500/20 text-blue-600'
                : testResult.status === 'valid'
                ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-600'
                : 'bg-red-500/10 border-red-500/20 text-red-600'
            }`}>
              {testResult.status === 'testing' && 'Testing credentials...'}
              {testResult.status === 'valid' && '✅ API key successfully validated.'}
              {testResult.status === 'invalid' && `❌ Verification failed: ${testResult.message}`}
            </div>
          )}

          {/* Modal Footer Controls */}
          <div className="flex justify-between items-center pt-2">
            <button
              type="button"
              onClick={handleTestUnsavedKey}
              disabled={!keyValue.trim() || testResult.status === 'testing'}
              className="px-4 py-2 rounded-xl border border-border hover:border-pulsar text-xs font-mono font-bold text-pulsar tracking-wider transition-colors cursor-pointer disabled:opacity-30 bg-void shadow-sm"
            >
              TEST CONNECTION
            </button>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setIsEditOpen(false)}
                className="px-4 py-2 rounded-xl border border-border hover:bg-nebula text-xs font-mono font-bold text-star tracking-wider cursor-pointer bg-void shadow-sm"
              >
                CANCEL
              </button>
              <button
                type="submit"
                disabled={isSubmitting || !keyValue.trim()}
                className="px-4 py-2 rounded-xl bg-star text-void text-xs font-mono font-bold tracking-wider cursor-pointer hover:bg-star/90 disabled:opacity-50 shadow-sm"
              >
                {isSubmitting ? 'SAVING...' : 'SAVE'}
              </button>
            </div>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        title="DELETE API KEY"
      >
        <div className="space-y-4">
          <p className="text-sm font-inter text-star leading-relaxed">
            Are you sure you want to permanently delete your saved key for <span className="font-bold text-star">{selectedProvider?.name}</span>?
          </p>

          <p className="text-xs text-dim">
            This will disable chat functionality for this provider until a new key is added. It cannot be undone.
          </p>

          <div className="flex justify-end gap-2 pt-2">
            <button
              onClick={() => setIsDeleteOpen(false)}
              className="px-4 py-2 rounded-xl border border-border hover:bg-nebula text-xs font-mono font-bold text-star tracking-wider cursor-pointer bg-void shadow-sm"
            >
              CANCEL
            </button>
            <button
              onClick={handleDeleteKey}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl bg-supernova text-void hover:bg-supernova/90 text-xs font-mono font-bold tracking-wider cursor-pointer shadow-sm"
            >
              {isSubmitting ? 'DELETING...' : 'DELETE'}
            </button>
          </div>
        </div>
      </Modal>

    </div>
  );
}
