<?php

use App\Models\DeliveryRecord;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Str;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        DeliveryRecord::query()
            ->whereNull('tracking_number')
            ->orWhereNull('tracking_token')
            ->orWhereNull('status')
            ->chunkById(100, function ($records) {
                foreach ($records as $record) {
                    $record->forceFill([
                        'tracking_number' => $record->tracking_number ?: DeliveryRecord::makeTrackingNumber(),
                        'tracking_token' => $record->tracking_token ?: Str::random(40),
                        'status' => $record->status ?: DeliveryRecord::STATUS_ASSIGNED,
                    ])->saveQuietly();
                }
            });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        //
    }
};
