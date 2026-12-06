import { useState, useCallback } from 'react';
import { KeyRound, Eye, EyeOff, ExternalLink, Trash2, Check, ShieldCheck, HardDrive, Search } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@project/components/ui/dialog';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Badge } from '@project/components/ui/badge';
import { ScrollArea } from '@project/components/ui/scroll-area';
import { Separator } from '@project/components/ui/separator';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@project/components/ui/alert-dialog';
import { cn } from '@project/components/lib/utils';
import { toast } from 'sonner';
import { validateKey } from '@/lib/ai';

// ── Provider definitions ────────────────────────────────────────────────────

interface Provider {
  id: string;
  name: string;
  description: string;
  keyUrl: string;
  keyPrefix?: string;
  tier: 'free' | 'credits' | 'paid';
}

const PROVIDERS: Provider[] = [
  // 🟩 Free
  { id: 'groq', name: 'Groq', description: 'Fully free, high-speed inference; no CC required.', keyUrl: 'https://console.groq.com/keys', keyPrefix: 'gsk_', tier: 'free' },
  { id: 'gemini', name: 'Google Gemini (AI Studio)', description: 'Permanent free tier; no CC required.', keyUrl: 'https://aistudio.google.com/app/apikey', keyPrefix: 'AI', tier: 'free' },
  { id: 'mistral', name: 'Mistral', description: '~1B tokens/month free; phone verification only.', keyUrl: 'https://console.mistral.ai/api-keys', tier: 'free' },
  { id: 'huggingface', name: 'Hugging Face', description: 'Free access to many serverless models; no CC required.', keyUrl: 'https://huggingface.co/login?next=%2Fsettings%2Ftokens', keyPrefix: 'hf_', tier: 'free' },
  { id: 'nvidia', name: 'NVIDIA NIM', description: '91 free endpoints for developers; no CC (developer program).', keyUrl: 'https://build.nvidia.com/api-keys', keyPrefix: 'nvapi-', tier: 'free' },
  { id: 'cerebras', name: 'Cerebras', description: '1M tokens/day free; no CC required.', keyUrl: 'https://inference.cerebras.ai/api-keys', tier: 'free' },
  { id: 'cloudflare', name: 'Cloudflare Workers AI', description: 'Free neurons/day; no CC required.', keyUrl: 'https://dash.cloudflare.com', tier: 'free' },
  { id: 'github', name: 'GitHub Models', description: 'GPT-4o, Grok-3, etc., with free daily limits; no CC.', keyUrl: 'https://github.com/settings/tokens', keyPrefix: 'ghp_', tier: 'free' },
  { id: 'openrouter', name: 'OpenRouter', description: 'Free models (Qwen, LLaMA, Gemma, Mistral, DeepSeek); no CC, no billing required.', keyUrl: 'https://openrouter.ai/keys', keyPrefix: 'sk-or-', tier: 'free' },
  { id: 'deepseek', name: 'DeepSeek', description: 'Free tokens + extremely cheap usage; no CC required.', keyUrl: 'https://platform.deepseek.com/api-keys', keyPrefix: 'sk-', tier: 'free' },
  { id: 'sambanova', name: 'SambaNova', description: 'Free credits + free tier; no CC required.', keyUrl: 'https://cloud.sambanova.ai/api-keys', tier: 'free' },
  { id: 'cohere', name: 'Cohere', description: '1,000 calls/month free (renews monthly); no CC, no trial required.', keyUrl: 'https://dashboard.cohere.com/api-keys', tier: 'free' },
  { id: 'zhipu', name: 'Z.AI / GLM (BigModel)', description: 'Free models: GLM-4.7-Flash, GLM-4.5-Flash, vision variants; rate-limited.', keyUrl: 'https://open.bigmodel.cn/usercenter/apikeys', tier: 'free' },
  // 🟨 Credits
  { id: 'fireworks', name: 'Fireworks AI', description: '~$1 free credit; CC not required for initial use.', keyUrl: 'https://fireworks.ai/console/api-keys', tier: 'credits' },
  { id: 'xai', name: 'xAI (Grok)', description: '$25 signup credits; CC not required initially.', keyUrl: 'https://console.x.ai/api-keys', tier: 'credits' },
  { id: 'ai21', name: 'AI21 Labs', description: 'Free trial credits; CC not required until trial ends.', keyUrl: 'https://studio.ai21.com/account/api-key', tier: 'credits' },
  // 🟥 Paid
  { id: 'openai', name: 'OpenAI', description: 'Free tier effectively unusable; $5 deposit required.', keyUrl: 'https://platform.openai.com/api-keys', keyPrefix: 'sk-', tier: 'paid' },
  { id: 'anthropic', name: 'Anthropic', description: 'No permanent free tier; trial credits require billing.', keyUrl: 'https://console.anthropic.com/settings/keys', keyPrefix: 'sk-ant-', tier: 'paid' },
  { id: 'together', name: 'Together AI', description: 'No free tier; $5 minimum deposit.', keyUrl: 'https://api.together.ai/settings/api-keys', tier: 'paid' },
  { id: 'replicate', name: 'Replicate', description: 'Requires credit card for running models.', keyUrl: 'https://replicate.com/account/api-tokens', keyPrefix: 'r8_', tier: 'paid' },
];

const TIER_META = {
  free:    { label: '🟩 Truly Free / Permanent Free Tier', badge: 'Free', badgeClass: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800' },
  credits: { label: '🟨 Free Credits (Limited Trial)', badge: 'Credits', badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300 border-amber-200 dark:border-amber-800' },
  paid:    { label: '🟥 No Free Tier (CC Required)', badge: 'Paid', badgeClass: 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300 border-red-200 dark:border-red-800' },
};

// ── Storage helpers ──────────────────────────────────────────────────────────

const STORAGE_PREFIX = 'gragazin-apikey-';

function getStoredKey(providerId: string): string {
  return localStorage.getItem(STORAGE_PREFIX + providerId) ?? '';
}

function setStoredKey(providerId: string, key: string) {
  if (key.trim()) localStorage.setItem(STORAGE_PREFIX + providerId, key.trim());
  else localStorage.removeItem(STORAGE_PREFIX + providerId);
}

function getAllStoredKeys(): Record<string, string> {
  const keys: Record<string, string> = {};
  PROVIDERS.forEach(p => {
    const k = getStoredKey(p.id);
    if (k) keys[p.id] = k;
  });
  return keys;
}

function clearAllKeys() {
  PROVIDERS.forEach(p => localStorage.removeItem(STORAGE_PREFIX + p.id));
}

// Legacy compat
const LEGACY_KEY = 'lexical-openai-key';
export function getOpenAIKey(): string | null {
  return getStoredKey('openai') || localStorage.getItem(LEGACY_KEY);
}

// ── Provider Row ─────────────────────────────────────────────────────────────

function ProviderRow({ provider, storedKey, onSave }: {
  provider: Provider;
  storedKey: string;
  onSave: (id: string, key: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(storedKey);
  const [show, setShow] = useState(false);
  const [testing, setTesting] = useState(false);
  const hasKey = !!storedKey;
  const tierMeta = TIER_META[provider.tier];

  const handleTest = async () => {
    setTesting(true);
    try {
      const { valid, error } = await validateKey(provider.id);
      if (valid) toast.success(`✅ ${provider.name} key is working!`);
      else toast.error(`❌ ${provider.name}: ${error}`);
    } catch { toast.error('Test failed'); }
    finally { setTesting(false); }
  };

  const handleSave = () => {
    onSave(provider.id, value);
    setEditing(false);
    setShow(false);
  };

  const handleRemove = () => {
    onSave(provider.id, '');
    setValue('');
    setEditing(false);
    setShow(false);
  };

  return (
    <div className={cn(
      'rounded-xl border p-4 transition-all',
      hasKey
        ? 'border-emerald-300 dark:border-emerald-700 bg-emerald-50/50 dark:bg-emerald-950/20'
        : 'border-border bg-card hover:bg-muted/30'
    )}>
      {/* Header */}
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-sm font-semibold text-foreground">{provider.name}</h3>
            <Badge variant="outline" className={cn('text-[9px] px-1.5 h-4 font-semibold border', tierMeta.badgeClass)}>
              {tierMeta.badge}
            </Badge>
            {hasKey && (
              <Badge variant="outline" className="text-[9px] px-1.5 h-4 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-400 gap-0.5">
                <Check className="h-2.5 w-2.5" /> Saved
              </Badge>
            )}
          </div>
          <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{provider.description}</p>
        </div>

        <a href={provider.keyUrl} target="_blank" rel="noopener noreferrer"
          className="shrink-0 inline-flex items-center gap-1 text-[10px] text-primary hover:underline font-medium mt-0.5">
          Get Key <ExternalLink className="h-2.5 w-2.5" />
        </a>
      </div>

      {/* Key input */}
      {editing ? (
        <div className="flex gap-2 mt-2">
          <div className="flex-1 relative">
            <Input
              type={show ? 'text' : 'password'}
              value={value}
              onChange={e => setValue(e.target.value)}
              placeholder={provider.keyPrefix ? `${provider.keyPrefix}...` : 'Paste API key…'}
              className="h-8 text-xs font-mono pr-8"
              onKeyDown={e => e.key === 'Enter' && handleSave()}
              autoFocus
            />
            <button onClick={() => setShow(s => !s)}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
              {show ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
            </button>
          </div>
          <Button size="sm" className="h-8 text-xs gap-1" onClick={handleSave}>
            <Check className="h-3 w-3" /> Save
          </Button>
          {hasKey && (
            <Button size="sm" variant="destructive" className="h-8 text-xs gap-1" onClick={handleRemove}>
              <Trash2 className="h-3 w-3" />
            </Button>
          )}
          <Button size="sm" variant="ghost" className="h-8 text-xs" onClick={() => { setEditing(false); setValue(storedKey); setShow(false); }}>
            Cancel
          </Button>
        </div>
      ) : (
        <div className="flex items-center gap-2 mt-2">
          {hasKey ? (
            <>
              <code className="text-[10px] font-mono text-muted-foreground bg-muted/50 px-2 py-1 rounded">
                {storedKey.slice(0, 8)}••••••••{storedKey.slice(-4)}
              </code>
              <Button size="sm" variant="ghost" className="h-6 text-[10px] text-muted-foreground" onClick={() => { setEditing(true); setValue(storedKey); }}>
                Edit
              </Button>
              <Button size="sm" variant="ghost" className="h-6 text-[10px] text-muted-foreground" onClick={handleTest} disabled={testing}>
                {testing ? '⏳ Testing…' : '🧪 Test'}
              </Button>
              <Button size="sm" variant="ghost" className="h-6 text-[10px] text-muted-foreground hover:text-destructive" onClick={handleRemove}>
                Remove
              </Button>
            </>
          ) : (
            <Button size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={() => setEditing(true)}>
              <KeyRound className="h-3 w-3" /> Add API Key
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

// ── Main Dialog ──────────────────────────────────────────────────────────────

interface Props { open: boolean; onOpenChange: (v: boolean) => void }

export default function ApiKeySettings({ open, onOpenChange }: Props) {
  const [keys, setKeys] = useState<Record<string, string>>(() => getAllStoredKeys());
  const [search, setSearch] = useState('');

  const savedCount = Object.values(keys).filter(Boolean).length;

  const handleSave = useCallback((id: string, key: string) => {
    setStoredKey(id, key);
    setKeys(prev => {
      const next = { ...prev };
      if (key.trim()) next[id] = key.trim();
      else delete next[id];
      return next;
    });
    if (key.trim()) toast.success(`🔑 ${PROVIDERS.find(p => p.id === id)?.name} key saved locally`);
    else toast.info(`Key removed`);
  }, []);

  const handleClearAll = useCallback(() => {
    clearAllKeys();
    setKeys({});
    toast.success('All API keys cleared from browser');
  }, []);

  const filteredProviders = search
    ? PROVIDERS.filter(p =>
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.description.toLowerCase().includes(search.toLowerCase())
      )
    : PROVIDERS;

  const tiers: Array<'free' | 'credits' | 'paid'> = ['free', 'credits', 'paid'];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[85vh] !grid-rows-none flex flex-col p-0 gap-0 overflow-hidden">
        {/* Header */}
        <DialogHeader className="px-6 pt-5 pb-4 border-b border-border space-y-3 shrink-0">
          <DialogTitle className="flex items-center gap-2 text-lg">
            <KeyRound className="h-5 w-5" />
            🔐 AI API Keys Manager
          </DialogTitle>

          {/* Trust badges */}
          <div className="flex flex-wrap items-center gap-2 text-[10px]">
            <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
              <HardDrive className="h-2.5 w-2.5" /> Stored locally in browser only
            </span>
            <span className="text-muted-foreground">·</span>
            <span className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400">
              <ShieldCheck className="h-2.5 w-2.5" /> Never sent to any server
            </span>
            <span className="text-muted-foreground">·</span>
            <span className="text-muted-foreground">
              Clear browser cache / data to remove all keys
            </span>
          </div>

          {/* Search + stats */}
          <div className="flex items-center gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
              <Input
                placeholder="Search providers…"
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="h-8 pl-8 text-xs"
              />
            </div>
            <Badge variant="secondary" className="text-xs shrink-0">
              {savedCount} / {PROVIDERS.length} keys saved
            </Badge>
          </div>
        </DialogHeader>

        {/* Provider list */}
        <ScrollArea className="flex-1 min-h-0 overflow-y-auto">
          <div className="px-6 py-4 space-y-6">
            {tiers.map(tier => {
              const tierProviders = filteredProviders.filter(p => p.tier === tier);
              if (tierProviders.length === 0) return null;
              const meta = TIER_META[tier];

              return (
                <div key={tier}>
                  <div className="flex items-center gap-2 mb-3">
                    <h2 className="text-sm font-bold text-foreground">{meta.label}</h2>
                    <span className="text-[10px] text-muted-foreground">({tierProviders.length})</span>
                  </div>

                  <div className="space-y-2">
                    {tierProviders.map(provider => (
                      <ProviderRow
                        key={provider.id}
                        provider={provider}
                        storedKey={keys[provider.id] ?? ''}
                        onSave={handleSave}
                      />
                    ))}
                  </div>

                  {tier !== 'paid' && <Separator className="mt-6" />}
                </div>
              );
            })}

            {filteredProviders.length === 0 && (
              <div className="text-center py-12 text-sm text-muted-foreground">
                No providers match your search
              </div>
            )}
          </div>
        </ScrollArea>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-border flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button size="sm" variant="destructive" className="h-8 text-xs gap-1.5" disabled={savedCount === 0}>
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear All Keys ({savedCount})
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Clear all API keys?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will remove all {savedCount} saved API keys from your browser. The keys will need to be re-entered.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={handleClearAll}>Clear All</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>

            <span className="text-[10px] text-muted-foreground italic">
              💡 Tip: Green-badge providers are recommended — truly free, no credit card needed
            </span>
          </div>

          <Button variant="outline" size="sm" className="h-8 text-xs" onClick={() => onOpenChange(false)}>
            Done
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
