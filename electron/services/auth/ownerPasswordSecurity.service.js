'use strict';

const bcrypt = require('bcryptjs');
const { canManageUsers } = require('../../domain/permissions');

const SALT_ROUNDS = 12;
const MIN_PASSWORD_LENGTH = 6;

function validateNewPasswordFields({ currentPassword, newPassword, confirmPassword, requireDifferentFromCurrent = false }) {
  if (!newPassword || typeof newPassword !== 'string' || newPassword.length < MIN_PASSWORD_LENGTH) {
    return `New password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  if (newPassword !== confirmPassword) {
    return 'New password and confirmation do not match.';
  }
  if (requireDifferentFromCurrent && currentPassword && newPassword === currentPassword) {
    return 'New password must be different from your current password.';
  }
  return null;
}

function createOwnerPasswordSecurityService(deps = {}) {
  const { repos = {}, otpService, bcryptImpl = bcrypt } = deps;

  async function validateChangePasswordInput({ currentPassword, newPassword, confirmPassword, requestingRole }) {
    if (!canManageUsers(requestingRole)) {
      return { ok: false, code: 'UNAUTHORIZED', error: 'Only the Owner account can change the owner password.' };
    }

    const link = otpService.getLinkedTelegramStatus();
    if (!link.linked) {
      return {
        ok: false,
        code: 'TELEGRAM_NOT_LINKED',
        error: 'Link and verify Telegram Backup first to enable OTP-protected password changes.'
      };
    }

    const owner = repos.users && typeof repos.users.getFirstOwner === 'function'
      ? repos.users.getFirstOwner()
      : null;
    if (!owner) {
      return { ok: false, code: 'OWNER_NOT_FOUND', error: 'Owner account not found.' };
    }

    if (!currentPassword || !bcryptImpl.compareSync(currentPassword, owner.password)) {
      await otpService.recordFailedCurrentPassword();
      return {
        ok: false,
        code: 'INVALID_CURRENT_PASSWORD',
        error: 'Current password is incorrect.'
      };
    }

    otpService.resetFailedCurrentPasswordStreak();

    const validationError = validateNewPasswordFields({
      currentPassword,
      newPassword,
      confirmPassword,
      requireDifferentFromCurrent: true
    });
    if (validationError) {
      return { ok: false, code: 'INVALID_PASSWORD', error: validationError };
    }

    return { ok: true, owner, link };
  }

  async function requestChangePasswordOtp(payload = {}) {
    try {
      const check = await validateChangePasswordInput(payload);
      if (!check.ok) {
        return { success: false, code: check.code, error: check.error };
      }

      return await otpService.issueOtp({
        purpose: 'CHANGE_PASSWORD',
        actionLabel: 'Change Owner Password'
      });
    } catch (err) {
      return { success: false, error: err?.message || 'Failed to request verification code.' };
    }
  }

  async function confirmChangePassword(payload = {}) {
    try {
      const check = await validateChangePasswordInput(payload);
      if (!check.ok) {
        return { success: false, code: check.code, error: check.error };
      }

      const verifyRes = await otpService.verifyOtp({
        purpose: 'CHANGE_PASSWORD',
        code: payload.otpCode,
        actionLabel: 'Change Owner Password'
      });
      if (!verifyRes.success) {
        return verifyRes;
      }

      const newHash = bcryptImpl.hashSync(payload.newPassword, SALT_ROUNDS);
      repos.users.updatePassword(newHash, check.owner.username);

      await otpService.dispatchTelegramAlert(
        [
          '*Gym Pro Security Notice*',
          '',
          `Owner password for *${check.owner.username}* was updated successfully.`,
          'If this was not you, recover your account immediately.'
        ].join('\n'),
        verifyRes.chatId
      );

      return { success: true };
    } catch (err) {
      return { success: false, error: err?.message || 'Failed to update owner password.' };
    }
  }

  async function requestPasswordResetOtp() {
    try {
      const owner = repos.users && typeof repos.users.getFirstOwner === 'function'
        ? repos.users.getFirstOwner()
        : null;
      if (!owner) {
        return { success: false, code: 'OWNER_NOT_FOUND', error: 'Owner account not found.' };
      }

      const link = otpService.getLinkedTelegramStatus();
      if (!link.linked) {
        return {
          success: false,
          code: 'TELEGRAM_NOT_LINKED',
          error: 'Telegram Backup is not linked. Cannot send recovery verification code.'
        };
      }

      return await otpService.issueOtp({
        purpose: 'RESET_PASSWORD',
        actionLabel: 'Owner Password Recovery'
      });
    } catch (err) {
      return { success: false, error: err?.message || 'Failed to send recovery code.' };
    }
  }

  async function confirmPasswordReset(payload = {}) {
    try {
      const owner = repos.users && typeof repos.users.getFirstOwner === 'function'
        ? repos.users.getFirstOwner()
        : null;
      if (!owner) {
        return { success: false, code: 'OWNER_NOT_FOUND', error: 'Owner account not found.' };
      }

      const validationError = validateNewPasswordFields({
        newPassword: payload.newPassword,
        confirmPassword: payload.confirmPassword,
        requireDifferentFromCurrent: false
      });
      if (validationError) {
        return { success: false, code: 'INVALID_PASSWORD', error: validationError };
      }

      const verifyRes = await otpService.verifyOtp({
        purpose: 'RESET_PASSWORD',
        code: payload.otpCode,
        actionLabel: 'Owner Password Recovery'
      });
      if (!verifyRes.success) {
        return verifyRes;
      }

      const newHash = bcryptImpl.hashSync(payload.newPassword, SALT_ROUNDS);
      repos.users.updatePassword(newHash, owner.username);
      otpService.resetFailedCurrentPasswordStreak();

      await otpService.dispatchTelegramAlert(
        [
          '*Gym Pro Security Notice*',
          '',
          `Owner password for *${owner.username}* was reset via Telegram OTP recovery.`
        ].join('\n'),
        verifyRes.chatId
      );

      return {
        success: true,
        user: {
          id: owner.id,
          fullName: owner.full_name,
          username: owner.username,
          role: 'owner'
        }
      };
    } catch (err) {
      return { success: false, error: err?.message || 'Failed to reset owner password.' };
    }
  }

  return {
    requestChangePasswordOtp,
    confirmChangePassword,
    requestPasswordResetOtp,
    confirmPasswordReset
  };
}

module.exports = {
  createOwnerPasswordSecurityService,
  validateNewPasswordFields,
  SALT_ROUNDS,
  MIN_PASSWORD_LENGTH
};
