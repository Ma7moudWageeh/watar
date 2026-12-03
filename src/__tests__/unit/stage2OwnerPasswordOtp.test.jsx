import React from 'react';
import { createRequire } from 'module';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, fireEvent, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import { OwnerPasswordCard } from '../../features/settings/components/OwnerPasswordCard';
import { TelegramDisconnectModal } from '../../features/settings/components/TelegramDisconnectModal';
import { useOwnerSecurity } from '../../features/settings/hooks/useOwnerSecurity';
import LoginPage from '../../features/auth/LoginPage';

const require = createRequire(import.meta.url);
const bcrypt = require('bcryptjs');
const { EVENTS } = require('../../../electron/core/events');
const { createOwnerSecurityOtpService } = require('../../../electron/services/auth/ownerSecurityOtp.service');
const { createOwnerPasswordSecurityService } = require('../../../electron/services/auth/ownerPasswordSecurity.service');
const { createTelegramConfigService } = require('../../../electron/services/backup/telegramConfig.service');

function makeBackendFixtures(initialOverrides = {}) {
  let ownerPasswordHash = bcrypt.hashSync(initialOverrides.ownerPassword || 'OldPass123', 6);
  const telegramStore = {
    telegram_chat_id: initialOverrides.chatId ?? '99887766',
    telegram_verified: initialOverrides.verified ?? '1',
    telegram_backup_enabled: initialOverrides.enabled ?? '1',
    telegram_pending_sync: '0'
  };

  let now = 1_700_000_000_000;
  let nextCode = '654321';
  const sentMessages = [];
  const emittedEvents = [];

  const repos = {
    users: {
      getFirstOwner: vi.fn(() => ({
        id: 1,
        full_name: 'Gym Owner',
        username: 'owner',
        role: 'owner',
        password: ownerPasswordHash
      })),
      updatePassword: vi.fn((newHash) => {
        ownerPasswordHash = newHash;
        return { changes: 1 };
      })
    },
    backupData: {
      getTelegramSettings: vi.fn(() => ({ ...telegramStore })),
      setSetting: vi.fn((key, value) => {
        telegramStore[key] = String(value);
      }),
      saveTelegramConfig: vi.fn(({ chatId, enabled }) => {
        if (chatId !== undefined) telegramStore.telegram_chat_id = String(chatId);
        if (enabled !== undefined) telegramStore.telegram_backup_enabled = enabled ? '1' : '0';
      }),
      disconnectTelegram: vi.fn(() => {
        telegramStore.telegram_chat_id = '';
        telegramStore.telegram_verified = '0';
        telegramStore.telegram_backup_enabled = '0';
        telegramStore.telegram_pending_sync = '0';
      })
    }
  };

  const telegramClient = {
    sendMessage: vi.fn(async (msg) => {
      sentMessages.push(msg);
      return { success: true };
    })
  };

  const events = {
    emit: vi.fn((name, payload) => emittedEvents.push({ name, payload }))
  };

  const otpService = createOwnerSecurityOtpService({
    repos,
    clock: () => now,
    randomInt: () => Number(nextCode),
    telegramClient
  });

  const passwordSecurity = createOwnerPasswordSecurityService({
    repos,
    otpService,
    bcryptImpl: bcrypt
  });

  const telegramConfig = createTelegramConfigService({
    repos,
    telegramClient,
    ownerSecurityOtpService: otpService,
    events
  });

  return {
    repos,
    telegramClient,
    events,
    otpService,
    passwordSecurity,
    telegramConfig,
    sentMessages,
    emittedEvents,
    telegramStore,
    getPasswordHash: () => ownerPasswordHash,
    advanceMs: (ms) => { now += ms; },
    setNextCode: (code) => { nextCode = code; }
  };
}

describe('Telegram OTP Security: Owner Password Management & Protected Disconnect', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('OTP Challenge Lifecycle (ownerSecurityOtp.service)', () => {
    it('never exposes raw OTP, enforces 60s cooldown, 5m expiry, 5-attempt lockout, and single-use consumption', async () => {
      const fx = makeBackendFixtures();
      fx.setNextCode('482910');

      const issued = await fx.otpService.issueOtp({ purpose: 'CHANGE_PASSWORD', actionLabel: 'Test' });
      expect(issued.success).toBe(true);
      expect(issued.code).toBeUndefined();
      expect(issued.cooldownSeconds).toBe(60);
      expect(fx.sentMessages[0].text).toContain('482910');

      // Resend within 60s blocked
      fx.advanceMs(25_000);
      const blockedResend = await fx.otpService.issueOtp({ purpose: 'CHANGE_PASSWORD', actionLabel: 'Test' });
      expect(blockedResend.success).toBe(false);
      expect(blockedResend.code).toBe('COOLDOWN');
      expect(blockedResend.cooldownSeconds).toBe(35);

      // 5 invalid attempts invalidate OTP + dispatch Telegram security alert
      for (let i = 1; i <= 4; i += 1) {
        const wrong = await fx.otpService.verifyOtp({ purpose: 'CHANGE_PASSWORD', code: '000000' });
        expect(wrong.success).toBe(false);
        expect(wrong.code).toBe('INVALID_OTP');
        expect(wrong.attemptsRemaining).toBe(5 - i);
      }
      const locked = await fx.otpService.verifyOtp({ purpose: 'CHANGE_PASSWORD', code: '000000' });
      expect(locked.success).toBe(false);
      expect(locked.code).toBe('OTP_LOCKED');
      expect(fx.otpService.hasActiveChallenge('CHANGE_PASSWORD')).toBe(false);
      expect(fx.sentMessages.some((m) => m.text.includes('5 invalid verification attempts'))).toBe(true);

      // Re-issue after 60s window passes, then test 5-minute TTL expiration
      fx.advanceMs(40_000);
      fx.setNextCode('771234');
      const reissued = await fx.otpService.issueOtp({ purpose: 'RESET_PASSWORD', actionLabel: 'Reset' });
      expect(reissued.success).toBe(true);
      fx.advanceMs(5 * 60 * 1000 + 1);
      const expired = await fx.otpService.verifyOtp({ purpose: 'RESET_PASSWORD', code: '771234' });
      expect(expired.success).toBe(false);
      expect(expired.code).toBe('OTP_EXPIRED');

      // Single-use consumption check
      fx.setNextCode('909111');
      await fx.otpService.issueOtp({ purpose: 'DISCONNECT_TELEGRAM', actionLabel: 'Disconnect' });
      const ok = await fx.otpService.verifyOtp({ purpose: 'DISCONNECT_TELEGRAM', code: '909111' });
      expect(ok.success).toBe(true);
      const reused = await fx.otpService.verifyOtp({ purpose: 'DISCONNECT_TELEGRAM', code: '909111' });
      expect(reused.success).toBe(false);
      expect(reused.code).toBe('NO_ACTIVE_OTP');
    });
  });

  describe('Change Owner Password & Recovery Flows (ownerPasswordSecurity.service)', () => {
    it('blocks unlinked Telegram without changing password and alerts after 3+ consecutive wrong current-password attempts', async () => {
      const unlinked = makeBackendFixtures({ verified: '0', chatId: '' });
      const resUnlinked = await unlinked.passwordSecurity.requestChangePasswordOtp({
        currentPassword: 'OldPass123',
        newPassword: 'NewPass456',
        confirmPassword: 'NewPass456',
        requestingRole: 'owner'
      });
      expect(resUnlinked.success).toBe(false);
      expect(resUnlinked.code).toBe('TELEGRAM_NOT_LINKED');
      expect(unlinked.repos.users.updatePassword).not.toHaveBeenCalled();

      const fx = makeBackendFixtures();
      for (let i = 1; i <= 2; i += 1) {
        const fail = await fx.passwordSecurity.requestChangePasswordOtp({
          currentPassword: 'WrongPassword',
          newPassword: 'NewPass456',
          confirmPassword: 'NewPass456',
          requestingRole: 'owner'
        });
        expect(fail.code).toBe('INVALID_CURRENT_PASSWORD');
      }
      expect(fx.sentMessages.length).toBe(0);

      // 3rd consecutive wrong current password sends Telegram warning
      await fx.passwordSecurity.requestChangePasswordOtp({
        currentPassword: 'WrongPassword',
        newPassword: 'NewPass456',
        confirmPassword: 'NewPass456',
        requestingRole: 'owner'
      });
      expect(fx.sentMessages.length).toBe(1);
      expect(fx.sentMessages[0].text).toContain('consecutive wrong current-password attempts');
    });

    it('updates Owner password hash after valid CHANGE_PASSWORD OTP and sends confirmation notice', async () => {
      const fx = makeBackendFixtures({ ownerPassword: 'OldPass123' });
      fx.setNextCode('314159');

      const reqRes = await fx.passwordSecurity.requestChangePasswordOtp({
        currentPassword: 'OldPass123',
        newPassword: 'NewPass456',
        confirmPassword: 'NewPass456',
        requestingRole: 'owner'
      });
      expect(reqRes.success).toBe(true);

      const confirmRes = await fx.passwordSecurity.confirmChangePassword({
        currentPassword: 'OldPass123',
        newPassword: 'NewPass456',
        confirmPassword: 'NewPass456',
        otpCode: '314159',
        requestingRole: 'owner'
      });
      expect(confirmRes.success).toBe(true);
      expect(bcrypt.compareSync('NewPass456', fx.getPasswordHash())).toBe(true);
      expect(fx.sentMessages.some((m) => m.text.includes('was updated successfully'))).toBe(true);
    });

    it('supports Forgot Owner Password recovery via RESET_PASSWORD OTP', async () => {
      const fx = makeBackendFixtures({ ownerPassword: 'OldPass123' });
      fx.setNextCode('271828');

      const reqRes = await fx.passwordSecurity.requestPasswordResetOtp();
      expect(reqRes.success).toBe(true);

      const confirmRes = await fx.passwordSecurity.confirmPasswordReset({
        otpCode: '271828',
        newPassword: 'Recovered789',
        confirmPassword: 'Recovered789'
      });
      expect(confirmRes.success).toBe(true);
      expect(confirmRes.user.role).toBe('owner');
      expect(bcrypt.compareSync('Recovered789', fx.getPasswordHash())).toBe(true);
      expect(fx.sentMessages.some((m) => m.text.includes('reset via Telegram OTP recovery'))).toBe(true);
    });
  });

  describe('Protected Telegram Disconnect & Overwrite Guard (telegramConfig.service)', () => {
    it('blocks direct disconnect and chatId overwrite while linked, and unlocks via OTP', async () => {
      const fx = makeBackendFixtures({ chatId: '11223344', verified: '1' });

      const directDisconnect = await fx.telegramConfig.disconnectTelegram();
      expect(directDisconnect.success).toBe(false);
      expect(directDisconnect.code).toBe('OTP_REQUIRED');

      const overwriteAttempt = await fx.telegramConfig.saveTelegramConfig({ chatId: '99999999', enabled: true });
      expect(overwriteAttempt.success).toBe(false);
      expect(overwriteAttempt.code).toBe('TELEGRAM_LINK_LOCKED');

      const reverifyAttempt = await fx.telegramConfig.sendVerificationCode('99999999');
      expect(reverifyAttempt.success).toBe(false);
      expect(reverifyAttempt.code).toBe('TELEGRAM_LINK_LOCKED');

      fx.setNextCode('556677');
      const otpReq = await fx.telegramConfig.requestTelegramDisconnectOtp();
      expect(otpReq.success).toBe(true);
      expect(fx.sentMessages[0].chatId).toBe('11223344');

      const confirmDisc = await fx.telegramConfig.confirmTelegramDisconnect({ otpCode: '556677' });
      expect(confirmDisc.success).toBe(true);
      expect(fx.telegramStore.telegram_verified).toBe('0');
      expect(fx.telegramStore.telegram_chat_id).toBe('');
      expect(fx.emittedEvents).toContainEqual({
        name: EVENTS.TELEGRAM_LINK_CHANGED,
        payload: { chatId: null }
      });
      expect(fx.sentMessages.some((m) => m.chatId === '11223344' && m.text.includes('disconnected'))).toBe(true);
    });
  });

  describe('Frontend UI Flows (OwnerPasswordCard, TelegramDisconnectModal, ForgotPasswordModal)', () => {
    it('renders OwnerPasswordCard unlinked warning, hides from reception, and completes 2-step OTP password update', async () => {
      window.electronAPI = {
        backup: {
          getTelegramConfig: vi.fn().mockResolvedValueOnce({ success: true, verified: false, chatId: '' })
            .mockResolvedValue({ success: true, verified: true, chatId: '99887766' })
        },
        auth: {
          requestChangePasswordOtp: vi.fn().mockResolvedValue({ success: true, cooldownSeconds: 60, maskedChatId: '****7766' }),
          confirmChangePassword: vi.fn().mockResolvedValue({ success: true })
        }
      };

      function Harness({ role }) {
        const isOwner = role === 'owner';
        const hook = useOwnerSecurity({ user: { role }, isOwner });
        React.useEffect(() => {
          hook.refreshTelegramLink();
        }, []);
        return <OwnerPasswordCard ownerSecurityHook={hook} isOwner={isOwner} />;
      }

      const receptionView = render(<Harness role="reception" />);
      expect(receptionView.container.innerHTML).toBe('');
      receptionView.unmount();

      const unlinkedView = render(<Harness role="owner" />);
      await waitFor(() => expect(screen.getByText('Telegram Backup Required for Password Changes')).toBeTruthy());
      unlinkedView.unmount();

      render(<Harness role="owner" />);
      await waitFor(() => expect(screen.getByPlaceholderText('Enter current password')).toBeTruthy());

      fireEvent.change(screen.getByPlaceholderText('Enter current password'), { target: { value: 'OldPass123' } });
      fireEvent.change(screen.getByPlaceholderText('Minimum 6 characters'), { target: { value: 'NewPass456' } });
      fireEvent.change(screen.getByPlaceholderText('Repeat new password'), { target: { value: 'NewPass456' } });
      fireEvent.click(screen.getByRole('button', { name: /Send Code to Telegram/i }));

      await waitFor(() => expect(screen.getByPlaceholderText('6-digit OTP')).toBeTruthy());
      fireEvent.change(screen.getByPlaceholderText('6-digit OTP'), { target: { value: '314159' } });
      fireEvent.click(screen.getByRole('button', { name: /Confirm & Update Password/i }));

      await waitFor(() => expect(window.electronAPI.auth.confirmChangePassword).toHaveBeenCalledWith({
        currentPassword: 'OldPass123',
        newPassword: 'NewPass456',
        confirmPassword: 'NewPass456',
        otpCode: '314159',
        requestingRole: 'owner'
      }));
      await waitFor(() => expect(screen.getByText(/Owner password updated successfully/i)).toBeTruthy());
    });

    it('submits OTP confirmation in TelegramDisconnectModal and completes Forgot Owner Password recovery in LoginPage', async () => {
      const onConfirm = vi.fn((e) => e.preventDefault());
      const { unmount } = render(
        <TelegramDisconnectModal
          isOpen={true}
          otpCode="556677"
          setOtpCode={() => {}}
          cooldownSeconds={45}
          maskedChatId="****3344"
          busy={false}
          error=""
          onResendOtp={() => {}}
          onConfirm={onConfirm}
          onClose={() => {}}
        />
      );
      expect(screen.getByText('Confirm Telegram Disconnect')).toBeTruthy();
      fireEvent.click(screen.getByRole('button', { name: /Verify & Disconnect/i }));
      expect(onConfirm).toHaveBeenCalledTimes(1);
      unmount();

      const loginFn = vi.fn();
      window.electronAPI = {
        auth: {
          login: vi.fn(),
          requestPasswordResetOtp: vi.fn().mockResolvedValue({ success: true, cooldownSeconds: 60, maskedChatId: '****3344' }),
          confirmPasswordReset: vi.fn().mockResolvedValue({
            success: true,
            user: { id: 1, fullName: 'Owner', username: 'owner', role: 'owner' }
          })
        }
      };

      render(
        <MemoryRouter>
          <AuthContext.Provider value={{ login: loginFn }}>
            <LoginPage />
          </AuthContext.Provider>
        </MemoryRouter>
      );

      fireEvent.click(screen.getByRole('button', { name: /Forgot Password\?/i }));
      await waitFor(() => expect(screen.getByText('Forgot Owner Password?')).toBeTruthy());

      fireEvent.click(screen.getByRole('button', { name: /Send Recovery Code/i }));
      await waitFor(() => expect(screen.getByPlaceholderText('123456')).toBeTruthy());

      fireEvent.change(screen.getByPlaceholderText('123456'), { target: { value: '271828' } });
      fireEvent.change(screen.getByPlaceholderText('Minimum 6 characters'), { target: { value: 'Recovered789' } });
      fireEvent.change(screen.getByPlaceholderText('Repeat new password'), { target: { value: 'Recovered789' } });
      fireEvent.click(screen.getByRole('button', { name: /Reset Password/i }));

      await waitFor(() => expect(window.electronAPI.auth.confirmPasswordReset).toHaveBeenCalledWith({
        otpCode: '271828',
        newPassword: 'Recovered789',
        confirmPassword: 'Recovered789'
      }));
      await waitFor(() => expect(loginFn).toHaveBeenCalled());
    });
  });
});
