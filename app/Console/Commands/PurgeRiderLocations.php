<?php

namespace App\Console\Commands;

use App\Models\OperationalSetting;
use App\Models\RiderLocation;
use Illuminate\Console\Command;

class PurgeRiderLocations extends Command
{
    protected $signature = 'locations:purge';
    protected $description = 'Delete raw field manager locations older than the configured retention period';

    public function handle(): int
    {
        $days = OperationalSetting::current()->location_retention_days;
        $count = RiderLocation::where('captured_at', '<', now()->subDays($days))->delete();
        $this->info("Deleted {$count} expired field manager location samples.");
        return self::SUCCESS;
    }
}
