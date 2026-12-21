<?php

namespace App\Http\Controllers\Api\V1;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class ApiKeyController
{
    public function index(Request $request): JsonResponse
    {
        $userId = $request->attributes->get('auth_user_id');
        if (! $userId) {
            return response()->json(['error' => ['code' => 'UNAUTHENTICATED', 'message' => 'Authentication required.']], 401);
        }
        $keys = DB::table('api_keys')
            ->where('user_id', $userId)
            ->select(['id', 'name', 'key_prefix', 'scopes', 'rate_limit_rpm', 'last_used_at', 'revoked_at', 'created_at'])
            ->orderByDesc('created_at')
            ->get();
        return response()->json(['data' => $keys]);
    }

    public function store(Request $request): JsonResponse
    {
        $userId = $request->attributes->get('auth_user_id');
        if (! $userId) {
            return response()->json(['error' => ['code' => 'UNAUTHENTICATED', 'message' => 'Authentication required.']], 401);
        }
        $v = $request->validate([
            'name' => ['required', 'string', 'max:80'],
            'rate_limit_rpm' => ['nullable', 'integer', 'min:10', 'max:600'],
        ]);

        $plainSecret = 'bb_live_'.Str::random(40);
        $id = (string) Str::uuid();
        DB::table('api_keys')->insert([
            'id' => $id,
            'user_id' => $userId,
            'name' => $v['name'],
            'key_prefix' => substr($plainSecret, 0, 12),
            'key_hash' => hash('sha256', $plainSecret),
            'rate_limit_rpm' => (int) ($v['rate_limit_rpm'] ?? 60),
            'created_at' => now(),
        ]);

        return response()->json([
            'data' => [
                'id' => $id,
                'secret_once' => $plainSecret, // Returned once only; SHA-256 hash stored in DB
                'key_prefix' => substr($plainSecret, 0, 12),
            ],
        ], 201);
    }

    public function destroy(Request $request, string $id): JsonResponse
    {
        $userId = $request->attributes->get('auth_user_id');
        DB::table('api_keys')
            ->where('id', $id)
            ->where('user_id', $userId)
            ->update(['revoked_at' => now()]);
        return response()->json(['status' => 'revoked']);
    }
}
