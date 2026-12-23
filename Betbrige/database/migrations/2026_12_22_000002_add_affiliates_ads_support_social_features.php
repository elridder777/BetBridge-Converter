<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('bookmakers')) {
            Schema::table('bookmakers', function (Blueprint $table) {
                if (! Schema::hasColumn('bookmakers', 'affiliate_code')) {
                    $table->string('affiliate_code', 64)->nullable()->after('market_coverage');
                }
                if (! Schema::hasColumn('bookmakers', 'referral_url')) {
                    $table->string('referral_url', 512)->nullable()->after('affiliate_code');
                }
                if (! Schema::hasColumn('bookmakers', 'affiliate_enabled')) {
                    $table->boolean('affiliate_enabled')->default(false)->after('referral_url');
                }
                if (! Schema::hasColumn('bookmakers', 'affiliate_clicks')) {
                    $table->unsignedBigInteger('affiliate_clicks')->default(0)->after('affiliate_enabled');
                }
            });
        }

        if (! Schema::hasTable('converted_codes')) {
            Schema::create('converted_codes', function (Blueprint $table) {
                $table->id();
                $table->string('public_ref', 40)->unique();
                $table->string('source_bookmaker', 32);
                $table->string('source_code', 32);
                $table->string('target_bookmaker', 32);
                $table->string('target_code', 32);
                $table->unsignedSmallInteger('matched_count')->default(0);
                $table->unsignedSmallInteger('skipped_count')->default(0);
                $table->decimal('source_total_odds', 12, 2)->default(1.00);
                $table->decimal('target_total_odds', 12, 2)->default(1.00);
                $table->unsignedInteger('duration_ms')->default(0);
                $table->enum('status', ['COMPLETED', 'PARTIAL', 'FAILED'])->default('COMPLETED');
                $table->enum('channel', ['WEB', 'API', 'TELEGRAM', 'OCR'])->default('WEB');
                $table->char('user_id', 36)->nullable();
                $table->dateTime('created_at', 3)->useCurrent();
                $table->index(['created_at'], 'idx_converted_created');
                $table->index(['source_bookmaker', 'target_bookmaker'], 'idx_converted_route');
            });
        }

        if (! Schema::hasTable('ad_placements')) {
            Schema::create('ad_placements', function (Blueprint $table) {
                $table->enum('slot_id', [
                    'left-sidebar',
                    'right-sidebar',
                    'feed-native',
                    'page-header-leaderboard',
                    'page-footer-leaderboard',
                    'safebets-leaderboard',
                    'predictions-leaderboard',
                ])->primary();
                $table->enum('page_group', ['home', 'global', 'safe-bets', 'predictions'])->default('home');
                $table->string('dimensions', 32);
                $table->enum('ad_format', ['link', 'html', 'javascript'])->default('link');
                $table->string('brand_name', 120);
                $table->string('headline', 200)->nullable();
                $table->string('cta_text', 48)->default('Claim Offer');
                $table->string('target_url', 512)->nullable();
                $table->mediumText('custom_code')->nullable();
                $table->boolean('is_active')->default(true);
                $table->dateTime('updated_at', 3)->useCurrent()->useCurrentOnUpdate();
                $table->index(['page_group', 'is_active'], 'idx_ad_page_active');
            });
        } else {
            Schema::table('ad_placements', function (Blueprint $table) {
                if (! Schema::hasColumn('ad_placements', 'ad_format')) {
                    $table->enum('ad_format', ['link', 'html', 'javascript'])->default('link')->after('dimensions');
                }
                if (! Schema::hasColumn('ad_placements', 'custom_code')) {
                    $table->mediumText('custom_code')->nullable()->after('target_url');
                }
                $table->string('headline', 200)->nullable()->change();
                $table->string('target_url', 512)->nullable()->change();
            });
            DB::statement("ALTER TABLE ad_placements MODIFY COLUMN slot_id ENUM('left-sidebar','right-sidebar','feed-native','page-header-leaderboard','page-footer-leaderboard','safebets-leaderboard','predictions-leaderboard') NOT NULL");
            DB::statement("ALTER TABLE ad_placements MODIFY COLUMN page_group ENUM('home','global','safe-bets','predictions') NOT NULL DEFAULT 'home'");
        }

        if (! Schema::hasTable('site_settings')) {
            Schema::create('site_settings', function (Blueprint $table) {
                $table->string('setting_key', 64)->primary();
                $table->text('setting_value');
                $table->dateTime('updated_at', 3)->useCurrent()->useCurrentOnUpdate();
            });
        }

        if (! Schema::hasTable('affiliate_click_events')) {
            Schema::create('affiliate_click_events', function (Blueprint $table) {
                $table->id();
                $table->string('bookmaker_code', 32);
                $table->string('affiliate_code', 64)->nullable();
                $table->string('referrer', 255)->nullable();
                $table->char('ip_hash', 64)->nullable();
                $table->dateTime('clicked_at', 3)->useCurrent();
                $table->index(['bookmaker_code', 'clicked_at'], 'idx_aff_click_bm_time');
            });
        }

        if (! Schema::hasTable('admin_users')) {
            Schema::create('admin_users', function (Blueprint $table) {
                $table->char('id', 36)->primary();
                $table->string('email', 160)->unique();
                $table->string('password_hash', 255);
                $table->dateTime('created_at', 3)->useCurrent();
                $table->dateTime('updated_at', 3)->useCurrent()->useCurrentOnUpdate();
            });
        }

        if (! Schema::hasTable('admin_sessions')) {
            Schema::create('admin_sessions', function (Blueprint $table) {
                $table->id();
                $table->char('token_hash', 64)->unique();
                $table->string('email', 160);
                $table->dateTime('expires_at', 3);
                $table->dateTime('created_at', 3)->useCurrent();
                $table->index(['expires_at'], 'idx_admin_sessions_exp');
            });
        }

        $defaults = [
            'max_ads_per_page' => '3',
            'live_feed_limit' => '5',
            'live_feed_ad_after_row' => '3',
            'live_odds_badge_enabled' => '1',
            'site_brand_prefix' => 'SwapMy',
            'site_brand_accent' => 'Slip',
            'site_hero_title' => 'Free Bet Code Converter',
            'site_hero_subtitle' => 'Instantly convert, merge, inspect, and extract booking codes across 19 bookmakers in Nigeria, Ghana, Kenya, and international markets. Totally free for everyone.',
            'site_footer_tagline' => 'Nigeria, Ghana, Kenya & International',
            'site_footer_disclaimer' => '18+ Please bet responsibly',
            'telegram_card_enabled' => '1',
            'telegram_card_title' => 'Telegram Bot',
            'telegram_card_handle' => '@swapmyslipBot',
            'telegram_card_url' => 'https://t.me/swapmyslipBot',
            'telegram_card_description' => 'Forward any booking code or bet slip screenshot in Telegram to convert instantly and receive live match score & prediction alerts.',
            'telegram_card_button_label' => 'Copy @swapmyslipBot',
            'buy_me_a_coffee_enabled' => '1',
            'buy_me_a_coffee_url' => 'https://buymeacoffee.com/swapmyslip',
            'buy_me_a_coffee_label' => 'Buy Me a Coffee',
            'buy_me_a_coffee_title' => 'Support SwapMySlip',
            'buy_me_a_coffee_description' => 'SwapMySlip is totally free for every bettor. Support server costs & new bookmaker routes with a coffee.',
            'contact_email' => 'support@swapmyslip.app',
            'contact_whatsapp_url' => 'https://wa.me/2348000000000',
            'contact_telegram_url' => 'https://t.me/swapmyslipBot',
            'social_x_url' => 'https://x.com/swapmyslip',
            'social_instagram_url' => 'https://instagram.com/swapmyslip',
            'social_facebook_url' => 'https://facebook.com/swapmyslip',
        ];

        foreach ($defaults as $key => $value) {
            DB::table('site_settings')->updateOrInsert(
                ['setting_key' => $key],
                ['setting_value' => $value, 'updated_at' => now()]
            );
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('admin_sessions');
        Schema::dropIfExists('admin_users');
        Schema::dropIfExists('affiliate_click_events');
        Schema::dropIfExists('site_settings');
        Schema::dropIfExists('ad_placements');
        Schema::dropIfExists('converted_codes');

        if (Schema::hasTable('bookmakers')) {
            Schema::table('bookmakers', function (Blueprint $table) {
                foreach (['affiliate_clicks', 'affiliate_enabled', 'referral_url', 'affiliate_code'] as $col) {
                    if (Schema::hasColumn('bookmakers', $col)) {
                        $table->dropColumn($col);
                    }
                }
            });
        }
    }
};
