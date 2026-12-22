<?php

namespace App\Services;

class TelegramWebhookService
{
    public function verifySecretToken(?string $headerToken): bool
    {
        $expected = (string) config('betbridge.telegram.webhook_secret', '');
        if ($expected === '' || ! $headerToken) {
            return false;
        }
        return hash_equals($expected, $headerToken);
    }

    public function parseCommand(string $text): ?array
    {
        $trimmed = trim($text);
        if (preg_match('/^\/(start|help)\b/i', $trimmed)) {
            return [
                'action' => 'help',
                'reply' => 'Welcome to @swapmyslipBot! Send /convert <source> <code> <target> (e.g. /convert bet9ja 58CFLYL sportybet) to convert instantly.',
            ];
        }
        if (preg_match('/^\/convert\s+([a-z0-9]+)\s+([a-z0-9]+)\s+([a-z0-9]+)$/i', $trimmed, $m)) {
            return [
                'action' => 'convert',
                'source_bookmaker' => strtolower($m[1]),
                'code' => strtoupper($m[2]),
                'target_bookmaker' => strtolower($m[3]),
            ];
        }
        return null;
    }
}
