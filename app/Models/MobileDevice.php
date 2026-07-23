<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class MobileDevice extends Model
{
    protected $fillable = ['user_id', 'installation_id', 'name', 'platform', 'push_token', 'app_version', 'last_seen_at', 'revoked_at'];
    protected function casts(): array { return ['last_seen_at' => 'datetime', 'revoked_at' => 'datetime']; }
    public function user(): BelongsTo { return $this->belongsTo(User::class); }
    public function refreshTokens(): HasMany { return $this->hasMany(MobileRefreshToken::class); }
}
