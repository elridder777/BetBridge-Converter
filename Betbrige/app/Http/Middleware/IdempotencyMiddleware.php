<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Symfony\Component\HttpFoundation\Response;

class IdempotencyMiddleware
{
    public function handle(Request $request, Closure $next): Response
    {
        $key = $request->header('Idempotency-Key');
        if (! $key || strlen($key) > 128) {
            return response()->json([
                'error' => [
                    'code' => 'IDEMPOTENCY_KEY_REQUIRED',
                    'message' => 'Provide a unique Idempotency-Key header (max 128 chars) on mutating requests.',
                ],
            ], 400);
        }

        $cacheKey = 'idempotency:'.hash('sha256', ($request->attributes->get('auth_user_id') ?? 'anon').':'.$key);
        if ($cached = Cache::get($cacheKey)) {
            return response()->json($cached['body'], $cached['status'])
                ->header('X-Idempotent-Replay', 'true');
        }

        $lock = Cache::lock("{$cacheKey}:lock", 15);
        if (! $lock->get()) {
            return response()->json([
                'error' => [
                    'code' => 'REQUEST_IN_PROGRESS',
                    'message' => 'A request with this Idempotency-Key is currently processing.',
                ],
            ], 409);
        }

        try {
            $response = $next($request);
            if ($response->getStatusCode() < 500) {
                Cache::put($cacheKey, [
                    'status' => $response->getStatusCode(),
                    'body' => json_decode($response->getContent(), true),
                ], now()->addHours(24));
            }
            return $response;
        } finally {
            $lock->release();
        }
    }
}
