<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Str;

class DeliveryRecord extends Model
{
    /** @use HasFactory<\Database\Factories\DeliveryRecordFactory> */
    use HasFactory;

    public const STATUS_DRAFT = 'draft';
    public const STATUS_OFFERED = 'offered';
    public const STATUS_ASSIGNED = self::STATUS_OFFERED;
    public const STATUS_ACCEPTED = 'accepted';
    public const STATUS_PICKED_UP = 'picked_up';

    public const STATUS_IN_TRANSIT = 'in_transit';

    public const STATUS_DELIVERED = 'delivered';
    public const STATUS_NEEDS_REASSIGNMENT = 'needs_reassignment';
    public const STATUS_FAILED = 'failed';
    public const STATUS_CANCELLED = 'cancelled';

    protected $fillable = [
        'date',
        'campaign',
        'client_id',
        'client_name',
        'account_number',
        'address',
        'priority',
        'scheduled_at',
        'origin_address',
        'origin_latitude',
        'origin_longitude',
        'destination_latitude',
        'destination_longitude',
        'informant_name',
        'remarks',
        'new_info_gathered',
        'assigned_rider',
        'assigned_rider_id',
        'tracking_number',
        'tracking_token',
        'status',
        'offered_at',
        'accepted_at',
        'picked_up_at',
        'delivered_at',
        'failed_at',
        'cancelled_at',
    ];

    protected function casts(): array
    {
        return [
            'date' => 'date',
            'scheduled_at' => 'datetime',
            'origin_latitude' => 'decimal:7',
            'origin_longitude' => 'decimal:7',
            'destination_latitude' => 'decimal:7',
            'destination_longitude' => 'decimal:7',
            'offered_at' => 'datetime',
            'accepted_at' => 'datetime',
            'picked_up_at' => 'datetime',
            'delivered_at' => 'datetime',
            'failed_at' => 'datetime',
            'cancelled_at' => 'datetime',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (DeliveryRecord $record) {
            $record->tracking_number ??= static::makeTrackingNumber();
            $record->tracking_token ??= Str::random(40);
            $record->status ??= self::STATUS_OFFERED;
        });

        static::created(function (DeliveryRecord $record) {
            $record->events()->create([
                'user_id' => auth()->id(),
                'status' => $record->status,
                'label' => $record->status === self::STATUS_DRAFT ? 'Delivery drafted' : 'Field manager offer created',
                'source' => 'admin',
            ]);
        });
    }

    public static function makeTrackingNumber(): string
    {
        do {
            $trackingNumber = 'TRK-'.now()->format('ymd').'-'.Str::upper(Str::random(6));
        } while (static::where('tracking_number', $trackingNumber)->exists());

        return $trackingNumber;
    }

    public function assignedRider(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_rider_id');
    }

    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class);
    }

    public function items(): HasMany
    {
        return $this->hasMany(DeliveryItem::class);
    }

    public function offers(): HasMany
    {
        return $this->hasMany(DeliveryOffer::class);
    }

    public function locations(): HasMany
    {
        return $this->hasMany(RiderLocation::class);
    }

    public function proofs(): HasMany
    {
        return $this->hasMany(DeliveryProof::class);
    }

    public function events(): HasMany
    {
        return $this->hasMany(DeliveryEvent::class);
    }

    public function fieldVisit(): HasOne
    {
        return $this->hasOne(FieldVisit::class);
    }

    public function publicTrackingUrl(): string
    {
        return route('tracking.show', $this->tracking_token);
    }

    public function canTransitionTo(string $status): bool
    {
        $allowed = [
            self::STATUS_DRAFT => [self::STATUS_OFFERED, self::STATUS_CANCELLED],
            self::STATUS_OFFERED => [self::STATUS_ACCEPTED, self::STATUS_NEEDS_REASSIGNMENT, self::STATUS_CANCELLED],
            self::STATUS_NEEDS_REASSIGNMENT => [self::STATUS_OFFERED, self::STATUS_CANCELLED],
            self::STATUS_ACCEPTED => [self::STATUS_PICKED_UP, self::STATUS_FAILED, self::STATUS_CANCELLED],
            self::STATUS_PICKED_UP => [self::STATUS_IN_TRANSIT, self::STATUS_FAILED, self::STATUS_CANCELLED],
            self::STATUS_IN_TRANSIT => [self::STATUS_DELIVERED, self::STATUS_FAILED, self::STATUS_CANCELLED],
        ];

        return in_array($status, $allowed[$this->status] ?? [], true);
    }
}
