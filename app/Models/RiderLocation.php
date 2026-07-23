<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RiderLocation extends Model
{
    protected $fillable = ['rider_id', 'delivery_record_id', 'timekeeping_log_id', 'latitude', 'longitude', 'accuracy', 'source', 'captured_at'];
    protected function casts(): array { return ['latitude' => 'decimal:7', 'longitude' => 'decimal:7', 'accuracy' => 'decimal:2', 'captured_at' => 'datetime']; }
    public function rider(): BelongsTo { return $this->belongsTo(User::class, 'rider_id'); }
    public function deliveryRecord(): BelongsTo { return $this->belongsTo(DeliveryRecord::class); }
    public function shift(): BelongsTo { return $this->belongsTo(TimekeepingLog::class, 'timekeeping_log_id'); }
}
