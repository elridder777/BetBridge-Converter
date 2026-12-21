<?php

namespace App\Http\Controllers\Api\V1;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class OcrController
{
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'image' => ['required', 'file', 'mimes:jpg,jpeg,png,webp', 'max:10240'],
            'target_bookmaker' => ['required', 'string', 'max:32'],
        ]);

        $bm = DB::table('bookmakers')->where('code', strtolower($validated['target_bookmaker']))->first();
        if (! $bm || ! $bm->supports_target) {
            return response()->json([
                'error' => ['code' => 'BOOKMAKER_SOURCE_ONLY', 'message' => 'Target bookmaker cannot receive OCR conversions.'],
            ], 422);
        }

        $file = $request->file('image');
        $key = 'ocr/'.now()->format('Y/m').'/'.Str::uuid().'.'.$file->extension();
        Storage::disk('s3')->put($key, file_get_contents($file->getRealPath()), 'private');

        $id = (string) Str::uuid();
        DB::table('ocr_extractions')->insert([
            'id' => $id,
            'user_id' => $request->attributes->get('auth_user_id'),
            'storage_key' => $key,
            'mime_type' => (string) $file->getMimeType(),
            'file_size_bytes' => (int) $file->getSize(),
            'target_bookmaker_id' => $bm->id,
            'status' => 'UPLOADED',
            'expires_at' => now()->addHours(24),
            'created_at' => now(),
        ]);

        return response()->json([
            'data' => [
                'id' => $id,
                'status' => 'UPLOADED',
                'target_bookmaker' => $bm->code,
            ],
        ], 202);
    }

    public function show(string $id): JsonResponse
    {
        $row = DB::table('ocr_extractions')->where('id', $id)->first();
        if (! $row) {
            return response()->json(['error' => ['code' => 'NOT_FOUND', 'message' => 'OCR extraction not found.']], 404);
        }

        $ttl = (int) config('betbridge.ocr_signed_url_ttl_minutes', 15);
        $signedUrl = Storage::disk('s3')->temporaryUrl($row->storage_key, now()->addMinutes($ttl));

        return response()->json([
            'data' => array_merge((array) $row, ['preview_url' => $signedUrl, 'preview_expires_in_minutes' => $ttl]),
        ]);
    }
}
