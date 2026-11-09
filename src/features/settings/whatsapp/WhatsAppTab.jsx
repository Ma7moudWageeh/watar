import React from 'react';
import { AlertTriangle, CheckCircle2, X, MessageSquare, Save } from 'lucide-react';

export function WhatsAppTab({ templatesHook }) {
  const {
    waTemplates,
    setWaTemplates,
    waMsg,
    setWaMsg,
    waSaving,
    handleSaveWaTemplates,
  } = templatesHook;

  return (
    <div className="space-y-6">
      {/* Toast */}
      {waMsg.text && (
        <div
          className={`p-4 rounded-xl border text-sm flex items-center justify-between ${
            waMsg.type === 'error'
              ? 'bg-red-500/10 border-red-500/30 text-red-400'
              : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
          }`}
        >
          <div className="flex items-center gap-2">
            {waMsg.type === 'error' ? (
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            )}
            <span>{waMsg.text}</span>
          </div>
          <button
            onClick={() => setWaMsg({ type: '', text: '' })}
            className="text-slate-400 hover:text-white ml-2"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Variables guide panel */}
      <div className="card p-5 bg-brand-panel border-[#2a2c2c]">
        <div className="flex items-start gap-3">
          <div className="p-2.5 bg-[#25D366]/10 rounded-lg border border-[#25D366]/20 flex-shrink-0">
            <MessageSquare className="w-5 h-5 text-[#25D366]" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-sm font-bold text-white mb-1">Available Dynamic Variables</h3>
            <p className="text-xs text-slate-400 mb-3">
              These placeholder tags will be dynamically replaced with the member's real details when sending.
            </p>
            <div className="flex flex-wrap gap-2">
              {[
                { tag: '{name}', label: 'Client Name' },
                { tag: '{days}', label: 'Remaining Days' },
                { tag: '{package}', label: 'Package Name' },
              ].map(({ tag, label }) => (
                <div
                  key={tag}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#202222] border border-[#2a2c2c] rounded-lg"
                >
                  <code className="text-[#25D366] font-mono text-xs font-bold">{tag}</code>
                  <span className="text-slate-400 text-xs">·</span>
                  <span className="text-slate-300 text-xs">{label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Template cards */}
      <div className="card bg-brand-panel border-[#2a2c2c] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#2a2c2c]">
          <h2 className="text-xl font-semibold text-white">WhatsApp Message Templates</h2>
          <p className="text-slate-400 text-sm mt-0.5">Customize the messages sent to members for key events.</p>
        </div>

        <div className="p-6 space-y-6">
          {[
            {
              key: 'wa_template_birthday',
              label: 'Birthday Celebration Template',
              placeholder: 'Enter birthday greetings template...',
              accent: 'text-yellow-400',
              border: 'focus:border-yellow-400 focus:ring-1 focus:ring-yellow-400/20',
            },
            {
              key: 'wa_template_expiring',
              label: 'Expiring Membership Reminder',
              placeholder: 'Enter expiring soon reminder template...',
              accent: 'text-orange-500',
              border: 'focus:border-orange-500 focus:ring-1 focus:ring-orange-500/20',
            },
            {
              key: 'wa_template_expired',
              label: 'Expired Membership Notice',
              placeholder: 'Enter expired membership notice template...',
              accent: 'text-rose-500',
              border: 'focus:border-rose-500 focus:ring-1 focus:ring-rose-500/20',
            },
            {
              key: 'wa_template_welcome',
              label: 'New Member Welcome Template',
              placeholder: 'Enter new client welcome template...',
              accent: 'text-white',
              border: 'focus:border-white/60 focus:ring-1 focus:ring-white/10',
            },
          ].map(({ key, label, placeholder, accent, border }) => (
            <div key={key} className="space-y-2">
              <label className={`text-[10px] font-bold uppercase tracking-widest ${accent}`}>
                {label}
              </label>
              <textarea
                rows={4}
                value={waTemplates[key]}
                onChange={(e) => setWaTemplates((prev) => ({ ...prev, [key]: e.target.value }))}
                placeholder={placeholder}
                className={`w-full px-4 py-3 bg-[#161717] border border-[#2a2c2c] rounded-xl text-white text-sm outline-none resize-none transition-colors placeholder:text-slate-600 ${border}`}
              />
            </div>
          ))}

          <div className="flex justify-end pt-2 border-t border-[#2a2c2c]">
            <button
              onClick={handleSaveWaTemplates}
              disabled={waSaving}
              className="flex items-center gap-2 px-6 py-2.5 bg-[#25D366] hover:bg-[#1da854] disabled:opacity-50 text-white font-semibold rounded-xl shadow transition-colors"
            >
              <Save className="w-4 h-4" />
              {waSaving ? 'Saving…' : 'Save Templates'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
