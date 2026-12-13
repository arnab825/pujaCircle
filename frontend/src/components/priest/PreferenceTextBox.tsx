import React, { useState } from 'react';
import { Search, Flame, X } from 'lucide-react';

interface PreferenceTextBoxProps {
  onSubmit: (text: string) => void;
}

const EXAMPLE_PROMPTS = [
  'Find a Hindi-speaking priest for Satyanarayan Puja.',
  'I need an experienced priest near Jadavpur.',
  'Find a priest for Durga Puja within ₹5,000.',
];

export const PreferenceTextBox: React.FC<PreferenceTextBoxProps> = ({ onSubmit }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [text, setText] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    onSubmit(text.trim());
    setIsOpen(false);
  };

  return (
    <>
      {/* Highlighted Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="group relative inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full bg-gradient-to-r from-red-700 via-red-600 to-amber-500 text-white text-sm sm:text-base font-bold border-2 border-amber-300 shadow-xl shadow-red-700/30 hover:shadow-2xl hover:shadow-amber-500/40 hover:scale-105 active:scale-95 transition-all duration-200 cursor-pointer"
      >
        <span className="text-lg leading-none" aria-hidden="true">🪔</span>
        <span>Find Ideal Priest</span>
      </button>

      {/* Animated Popup Modal */}
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-in fade-in duration-200"
          onClick={() => setIsOpen(false)}
        >
          <form
            onSubmit={handleSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl bg-[#FFFDF9] rounded-2xl border-2 border-amber-300 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200"
          >
            {/* Top Sacred Accent Bar */}
            <div className="h-1.5 w-full bg-gradient-to-r from-red-700 via-amber-500 to-red-700" />

            <div className="p-6 space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-sm bg-amber-100 border border-amber-300 text-amber-900 text-[11px] font-bold mb-1.5">
                    <Flame className="w-3 h-3 text-red-700" />
                    <span>Smart Match</span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-bold font-serif text-stone-900">
                    Find your ideal priest
                  </h2>
                  <p className="text-xs sm:text-sm text-stone-600 mt-0.5">
                    Describe your puja requirements, and we&apos;ll find suitable priests for you.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-amber-100/70 transition-colors cursor-pointer"
                  aria-label="Close"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div>
                <label
                  htmlFor="preference-input"
                  className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5"
                >
                  Your Requirements
                </label>
                <textarea
                  id="preference-input"
                  rows={3}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder='e.g. "I need a Bengali-speaking priest for Durga Puja near Salt Lake within ₹5,000."'
                  className="w-full rounded-xl border-2 border-amber-200 bg-white px-4 py-3 text-sm text-stone-800 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-red-700/30 focus:border-red-700 transition-colors"
                />
              </div>

              <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-3.5 space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-amber-900/80">
                  Try an example
                </p>
                <div className="flex flex-wrap gap-2">
                  {EXAMPLE_PROMPTS.map((example) => (
                    <button
                      key={example}
                      type="button"
                      onClick={() => setText(example)}
                      className="text-left text-xs font-medium px-3 py-1.5 rounded-full bg-white border border-amber-300 text-stone-700 hover:bg-amber-100 hover:border-amber-400 hover:text-red-800 transition-colors cursor-pointer"
                    >
                      {example}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={!text.trim()}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-red-700 to-amber-600 px-4 py-3 text-sm font-bold text-white hover:from-red-800 hover:to-amber-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer shadow-md"
              >
                <Search className="w-4 h-4" />
                Find Matching Priests
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
};
