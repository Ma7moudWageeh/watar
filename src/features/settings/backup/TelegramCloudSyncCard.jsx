import React from 'react';
import {
  AlertTriangle, CheckCircle2, Send, Clock, ShieldCheck, ExternalLink, Loader2, Unlink,
} from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import { formatDateTime } from '../utils/settingsCalculations';

export function TelegramCloudSyncCard({ telegramHook, isOwner }) {
  const { t } = useLanguage();
  const {
    telegramConfig, isTestingTelegram, isSendingCode, isConfirmingCode, isDisconnecting,
    otpSent, otpCode, telegramMsg, setOtpSent, setOtpCode, setTelegramConfig,
    handleOpenOfficialBot, handleSendVerificationCode, handleConfirmVerificationCode,
    handleDisconnectTelegram, handleToggleAutoSync, handleTestTelegramBackup,
  } = telegramHook;

  return (
    <div className="card p-6 bg-brand-panel border-[#2a2c2c] space-y-6 rounded-2xl">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#2a2c2c]">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="p-3 bg-sky-500/10 rounded-xl border border-sky-500/20 flex-shrink-0">
            <Send className="w-6 h-6 text-sky-400 rotate-[-20deg]" />
          </div>
          <div>
            <h3 className="text-lg font-black font-display uppercase tracking-wider text-white">
              {t('settingsBackup.telegram.title')}
            </h3>
            <p className="text-xs text-slate-400 mt-1">{t('settingsBackup.telegram.subtitle')}</p>
            {telegramConfig.pendingSync && (
              <p className="text-xs text-amber-400 mt-1 flex items-center gap-1 font-medium">
                <span>{t('settingsBackup.telegram.pendingNotice')}</span>
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 sm:gap-4 flex-wrap self-start lg:self-center">
          {telegramConfig.pendingSync && (
            <span className="px-3 py-1.5 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center gap-1.5 flex-shrink-0 animate-pulse">
              <Clock className="w-3.5 h-3.5 text-amber-400" />
              <span>{t('settingsBackup.telegram.pendingBadge')}</span>
            </span>
          )}

          {telegramConfig.verified ? (
            <span className="px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1.5 flex-shrink-0">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>{t('settingsBackup.telegram.verifiedBadge')}</span>
            </span>
          ) : (
            <span className="px-3 py-1.5 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center gap-1.5 flex-shrink-0">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              <span>{t('settingsBackup.telegram.unverifiedBadge')}</span>
            </span>
          )}

          {telegramConfig.verified && (
            <div className="flex items-center gap-2.5 bg-[#161717] px-3.5 py-1.5 rounded-xl border border-[#2a2c2c] flex-shrink-0">
              <span className="text-xs font-bold text-slate-300">{t('settingsBackup.telegram.dailyToggle')}</span>
              <button
                type="button" role="switch" dir="ltr" aria-checked={telegramConfig.enabled}
                onClick={handleToggleAutoSync} disabled={!isOwner}
                className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus:outline-none ${telegramConfig.enabled ? 'bg-sky-500' : 'bg-slate-700'}`}
              >
                <span aria-hidden="true" className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white transition ${telegramConfig.enabled ? 'translate-x-5' : 'translate-x-0'}`} />
              </button>
            </div>
          )}
        </div>
      </div>

      {telegramMsg.text && (
        <div className={`p-4 rounded-xl border text-sm flex items-center gap-2.5 ${telegramMsg.type === 'error' ? 'bg-red-500/10 border-red-500/30 text-red-400' : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'}`}>
          {telegramMsg.type === 'error' ? <AlertTriangle className="w-5 h-5 flex-shrink-0" /> : <CheckCircle2 className="w-5 h-5 flex-shrink-0" />}
          <span>{telegramMsg.text}</span>
        </div>
      )}

      {telegramConfig.verified ? (
        <div className="space-y-6">
          <div className="p-4 bg-[#161717] border border-emerald-500/30 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-emerald-500/10 rounded-xl text-emerald-400 border border-emerald-500/20 flex-shrink-0">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">{t('settingsBackup.telegram.verifiedDestination')}</span>
                  <span className="font-mono text-xs font-bold text-emerald-400 px-2.5 py-0.5 bg-[#111111] rounded-lg border border-emerald-500/30 watar-numeric" dir="ltr">
                    {telegramConfig.chatId}
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  {t('settingsBackup.telegram.routedDesc')}
                  {telegramConfig.lastSentDate ? (
                    <span className="block text-slate-400 mt-0.5">
                      {t('settingsBackup.telegram.lastDispatched')}{' '}
                      <strong className="text-slate-300 font-mono watar-numeric" dir="ltr">{formatDateTime(telegramConfig.lastSentDate)}</strong>
                    </span>
                  ) : null}
                </p>
              </div>
            </div>

            <button
              type="button" onClick={handleOpenOfficialBot}
              className="py-1.5 px-3 bg-[#202222] hover:bg-[#2a2c2c] border border-slate-700 hover:border-sky-500/50 text-slate-300 hover:text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 flex-shrink-0"
            >
              <Send className="w-3.5 h-3.5 rotate-[-20deg] text-sky-400" />
              <span>{t('settingsBackup.telegram.botChatBtn')}</span>
              <ExternalLink className="w-3 h-3 opacity-60" />
            </button>
          </div>

          <div className="flex items-center gap-3 flex-wrap pt-1">
            <button
              type="button" onClick={handleTestTelegramBackup} disabled={!isOwner || isTestingTelegram}
              className="py-2.5 px-5 bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-white font-bold text-xs rounded-xl active:scale-[0.99] transition-all flex items-center justify-center gap-2"
            >
              {isTestingTelegram ? (
                <><Loader2 className="w-4 h-4 animate-spin text-white" /><span>{t('settingsBackup.telegram.uploadingBtn')}</span></>
              ) : (
                <><Send className="w-4 h-4 rotate-[-20deg]" /><span>{t('settingsBackup.telegram.testBackupBtn')}</span></>
              )}
            </button>

            <button
              type="button" onClick={handleDisconnectTelegram} disabled={!isOwner || isDisconnecting}
              className="py-2.5 px-4 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 hover:border-red-500/50 text-red-400 font-bold text-xs rounded-xl active:scale-[0.99] transition-all flex items-center justify-center gap-2"
            >
              {isDisconnecting ? (
                <><Loader2 className="w-4 h-4 animate-spin text-red-400" /><span>{t('settingsBackup.telegram.disconnectingBtn')}</span></>
              ) : (
                <><Unlink className="w-4 h-4" /><span>{t('settingsBackup.telegram.disconnectBtn')}</span></>
              )}
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="p-4 bg-[#161717] rounded-xl border border-[#2a2c2c] flex flex-col justify-between space-y-3">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-sky-500/20 text-sky-400 text-xs font-black flex items-center justify-center border border-sky-500/30 flex-shrink-0">1</span>
                  <span className="text-xs font-bold text-white uppercase tracking-wider">{t('settingsBackup.telegram.step1Title')}</span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">{t('settingsBackup.telegram.step1Desc')}</p>
              </div>
              <button
                type="button" onClick={handleOpenOfficialBot}
                className="w-full py-2.5 px-4 bg-[#202222] hover:bg-[#2a2c2c] border border-sky-500/30 hover:border-sky-500 text-sky-400 hover:text-white font-bold text-xs rounded-xl transition-all flex items-center justify-center gap-2"
              >
                <Send className="w-4 h-4 rotate-[-20deg]" />
                <span>{t('settingsBackup.telegram.openBotBtn')}</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-70" />
              </button>
            </div>

            <div className="p-4 bg-[#161717] rounded-xl border border-[#2a2c2c] flex flex-col justify-between space-y-3">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-sky-500/20 text-sky-400 text-xs font-black flex items-center justify-center border border-sky-500/30 flex-shrink-0">2</span>
                  <label htmlFor="telegram-chat-id" className="text-xs font-bold text-white uppercase tracking-wider">
                    {t('settingsBackup.telegram.step2Title')}
                  </label>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">{t('settingsBackup.telegram.step2Desc')}</p>
              </div>
              <div className="flex gap-2">
                <input
                  id="telegram-chat-id" type="text" dir="ltr" value={telegramConfig.chatId}
                  onChange={(e) => setTelegramConfig((prev) => ({ ...prev, chatId: e.target.value }))}
                  placeholder={t('settingsBackup.telegram.chatIdPlaceholder')} disabled={otpSent}
                  className="flex-1 px-4 py-2.5 bg-[#111111] border border-[#2a2c2c] focus:border-sky-500 disabled:opacity-60 rounded-xl text-white text-xs font-mono placeholder:text-slate-600 transition-colors focus:outline-none text-start"
                />
                <button
                  type="button" onClick={handleSendVerificationCode}
                  disabled={!isOwner || isSendingCode || !telegramConfig.chatId?.trim()}
                  className="py-2.5 px-4 bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-white font-bold text-xs rounded-xl transition-all flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  {isSendingCode ? (
                    <><Loader2 className="w-4 h-4 animate-spin" /><span>{t('settingsBackup.telegram.sendingBtn')}</span></>
                  ) : (
                    <><Send className="w-3.5 h-3.5 rotate-[-20deg]" /><span>{otpSent ? t('settingsBackup.telegram.resendCodeBtn') : t('settingsBackup.telegram.sendCodeBtn')}</span></>
                  )}
                </button>
              </div>
            </div>
          </div>

          {otpSent && (
            <div className="p-5 bg-[#111111] border border-sky-500/40 rounded-xl space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2 pb-2 border-b border-[#2a2c2c]">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-sky-400" />
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider">{t('settingsBackup.telegram.otpTitle')}</h4>
                </div>
                <span className="text-[11px] text-amber-400 font-medium">{t('settingsBackup.telegram.otpValidity')}</span>
              </div>
              <p className="text-xs text-slate-300">{t('settingsBackup.telegram.otpPrompt')}</p>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <input
                  type="text" dir="ltr" maxLength={6} value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="123456"
                  className="px-4 py-2.5 bg-[#161717] border border-sky-500/50 focus:border-sky-400 rounded-xl text-white text-center text-lg font-mono tracking-widest placeholder:text-slate-600 transition-colors focus:outline-none w-full sm:w-44 watar-numeric"
                />
                <button
                  type="button" onClick={handleConfirmVerificationCode}
                  disabled={!isOwner || isConfirmingCode || otpCode.trim().length !== 6}
                  className="py-2.5 px-6 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-bold text-xs rounded-xl active:scale-[0.99] transition-all flex items-center justify-center gap-2"
                >
                  {isConfirmingCode ? (
                    <><Loader2 className="w-4 h-4 animate-spin" /><span>{t('settingsBackup.telegram.confirmingBtn')}</span></>
                  ) : (
                    <><CheckCircle2 className="w-4 h-4" /><span>{t('settingsBackup.telegram.confirmConnectBtn')}</span></>
                  )}
                </button>
                <button
                  type="button" onClick={() => { setOtpSent(false); setOtpCode(''); }}
                  className="text-xs text-slate-400 hover:text-white transition-colors py-2 px-3 text-center sm:text-start"
                >
                  {t('settingsBackup.telegram.changeChatIdBtn')}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
