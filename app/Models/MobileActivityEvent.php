<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MobileActivityEvent extends Model
{
    protected $fillable = ['event_uuid', 'user_id', 'mobile_device_id', 'timekeeping_log_id', 'field_visit_id', 'device_sequence', 'type', 'payload', 'client_occurred_at', 'server_received_at', 'latitude', 'longitude'];
    protected function casts(): array { return ['payload' => 'array', 'client_occurred_at' => 'datetime', 'server_received_at' => 'datetime', 'latitude' => 'decimal:7', 'longitude' => 'decimal:7']; }
}
