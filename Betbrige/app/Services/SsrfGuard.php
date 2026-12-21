<?php

namespace App\Services;

use RuntimeException;

class SsrfGuard
{
    public function assertSafeHttpsUrl(string $url): void
    {
        $parts = parse_url($url);
        if (! $parts || ($parts['scheme'] ?? '') !== 'https' || empty($parts['host'])) {
            throw new RuntimeException('Only valid HTTPS URLs are permitted.');
        }

        $host = strtolower($parts['host']);
        if (in_array($host, ['localhost', '127.0.0.1', '::1', 'metadata.google.internal'], true)) {
            throw new RuntimeException('Blocked internal hostname.');
        }

        $ips = @gethostbynamel($host) ?: [];
        if (empty($ips)) {
            throw new RuntimeException('Unable to resolve webhook hostname.');
        }

        foreach ($ips as $ip) {
            if (! filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE)) {
                throw new RuntimeException("Blocked private or reserved IP address: {$ip}");
            }
        }
    }
}
