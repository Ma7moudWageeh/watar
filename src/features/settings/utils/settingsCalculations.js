export function formatDateTime(isoStr) {
  if (!isoStr) return null;
  try {
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return null;
    return d.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  } catch (e) {
    return isoStr;
  }
}

export function validatePackageForm(formData) {
  if (!formData.title || !formData.title.trim()) {
    return 'Package title is required.';
  }
  const days = Number(formData.duration_days);
  if (isNaN(days) || days <= 0) {
    return 'Duration must be a positive number.';
  }
  const price = Number(formData.default_price);
  if (isNaN(price) || price < 0) {
    return 'Price must be a valid number.';
  }
  return null;
}

export function validateStaffForm(staffForm) {
  if (!staffForm.fullName?.trim() || !staffForm.username?.trim() || !staffForm.password?.trim()) {
    return 'All fields are required.';
  }
  if (staffForm.password.length < 6) {
    return 'Password must be at least 6 characters.';
  }
  return null;
}

export function validateFactoryResetPhrase(phrase) {
  if (phrase !== 'DELETE ALL DATA') {
    return 'Type DELETE ALL DATA exactly to confirm.';
  }
  return null;
}
