import React from 'react';
import { Printer, Upload, Trash2, Save, CheckCircle2, AlertCircle } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import watarReceipt1Bit from '../../../assets/branding/watar-logo-1bit-black.png';

const PAPER_SIZE_IDS = ['80mm', '58mm', 'A5', 'A4'];

export function ReceiptBrandingTab({ receiptBrandingHook, isOwner }) {
  const { t } = useLanguage();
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
    handleRemoveLogo,
  } = receiptBrandingHook;

  const isThermal = branding.paperSize === '80mm' || branding.paperSize === '58mm';
  const displayGymName = (branding.gymName || '').trim() || 'WATAR';
  const displayContact = (branding.gymContact || '').trim();
  const previewLogoSrc = branding.logoDataUri || watarReceipt1Bit;

  const renderPreviewCopy = (copyBadge) => (
    <div
      className={`bg-white text-neutral-900 rounded-lg border border-neutral-300 mx-auto ${
        branding.paperSize === '58mm'
          ? 'max-w-[215px] p-3 text-[11px]'
          : branding.paperSize === '80mm'
            ? 'max-w-[275px] p-3.5 text-xs'
            : 'w-full p-4 text-xs'
      }`}
    >
      <div className="flex items-start justify-between gap-2 border-b border-dashed border-neutral-300 pb-2 mb-2">
        <div className={isThermal ? 'w-full text-center' : ''}>
          {previewLogoSrc && isThermal && (
            <img
              src={previewLogoSrc}
              alt="Receipt Logo Preview"
              className="w-10 h-10 object-contain mx-auto mb-1"
              style={{ filter: 'grayscale(100%) contrast(160%)' }}
            />
          )}
          <p className="font-bold text-sm uppercase tracking-tight">{displayGymName}</p>
          {displayContact && <p className="text-[11px] text-neutral-600" dir="ltr">{displayContact}</p>}
          <p className="text-[10px] text-neutral-500 mt-0.5 watar-numeric">{t('settings.receipt.previewReceiptMeta')}</p>
        </div>

        {!isThermal && (
          <div className="flex items-center gap-2 shrink-0">
            {copyBadge && (
              <span className="text-[9px] font-bold uppercase px-2 py-0.5 border border-neutral-800 rounded-full">
                {copyBadge}
              </span>
            )}
            {previewLogoSrc && (
              <img
                src={previewLogoSrc}
                alt="Receipt Logo Preview"
                className="w-10 h-10 object-contain"
              />
            )}
          </div>
        )}
      </div>

      <div className="bg-neutral-100 rounded px-2.5 py-1.5 mb-2 flex items-center justify-between">
        <div>
          <p className="font-semibold">{t('settings.receipt.previewPlan')}</p>
          <p className="text-[10px] text-neutral-500 watar-numeric" dir="ltr">07/11/2026 -&gt; 07/12/2026</p>
        </div>
        <span className="font-bold text-neutral-900 watar-numeric">500.00 {t('common.currency')}</span>
      </div>

      <div className="space-y-1 text-[11px] text-neutral-700 border-b border-neutral-200 pb-2 mb-2">
        <div className="flex justify-between">
          <span>{t('settings.receipt.previewMemberLabel')}</span>
          <span>{t('settings.receipt.previewMemberName')}</span>
        </div>
        <div className="flex justify-between">
          <span>{t('settings.receipt.previewStatusLabel')}</span>
          <span className="font-semibold">{t('settings.receipt.previewStatusValue')}</span>
        </div>
      </div>

      <p className="text-[10px] text-center font-semibold text-neutral-600" dir="ltr">Powered by WATAR</p>
    </div>
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="card p-6 space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#202222] border border-[#2A2C2C] flex items-center justify-center text-[#CCFF00]">
            <Printer className="w-5 h-5" strokeWidth={2} />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">{t('settings.receipt.title')}</h3>
            <p className="text-xs text-[#868989]">{t('settings.receipt.subtitle')}</p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#B4B8B8] mb-1.5">
              {t('settings.receipt.gymNameLabel')}
            </label>
            <input
              type="text"
              value={branding.gymName}
              onChange={(e) => setBranding((prev) => ({ ...prev, gymName: e.target.value }))}
              placeholder={t('settings.receipt.gymNamePlaceholder')}
              disabled={loading}
              className="w-full bg-[#111111] border border-[#2A2C2C] focus:border-[#CCFF00] rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#B4B8B8] mb-1.5">
              {t('settings.receipt.contactLabel')}
            </label>
            <input
              type="text"
              value={branding.gymContact}
              onChange={(e) => setBranding((prev) => ({ ...prev, gymContact: e.target.value }))}
              placeholder={t('settings.receipt.contactPlaceholder')}
              disabled={loading}
              className="w-full bg-[#111111] border border-[#2A2C2C] focus:border-[#CCFF00] rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#B4B8B8] mb-1.5">
              {t('settings.receipt.logoLabel')}
            </label>
            <div className="flex items-center gap-3 flex-wrap">
              <button
                type="button"
                disabled={logoBusy || loading}
                onClick={handleUploadLogo}
                className="px-4 py-2 rounded-xl bg-[#202222] hover:bg-[#2A2C2C] border border-[#2A2C2C] text-sm font-medium text-white flex items-center gap-2 disabled:opacity-50"
              >
                <Upload className="w-4 h-4 text-[#CCFF00]" strokeWidth={2} />
                {logoBusy
                  ? t('common.actions.processing')
                  : branding.logoDataUri
                    ? t('settings.receipt.replaceLogo')
                    : t('settings.receipt.uploadLogo')}
              </button>
              {branding.logoDataUri && (
                <button
                  type="button"
                  disabled={logoBusy || loading}
                  onClick={handleRemoveLogo}
                  className="px-4 py-2 rounded-xl bg-[#F43F5E]/10 hover:bg-[#F43F5E]/20 border border-[#F43F5E]/30 text-sm font-medium text-[#F43F5E] flex items-center gap-2 disabled:opacity-50"
                >
                  <Trash2 className="w-4 h-4" strokeWidth={2} />
                  {t('settings.receipt.removeLogo')}
                </button>
              )}
              {branding.logoFilename && (
                <span className="text-xs text-[#868989]" dir="ltr">{branding.logoFilename}</span>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#B4B8B8] mb-2">
              {t('settings.receipt.paperFormatLabel')}
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              {PAPER_SIZE_IDS.map((sizeId) => {
                const selected = branding.paperSize === sizeId;
                return (
                  <button
                    key={sizeId}
                    type="button"
                    onClick={() => setBranding((prev) => ({ ...prev, paperSize: sizeId }))}
                    className={`text-start p-3 rounded-xl transition-colors ${
                      selected
                        ? 'bg-[#202222] border-2 border-[#CCFF00] text-white'
                        : 'bg-[#111111] border border-[#2A2C2C] text-[#B4B8B8] hover:border-[#363939]'
                    }`}
                  >
                    <div className="text-sm font-bold">{t(`settings.receipt.sizes.${sizeId}Title`)}</div>
                    <div className="text-[11px] text-[#868989] mt-0.5">{t(`settings.receipt.sizes.${sizeId}Desc`)}</div>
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
                ? 'bg-[#10B981]/10 border-[#10B981]/30 text-[#10B981]'
                : 'bg-[#F43F5E]/10 border-[#F43F5E]/30 text-[#F43F5E]'
            }`}
          >
            {msg.type === 'success'
              ? <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={2} />
              : <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={2} />}
            <span>{msg.text}</span>
          </div>
        )}

        <button
          type="button"
          disabled={saving || loading}
          onClick={handleSaveReceiptBranding}
          className="w-full py-2.5 px-4 rounded-xl bg-[#CCFF00] hover:bg-[#b8e600] text-[#111111] font-bold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
        >
          <Save className="w-4 h-4" strokeWidth={2} />
          {saving ? t('common.actions.saving') : t('settings.receipt.saveBtn')}
        </button>
      </div>

      <div className="card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-bold text-white uppercase tracking-wider">
            {t('settings.receipt.previewTitle')}
          </h4>
          <span className="text-xs px-2.5 py-1 rounded-full bg-[#202222] text-[#CCFF00] font-semibold border border-[#2A2C2C] watar-numeric">
            {branding.paperSize}
          </span>
        </div>

        <div className="bg-[#111111] border border-[#2A2C2C] rounded-xl p-5 space-y-3 overflow-auto max-h-[520px]">
          {branding.paperSize === 'A4' ? (
            <>
              {renderPreviewCopy(t('settings.receipt.previewMemberCopy'))}
              <div className="border-t-2 border-dashed border-[#363939] my-2 text-center">
                <span className="text-[10px] uppercase tracking-widest text-[#868989] bg-[#111111] px-2">
                  {t('settings.receipt.previewCutHere')}
                </span>
              </div>
              {renderPreviewCopy(t('settings.receipt.previewArchiveCopy'))}
            </>
          ) : (
            renderPreviewCopy(null)
          )}
        </div>
      </div>
    </div>
  );
}
