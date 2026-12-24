import { useState } from 'react';
import { Check, Copy, Play } from 'lucide-react';

interface ApiDocsViewProps {
  onNotify: (title: string, message: string, tone?: 'emerald' | 'amber' | 'sky' | 'rose') => void;
}

const ENDPOINTS = [
  {
    id: 'convert',
    method: 'POST',
    path: '/v1/convert',
    summary: 'Convert a booking code from one bookmaker to another.',
    curl: `curl -X POST https://api.swapmyslip.app/v1/convert \\
  -H "Authorization: Bearer bb_live_free_demo" \\
  -H "Content-Type: application/json" \\
  -d '{"code":"58CFLYL","source":"bet9ja","target":"sportybet"}'`,
    js: `const res = await fetch("https://api.swapmyslip.app/v1/convert", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ code: "58CFLYL", source: "bet9ja", target: "sportybet" })
});
const data = await res.json();`,
    python: `import requests
res = requests.post(
    "https://api.swapmyslip.app/v1/convert",
    json={"code": "58CFLYL", "source": "bet9ja", "target": "sportybet"}
)
print(res.json())`,
    response: `{
  "status": "ok",
  "source_code": "58CFLYL",
  "source_bookmaker": "bet9ja",
  "target_code": "QGF38Q",
  "target_bookmaker": "sportybet",
  "matched_count": 7,
  "skipped_count": 1,
  "source_total_odds": 24.82,
  "target_total_odds": 25.44
}`,
  },
  {
    id: 'translate',
    method: 'POST',
    path: '/v1/translate',
    summary: 'Deterministic Entity Resolution & Canonical Market Translator (strict squad isolation, ±15m kickoff window, ≥85% confidence).',
    curl: `curl -X POST https://api.swapmyslip.app/v1/translate \\
  -H "Content-Type: application/json" \\
  -d '{"source_bookmaker":"Sportybet","target_bookmaker":"Bet9ja","source_selections":[...],"target_catalog":[...]}'`,
    js: `const res = await fetch("/api/translate", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    source_bookmaker: "Sportybet",
    target_bookmaker: "Bet9ja",
    source_selections: [...],
    target_catalog: [...]
  })
});
const translated = await res.json();`,
    python: `res = requests.post(
    "https://api.swapmyslip.app/v1/translate",
    json={
        "source_bookmaker": "Sportybet",
        "target_bookmaker": "Bet9ja",
        "source_selections": [...],
        "target_catalog": [...]
    }
)`,
    response: `{
  "source_bookmaker": "Sportybet",
  "target_bookmaker": "Bet9ja",
  "summary": { "total_input": 5, "matched": 2, "skipped": 3 },
  "converted_selections": [
    {
      "source_event": "Manchester United FC vs Arsenal",
      "target_event_id": "B9-MUN-ARS-101",
      "target_event_name": "Man Utd vs Arsenal",
      "confidence_score": 0.99,
      "canonical_market": "TOTAL_GOALS",
      "target_market_id": "S_OU",
      "target_outcome_id": "12",
      "specifier": "2.5",
      "status": "MATCHED"
    }
  ],
  "skipped_selections": [
    { "source_event": "Arsenal vs Chelsea", "source_market": "1X2: 1", "reason": "NOT_FOUND" }
  ]
}`,
  },
  {
    id: 'merge',
    method: 'POST',
    path: '/v1/merge',
    summary: 'Merge 2–6 booking codes on the same bookmaker and deduplicate identical selections.',
    curl: `curl -X POST https://api.swapmyslip.app/v1/merge \\
  -H "Content-Type: application/json" \\
  -d '{"bookmaker":"sportybet","codes":["58CFLYL","MS720K"]}'`,
    js: `const res = await fetch("https://api.swapmyslip.app/v1/merge", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ bookmaker: "sportybet", codes: ["58CFLYL", "MS720K"] })
});`,
    python: `res = requests.post(
    "https://api.swapmyslip.app/v1/merge",
    json={"bookmaker": "sportybet", "codes": ["58CFLYL", "MS720K"]}
)`,
    response: `{
  "status": "ok",
  "merged_code": "K9M4P2",
  "unique_selections": 11,
  "duplicates_removed": 3,
  "total_odds": 38.61
}`,
  },
  {
    id: 'inspect',
    method: 'GET',
    path: '/v1/slips/:code',
    summary: 'Fetch fixture legs, markets, odds, and AI confidence breakdown for a booking code.',
    curl: `curl https://api.swapmyslip.app/v1/slips/58CFLYL?bookmaker=bet9ja`,
    js: `const res = await fetch("https://api.swapmyslip.app/v1/slips/58CFLYL?bookmaker=bet9ja");
const slip = await res.json();`,
    python: `slip = requests.get(
    "https://api.swapmyslip.app/v1/slips/58CFLYL",
    params={"bookmaker": "bet9ja"}
).json()`,
    response: `{
  "code": "58CFLYL",
  "bookmaker": "bet9ja",
  "legs": 8,
  "total_odds": 24.82,
  "risk_level": "High",
  "avg_confidence": 75
}`,
  },
  {
    id: 'ocr',
    method: 'POST',
    path: '/v1/ocr',
    summary: 'Extract bet slip selections from a screenshot image into a convertible code.',
    curl: `curl -X POST https://api.swapmyslip.app/v1/ocr \\
  -F "image=@betslip.jpg" -F "target=sportybet"`,
    js: `const form = new FormData();
form.append("image", fileInput.files[0]);
form.append("target", "sportybet");
const res = await fetch("https://api.swapmyslip.app/v1/ocr", { method: "POST", body: form });`,
    python: `res = requests.post(
    "https://api.swapmyslip.app/v1/ocr",
    files={"image": open("betslip.jpg", "rb")},
    data={"target": "sportybet"}
)`,
    response: `{
  "status": "ok",
  "generated_code": "OCR864",
  "confidence": 97.4,
  "selections_extracted": 4,
  "total_odds": 18.64
}`,
  },
];

export function ApiDocsView({ onNotify }: ApiDocsViewProps) {
  const [activeEndpointId, setActiveEndpointId] = useState('convert');
  const [lang, setLang] = useState<'curl' | 'js' | 'python'>('curl');
  const [copied, setCopied] = useState(false);
  const [showSampleResponse, setShowSampleResponse] = useState(true);

  const endpoint = ENDPOINTS.find((e) => e.id === activeEndpointId) ?? ENDPOINTS[0];
  const snippet = endpoint[lang];

  const handleCopy = () => {
    navigator.clipboard?.writeText(snippet).catch(() => {});
    setCopied(true);
    onNotify('Snippet Copied', `${endpoint.method} ${endpoint.path} copied.`, 'emerald');
    window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="border-b border-[#1B262B] pb-6 space-y-1.5">
        <h1 className="text-[clamp(1.6rem,3vw,2.2rem)] font-bold tracking-tight text-[#EFF4F6]">
          Developer API
        </h1>
        <p className="text-[14px] text-[#94A6AE] max-w-2xl">
          Integrate swapmyslip code conversion, merging, slip inspection, and screenshot OCR directly into Telegram bots, tipster sites, or mobile apps.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)] gap-6 items-start">
        <nav className="rounded-xl border border-[#1B262B] bg-[#101619] divide-y divide-[#1B262B] overflow-hidden" aria-label="API Endpoints">
          {ENDPOINTS.map((ep) => {
            const active = ep.id === activeEndpointId;
            return (
              <button
                key={ep.id}
                type="button"
                onClick={() => {
                  setActiveEndpointId(ep.id);
                  setShowSampleResponse(true);
                }}
                className={`w-full p-4 text-left transition-colors ${
                  active ? 'bg-[#06B6D4]/10' : 'hover:bg-[#151D21]'
                }`}
              >
                <span className={`font-mono text-[11px] font-bold ${ep.method === 'GET' ? 'text-sky-400' : 'text-[#06B6D4]'}`}>
                  {ep.method}
                </span>
                <p className="font-mono text-[13px] font-semibold text-[#EFF4F6] mt-0.5">{ep.path}</p>
              </button>
            );
          })}
        </nav>

        <div className="rounded-xl border border-[#1B262B] bg-[#101619] overflow-hidden">
          <div className="p-5 border-b border-[#1B262B] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-mono text-[16px] font-bold text-[#EFF4F6]">
                <span className="text-[#06B6D4] mr-2">{endpoint.method}</span>
                {endpoint.path}
              </h2>
              <p className="mt-1 text-[13px] text-[#94A6AE]">{endpoint.summary}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setShowSampleResponse(true);
                onNotify('Simulated 200 OK', `${endpoint.method} ${endpoint.path} returned in 412ms.`, 'emerald');
              }}
              className="h-9 px-4 rounded-lg bg-[#06B6D4] hover:bg-[#22D3EE] text-[#03161A] text-[12px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Play className="h-3.5 w-3.5" />
              <span>Run Sample</span>
            </button>
          </div>

          <div className="p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="inline-flex rounded-lg border border-[#1B262B] bg-[#080B0D] p-1 gap-1">
                {(['curl', 'js', 'python'] as const).map((l) => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => setLang(l)}
                    className={`px-3 py-1 rounded text-[12px] font-medium capitalize ${
                      lang === l ? 'bg-[#101619] text-[#EFF4F6]' : 'text-[#94A6AE] hover:text-[#EFF4F6]'
                    }`}
                  >
                    {l === 'js' ? 'JavaScript' : l}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 text-[12px] text-[#94A6AE] hover:text-[#22D3EE]"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-[#06B6D4]" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? 'Copied' : 'Copy snippet'}</span>
              </button>
            </div>

            <pre className="rounded-lg border border-[#1B262B] bg-[#080B0D] p-4 overflow-x-auto font-mono text-[12px] leading-relaxed text-[#C7D3D8]">
              <code>{snippet}</code>
            </pre>

            {showSampleResponse && (
              <div className="space-y-1.5">
                <p className="text-[12px] font-mono text-[#22D3EE]">200 OK · Sample JSON Response</p>
                <pre className="rounded-lg border border-[#06B6D4]/25 bg-[#080B0D] p-4 overflow-x-auto font-mono text-[12px] leading-relaxed text-[#67E8F9]">
                  <code>{endpoint.response}</code>
                </pre>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
