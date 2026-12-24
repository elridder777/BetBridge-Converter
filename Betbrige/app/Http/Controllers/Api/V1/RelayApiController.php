<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Services\RelayApiService;
use App\Support\CanonicalMarkets;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * BetRelay-compatible Real-Time v1 REST + SSE Controller.
 */
class RelayApiController extends Controller
{
    public function __construct(
        private readonly RelayApiService $relay
    ) {}

    public function bookmakers(): JsonResponse
    {
        return response()->json([
            'message' => 'success',
            'data' => $this->relay->bookmakersDirectory(),
        ]);
    }

    public function markets(Request $request): JsonResponse
    {
        $q = (string) $request->query('q', '');
        $category = (string) $request->query('category', 'All');
        $results = CanonicalMarkets::search($q, $category);

        return response()->json([
            'message' => 'success',
            'total' => count(CanonicalMarkets::DEFINITIONS),
            'count' => count($results),
            'disambiguation_rules' => CanonicalMarkets::disambiguationRules(),
            'data' => $results,
        ]);
    }

    public function usage(Request $request): JsonResponse
    {
        $usage = $this->buildUsage($request);
        return $this->withRateHeaders(response()->json([
            'message' => 'success',
            'data' => $usage,
        ]), $usage);
    }

    public function convert(Request $request): JsonResponse
    {
        $code = trim((string) $request->input('code', ''));
        $from = (string) $request->input('from', $request->input('source_bookmaker', $request->input('source', '')));
        $to = (string) $request->input('to', $request->input('target_bookmaker', $request->input('target', '')));
        $country = (string) $request->input('country', 'ng');

        if (strlen($code) < 3 || $from === '' || $to === '') {
            return response()->json([
                'message' => 'error',
                'error' => 'Provide code (3+ chars), from, and to bookmaker slugs.',
                'error_code' => 'validation_failed',
            ], 422);
        }

        if (in_array($this->relay->normalizeSlug($to), ['gokabet', 'stake'], true)) {
            return response()->json([
                'message' => 'error',
                'error' => 'Selected target bookmaker is source-only.',
                'error_code' => 'invalid_route',
            ], 422);
        }

        $usage = $this->buildUsage($request);
        return $this->withRateHeaders(response()->json([
            'message' => 'success',
            'data' => $this->relay->convertCode($code, $from, $to, $country),
            'usage' => $usage,
        ]), $usage);
    }

    public function merge(Request $request): JsonResponse
    {
        $codes = $request->input('codes');
        $bookmaker = $request->input('bookmaker');
        $country = (string) $request->input('country', 'ng');

        if (! is_array($codes) || count($codes) < 2) {
            return response()->json([
                'message' => 'error',
                'error' => 'codes must be a JSON array containing 2 to 100 booking codes.',
                'error_code' => 'validation_failed',
            ], 422);
        }
        if ($bookmaker === null || $bookmaker === '') {
            return response()->json([
                'message' => 'error',
                'error' => 'bookmaker slug or numeric ID is required.',
                'error_code' => 'invalid_bookmaker',
            ], 422);
        }

        $usage = $this->buildUsage($request);
        return $this->withRateHeaders(response()->json([
            'message' => 'success',
            'data' => $this->relay->mergeCodes($codes, is_numeric($bookmaker) ? (int) $bookmaker : (string) $bookmaker, $country),
            'usage' => $usage,
        ]), $usage);
    }

    public function loadCode(Request $request): JsonResponse
    {
        $bookmaker = (string) $request->input('bookmaker', '');
        $code = trim((string) $request->input('code', ''));
        $country = (string) $request->input('country', 'ng');

        if ($bookmaker === '' || strlen($code) < 3) {
            return response()->json([
                'message' => 'error',
                'error' => 'Both bookmaker and code (3+ chars) are required.',
                'error_code' => 'validation_failed',
            ], 422);
        }

        $usage = $this->buildUsage($request);
        return $this->withRateHeaders(response()->json([
            'message' => 'success',
            'data' => $this->relay->loadCode($bookmaker, $code, $country),
            'usage' => $usage,
        ]), $usage);
    }

    public function compareCodes(Request $request): JsonResponse
    {
        $a = $request->input('a');
        $b = $request->input('b');

        if (! is_array($a) || ! is_array($b) || empty($a['bookmaker']) || empty($a['code']) || empty($b['bookmaker']) || empty($b['code'])) {
            return response()->json([
                'message' => 'error',
                'error' => 'Provide both a and b objects with bookmaker and code fields.',
                'error_code' => 'validation_failed',
            ], 422);
        }

        $usage = $this->buildUsage($request);
        return $this->withRateHeaders(response()->json([
            'message' => 'success',
            'data' => $this->relay->compareCodes($a, $b),
            'usage' => $usage,
        ]), $usage);
    }

    public function ocr(Request $request): JsonResponse
    {
        $target = (string) $request->input('target_bookmaker', $request->input('target', 'sportybet'));
        $country = (string) $request->input('country', 'ng');
        $fileName = (string) $request->input('file_name', 'betslip.jpg');

        if ($request->hasFile('image')) {
            $request->validate([
                'image' => ['file', 'mimes:jpg,jpeg,png,webp', 'max:10240'],
            ]);
            $fileName = $request->file('image')->getClientOriginalName();
        }

        $usage = $this->buildUsage($request);
        return $this->withRateHeaders(response()->json([
            'message' => 'success',
            'data' => $this->relay->extractOcr($target, $country, $fileName),
            'usage' => $usage,
        ]), $usage);
    }

    public function odds(Request $request): JsonResponse
    {
        $home = trim((string) $request->query('home', ''));
        $away = trim((string) $request->query('away', ''));
        $competition = trim((string) $request->query('competition', 'Football'));

        if ($home === '' || $away === '') {
            return response()->json([
                'message' => 'error',
                'error' => 'Both home and away query parameters are required.',
                'error_code' => 'validation_failed',
            ], 422);
        }

        $usage = $this->buildUsage($request);
        return $this->withRateHeaders(response()->json([
            'message' => 'success',
            'data' => $this->relay->buildLiveOddsSnapshot($home, $away, $competition),
            'usage' => $usage,
        ]), $usage);
    }

    public function streamOdds(Request $request): StreamedResponse
    {
        $home = trim((string) $request->query('home', 'Arsenal')) ?: 'Arsenal';
        $away = trim((string) $request->query('away', 'Liverpool')) ?: 'Liverpool';
        $competition = trim((string) $request->query('competition', 'Premier League')) ?: 'Premier League';

        $response = new StreamedResponse(function () use ($home, $away, $competition) {
            $iterations = 12; // ~30s per reconnect window on PHP-FPM / Nginx
            for ($i = 0; $i < $iterations; $i++) {
                if (connection_aborted()) {
                    break;
                }
                $snapshot = $this->relay->buildLiveOddsSnapshot($home, $away, $competition);
                echo "event: odds\n";
                echo 'data: ' . json_encode($snapshot) . "\n\n";
                @ob_flush();
                @flush();
                if ($i < $iterations - 1) {
                    usleep(2_500_000);
                }
            }
        });

        $response->headers->set('Content-Type', 'text/event-stream; charset=utf-8');
        $response->headers->set('Cache-Control', 'no-cache, no-transform');
        $response->headers->set('Connection', 'keep-alive');
        $response->headers->set('X-Accel-Buffering', 'no');

        return $response;
    }

    private function buildUsage(Request $request): array
    {
        $key = (string) $request->header('X-API-Key', '');
        $isLive = (bool) preg_match('/^(sms|br)_live_/i', $key);
        return [
            'plan' => $isLive ? 'pro' : ($key !== '' ? 'sandbox' : 'demo'),
            'mode' => $isLive ? 'live' : 'test',
            'daily_limit' => $isLive ? 5000 : 500,
            'daily_remaining' => $isLive ? 4999 : 499,
            'monthly_limit' => $isLive ? 150000 : 10000,
            'monthly_remaining' => $isLive ? 149999 : 9999,
            'per_minute_limit' => $isLive ? 120 : 60,
            'minute_remaining' => $isLive ? 119 : 59,
            'expires_at' => $isLive ? '2027-12-31T23:59:59Z' : null,
        ];
    }

    private function withRateHeaders(JsonResponse $response, array $usage): JsonResponse
    {
        $response->headers->set('X-API-Mode', $usage['mode']);
        $response->headers->set('X-RateLimit-Daily-Remaining', (string) $usage['daily_remaining']);
        $response->headers->set('X-RateLimit-Period-Remaining', (string) $usage['monthly_remaining']);
        $response->headers->set('X-RateLimit-Minute-Remaining', (string) $usage['minute_remaining']);
        $response->headers->set('X-RateLimit-Minute-Limit', (string) $usage['per_minute_limit']);

        return $response;
    }
}
