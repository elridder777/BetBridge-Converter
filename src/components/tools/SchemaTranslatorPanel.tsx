import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Braces,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Play,
  RotateCcw,
} from 'lucide-react';
import { SAMPLE_TRANSLATOR_INPUT } from '../../data/targetCatalog';
import { translateSelections, type TranslationInput, type TranslationOutput } from '../../utils/schemaTranslator';

interface SchemaTranslatorPanelProps {
  latestTranslation?: TranslationOutput | null;
  onNotify: (title: string, message: string, tone?: 'emerald' | 'amber' | 'sky' | 'rose') => void;
}

export function SchemaTranslatorPanel({ latestTranslation, onNotify }: SchemaTranslatorPanelProps) {
  const [expanded, setExpanded] = useState(false);
  const [mode, setMode] = useState<'latest' | 'custom'>(latestTranslation ? 'latest' : 'custom');

  useEffect(() => {
    if (latestTranslation) {
      setMode('latest');
    }
  }, [latestTranslation]);
  const [inputJson, setInputJson] = useState(() =>
    JSON.stringify(SAMPLE_TRANSLATOR_INPUT, null, 2)
  );
  const [customOutput, setCustomOutput] = useState<TranslationOutput | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [copied, setCopied] = useState(false);

  const activeOutput = mode === 'latest' && latestTranslation ? latestTranslation : customOutput;

  const handleRunTranslator = async () => {
    setError(null);
    let parsed: TranslationInput;
    try {
      parsed = JSON.parse(inputJson) as TranslationInput;
    } catch {
      setError('Invalid JSON syntax. Fix brackets, quotes, or trailing commas and try again.');
      return;
    }
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      !parsed.source_bookmaker ||
      !parsed.target_bookmaker ||
      !Array.isArray(parsed.source_selections) ||
      !Array.isArray(parsed.target_catalog)
    ) {
      setError(
        'JSON must include source_bookmaker, target_bookmaker, source_selections (array), and target_catalog (array).'
      );
      return;
    }

    setRunning(true);
    try {
      const res = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed),
      });
      if (res.ok) {
        const data = (await res.json()) as TranslationOutput;
        setCustomOutput(data);
      } else {
        const fallback = translateSelections(parsed);
        setCustomOutput(fallback);
      }
      setMode('custom');
    } catch {
      const fallback = translateSelections(parsed);
      setCustomOutput(fallback);
      setMode('custom');
    } finally {
      setRunning(false);
    }
  };

  const handleCopyJson = () => {
    if (!activeOutput) return;
    const raw = JSON.stringify(activeOutput, null, 2);
    navigator.clipboard?.writeText(raw).catch(() => {});
    setCopied(true);
    onNotify('JSON Copied', 'Canonical schema translation JSON copied to clipboard.', 'emerald');
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="rounded-xl border border-[#1B262B] bg-[#0C1114] overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#101619] transition-colors"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <Braces className="h-4 w-4 text-[#06B6D4] shrink-0" />
          <div className="min-w-0">
            <p className="text-[13px] font-semibold text-[#EFF4F6]">
              Schema Translator &amp; Entity Resolution (JSON)
            </p>
            <p className="text-[11px] text-[#667982] truncate">
              Deterministic ±15m kickoff window · strict squad isolation · ≥85% confidence · canonical market mapping
            </p>
          </div>
        </div>
        {expanded ? (
          <ChevronUp className="h-4 w-4 text-[#667982] shrink-0" />
        ) : (
          <ChevronDown className="h-4 w-4 text-[#667982] shrink-0" />
        )}
      </button>

      {expanded && (
        <div className="border-t border-[#1B262B] p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-lg border border-[#1B262B] bg-[#080B0D] p-0.5">
              {latestTranslation && (
                <button
                  type="button"
                  onClick={() => setMode('latest')}
                  className={`px-3 py-1.5 rounded-md text-[12px] font-medium transition-colors ${
                    mode === 'latest'
                      ? 'bg-[#06B6D4] text-[#03161A]'
                      : 'text-[#94A6AE] hover:text-[#EFF4F6]'
                  }`}
                >
                  Last Conversion Output
                </button>
              )}
              <button
                type="button"
                onClick={() => setMode('custom')}
                className={`px-3 py-1.5 rounded-md text-[12px] font-medium transition-colors ${
                  mode === 'custom' || !latestTranslation
                    ? 'bg-[#06B6D4] text-[#03161A]'
                    : 'text-[#94A6AE] hover:text-[#EFF4F6]'
                }`}
              >
                Translate Custom JSON
              </button>
            </div>

            {activeOutput && (
              <button
                type="button"
                onClick={handleCopyJson}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#26373E] bg-[#101619] hover:border-[#06B6D4]/50 text-[12px] font-medium text-[#EFF4F6] transition-colors"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-[#4ADE80]" /> : <Copy className="h-3.5 w-3.5 text-[#06B6D4]" />}
                <span>{copied ? 'Copied JSON' : 'Copy JSON'}</span>
              </button>
            )}
          </div>

          {(mode === 'custom' || !latestTranslation) && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="schema-translator-input" className="text-[12px] font-medium text-[#94A6AE]">
                  Input Payload (source_selections + target_catalog)
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setInputJson(JSON.stringify(SAMPLE_TRANSLATOR_INPUT, null, 2));
                      setError(null);
                    }}
                    className="inline-flex items-center gap-1 text-[11px] text-[#94A6AE] hover:text-[#22D3EE]"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>Load Sample</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleRunTranslator}
                    disabled={running}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#06B6D4] hover:bg-[#22D3EE] disabled:opacity-60 text-[#03161A] text-[12px] font-semibold transition-colors"
                  >
                    <Play className="h-3 w-3" />
                    <span>{running ? 'Translating…' : 'Run Translator'}</span>
                  </button>
                </div>
              </div>
              <textarea
                id="schema-translator-input"
                value={inputJson}
                onChange={(e) => {
                  setInputJson(e.target.value);
                  if (error) setError(null);
                }}
                rows={10}
                spellCheck={false}
                className="w-full rounded-lg border border-[#1B262B] bg-[#080B0D] p-3 font-mono text-[11px] leading-relaxed text-[#EFF4F6] focus:border-[#06B6D4] focus:outline-none focus:ring-2 focus:ring-[#06B6D4]/20"
              />
              {error && (
                <div className="flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[12px] text-rose-300" role="alert">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-rose-400" />
                  <span>{error}</span>
                </div>
              )}
            </div>
          )}

          {activeOutput && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                <span className="text-[#667982]">
                  {activeOutput.source_bookmaker} → {activeOutput.target_bookmaker}
                </span>
                <span className="text-[#94A6AE] tabular-nums">
                  total: {activeOutput.summary.total_input} ·{' '}
                  <span className="text-[#4ADE80]">matched: {activeOutput.summary.matched}</span> ·{' '}
                  <span className="text-amber-300">skipped: {activeOutput.summary.skipped}</span>
                </span>
              </div>
              <pre className="max-h-[320px] overflow-auto rounded-lg border border-[#1B262B] bg-[#080B0D] p-3 font-mono text-[11px] leading-relaxed text-[#22D3EE]">
                {JSON.stringify(activeOutput, null, 2)}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
