<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\Response;

class AuthenticateAdmin
{
    /**
     * Protect all /v1/admin/* endpoints behind a valid web admin Bearer session
     * token (stored SHA-256 hashed in admin_sessions) or optional X-Admin-Token.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $configuredToken = (string) config('betbridge.admin.api_token', '');
        $suppliedAdminToken = (string) $request->header('X-Admin-Token', '');
        if ($configuredToken !== '' && $suppliedAdminToken !== '' && hash_equals($configuredToken, $suppliedAdminToken)) {
            $request->attributes->set('admin_email', (string) (config('betbridge.admin.email') ?: 'admin@swapmyslip.app'));
            return $next($request);
        }

        $authHeader = (string) $request->header('Authorization', '');
        if (! str_starts_with($authHeader, 'Bearer ')) {
            return response()->json([
                'error' => [
                    'code' => 'ADMIN_AUTH_REQUIRED',
                    'message' => 'Web admin sign-in is required to access this endpoint.',
                ],
            ], 401);
        }

        $plainToken = trim(substr($authHeader, 7));
        if ($plainToken === '') {
            return response()->json([
                'error' => [
                    'code' => 'ADMIN_AUTH_REQUIRED',
                    'message' => 'Web admin sign-in is required to access this endpoint.',
                ],
            ], 401);
        }

        $tokenHash = hash('sha256', $plainToken);
        $session = DB::table('admin_sessions')
            ->where('token_hash', $tokenHash)
            ->where('expires_at', '>', now())
            ->first();

        if (! $session) {
            return response()->json([
                'error' => [
                    'code' => 'ADMIN_SESSION_INVALID',
                    'message' => 'Admin session expired or invalid. Please sign in again.',
                ],
            ], 401);
        }

        $request->attributes->set('admin_email', $session->email);
        $request->attributes->set('admin_session_id', $session->id);

        return $next($request);
    }
}
