import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowLeftRight,
  Languages,
  Sparkles,
} from "lucide-react";
import LanguageSelect from "./components/LanguageSelect";
import TextPanel from "./components/TextPanel";
import { getLanguageName } from "./data/languages";
import { useSpeech } from "./hooks/useSpeech";

const MAX_CHARS = 5000;

export default function App() {
  const [sourceText, setSourceText] = useState("");
  const [translatedText, setTranslatedText] = useState("");
  const [sourceLang, setSourceLang] = useState("auto");
  const [targetLang, setTargetLang] = useState("es");
  const [detectedLang, setDetectedLang] = useState<string | null>(null);
  const [detectedLangCode, setDetectedLangCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [apiConfigured, setApiConfigured] = useState<boolean | null>(null);

  const { speak, stop, speaking } = useSpeech();
  const [speakingPanel, setSpeakingPanel] = useState<"source" | "target" | null>(
    null
  );

  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then((d) => setApiConfigured(d.configured))
      .catch(() => setApiConfigured(false));
  }, []);

  const swapLanguages = () => {
    if (sourceLang === "auto") return;
    const prevSource = sourceLang;
    const prevTarget = targetLang;
    setSourceLang(prevTarget);
    setTargetLang(prevSource);
    setSourceText(translatedText);
    setTranslatedText(sourceText);
    setDetectedLang(null);
    setDetectedLangCode(null);
    setError(null);
  };

  const translate = useCallback(async () => {
    const text = sourceText.trim();
    if (!text) {
      setError("Please enter text to translate.");
      return;
    }
    if (text.length > MAX_CHARS) {
      setError(`Text exceeds ${MAX_CHARS.toLocaleString()} character limit.`);
      return;
    }
    if (sourceLang !== "auto" && sourceLang === targetLang) {
      setError("Source and target languages must be different.");
      return;
    }

    setLoading(true);
    setError(null);
    setTranslatedText("");

    try {
      const res = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text,
          from: sourceLang,
          to: targetLang,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Translation failed.");
      }

      setTranslatedText(data.translatedText);
      if (data.detectedLanguage) {
        setDetectedLangCode(data.detectedLanguage);
        setDetectedLang(getLanguageName(data.detectedLanguage));
      } else {
        setDetectedLang(null);
        setDetectedLangCode(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, [sourceText, sourceLang, targetLang]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        translate();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [translate]);

  const handleSpeak = (panel: "source" | "target") => {
    const text = panel === "source" ? sourceText : translatedText;
    let lang = panel === "source" ? sourceLang : targetLang;
    if (panel === "source" && sourceLang === "auto" && detectedLangCode) {
      lang = detectedLangCode;
    }

    if (speaking && speakingPanel === panel) {
      stop();
      setSpeakingPanel(null);
      return;
    }

    setSpeakingPanel(panel);
    speak(text, lang);
  };

  const copyTranslated = async () => {
    await navigator.clipboard.writeText(translatedText);
  };

  return (
    <div className="relative min-h-screen overflow-hidden">
      <div
        className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-brand-200/40 blur-3xl"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-indigo-200/30 blur-3xl"
        aria-hidden
      />

      <div className="relative mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
        <header className="mb-8 text-center sm:mb-10">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-brand-200/60 bg-brand-50/80 px-4 py-1.5 text-sm font-medium text-brand-700 shadow-sm">
            <Sparkles className="h-4 w-4" />
            Powered by Google Cloud Translation
          </div>
          <div className="mb-3 flex items-center justify-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-600 text-white shadow-glow">
              <Languages className="h-6 w-6" />
            </div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              LinguaFlow
            </h1>
          </div>
          <p className="mx-auto max-w-lg text-slate-600">
            Translate text instantly between 40+ languages with copy and
            text-to-speech support.
          </p>
        </header>

        {apiConfigured === false && (
          <div
            role="alert"
            className="mb-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <p>
              API not configured. Copy <code className="rounded bg-amber-100 px-1">.env.example</code> to{" "}
              <code className="rounded bg-amber-100 px-1">.env</code> and add your Google Cloud Translation API key.
            </p>
          </div>
        )}

        <div className="mb-4 flex flex-wrap items-end justify-center gap-3 sm:gap-4">
          <div className="w-full min-w-[140px] max-w-[200px] sm:w-auto">
            <LanguageSelect
              id="source-lang"
              label="From"
              value={sourceLang}
              onChange={setSourceLang}
            />
          </div>

          <button
            type="button"
            onClick={swapLanguages}
            disabled={sourceLang === "auto"}
            className="mb-0.5 flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-600 disabled:cursor-not-allowed disabled:opacity-40"
            title="Swap languages"
            aria-label="Swap languages"
          >
            <ArrowLeftRight className="h-4 w-4" />
          </button>

          <div className="w-full min-w-[140px] max-w-[200px] sm:w-auto">
            <LanguageSelect
              id="target-lang"
              label="To"
              value={targetLang}
              onChange={setTargetLang}
              excludeAuto
            />
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
          <TextPanel
            label="Source text"
            value={sourceText}
            onChange={(v) => {
              setSourceText(v.slice(0, MAX_CHARS));
              setError(null);
            }}
            placeholder="Enter or paste text to translate…"
            charCount={sourceText.length}
            onSpeak={() => handleSpeak("source")}
            speaking={speaking && speakingPanel === "source"}
          />

          <TextPanel
            label="Translation"
            value={translatedText}
            placeholder="Translation will appear here"
            readOnly
            loading={loading}
            emptyHint="Your translated text will appear here"
            onCopy={copyTranslated}
            onSpeak={() => handleSpeak("target")}
            speaking={speaking && speakingPanel === "target"}
            detectedLanguage={detectedLang}
          />
        </div>

        <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={translate}
            disabled={loading || !sourceText.trim()}
            className="inline-flex min-w-[200px] items-center justify-center gap-2 rounded-xl bg-brand-600 px-8 py-3.5 font-semibold text-white shadow-lg shadow-brand-600/25 transition hover:bg-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-400 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                Translating…
              </>
            ) : (
              <>
                <Languages className="h-5 w-5" />
                Translate
              </>
            )}
          </button>
          <p className="text-xs text-slate-400">
            Press <kbd className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-slate-500">Ctrl</kbd>
            +<kbd className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-slate-500">Enter</kbd> to translate
          </p>
        </div>

        <footer className="mt-12 text-center text-xs text-slate-400">
          LinguaFlow · Language Transition Tool
        </footer>
      </div>
    </div>
  );
}
