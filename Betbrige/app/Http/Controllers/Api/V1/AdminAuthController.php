<?php

namespace App\Http\Controllers\Api\V1;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;

class AdminAuthController
{
    private function resolveMode(): string
    {
        $envPass = (string) config('betbridge.admin.passcode', '');
        if ($envPass !== '') {
            return 'env';
        }

        $hasClaimed = DB::table('admin_users')->exists();
        return $hasClaimed ? 'claimed' : 'unclaimed';
    }

    private function createSession(string $email): string
    {
        $plainToken = bin2hex(random_bytes(32));
        DB::table('admin_sessions')->insert([
            'token_hash' => hash('sha256', $plainToken),
            'email' => $email,
            'expires_at' => now()->addHours(24),
            'created_at' => now(),
        ]);
        return $plainToken;
    }

    /**
     * GET /v1/admin/status
     * Never exposes password hashes or configured secrets.
     */
    public function status(Request $request): JsonResponse
    {
        $mode = $this->resolveMode();
        $authenticated = false;
        $email = null;

        $authHeader = (string) $request->header('Authorization', '');
        if (str_starts_with($authHeader, 'Bearer ')) {
            $token = trim(substr($authHeader, 7));
            if ($token !== '') {
                $session = DB::table('admin_sessions')
                    ->where('token_hash', hash('sha256', $token))
                    ->where('expires_at', '>', now())
                    ->first();
                if ($session) {
                    $authenticated = true;
                    $email = $session->email;
                }
            }
        }

        return response()->json([
            'mode' => $mode,
            'authenticated' => $authenticated,
            'email' => $email,
        ]);
    }

    /**
     * POST /v1/admin/bootstrap
     * One-time first-run admin account claim when ADMIN_PASSCODE is unset and admin_users is empty.
     */
    public function bootstrap(Request $request): JsonResponse
    {
        if ($this->resolveMode() !== 'unclaimed') {
            return response()->json(['error' => 'Web admin account is already configured.'], 409);
        }

        $validated = $request->validate([
            'email' => ['required', 'email', 'max:160'],
            'password' => ['required', 'string', 'min:8', 'max:128'],
        ]);

        $email = strtolower(trim($validated['email']));
        DB::table('admin_users')->insert([
            'id' => (string) Str::uuid(),
            'email' => $email,
            'password_hash' => Hash::make($validated['password']),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $token = $this->createSession($email);

        return response()->json([
            'token' => $token,
            'email' => $email,
            'mode' => 'claimed',
        ], 201);
    }

    /**
     * POST /v1/admin/login
     */
    public function login(Request $request): JsonResponse
    {
        $rateKey = 'admin_login:' . sha1((string) $request->ip());
        if (RateLimiter::tooManyAttempts($rateKey, 12)) {
            return response()->json([
                'error' => 'Too many sign-in attempts. Please wait a few minutes before retrying.',
            ], 429);
        }

        $mode = $this->resolveMode();
        if ($mode === 'unclaimed') {
            return response()->json(['error' => 'No web admin account exists yet. Complete first-run setup.'], 409);
        }

        $validated = $request->validate([
            'email' => [$mode === 'env' ? 'nullable' : 'required', 'email', 'max:160'],
            'password' => ['required', 'string', 'max:128'],
        ]);

        $inputEmail = strtolower(trim((string) ($validated['email'] ?? '')));

        if ($mode === 'env') {
            $envPass = (string) config('betbridge.admin.passcode', '');
            $envEmail = strtolower(trim((string) config('betbridge.admin.email', '')));
            $passOk = hash_equals(hash('sha256', $envPass), hash('sha256', $validated['password']));
            $emailOk = $envEmail === '' || hash_equals($envEmail, $inputEmail);

            if (! $passOk || ! $emailOk) {
                RateLimiter::hit($rateKey, 900);
                return response()->json(['error' => 'Invalid admin email or password.'], 401);
            }

            RateLimiter::clear($rateKey);
            $resolvedEmail = $envEmail !== '' ? $envEmail : ($inputEmail !== '' ? $inputEmail : 'admin@swapmyslip.app');
            return response()->json([
                'token' => $this->createSession($resolvedEmail),
                'email' => $resolvedEmail,
                'mode' => 'env',
            ]);
        }

        $admin = DB::table('admin_users')->where('email', $inputEmail)->first();
        if (! $admin || ! Hash::check($validated['password'], $admin->password_hash)) {
            RateLimiter::hit($rateKey, 900);
            return response()->json(['error' => 'Invalid admin email or password.'], 401);
        }

        RateLimiter::clear($rateKey);
        return response()->json([
            'token' => $this->createSession($admin->email),
            'email' => $admin->email,
            'mode' => 'claimed',
        ]);
    }

    /**
     * POST /v1/admin/logout
     */
    public function logout(Request $request): JsonResponse
    {
        $authHeader = (string) $request->header('Authorization', '');
        if (str_starts_with($authHeader, 'Bearer ')) {
            $token = trim(substr($authHeader, 7));
            if ($token !== '') {
                DB::table('admin_sessions')->where('token_hash', hash('sha256', $token))->delete();
            }
        }

        return response()->json(['signed_out' => true]);
    }
}
