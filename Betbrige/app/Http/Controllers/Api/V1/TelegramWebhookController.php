<?php

namespace App\Http\Controllers\Api\V1;

use App\Services\ConversionService;
use App\Services\TelegramWebhookService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TelegramWebhookController
{
    public function __construct(
        private readonly TelegramWebhookService $telegram,
        private readonly ConversionService $conversionService,
    ) {}

    public function handle(Request $request): JsonResponse
    {
        if (! $this->telegram->verifySecretToken($request->header('X-Telegram-Bot-Api-Secret-Token'))) {
            return response()->json(['error' => ['code' => 'UNAUTHORIZED_WEBHOOK', 'message' => 'Invalid Telegram secret token.']], 401);
        }

        $text = (string) ($request->input('message.text') ?? '');
        $parsed = $this->telegram->parseCommand($text);
        if (! $parsed) {
            return response()->json(['ok' => true, 'ignored' => true]);
        }

        $updateId = (string) $request->input('update_id', uniqid('tg_', true));
        $result = $this->conversionService->queueConversion(
            $parsed,
            null,
            null,
            "tg_{$updateId}"
        );

        return response()->json(['ok' => true, 'job' => $result]);
    }
}
