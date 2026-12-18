function withActiveLang(args) {
  if (args.length > 0 && args[0] && typeof args[0] === 'object' && !Array.isArray(args[0]) && !args[0].lang) {
    let lang = 'en';
    try {
      lang = window?.localStorage?.getItem('watar_lang') === 'ar' ? 'ar' : 'en';
    } catch {
      lang = 'en';
    }
    return [{ ...args[0], lang }, ...args.slice(1)];
  }
  return args;
}

export const printApi = {
  receipt: (...args) => window.electronAPI.print.receipt(...withActiveLang(args)),
};
