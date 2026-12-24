import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Loader2, Play, Radio, Square } from 'lucide-react';

interface ApiDocsViewProps {
  onNotify: (title: string, message: string, tone?: 'emerald' | 'amber' | 'sky' | 'rose') => void;
}

interface EndpointSpec {
  id: string;
  method: 'GET' | 'POST' | 'SSE';
  path: string;
  livePath: string;
  auth: string;
  summary: string;
  requestBody?: Record<string, unknown>;
  curl: string;
  js: string;
  python: string;
  sampleResponse: string;
}

const ENDPOINTS: EndpointSpec[] = [
  {
    id: 'bookmakers',
    method: 'GET',
    path: '/api/v1/bookmakers',
    livePath: '/api/v1/bookmakers',
    auth: 'Public',
    summary: 'List all 19 supported bookmakers, numeric IDs, code lengths, source-only flags, and country codes.',
    curl: `curl https://api.swapmyslip.app/api/v1/bookmakers`,
    js: `const res = await fetch("/api/v1/bookmakers");
const { data } = await res.json();`,
    python: `import requests
data = requests.get("https://api.swapmyslip.app/api/v1/bookmakers").json()`,
    sampleResponse: `{
  "message": "success",
  "data": [
    {
      "id": 1,
      "name": "sportybet",
      "display_name": "Sportybet",
      "short_code": "SB",
      "source_only": false,
      "code_length": 6,
      "countries": [{ "country": "Nigeria", "code": "ng" }, { "country": "Ghana", "code": "gh" }]
    }
  ]
}`,
  },
  {
    id: 'usage',
    method: 'GET',
    path: '/api/v1/usage',
    livePath: '/api/v1/usage',
    auth: 'X-API-Key (optional in demo)',
    summary: 'Inspect active plan mode (test/live), daily, monthly, and per-minute rate-limit quotas.',
    curl: `curl https://api.swapmyslip.app/api/v1/usage \\
  -H "X-API-Key: sms_test_demo_key"`,
    js: `const res = await fetch("/api/v1/usage", {
  headers: { "X-API-Key": "sms_test_demo_key" }
});
const usage = await res.json();`,
    python: `res = requests.get(
    "https://api.swapmyslip.app/api/v1/usage",
    headers={"X-API-Key": "sms_test_demo_key"}
)`,
    sampleResponse: `{
  "message": "success",
  "data": {
    "plan": "sandbox",
    "mode": "test",
    "daily_limit": 500,
    "daily_remaining": 499,
    "monthly_limit": 10000,
    "monthly_remaining": 9999,
    "per_minute_limit": 60,
    "minute_remaining": 59
  }
}`,
  },
  {
    id: 'convert',
    method: 'POST',
    path: '/api/v1/convert',
    livePath: '/api/v1/convert',
    auth: 'X-API-Key',
    summary: 'Convert a booking code across bookmakers using strict squad isolation, ±15m kickoff checks, and canonical market mapping.',
    requestBody: { code: '58CFLYL', from: 'bet9ja', to: 'sportybet', country: 'ng' },
    curl: `curl -X POST https://api.swapmyslip.app/api/v1/convert \\
  -H "X-API-Key: sms_test_demo_key" \\
  -H "Content-Type: application/json" \\
  -d '{"code":"58CFLYL","from":"bet9ja","to":"sportybet","country":"ng"}'`,
    js: `const res = await fetch("/api/v1/convert", {
  method: "POST",
  headers: { "Content-Type": "application/json", "X-API-Key": "sms_test_demo_key" },
  body: JSON.stringify({ code: "58CFLYL", from: "bet9ja", to: "sportybet", country: "ng" })
});
const payload = await res.json();`,
    python: `res = requests.post(
    "https://api.swapmyslip.app/api/v1/convert",
    headers={"X-API-Key": "sms_test_demo_key"},
    json={"code": "58CFLYL", "from": "bet9ja", "to": "sportybet", "country": "ng"}
)`,
    sampleResponse: `{
  "message": "success",
  "data": {
    "shareCode": "QGF38Q",
    "shareURL": "https://www.sportybet.com/ng/m/sport/football?shareCode=QGF38Q",
    "sourceBookmaker": "bet9ja",
    "targetBookmaker": "sportybet",
    "matchedCount": 7,
    "skippedCount": 1
  }
}`,
  },
  {
    id: 'merge',
    method: 'POST',
    path: '/api/v1/merge',
    livePath: '/api/v1/merge',
    auth: 'X-API-Key',
    summary: 'Merge 2 to 100 booking codes onto a target bookmaker (slug or numeric ID), deduplicating legs and capping at 40 selections.',
    requestBody: { bookmaker: 'sportybet', codes: ['58CFLYL', 'MS720K'], country: 'ng' },
    curl: `curl -X POST https://api.swapmyslip.app/api/v1/merge \\
  -H "X-API-Key: sms_test_demo_key" \\
  -H "Content-Type: application/json" \\
  -d '{"bookmaker":"sportybet","codes":["58CFLYL","MS720K"],"country":"ng"}'`,
    js: `const res = await fetch("/api/v1/merge", {
  method: "POST",
  headers: { "Content-Type": "application/json", "X-API-Key": "sms_test_demo_key" },
  body: JSON.stringify({ bookmaker: "sportybet", codes: ["58CFLYL", "MS720K"], country: "ng" })
});`,
    python: `res = requests.post(
    "https://api.swapmyslip.app/api/v1/merge",
    headers={"X-API-Key": "sms_test_demo_key"},
    json={"bookmaker": "sportybet", "codes": ["58CFLYL", "MS720K"], "country": "ng"}
)`,
    sampleResponse: `{
  "message": "success",
  "data": {
    "shareCode": "K9M4P2",
    "shareURL": "https://www.sportybet.com/ng/m/sport/football?shareCode=K9M4P2",
    "codesUsed": 2,
    "maxSelections": 40,
    "totalOdds": 38.61
  }
}`,
  },
  {
    id: 'load',
    method: 'POST',
    path: '/api/v1/code/load',
    livePath: '/api/v1/code/load',
    auth: 'X-API-Key',
    summary: 'Inspect a single booking code and return fixture legs, total odds, risk tier, implied probability, and confidence.',
    requestBody: { bookmaker: 'bet9ja', code: '58CFLYL', country: 'ng' },
    curl: `curl -X POST https://api.swapmyslip.app/api/v1/code/load \\
  -H "X-API-Key: sms_test_demo_key" \\
  -H "Content-Type: application/json" \\
  -d '{"bookmaker":"bet9ja","code":"58CFLYL","country":"ng"}'`,
    js: `const res = await fetch("/api/v1/code/load", {
  method: "POST",
  headers: { "Content-Type": "application/json", "X-API-Key": "sms_test_demo_key" },
  body: JSON.stringify({ bookmaker: "bet9ja", code: "58CFLYL", country: "ng" })
});`,
    python: `res = requests.post(
    "https://api.swapmyslip.app/api/v1/code/load",
    headers={"X-API-Key": "sms_test_demo_key"},
    json={"bookmaker": "bet9ja", "code": "58CFLYL", "country": "ng"}
)`,
    sampleResponse: `{
  "message": "success",
  "data": {
    "bookmaker": "bet9ja",
    "code": "58CFLYL",
    "count": 8,
    "totalOdds": 24.82,
    "riskLevel": "High",
    "avgConfidence": 75
  }
}`,
  },
  {
    id: 'compare',
    method: 'POST',
    path: '/api/v1/code/compare',
    livePath: '/api/v1/code/compare',
    auth: 'X-API-Key',
    summary: 'Align two booking codes across bookmakers using normalized team names and squad isolation to expose odds differences.',
    requestBody: {
      a: { bookmaker: 'bet9ja', code: '58CFLYL', country: 'ng' },
      b: { bookmaker: 'sportybet', code: 'BT9X4', country: 'ng' },
    },
    curl: `curl -X POST https://api.swapmyslip.app/api/v1/code/compare \\
  -H "X-API-Key: sms_test_demo_key" \\
  -H "Content-Type: application/json" \\
  -d '{"a":{"bookmaker":"bet9ja","code":"58CFLYL"},"b":{"bookmaker":"sportybet","code":"BT9X4"}}'`,
    js: `const res = await fetch("/api/v1/code/compare", {
  method: "POST",
  headers: { "Content-Type": "application/json", "X-API-Key": "sms_test_demo_key" },
  body: JSON.stringify({
    a: { bookmaker: "bet9ja", code: "58CFLYL" },
    b: { bookmaker: "sportybet", code: "BT9X4" }
  })
});`,
    python: `res = requests.post(
    "https://api.swapmyslip.app/api/v1/code/compare",
    headers={"X-API-Key": "sms_test_demo_key"},
    json={"a": {"bookmaker": "bet9ja", "code": "58CFLYL"}, "b": {"bookmaker": "sportybet", "code": "BT9X4"}}
)`,
    sampleResponse: `{
  "message": "success",
  "data": {
    "summary": { "common": 3, "only_a": 5, "only_b": 2 },
    "oddsDiff": -1.42,
    "common": [{ "home": "Arsenal", "away": "Liverpool", "same_pick": true, "odds_diff": 0.08 }]
  }
}`,
  },
  {
    id: 'ocr',
    method: 'POST',
    path: '/api/v1/ocr',
    livePath: '/api/v1/ocr',
    auth: 'X-API-Key',
    summary: 'Extract a bet slip screenshot (PNG/JPG/WebP, max 10MB) into a shareable booking code and target shareURL.',
    requestBody: { target_bookmaker: 'sportybet', country: 'ng', file_name: 'sample-multi-bet-slip.jpg' },
    curl: `curl -X POST https://api.swapmyslip.app/api/v1/ocr \\
  -H "X-API-Key: sms_test_demo_key" \\
  -H "Content-Type: application/json" \\
  -d '{"target_bookmaker":"sportybet","country":"ng","file_name":"sample-multi-bet-slip.jpg"}'`,
    js: `const res = await fetch("/api/v1/ocr", {
  method: "POST",
  headers: { "Content-Type": "application/json", "X-API-Key": "sms_test_demo_key" },
  body: JSON.stringify({ target_bookmaker: "sportybet", country: "ng", file_name: "betslip.jpg" })
});`,
    python: `res = requests.post(
    "https://api.swapmyslip.app/api/v1/ocr",
    headers={"X-API-Key": "sms_test_demo_key"},
    json={"target_bookmaker": "sportybet", "country": "ng", "file_name": "betslip.jpg"}
)`,
    sampleResponse: `{
  "message": "success",
  "data": {
    "status": "extracted",
    "shareCode": "OCR864",
    "shareURL": "https://www.sportybet.com/ng/m/sport/football?shareCode=OCR864",
    "confidence": 97.4,
    "selectionsExtracted": 4,
    "totalOdds": 18.64
  }
}`,
  },
  {
    id: 'odds',
    method: 'GET',
    path: '/api/v1/odds',
    livePath: '/api/v1/odds?home=Arsenal&away=Liverpool&competition=Premier+League',
    auth: 'X-API-Key',
    summary: 'Cross-bookmaker odds snapshot across 8 markets with best_bookie, movement deltas, arb_summary, and closest_to_arb.',
    curl: `curl "https://api.swapmyslip.app/api/v1/odds?home=Arsenal&away=Liverpool" \\
  -H "X-API-Key: sms_test_demo_key"`,
    js: `const res = await fetch("/api/v1/odds?home=Arsenal&away=Liverpool", {
  headers: { "X-API-Key": "sms_test_demo_key" }
});
const { data } = await res.json();`,
    python: `res = requests.get(
    "https://api.swapmyslip.app/api/v1/odds",
    params={"home": "Arsenal", "away": "Liverpool"},
    headers={"X-API-Key": "sms_test_demo_key"}
)`,
    sampleResponse: `{
  "message": "success",
  "data": {
    "bookmakers": ["sportybet", "bet9ja", "msport", "footballcom", "betking", "1xbet", "22bet", "paripesa"],
    "arb_summary": { "exists": false, "best_profit_pct": 0, "count": 0 },
    "changed": true
  }
}`,
  },
  {
    id: 'odds-stream',
    method: 'SSE',
    path: '/api/v1/odds/stream',
    livePath: '/api/v1/odds/stream?home=Arsenal&away=Liverpool&competition=Premier+League',
    auth: 'X-API-Key',
    summary: 'Real-time Server-Sent Events stream pushing live odds updates, direction (up/down), delta, and arb metrics every 2.5s.',
    curl: `curl -N "https://api.swapmyslip.app/api/v1/odds/stream?home=Arsenal&away=Liverpool"`,
    js: `const sse = new EventSource("/api/v1/odds/stream?home=Arsenal&away=Liverpool");
sse.addEventListener("odds", (event) => {
  const snapshot = JSON.parse(event.data);
  console.log("Tick", snapshot.tick, "changed:", snapshot.changed);
});`,
    python: `import requests
with requests.get("https://api.swapmyslip.app/api/v1/odds/stream?home=Arsenal&away=Liverpool", stream=True) as r:
    for line in r.iter_lines(decode_unicode=True):
        if line and line.startswith("data:"):
            print(line)`,
    sampleResponse: `event: odds
data: {"tick":1,"changed":true,"arb_summary":{"exists":false,"best_profit_pct":0}}`,
  },
  {
    id: 'translate',
    method: 'POST',
    path: '/api/translate',
    livePath: '/api/translate',
    auth: 'Public',
    summary: 'Deterministic Sports Betting Schema Translator returning ONLY the strict canonical JSON schema (≥85% match, ±15m kickoff, squad isolation).',
    requestBody: {
      source_bookmaker: 'Sportybet',
      target_bookmaker: 'Bet9ja',
      source_selections: [
        {
          event: 'Man. Utd vs Chelsea FC',
          league: 'Premier League',
          kickoff: '2026-12-26T15:00:00Z',
          raw_market: 'Over/Under',
          raw_outcome: 'Over 2.5',
        },
      ],
      target_catalog: [
        {
          event_id: 'b9j_88412',
          event_name: 'Manchester United - Chelsea',
          kickoff: '2026-12-26T15:00:00Z',
          markets: [
            {
              market_id: '18',
              name: 'Total Goals',
              specifier: 'total=2.5',
              outcomes: [
                { outcome_id: '12', name: 'Over' },
                { outcome_id: '13', name: 'Under' },
              ],
            },
          ],
        },
      ],
    },
    curl: `curl -X POST https://api.swapmyslip.app/api/translate \\
  -H "Content-Type: application/json" \\
  -d '{"source_bookmaker":"Sportybet","target_bookmaker":"Bet9ja","source_selections":[...],"target_catalog":[...]}'`,
    js: `const res = await fetch("/api/translate", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ source_bookmaker, target_bookmaker, source_selections, target_catalog })
});`,
    python: `res = requests.post(
    "https://api.swapmyslip.app/api/translate",
    json={"source_bookmaker": "Sportybet", "target_bookmaker": "Bet9ja", "source_selections": [], "target_catalog": []}
)`,
    sampleResponse: `{
  "source_bookmaker": "Sportybet",
  "target_bookmaker": "Bet9ja",
  "summary": { "total_input": 1, "matched": 1, "skipped": 0 },
  "converted_selections": [
    {
      "source_event": "Man. Utd vs Chelsea FC",
      "target_event_id": "b9j_88412",
      "confidence_score": 0.96,
      "canonical_market": "TOTAL_GOALS",
      "target_market_id": "18",
      "target_outcome_id": "12",
      "specifier": "total=2.5",
      "status": "MATCHED"
    }
  ],
  "skipped_selections": []
}`,
  },
];

const ERROR_CODES = [
  { status: '400', code: 'bad_request', desc: 'Malformed JSON body or invalid parameter type.' },
  { status: '401', code: 'invalid_api_key', desc: 'Unrecognized X-API-Key format (use sms_live_... or sms_test_...).' },
  { status: '403', code: 'forbidden_domain', desc: 'Request Origin/Referer is not on the API key allowlist.' },
  { status: '410', code: 'event_started', desc: 'Pre-match odds are no longer available because the match went live.' },
  { status: '422', code: 'validation_failed', desc: 'Invalid bookmaker slug, route, code length, or image payload.' },
  { status: '429', code: 'rate_limit_exceeded', desc: 'Per-minute or daily quota reached; check X-RateLimit-* headers.' },
];

export function ApiDocsView({ onNotify }: ApiDocsViewProps) {
  const [activeEndpointId, setActiveEndpointId] = useState('convert');
  const [lang, setLang] = useState<'curl' | 'js' | 'python'>('curl');
  const [copied, setCopied] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [liveStatus, setLiveStatus] = useState<string>('Sample');
  const [liveOutput, setLiveOutput] = useState<string>(ENDPOINTS[2].sampleResponse);
  const [liveHeaders, setLiveHeaders] = useState<Array<[string, string]>>([]);
  const [sseActive, setSseActive] = useState(false);
  const sseRef = useRef<EventSource | null>(null);

  const endpoint = ENDPOINTS.find((e) => e.id === activeEndpointId) ?? ENDPOINTS[0];
  const snippet = endpoint[lang];

  const stopSse = () => {
    if (sseRef.current) {
      sseRef.current.close();
      sseRef.current = null;
    }
    setSseActive(false);
  };

  useEffect(() => {
    return () => stopSse();
  }, []);

  const handleSelectEndpoint = (ep: EndpointSpec) => {
    stopSse();
    setActiveEndpointId(ep.id);
    setLiveStatus('Sample');
    setLiveOutput(ep.sampleResponse);
    setLiveHeaders([]);
  };

  const handleCopy = () => {
    navigator.clipboard?.writeText(snippet).catch(() => {});
    setCopied(true);
    onNotify('Snippet Copied', `${endpoint.method} ${endpoint.path} copied.`, 'emerald');
    window.setTimeout(() => setCopied(false), 1500);
  };

  const handleTryLive = async () => {
    if (endpoint.method === 'SSE') {
      if (sseActive) {
        stopSse();
        return;
      }
      setSseActive(true);
      setLiveStatus('Streaming SSE (live)…');
      setLiveHeaders([['Content-Type', 'text/event-stream; charset=utf-8']]);
      const source = new EventSource(endpoint.livePath);
      sseRef.current = source;

      source.addEventListener('odds', (ev: Event) => {
        try {
          const parsed = JSON.parse((ev as MessageEvent<string>).data) as { tick?: number; changed?: boolean; arb_summary?: unknown; match?: unknown };
          setLiveOutput(
            JSON.stringify(
              {
                tick: parsed.tick,
                changed: parsed.changed,
                match: parsed.match,
                arb_summary: parsed.arb_summary,
                note: 'Live SSE tick pushed by /api/v1/odds/stream every 2.5s',
              },
              null,
              2
            )
          );
        } catch {
          setLiveOutput((ev as MessageEvent<string>).data);
        }
      });

      source.addEventListener('error', () => {
        stopSse();
        setLiveStatus('Stream closed');
      });
      return;
    }

    setIsRunning(true);
    const started = performance.now();
    try {
      const res = await fetch(endpoint.livePath, {
        method: endpoint.method,
        headers: {
          ...(endpoint.method === 'POST' ? { 'Content-Type': 'application/json' } : {}),
          'X-API-Key': 'sms_test_docs_runner',
        },
        body: endpoint.method === 'POST' ? JSON.stringify(endpoint.requestBody ?? {}) : undefined,
      });
      const ms = Math.round(performance.now() - started);
      const text = await res.text();
      let formatted = text;
      try {
        formatted = JSON.stringify(JSON.parse(text), null, 2);
      } catch {
        // Leave raw text
      }
      const interestingHeaders: Array<[string, string]> = [];
      ['x-api-mode', 'x-ratelimit-daily-remaining', 'x-ratelimit-minute-remaining', 'x-ratelimit-minute-limit'].forEach((name) => {
        const val = res.headers.get(name);
        if (val) interestingHeaders.push([name, val]);
      });
      setLiveHeaders(interestingHeaders);
      setLiveStatus(`${res.status} ${res.statusText} · ${ms}ms`);
      setLiveOutput(formatted);
      onNotify(`Live ${res.status}`, `${endpoint.method} ${endpoint.path} responded in ${ms}ms.`, res.ok ? 'emerald' : 'amber');
    } catch {
      setLiveStatus('Offline fallback');
      setLiveOutput(endpoint.sampleResponse);
      onNotify('Request Failed', 'Could not reach local API server; showing sample payload.', 'amber');
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="border-b border-[#1B262B] pb-6 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-[clamp(1.6rem,3vw,2.2rem)] font-bold tracking-tight text-[#EFF4F6]">
            Developer API & Real-Time Odds Stream
          </h1>
          <p className="text-[14px] text-[#94A6AE] max-w-2xl">
            REST + Server-Sent Events (SSE) API for real-time bet conversion, code merging, slip inspection/comparison, screenshot-to-code OCR, and live multi-bookmaker odds deltas.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-[12px] font-mono">
          <span className="px-3 py-1.5 rounded-lg border border-[#1B262B] bg-[#0C1114] text-[#94A6AE]">
            Header: <span className="text-[#22D3EE]">X-API-Key</span>
          </span>
          <span className="px-3 py-1.5 rounded-lg border border-[#1B262B] bg-[#0C1114] text-[#94A6AE]">
            Keys: <span className="text-[#4ADE80]">sms_live_</span> / <span className="text-amber-300">sms_test_</span>
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[270px_minmax(0,1fr)] gap-6 items-start">
        <nav className="rounded-xl border border-[#1B262B] bg-[#101619] divide-y divide-[#1B262B] overflow-hidden" aria-label="API Endpoints">
          {ENDPOINTS.map((ep) => {
            const active = ep.id === activeEndpointId;
            return (
              <button
                key={ep.id}
                type="button"
                onClick={() => handleSelectEndpoint(ep)}
                className={`w-full px-4 py-3 text-left transition-colors ${
                  active ? 'bg-[#06B6D4]/10' : 'hover:bg-[#151D21]'
                }`}
              >
                <span
                  className={`font-mono text-[10px] font-bold tracking-wider ${
                    ep.method === 'SSE'
                      ? 'text-[#4ADE80]'
                      : ep.method === 'GET'
                      ? 'text-sky-400'
                      : 'text-[#06B6D4]'
                  }`}
                >
                  {ep.method}
                </span>
                <p className="font-mono text-[12.5px] font-semibold text-[#EFF4F6] mt-0.5 truncate">
                  {ep.path}
                </p>
              </button>
            );
          })}
        </nav>

        <div className="space-y-5">
          <div className="rounded-xl border border-[#1B262B] bg-[#101619] overflow-hidden">
            <div className="p-5 border-b border-[#1B262B] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-mono text-[16px] font-bold text-[#EFF4F6] flex flex-wrap items-center gap-2">
                  <span
                    className={
                      endpoint.method === 'SSE'
                        ? 'text-[#4ADE80]'
                        : endpoint.method === 'GET'
                        ? 'text-sky-400'
                        : 'text-[#06B6D4]'
                    }
                  >
                    {endpoint.method}
                  </span>
                  <span>{endpoint.path}</span>
                  <span className="text-[11px] font-sans font-normal text-[#667982]">
                    {endpoint.auth}
                  </span>
                </h2>
                <p className="mt-1 text-[13px] text-[#94A6AE]">{endpoint.summary}</p>
              </div>
              <button
                type="button"
                disabled={isRunning}
                onClick={handleTryLive}
                className={`h-9 px-4 rounded-lg text-[12px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                  sseActive
                    ? 'bg-rose-500/20 border border-rose-500/40 text-rose-300 hover:bg-rose-500/30'
                    : 'bg-[#06B6D4] hover:bg-[#22D3EE] text-[#03161A]'
                }`}
              >
                {isRunning ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : sseActive ? (
                  <Square className="h-3.5 w-3.5" />
                ) : endpoint.method === 'SSE' ? (
                  <Radio className="h-3.5 w-3.5" />
                ) : (
                  <Play className="h-3.5 w-3.5" />
                )}
                <span>
                  {isRunning
                    ? 'Running…'
                    : sseActive
                    ? 'Stop Stream'
                    : endpoint.method === 'SSE'
                    ? 'Connect Stream'
                    : 'Try It Live'}
                </span>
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

              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className={`text-[12px] font-mono ${sseActive ? 'text-[#4ADE80]' : 'text-[#22D3EE]'}`}>
                    {liveStatus}
                  </p>
                  {liveHeaders.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {liveHeaders.map(([k, v]) => (
                        <span key={k} className="text-[10px] font-mono text-[#667982]">
                          {k}: <span className="text-[#C7D3D8]">{v}</span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <pre className="rounded-lg border border-[#06B6D4]/25 bg-[#080B0D] p-4 overflow-x-auto max-h-[360px] font-mono text-[12px] leading-relaxed text-[#67E8F9]">
                  <code>{liveOutput}</code>
                </pre>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-[#1B262B] bg-[#101619] p-5 space-y-3">
            <h3 className="text-[14px] font-semibold text-[#EFF4F6]">Standard Error Codes</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[12px]">
                <thead className="text-[#667982] border-b border-[#1B262B]">
                  <tr>
                    <th className="py-2 pr-4 font-medium">HTTP</th>
                    <th className="py-2 pr-4 font-medium">error_code</th>
                    <th className="py-2 font-medium">Meaning</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1B262B]">
                  {ERROR_CODES.map((row) => (
                    <tr key={row.code}>
                      <td className="py-2 pr-4 font-mono text-amber-300">{row.status}</td>
                      <td className="py-2 pr-4 font-mono text-[#EFF4F6]">{row.code}</td>
                      <td className="py-2 text-[#94A6AE]">{row.desc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
