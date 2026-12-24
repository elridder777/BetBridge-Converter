<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Services\LivescoreService;
use App\Services\SportmonksService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Daily Livescores & SportMonks Football API v3 Match Center Controller.
 */
class LivescoreController extends Controller
{
    public function __construct(
        private readonly LivescoreService $livescores,
        private readonly SportmonksService $sportmonks
    ) {}

    public function status(): JsonResponse
    {
        return response()->json([
            'message' => 'success',
            'data' => $this->livescores->getProviderStatus(),
        ]);
    }

    public function index(Request $request): JsonResponse
    {
        $dateParam = (string) $request->query('date', 'today');
        $status = strtoupper((string) $request->query('status', 'ALL'));
        $league = (string) $request->query('league', 'ALL');
        $query = substr((string) $request->query('q', ''), 0, 100);

        $validStatuses = ['ALL', 'LIVE', 'HT', 'FT', 'SCHEDULED', 'POSTPONED', 'CANCELLED'];
        $safeStatus = in_array($status, $validStatuses, true) ? $status : 'ALL';

        return response()->json([
            'message' => 'success',
            'data' => $this->livescores->getDailyLivescores($dateParam, $safeStatus, $league, $query),
        ]);
    }

    public function fixtureDetail(string $fixtureId): JsonResponse
    {
        if (! preg_match('/^[a-zA-Z0-9_-]{1,64}$/', $fixtureId)) {
            return response()->json([
                'message' => 'error',
                'error' => 'Invalid fixture identifier.',
            ], 422);
        }

        try {
            $detail = $this->livescores->getFixtureDetail($fixtureId);
        } catch (\Throwable) {
            return response()->json([
                'message' => 'error',
                'error' => 'Unable to fetch fixture details from SportMonks.',
            ], 502);
        }

        if (! $detail) {
            return response()->json([
                'message' => 'error',
                'error' => 'Match not found.',
            ], 404);
        }

        return response()->json([
            'message' => 'success',
            'data' => $detail,
        ]);
    }

    public function standings(string $seasonId): JsonResponse
    {
        if (! $this->sportmonks->isValidNumericId($seasonId)) {
            return response()->json(['message' => 'error', 'error' => 'Invalid season ID.'], 422);
        }
        if (! $this->sportmonks->isConfigured()) {
            return response()->json(['message' => 'error', 'error' => 'SPORTMONKS_API_TOKEN is not configured.'], 503);
        }
        try {
            return response()->json([
                'message' => 'success',
                'data' => $this->livescores->getStandings($seasonId),
            ]);
        } catch (\Throwable) {
            return response()->json(['message' => 'error', 'error' => 'Unable to load standings from SportMonks.'], 502);
        }
    }

    public function headToHead(string $homeTeamId, string $awayTeamId): JsonResponse
    {
        if (! $this->sportmonks->isValidNumericId($homeTeamId) || ! $this->sportmonks->isValidNumericId($awayTeamId)) {
            return response()->json(['message' => 'error', 'error' => 'Invalid team IDs.'], 422);
        }
        if (! $this->sportmonks->isConfigured()) {
            return response()->json(['message' => 'error', 'error' => 'SPORTMONKS_API_TOKEN is not configured.'], 503);
        }
        try {
            return response()->json([
                'message' => 'success',
                'data' => $this->livescores->getHeadToHead($homeTeamId, $awayTeamId),
            ]);
        } catch (\Throwable) {
            return response()->json(['message' => 'error', 'error' => 'Unable to load head-to-head history from SportMonks.'], 502);
        }
    }

    public function stream(Request $request): StreamedResponse
    {
        $dateParam = (string) $request->query('date', 'today');
        $dateIso = $this->livescores->resolveIsoDate($dateParam);
        $isToday = $dateIso === now('UTC')->toDateString();
        $liveProvider = $this->sportmonks->isConfigured();

        $response = new StreamedResponse(function () use ($dateIso, $isToday, $liveProvider) {
            $iterations = $liveProvider ? 4 : 8;
            $sleepUs = $liveProvider ? 10_000_000 : 4_000_000;
            for ($i = 0; $i < $iterations; $i++) {
                if (connection_aborted()) {
                    break;
                }
                $tick = (! $liveProvider && $isToday && $i > 0)
                    ? $this->livescores->advanceTick()
                    : ((! $liveProvider && $isToday) ? $this->livescores->currentTick() : 0);
                $payload = $this->livescores->getDailyLivescores($dateIso, 'ALL', 'ALL', '', $tick);
                echo "event: scores\n";
                echo 'data: ' . json_encode($payload) . "\n\n";
                @ob_flush();
                @flush();
                if ($i < $iterations - 1) {
                    usleep($sleepUs);
                }
            }
        });

        $response->headers->set('Content-Type', 'text/event-stream; charset=utf-8');
        $response->headers->set('Cache-Control', 'no-cache, no-transform');
        $response->headers->set('Connection', 'keep-alive');
        $response->headers->set('X-Accel-Buffering', 'no');

        return $response;
    }
}
