<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class OperationalSetting extends Model
{
    protected $fillable = ['office_name', 'office_address', 'office_latitude', 'office_longitude', 'tile_url', 'tile_attribution', 'poll_seconds', 'stale_seconds', 'offline_seconds', 'location_retention_days', 'mock_mode'];
    protected function casts(): array { return ['office_latitude' => 'decimal:7', 'office_longitude' => 'decimal:7', 'mock_mode' => 'boolean']; }
    public static function current(): self { return static::query()->firstOrCreate([]); }
}
