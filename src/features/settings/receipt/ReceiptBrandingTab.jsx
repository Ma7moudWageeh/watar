import React from 'react';
import { Printer, Upload, Trash2, Save, CheckCircle2, AlertCircle } from 'lucide-react';

const PAPER_SIZE_OPTIONS = [
  { id: '80mm', title: '80mm Thermal', desc: 'Standard POS roll (default)' },
  { id: '58mm', title: '58mm Thermal', desc: 'Compact portable roll' },
  { id: 'A5', title: 'A5 Sheet', desc: 'Half-page office print' },
  { id: 'A4', title: 'A4 Dual Copy', desc: 'Member + Gym archive copy' }
];

export function ReceiptBrandingTab({ receiptBrandingHook, isOwner }) {
  if (!isOwner) return null;

  const {
    branding,
    setBranding,
    loading,
    saving,
    logoBusy,
    msg,
    handleSaveReceiptBranding,
    handleUploadLogo,
    handleRemoveLogo
  } = receiptBrandingHook;

  const isThermal = branding.paperSize === '80mm' || branding.paperSize === '58mm';
  const displayGymName = (branding.gymName || '').trim() || 'Gym Pro';
  const displayContact = (branding.gymContact || '').trim();

  const renderPreviewCopy = (copyBadge) => (
    <div
      className={`bg-white text-neutral-900 rounded-lg border border-neutral-300 shadow-sm mx-auto ${
        branding.paperSize === '58mm'
          ? 'max-w-[215px] p-3 text-[11px]'
          : branding.paperSize === '80mm'
            ? 'max-w-[275px] p-3.5 text-xs'
            : 'w-full p-4 text-xs'
      }`}
    >
      <div className="flex items-start justify-between gap-2 border-b border-dashed border-neutral-300 pb-2 mb-2">
        <div className={isThermal ? 'w-full text-center' : ''}>
          {branding.logoDataUri && isThermal && (
            <img
              src={branding.logoDataUri}
              alt="Receipt Logo Preview"
              className="w-10 h-10 object-contain mx-auto mb-1"
              style={{ filter: 'grayscale(100%) contrast(160%)' }}
            />
          )}
          <p className="font-bold text-sm uppercase tracking-tight">{displayGymName}</p>
          {displayContact && <p className="text-[11px] text-neutral-600">{displayContact}</p>}
          <p className="text-[10px] text-neutral-500 mt-0.5">Receipt #1042 | 07/11/2026</p>
        </div>

        {!isThermal && (
          <div className="flex items-center gap-2 shrink-0">
            {copyBadge && (
              <span className="text-[9px] font-bold uppercase px-2 py-0.5 border border-neutral-800 rounded-full">
                {copyBadge}
              </span>
            )}
            {branding.logoDataUri && (
              <img
                src={branding.logoDataUri}
                alt="Receipt Logo Preview"
                className="w-10 h-10 object-contain"
              />
            )}
          </div>
        )}
      </div>

      <div className="bg-neutral-100 rounded px-2.5 py-1.5 mb-2 flex items-center justify-between">
        <div>
          <p className="font-semibold">Monthly Membership</p>
          <p className="text-[10px] text-neutral-500">07/11/2026 -&gt; 07/12/2026</p>
        </div>
        <span className="font-bold text-neutral-900">500.00 EGP</span>
      </div>

      <div className="space-y-1 text-[11px] text-neutral-700 border-b border-neutral-200 pb-2 mb-2">
        <div className="flex justify-between"><span>Member</span><span>Ahmed Hassan</span></div>
        <div className="flex justify-between"><span>Status</span><span className="font-semibold">Fully Paid</span></div>
      </div>

      <p className="text-[10px] text-center font-semibold text-neutral-500">Powered by Gym Pro</p>
    </div>
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="card p-6 bg-brand-panel border-[#2a2c2c] space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-brand-accent/10 border border-brand-accent/30 flex items-center justify-center text-brand-accent">
            <Printer className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">Receipt Branding & Paper Size</h3>
            <p className="text-xs text-slate-400">Customize printed receipts and thermal roll width.</p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Gym Name on Receipt
            </label>
            <input
              type="text"
              value={branding.gymName}
              onChange={(e) => setBranding((prev) => ({ ...prev, gymName: e.target.value }))}
              placeholder="Gym Pro (leave blank for default)"
              disabled={loading}
              className="w-full bg-[#111111] border border-[#2a2c2c] focus:border-brand-accent rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Phone / Social / Address Contact
            </label>
            <input
              type="text"
              value={branding.gymContact}
              onChange={(e) => setBranding((prev) => ({ ...prev, gymContact: e.target.value }))}
              placeholder="e.g. 01033414115 | @mygym"
              disabled={loading}
              className="w-full bg-[#111111] border border-[#2a2c2c] focus:border-brand-accent rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Gym Receipt Logo (PNG, JPG, WebP up to 2 MB)
            </label>
            <div className="flex items-center gap-3 flex-wrap">
              <button
                type="button"
                disabled={logoBusy || loading}
                onClick={handleUploadLogo}
                className="px-4 py-2 rounded-xl bg-[#202222] hover:bg-[#2a2d2d] border border-[#343737] text-sm font-medium text-white flex items-center gap-2 disabled:opacity-50"
              >
                <Upload className="w-4 h-4 text-brand-accent" />
                {logoBusy ? 'Processing...' : branding.logoDataUri ? 'Replace Logo' : 'Upload Logo'}
              </button>
              {branding.logoDataUri && (
                <button
                  type="button"
                  disabled={logoBusy || loading}
                  onClick={handleRemoveLogo}
                  className="px-4 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-sm font-medium text-red-300 flex items-center gap-2 disabled:opacity-50"
                >
                  <Trash2 className="w-4 h-4" />
                  Remove Logo
                </button>
              )}
              {branding.logoFilename && (
                <span className="text-xs text-slate-400">{branding.logoFilename}</span>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Receipt Paper Format
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              {PAPER_SIZE_OPTIONS.map((opt) => {
                const selected = branding.paperSize === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setBranding((prev) => ({ ...prev, paperSize: opt.id }))}
                    className={`text-left p-3 rounded-xl border transition-colors ${
                      selected
                        ? 'bg-brand-accent/10 border-brand-accent text-white'
                        : 'bg-[#111111] border-[#2a2c2c] text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    <div className="text-sm font-bold">{opt.title}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">{opt.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {msg.text && (
          <div
            className={`rounded-xl px-3.5 py-2.5 text-xs border flex items-center gap-2 ${
              msg.type === 'success'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                : 'bg-red-500/10 border-red-500/30 text-red-300'
            }`}
          >
            {msg.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
            <span>{msg.text}</span>
          </div>
        )}

        <button
          type="button"
          disabled={saving || loading}
          onClick={handleSaveReceiptBranding}
          className="w-full py-2.5 px-4 rounded-xl bg-brand-accent hover:bg-[#b8e600] text-black font-bold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Receipt Settings'}
        </button>
      </div>

      <div className="card p-6 bg-brand-panel border-[#2a2c2c] space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-bold text-white uppercase tracking-wider">Live Print Preview</h4>
          <span className="text-xs px-2.5 py-1 rounded-full bg-[#202222] text-brand-accent font-semibold border border-[#2a2c2c]">
            {branding.paperSize}
          </span>
        </div>

        <div className="bg-[#111111] border border-[#2a2c2c] rounded-xl p-5 space-y-3 overflow-auto max-h-[520px]">
          {branding.paperSize === 'A4' ? (
            <>
              {renderPreviewCopy('Member Copy')}
              <div className="border-t-2 border-dashed border-slate-500 my-2 text-center">
                <span className="text-[10px] uppercase tracking-widest text-slate-400 bg-[#111111] px-2">
                  Cut Here
                </span>
              </div>
              {renderPreviewCopy('Gym Archive Copy')}
            </>
          ) : (
            renderPreviewCopy(null)
          )}
        </div>
      </div>
    </div>
  );
}
