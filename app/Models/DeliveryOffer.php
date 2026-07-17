<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DeliveryOffer extends Model
{
    public const PENDING = 'pending';
    public const ACCEPTED = 'accepted';
    public const REJECTED = 'rejected';
    public const EXPIRED = 'expired';

    protected $fillable = ['delivery_record_id', 'rider_id', 'status', 'offered_at', 'expires_at', 'responded_at', 'response_note'];
    protected function casts(): array { return ['offered_at' => 'datetime', 'expires_at' => 'datetime', 'responded_at' => 'datetime']; }
    public function deliveryRecord(): BelongsTo { return $this->belongsTo(DeliveryRecord::class); }
    public function rider(): BelongsTo { return $this->belongsTo(User::class, 'rider_id'); }
}
