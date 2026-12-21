<?php

namespace App\Services;

use Carbon\CarbonImmutable;

class PreMatchGuardService
{
    public function evaluate(string $eventStatus, string $kickoffIso, ?int $bufferSeconds = null): array
    {
        $buffer = $bufferSeconds ?? (int) config('betbridge.prematch_buffer_seconds', 120);

        if (strtoupper($eventStatus) !== 'PRE_MATCH') {
            return [
                'allowed' => false,
                'disposition' => 'SKIPPED_LIVE',
                'reason' => "Event status is {$eventStatus}; only PRE_MATCH selections can be converted.",
            ];
        }

        $kickoff = CarbonImmutable::parse($kickoffIso);
        $cutoff = CarbonImmutable::now()->addSeconds($buffer);

        if ($kickoff->lessThanOrEqualTo($cutoff)) {
            return [
                'allowed' => false,
                'disposition' => 'SKIPPED_LIVE',
                'reason' => "Kickoff is within the {$buffer}s pre-match safety buffer.",
            ];
        }

        return ['allowed' => true, 'disposition' => 'MATCHED', 'reason' => null];
    }
}
