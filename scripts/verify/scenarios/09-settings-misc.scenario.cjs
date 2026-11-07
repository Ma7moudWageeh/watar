// Scenario 09-settings-misc: covers WhatsApp templates persistence, defaults, and shell URL validation and dispatch.
'use strict';

module.exports = async function run(h) {
  // 1. WhatsApp templates initial default check
  await h.call('getWhatsAppTemplates initial', 'settings:getWhatsAppTemplates');
  await h.dump('initial-settings');

  // 2. Save full valid templates
  await h.call('saveWhatsAppTemplates valid full', 'settings:saveWhatsAppTemplates', {
    wa_template_birthday: 'Happy birthday {name} from GymPro!',
    wa_template_expiring: 'Dear {name}, your subscription expires in {days} days.',
    wa_template_expired: 'Dear {name}, your subscription has expired.',
    wa_template_welcome: 'Welcome to GymPro {name}!'
  });

  await h.call('getWhatsAppTemplates after full save', 'settings:getWhatsAppTemplates');
  await h.dump('after-full-templates');

  // 3. Partial update (unspecified keys or non-strings default to empty string)
  await h.call('saveWhatsAppTemplates partial', 'settings:saveWhatsAppTemplates', {
    wa_template_birthday: 'Special Birthday Offer for {name}!',
    wa_template_welcome: null
  });

  await h.call('getWhatsAppTemplates after partial save', 'settings:getWhatsAppTemplates');

  // 4. Empty save call
  await h.call('saveWhatsAppTemplates empty', 'settings:saveWhatsAppTemplates', {});
  await h.call('getWhatsAppTemplates after empty save', 'settings:getWhatsAppTemplates');
  await h.dump('after-empty-templates');

  // 5. shell:openExternal validation
  // 5a. Valid https://wa.me/
  await h.call('openExternal valid wa.me', 'shell:openExternal', 'https://wa.me/201012345678?text=Hello');

  // 5b. Valid https://web.whatsapp.com/
  await h.call('openExternal valid web.whatsapp', 'shell:openExternal', 'https://web.whatsapp.com/send?phone=201012345678&text=Test');

  // 5c. Valid https://t.me/
  await h.call('openExternal valid telegram', 'shell:openExternal', 'https://t.me/gympro_channel');

  // 5d. Disallowed http prefix
  await h.call('openExternal invalid http', 'shell:openExternal', 'http://wa.me/201012345678');

  // 5e. Disallowed domain
  await h.call('openExternal invalid domain', 'shell:openExternal', 'https://example.com/test');

  // 5f. Disallowed scheme
  await h.call('openExternal file scheme', 'shell:openExternal', 'file:///C:/Windows/notepad.exe');

  // 5g. Empty string
  await h.call('openExternal empty string', 'shell:openExternal', '');

  // 5h. Non-string inputs
  await h.call('openExternal null input', 'shell:openExternal', null);
  await h.call('openExternal number input', 'shell:openExternal', 12345);
  await h.call('openExternal object input', 'shell:openExternal', { url: 'https://wa.me/' });

  await h.dump('final-settings-misc');
};
