<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class EntityMatcherService
{
    public function normalizeTeamName(string $raw): array
    {
        $clean = Str::lower(Str::ascii(trim($raw)));
        $squad = 'SENIOR';

        if (preg_match('/\b(u-?21|under\s*21)\b/', $clean)) {
            $squad = 'U21';
        } elseif (preg_match('/\b(u-?23|under\s*23)\b/', $clean)) {
            $squad = 'U23';
        } elseif (preg_match('/\b(u-?19|under\s*19)\b/', $clean)) {
            $squad = 'U19';
        } elseif (preg_match('/\b(women|ladies|fem|wfc)\b/', $clean)) {
            $squad = 'WOMEN';
        } elseif (preg_match('/\b(reserves?|b\s*team|\(b\))\b/', $clean)) {
            $squad = 'RESERVE';
        }

        // Strip common club suffixes & sponsor tokens
        $stripped = preg_replace('/\b(fc|sc|afc|cf|fk|ac|as|u-?21|u-?23|u-?19|women|ladies|reserves?|fc\.)\b/', ' ', $clean);
        $stripped = preg_replace('/[^a-z0-9\s]/', ' ', (string) $stripped);
        $normalized = trim((string) preg_replace('/\s+/', ' ', (string) $stripped));

        return ['normalized' => $normalized, 'squad_category' => $squad];
    }

    public function resolveTeam(string $rawName, string $sportId, ?string $bookmakerId = null): ?array
    {
        $meta = $this->normalizeTeamName($rawName);
        $norm = $meta['normalized'];
        $squad = $meta['squad_category'];

        // Stage 1: exact alias lookup scoped to bookmaker first
        $alias = DB::table('team_aliases')
            ->join('teams', 'teams.id', '=', 'team_aliases.team_id')
            ->where('teams.sport_id', $sportId)
            ->where('teams.squad_category', $squad)
            ->where('team_aliases.normalized', $norm)
            ->when($bookmakerId, fn ($q) => $q->orderByRaw('CASE WHEN team_aliases.bookmaker_id = ? THEN 0 ELSE 1 END', [$bookmakerId]))
            ->select('teams.id', 'teams.canonical_name')
            ->first();

        if ($alias) {
            return ['team_id' => $alias->id, 'canonical_name' => $alias->canonical_name, 'confidence' => 0.99];
        }

        // Stage 2: MySQL 8 FULLTEXT candidate fetch restricted to identical squad_category (prevents U21/Women false merges)
        $candidates = DB::select(
            "SELECT id, canonical_name, normalized_name,
                    MATCH(normalized_name) AGAINST (? IN NATURAL LANGUAGE MODE) AS ft_score
             FROM teams
             WHERE sport_id = ? AND squad_category = ?
             ORDER BY ft_score DESC
             LIMIT 10",
            [$norm, $sportId, $squad]
        );

        if (count($candidates) === 0) {
            return null;
        }

        // Re-rank with normalized character similarity (0.00..1.00)
        $scored = [];
        foreach ($candidates as $row) {
            similar_text($norm, (string) $row->normalized_name, $pct);
            $scored[] = [
                'team_id' => $row->id,
                'canonical_name' => $row->canonical_name,
                'sim' => $pct / 100.0,
            ];
        }
        usort($scored, fn ($a, $b) => $b['sim'] <=> $a['sim']);

        $best = $scored[0]['sim'];
        $second = $scored[1]['sim'] ?? 0.0;

        if ($best >= 0.86 && ($best - $second) >= 0.10) {
            return [
                'team_id' => $scored[0]['team_id'],
                'canonical_name' => $scored[0]['canonical_name'],
                'confidence' => round($best, 3),
            ];
        }

        return null; // Ambiguous — caller records SKIPPED_AMBIGUOUS_MATCH
    }
}
