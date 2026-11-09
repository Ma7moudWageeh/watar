import { useState } from 'react';
import { settingsApi } from '../../../services/api';

export function useTemplates() {
  const [waTemplates, setWaTemplates] = useState({
    wa_template_birthday: '',
    wa_template_expiring: '',
    wa_template_expired: '',
    wa_template_welcome: '',
  });
  const [waSaving, setWaSaving] = useState(false);
  const [waMsg, setWaMsg] = useState({ type: '', text: '' });

  const fetchWaTemplates = async () => {
    const res = await settingsApi.getWhatsAppTemplates();
    if (res.success) {
      setWaTemplates({
        wa_template_birthday: res.wa_template_birthday ?? '',
        wa_template_expiring: res.wa_template_expiring ?? '',
        wa_template_expired: res.wa_template_expired ?? '',
        wa_template_welcome: res.wa_template_welcome ?? '',
      });
    }
  };

  const handleSaveWaTemplates = async () => {
    setWaSaving(true);
    setWaMsg({ type: '', text: '' });
    const res = await settingsApi.saveWhatsAppTemplates(waTemplates);
    setWaSaving(false);
    if (res.success) {
      setWaMsg({ type: 'success', text: 'WhatsApp templates saved successfully' });
      setTimeout(() => setWaMsg({ type: '', text: '' }), 4000);
    } else {
      setWaMsg({ type: 'error', text: res.error || 'Failed to save templates.' });
    }
  };

  return {
    waTemplates,
    setWaTemplates,
    waSaving,
    waMsg,
    setWaMsg,
    fetchWaTemplates,
    handleSaveWaTemplates,
  };
}
