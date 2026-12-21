<?php

namespace App\Http\Controllers\Api\V1;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class BankrollController
{
    public function index(Request $request): JsonResponse
    {
        $userId = $request->attributes->get('auth_user_id');
        if (! $userId) {
            return response()->json(['error' => ['code' => 'UNAUTHENTICATED', 'message' => 'Authentication required.']], 401);
        }
        $entries = DB::table('bankroll_entries')
            ->where('user_id', $userId)
            ->orderByDesc('placed_at')
            ->get();
        return response()->json(['data' => $entries]);
    }

    public function store(Request $request): JsonResponse
    {
        $userId = $request->attributes->get('auth_user_id');
        if (! $userId) {
            return response()->json(['error' => ['code' => 'UNAUTHENTICATED', 'message' => 'Authentication required.']], 401);
        }
        $v = $request->validate([
            'title' => ['required', 'string', 'max:160'],
            'currency' => ['required', 'in:NGN,GHS,KES,USD'],
            'stake' => ['required', 'numeric', 'gt:0'],
            'odds' => ['required', 'numeric', 'gt:1'],
            'conversion_job_id' => ['nullable', 'uuid'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $id = (string) Str::uuid();
        DB::table('bankroll_entries')->insert([
            'id' => $id,
            'user_id' => $userId,
            'conversion_job_id' => $v['conversion_job_id'] ?? null,
            'title' => $v['title'],
            'currency' => $v['currency'],
            'stake' => $v['stake'],
            'odds' => $v['odds'],
            'result' => 'PENDING',
            'profit_loss' => 0,
            'placed_at' => now(),
            'notes' => $v['notes'] ?? null,
        ]);

        return response()->json(['data' => ['id' => $id, 'result' => 'PENDING']], 201);
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $userId = $request->attributes->get('auth_user_id');
        $v = $request->validate(['result' => ['required', 'in:PENDING,WON,LOST,VOID,CASHED_OUT']]);
        $entry = DB::table('bankroll_entries')->where('id', $id)->where('user_id', $userId)->first();
        if (! $entry) {
            return response()->json(['error' => ['code' => 'NOT_FOUND', 'message' => 'Entry not found.']], 404);
        }
        $pnl = match ($v['result']) {
            'WON' => round(((float) $entry->stake * (float) $entry->odds) - (float) $entry->stake, 2),
            'LOST' => -round((float) $entry->stake, 2),
            default => 0.0,
        };
        DB::table('bankroll_entries')->where('id', $id)->update([
            'result' => $v['result'],
            'profit_loss' => $pnl,
            'settled_at' => $v['result'] === 'PENDING' ? null : now(),
        ]);
        return response()->json(['data' => ['id' => $id, 'result' => $v['result'], 'profit_loss' => $pnl]]);
    }

    public function destroy(Request $request, string $id): JsonResponse
    {
        $userId = $request->attributes->get('auth_user_id');
        DB::table('bankroll_entries')->where('id', $id)->where('user_id', $userId)->delete();
        return response()->json(['status' => 'deleted']);
    }
}
