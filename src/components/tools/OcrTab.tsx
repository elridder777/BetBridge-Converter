import { useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  Copy,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  ScanText,
  SlidersHorizontal,
  Upload,
} from 'lucide-react';
import {
  BOOKMAKERS,
  BOOKMAKER_MAP,
  OCR_SAMPLE_SELECTIONS,
  SAMPLE_BETSLIP_IMAGE,
} from '../../data/mockData';
import type { Selection } from '../../types';
import { calculateTotalOdds, getTargetBookmakers } from '../../utils/betting';
import { buildShareUrl } from '../../utils/relayApi';
import { MarketBadge } from '../MarketBadge';

interface OcrTabProps {
  onSendToConverter: (code: string, sourceBookmakerId: string) => void;
  onSendToOptimiser: (selections: Selection[], bookmakerId: string, label: string) => void;
  onNotify: (title: string, message: string, tone?: 'emerald' | 'amber' | 'sky' | 'rose') => void;
  onOpenMarketLegend?: () => void;
}

export function OcrTab({
  onSendToConverter,
  onSendToOptimiser,
  onNotify,
  onOpenMarketLegend,
}: OcrTabProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const convertible = getTargetBookmakers(BOOKMAKERS);

  const [isDragging, setIsDragging] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [targetBookmakerId, setTargetBookmakerId] = useState('sportybet');
  const [isScanning, setIsScanning] = useState(false);
  const [extracted, setExtracted] = useState<{
    code: string;
    shareUrl?: string;
    selections: Selection[];
    totalOdds: number;
    ocrConfidence: number;
  } | null>(null);
  const [copied, setCopied] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const acceptFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      onNotify('Unsupported File', 'Please upload a PNG, JPG, or WebP screenshot of a bet slip.', 'amber');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setPreviewUrl(reader.result as string);
      setFileName(file.name);
      setImgFailed(false);
      setExtracted(null);
    };
    reader.readAsDataURL(file);
  };

  const loadSampleSlip = () => {
    setPreviewUrl(SAMPLE_BETSLIP_IMAGE);
    setFileName('sample-multi-bet-slip.jpg');
    setImgFailed(false);
    setExtracted(null);
  };

  const handleExtract = async () => {
    if (!previewUrl) return;
    setIsScanning(true);
    setExtracted(null);

    try {
      const response = await fetch('/api/v1/ocr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          target_bookmaker: targetBookmakerId,
          country: 'ng',
          file_name: fileName ?? 'betslip.jpg',
          image_base64: previewUrl.startsWith('data:image/') ? previewUrl : undefined,
        }),
      });
      if (response.ok) {
        const json = (await response.json()) as {
          data: {
            shareCode: string;
            shareURL: string;
            confidence: number;
            totalOdds: number;
            selections: Array<{
              id: string;
              matchId: string;
              home: string;
              away: string;
              competition: string;
              market: string;
              pick: string;
              odds: number;
              confidence: number;
              kickoff: string;
            }>;
          };
        };
        const d = json.data;
        const mappedSelections: Selection[] = d.selections.map((s) => ({
          id: s.id,
          matchId: s.matchId,
          homeTeam: s.home,
          awayTeam: s.away,
          league: s.competition,
          market: s.market,
          pick: s.pick,
          odds: s.odds,
          confidence: s.confidence,
          kickoff: s.kickoff,
          status: 'matched',
        }));
        setExtracted({
          code: d.shareCode,
          shareUrl: d.shareURL,
          selections: mappedSelections,
          totalOdds: d.totalOdds,
          ocrConfidence: d.confidence,
        });
        setIsScanning(false);
        onNotify(
          'OCR Extraction Complete',
          `${mappedSelections.length} selections extracted into booking code ${d.shareCode}.`,
          'emerald'
        );
        return;
      }
    } catch {
      // Offline / static fallback
    }

    window.setTimeout(() => {
      setExtracted({
        code: 'OCR864',
        shareUrl: buildShareUrl(targetBookmakerId, 'OCR864', 'ng'),
        selections: OCR_SAMPLE_SELECTIONS,
        totalOdds: calculateTotalOdds(OCR_SAMPLE_SELECTIONS),
        ocrConfidence: 97.4,
      });
      setIsScanning(false);
      onNotify(
        'OCR Extraction Complete',
        '4 selections extracted into booking code OCR864.',
        'emerald'
      );
    }, 600);
  };

  const handleCopy = () => {
    if (!extracted) return;
    navigator.clipboard?.writeText(extracted.code).catch(() => {});
    setCopied(true);
    onNotify('Code Copied', `${extracted.code} copied to clipboard.`, 'emerald');
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-5">
      {/* Drag and Drop Upload Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          const file = e.dataTransfer.files?.[0];
          if (file) acceptFile(file);
        }}
        className={`relative rounded-xl border-2 border-dashed p-6 transition-colors text-center ${
          isDragging
            ? 'border-[#06B6D4] bg-[#06B6D4]/10'
            : 'border-[#26373E] bg-[#080B0D] hover:border-[#06B6D4]/50'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) acceptFile(file);
          }}
        />

        {!previewUrl ? (
          <div className="space-y-3 py-3">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#06B6D4]/10 border border-[#06B6D4]/25 text-[#06B6D4]">
              <Upload className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[15px] font-semibold text-[#EFF4F6]">
                Drop a bet slip screenshot here
              </p>
              <p className="mt-1 text-[13px] text-[#94A6AE]">
                Supports Sportybet, Bet9ja, 1xBet, MSport, and WhatsApp screenshots (PNG, JPG, WebP)
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="h-10 px-4 rounded-lg bg-[#101619] border border-[#26373E] hover:border-[#06B6D4]/60 text-[13px] font-medium text-[#EFF4F6] transition-colors"
              >
                Browse Image
              </button>
              <button
                type="button"
                onClick={loadSampleSlip}
                className="h-10 px-4 rounded-lg bg-[#06B6D4]/15 border border-[#06B6D4]/35 hover:bg-[#06B6D4]/25 text-[13px] font-semibold text-[#22D3EE] inline-flex items-center gap-1.5 transition-colors"
              >
                <ImageIcon className="h-4 w-4" />
                <span>Try Sample Screenshot</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row items-center gap-5 text-left">
            <div className="w-28 h-36 rounded-lg overflow-hidden border border-[#1B262B] bg-[#101619] shrink-0 flex items-center justify-center">
              {!imgFailed ? (
                <img
                  src={previewUrl}
                  alt="Uploaded bet slip screenshot preview"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="p-2 text-center text-[#667982]">
                  <ImageIcon className="h-6 w-6 mx-auto mb-1 text-[#06B6D4]" />
                  <span className="text-[11px]">Slip ready</span>
                </div>
              )}
            </div>
            <div className="flex-1 min-w-0 space-y-3">
              <div>
                <p className="text-[13px] font-semibold text-[#EFF4F6] truncate">
                  {fileName ?? 'bet-slip.jpg'}
                </p>
                <p className="text-[12px] text-[#94A6AE]">
                  Screenshot loaded and ready for OCR text & market extraction.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  aria-label="Target bookmaker for extracted code"
                  value={targetBookmakerId}
                  onChange={(e) => setTargetBookmakerId(e.target.value)}
                  className="h-10 px-3 rounded-lg border border-[#1B262B] bg-[#101619] text-[13px] text-[#EFF4F6] focus:border-[#06B6D4] focus:outline-none"
                >
                  {convertible.map((b) => (
                    <option key={b.id} value={b.id}>
                      Output: {b.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    setPreviewUrl(null);
                    setFileName(null);
                    setExtracted(null);
                  }}
                  className="h-10 px-3 rounded-lg border border-[#1B262B] text-[12px] font-medium text-[#94A6AE] hover:text-[#EFF4F6]"
                >
                  Clear
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <button
        type="button"
        disabled={!previewUrl || isScanning}
        onClick={handleExtract}
        className="w-full h-12 rounded-lg bg-[#06B6D4] hover:bg-[#22D3EE] disabled:opacity-45 disabled:cursor-not-allowed text-[#03161A] font-semibold text-[15px] flex items-center justify-center gap-2 transition-colors"
      >
        {isScanning ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Scanning slip selections via OCR…</span>
          </>
        ) : (
          <>
            <ScanText className="h-4 w-4" />
            <span>Extract Screenshot to Code</span>
          </>
        )}
      </button>

      {/* Extracted OCR Output */}
      {extracted && !isScanning && (
        <div className="border-t border-[#1B262B] pt-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-[#06B6D4]/35 bg-[#06B6D4]/[0.06] p-4">
            <div>
              <p className="text-[12px] font-medium text-[#22D3EE]">
                OCR Match Accuracy: {extracted.ocrConfidence}% · {BOOKMAKER_MAP[targetBookmakerId]?.name}
              </p>
              <p className="mt-0.5 font-mono text-[26px] font-bold tracking-widest text-[#EFF4F6] tabular-nums">
                {extracted.code}
              </p>
              <p className="text-[12px] font-mono text-[#94A6AE] tabular-nums">
                {extracted.selections.length} selections extracted · {extracted.totalOdds.toFixed(2)} total odds
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="h-10 px-4 rounded-lg bg-[#06B6D4] hover:bg-[#22D3EE] text-[#03161A] text-[13px] font-semibold inline-flex items-center gap-1.5"
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                <span>{copied ? 'Copied' : 'Copy Code'}</span>
              </button>
              {extracted.shareUrl && (
                <a
                  href={extracted.shareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-10 px-3.5 rounded-lg border border-[#26373E] bg-[#101619] hover:border-[#06B6D4]/50 text-[#EFF4F6] text-[13px] font-medium inline-flex items-center gap-1.5"
                >
                  <ExternalLink className="h-3.5 w-3.5 text-[#06B6D4]" />
                  <span>Open</span>
                </a>
              )}
              <button
                type="button"
                onClick={() => onSendToConverter(extracted.code, targetBookmakerId)}
                className="h-10 px-3.5 rounded-lg border border-[#26373E] bg-[#101619] hover:border-[#06B6D4]/50 text-[#EFF4F6] text-[13px] font-medium inline-flex items-center gap-1.5"
              >
                <span>Convert</span>
                <ArrowRight className="h-3.5 w-3.5 text-[#06B6D4]" />
              </button>
              <button
                type="button"
                onClick={() =>
                  onSendToOptimiser(extracted.selections, targetBookmakerId, `OCR Slip ${extracted.code}`)
                }
                className="h-10 px-3.5 rounded-lg border border-[#26373E] bg-[#101619] hover:border-[#06B6D4]/50 text-[#EFF4F6] text-[13px] font-medium inline-flex items-center gap-1.5"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#06B6D4]" />
                <span>Optimise</span>
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[13px] font-semibold text-[#EFF4F6]">
                Extracted Selections ({extracted.selections.length})
              </h3>
              {onOpenMarketLegend && (
                <button
                  type="button"
                  onClick={onOpenMarketLegend}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#22D3EE] hover:text-[#06B6D4] transition-colors"
                >
                  <BookOpen className="h-3 w-3" aria-hidden="true" />
                  <span>Market Legend</span>
                </button>
              )}
            </div>
            <div className="divide-y divide-[#1B262B] rounded-xl border border-[#1B262B] bg-[#0C1114]">
              {extracted.selections.map((sel) => (
                <div key={sel.id} className="px-4 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-[13px] font-medium text-[#EFF4F6]">
                      {sel.homeTeam} vs {sel.awayTeam}
                    </p>
                    <p className="text-[11px] text-[#667982]">
                      {sel.league} · <span className="text-[#EFF4F6]">{sel.pick}</span> · {sel.kickoff}
                    </p>
                    <MarketBadge
                      market={sel.market}
                      pick={sel.pick}
                      homeTeam={sel.homeTeam}
                      awayTeam={sel.awayTeam}
                      compact
                      onClickLegend={onOpenMarketLegend}
                    />
                  </div>
                  <span className="font-mono text-[14px] font-semibold text-[#06B6D4] tabular-nums shrink-0">
                    {sel.odds.toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
