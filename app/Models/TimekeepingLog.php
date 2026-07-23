<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class TimekeepingLog extends Model
{
    /** @use HasFactory<\Database\Factories\TimekeepingLogFactory> */
    use HasFactory;

    protected $fillable = ['user_id', 'mobile_device_id', 'status', 'clocked_in_at', 'clocked_out_at', 'last_heartbeat_at', 'clock_in_latitude', 'clock_in_longitude', 'clock_out_latitude', 'clock_out_longitude'];
    protected function casts(): array { return ['clocked_in_at' => 'datetime', 'clocked_out_at' => 'datetime', 'last_heartbeat_at' => 'datetime', 'clock_in_latitude' => 'decimal:7', 'clock_in_longitude' => 'decimal:7', 'clock_out_latitude' => 'decimal:7', 'clock_out_longitude' => 'decimal:7']; }
    public function user(): BelongsTo { return $this->belongsTo(User::class); }
    public function device(): BelongsTo { return $this->belongsTo(MobileDevice::class, 'mobile_device_id'); }
    public function locations(): HasMany { return $this->hasMany(RiderLocation::class); }
}
