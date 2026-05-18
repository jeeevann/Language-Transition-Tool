import {
  Check,
  Copy,
  Loader2,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useEffect, useState } from "react";

interface TextPanelProps {
  label: string;
  value: string;
  onChange?: (value: string) => void;
  placeholder: string;
  readOnly?: boolean;
  charCount?: number;
  detectedLanguage?: string | null;
  onCopy?: () => void;
  onSpeak?: () => void;
  speaking?: boolean;
  loading?: boolean;
  emptyHint?: string;
}

export default function TextPanel({
  label,
  value,
  onChange,
  placeholder,
  readOnly = false,
  charCount,
  detectedLanguage,
  onCopy,
  onSpeak,
  speaking = false,
  loading = false,
  emptyHint,
}: TextPanelProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(t);
  }, [copied]);

  const handleCopy = async () => {
    if (!value.trim() || !onCopy) return;
    await onCopy();
    setCopied(true);
  };

  return (
    <section className="flex min-h-[280px] flex-1 flex-col rounded-xl border border-slate-200/80 bg-white shadow-panel">
      <header className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
        <div className="flex items-center gap-2">
          <h2 className="font-display text-sm font-semibold text-slate-800">{label}</h2>
          {detectedLanguage && (
            <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700">
              Detected: {detectedLanguage}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1">
          {onSpeak && value.trim() && (
            <button
              type="button"
              onClick={onSpeak}
              className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-brand-600"
              title={speaking ? "Stop speech" : "Listen"}
              aria-label={speaking ? "Stop speech" : "Listen"}
            >
              {speaking ? (
                <VolumeX className="h-4 w-4" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
            </button>
          )}
          {onCopy && value.trim() && (
            <button
              type="button"
              onClick={handleCopy}
              className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-brand-600"
              title="Copy to clipboard"
              aria-label="Copy to clipboard"
            >
              {copied ? (
                <Check className="h-4 w-4 text-emerald-600" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
            </button>
          )}
        </div>
      </header>

      <div className="relative flex flex-1 flex-col p-4">
        {loading && (
          <div className="absolute inset-0 z-10 flex items-center justify-center rounded-b-xl bg-white/70 backdrop-blur-[1px]">
            <Loader2 className="h-8 w-8 animate-spin text-brand-500" />
          </div>
        )}

        {readOnly ? (
          <div className="scrollbar-thin min-h-[180px] flex-1 overflow-y-auto whitespace-pre-wrap text-base leading-relaxed text-slate-800">
            {value ? (
              value
            ) : (
              <p className="text-slate-400">{emptyHint ?? placeholder}</p>
            )}
          </div>
        ) : (
          <textarea
            value={value}
            onChange={(e) => onChange?.(e.target.value)}
            placeholder={placeholder}
            className="scrollbar-thin min-h-[180px] flex-1 resize-none border-0 bg-transparent text-base leading-relaxed text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-0"
            spellCheck
          />
        )}
      </div>

      {charCount !== undefined && (
        <footer className="border-t border-slate-100 px-4 py-2 text-right text-xs text-slate-400">
          {charCount.toLocaleString()} characters
        </footer>
      )}
    </section>
  );
}
