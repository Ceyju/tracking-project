<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    public const ROLE_TEAM_LEAD = 'team_lead';

    public const ROLE_RIDER = 'rider';

    public const INTERNAL_EMAIL_DOMAIN = 'example.com';

    public const PUBLIC_EMAIL_DOMAINS = ['gmail.com', 'yahoo.com'];

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'email',
        'mobile_number',
        'employee_id',
        'password',
        'role',
        'availability',
        'is_active',
        'approval_status',
        'approved_at',
        'approved_by',
        'rejected_at',
        'rejection_reason',
        'privacy_consent_at',
        'privacy_consent_version',
        'last_seen_at',
        'email_verified_at',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'is_active' => 'boolean',
            'last_seen_at' => 'datetime',
            'approved_at' => 'datetime',
            'rejected_at' => 'datetime',
            'privacy_consent_at' => 'datetime',
        ];
    }

    public function assignedDeliveryRecords(): HasMany
    {
        return $this->hasMany(DeliveryRecord::class, 'assigned_rider_id');
    }

    public function riderLocations(): HasMany
    {
        return $this->hasMany(RiderLocation::class, 'rider_id');
    }

    public function deliveryOffers(): HasMany
    {
        return $this->hasMany(DeliveryOffer::class, 'rider_id');
    }

    public function mobileDevices(): HasMany
    {
        return $this->hasMany(MobileDevice::class);
    }

    public function shifts(): HasMany
    {
        return $this->hasMany(TimekeepingLog::class);
    }

    public function fieldVisits(): HasMany
    {
        return $this->hasMany(FieldVisit::class, 'field_manager_id');
    }

    public function isApprovedFieldManager(): bool
    {
        return $this->isRider() && $this->is_active && $this->approval_status === 'approved';
    }

    public static function emailDomain(string $email): string
    {
        return ltrim(strtolower((string) strrchr(trim($email), '@')), '@');
    }

    public static function isInternalEmail(string $email): bool
    {
        return self::emailDomain($email) === self::INTERNAL_EMAIL_DOMAIN;
    }

    public static function isPublicEmail(string $email): bool
    {
        return in_array(self::emailDomain($email), self::PUBLIC_EMAIL_DOMAINS, true);
    }

    public static function isSupportedEmail(string $email): bool
    {
        return self::isInternalEmail($email) || self::isPublicEmail($email);
    }

    public function isRider(): bool
    {
        return $this->role === self::ROLE_RIDER;
    }

    public function isTeamLead(): bool
    {
        return $this->role === self::ROLE_TEAM_LEAD;
    }
}
