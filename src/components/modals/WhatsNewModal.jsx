import React from 'react';
import { Sparkles, X } from 'lucide-react';
import { CHANGELOG_DATA } from '../../utils/changelog';

function formatChangelogItem(text) {
  if (!text) return null;
  if (text.includes('**')) {
    const parts = text.split(/(\*\*[^*]+\*\*)/g);
    return parts.map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={i} className="font-bold text-white">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return part;
    });
  }

  const colonIndex = text.indexOf(':');
  if (colonIndex > 0 && colonIndex < 45) {
    const title = text.slice(0, colonIndex + 1);
    const rest = text.slice(colonIndex + 1);
    return (
      <>
        <strong className="font-bold text-white">{title}</strong>
        <span>{rest}</span>
      </>
    );
  }

  return text;
}

export default function WhatsNewModal({ isOpen, onClose, currentVersion = '1.0.0' }) {
  if (!isOpen) return null;

  const currentChangelog = CHANGELOG_DATA.find((item) => item.version === currentVersion) || CHANGELOG_DATA[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#111111]/85 p-4 animate-fade-in">
      <div
        className="w-full max-w-xl bg-[#161717] border border-[#2A2C2C] rounded-xl overflow-hidden flex flex-col max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#2A2C2C] bg-[#202222] flex items-center justify-between" dir="rtl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#161717] border border-[#2A2C2C] flex items-center justify-center text-[#CCFF00] shrink-0">
              <Sparkles className="w-5 h-5" strokeWidth={2} />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h3 className="text-base font-bold text-white font-arabic">ما الجديد في هذا التحديث</h3>
                <span className="px-2.5 py-0.5 text-xs font-mono font-bold rounded-full bg-[#CCFF00]/15 text-[#CCFF00] border border-[#CCFF00]/30 watar-numeric" dir="ltr">
                  v{currentChangelog.version}
                </span>
              </div>
              <p className="text-xs text-[#868989] mt-1 font-medium leading-relaxed font-arabic">
                {currentChangelog.title} {currentChangelog.releaseDate ? `- ${currentChangelog.releaseDate}` : ''}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-[#868989] hover:text-white p-2 rounded-xl hover:bg-[#2A2C2C] transition-colors cursor-pointer"
            aria-label="إغلاق"
            title="إغلاق"
          >
            <X className="w-5 h-5" strokeWidth={2} />
          </button>
        </div>

        {/* Content Body */}
        <div className="px-6 py-5 overflow-y-auto space-y-6 text-sm text-[#B4B8B8] font-arabic" dir="rtl">
          {currentChangelog.categories.map((category, idx) => (
            <div key={idx} className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#CCFF00]" />
                <h4 className="text-xs font-bold text-[#B4B8B8]">
                  {category.name}
                </h4>
              </div>
              <ul className="space-y-2.5 pr-2">
                {category.items.map((item, itemIdx) => (
                  <li key={itemIdx} className="flex items-start gap-2.5 text-xs text-[#B4B8B8] leading-relaxed">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#868989] mt-1.5 shrink-0" />
                    <span className="flex-1">{formatChangelogItem(item)}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-[#2A2C2C] bg-[#202222] flex items-center justify-between" dir="rtl">
          <p className="text-[11px] text-[#868989] font-medium font-arabic">أحدث التحسينات والمميزات في وَتَر</p>
          <button
            onClick={onClose}
            className="px-6 py-2 text-xs font-bold text-[#111111] bg-[#CCFF00] hover:bg-[#b8e600] rounded-xl transition-colors cursor-pointer font-arabic"
          >
            فهمت ذلك
          </button>
        </div>
      </div>
    </div>
  );
}
