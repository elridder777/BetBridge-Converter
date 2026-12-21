<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\RateLimiter;
use Symfony\Component\HttpFoundation\Response;

class AuthenticateApiKey
{
    public function handle(Request $request, Closure $next): Response
    {
        $rawKey = $request->header('X-API-Key');
        if (! $rawKey) {
            return $next($request);
        }

        $keyHash = hash('sha256', trim($rawKey));
        $record = DB::table('api_keys')
            ->where('key_hash', $keyHash)
            ->whereNull('revoked_at')
            ->where(fn ($q) => $q->whereNull('expires_at')->orWhere('expires_at', '>', now()))
            ->first();

        if (! $record) {
            return response()->json([
                'error' => [
                    'code' => 'INVALID_API_KEY',
                    'message' => 'The supplied X-API-Key is invalid, revoked, or expired.',
                    'request_id' => $request->header('X-Request-Id', uniqid('req_', true)),
                ],
            ], 401);
        }

        $bucketKey = "api_key:{$record->id}";
        if (RateLimiter::tooManyAttempts($bucketKey, (int) $record->rate_limit_rpm)) {
            DB::table('rate_limit_events')->insert([
                'subject_key' => "key:{$record->key_prefix}",
                'scope' => "{$request->method()} /{$request->path()}",
                'window_sec' => 60,
                'limit_value' => (int) $record->rate_limit_rpm,
                'observed' => (int) RateLimiter::attempts($bucketKey) + 1,
                'action_taken' => 'THROTTLED_429',
                'occurred_at' => now(),
            ]);

            return response()->json([
                'error' => [
                    'code' => 'RATE_LIMIT_EXCEEDED',
                    'message' => 'API key rate limit exceeded. Retry after 60 seconds.',
                    'request_id' => $request->header('X-Request-Id', uniqid('req_', true)),
                ],
            ], 429);
        }

        RateLimiter::hit($bucketKey, 60);
        DB::table('api_keys')->where('id', $record->id)->update(['last_used_at' => now()]);

        $request->attributes->set('auth_user_id', $record->user_id);
        $request->attributes->set('auth_api_key_id', $record->id);

        return $next($request);
    }
}
