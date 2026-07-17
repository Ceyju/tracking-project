<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

class DeliveryProof extends Model
{
    /** @use HasFactory<\Database\Factories\DeliveryProofFactory> */
    use HasFactory;

    protected $fillable = [
        'delivery_record_id',
        'uploaded_by',
        'recipient_name',
        'disk',
        'path',
        'signature_disk',
        'signature_path',
        'mime_type',
        'size',
        'latitude',
        'longitude',
    ];

    protected function casts(): array
    {
        return [
            'latitude' => 'decimal:7',
            'longitude' => 'decimal:7',
        ];
    }

    public function deliveryRecord(): BelongsTo
    {
        return $this->belongsTo(DeliveryRecord::class);
    }

    public function uploader(): BelongsTo
    {
        return $this->belongsTo(User::class, 'uploaded_by');
    }

    public function url(): string
    {
        return Storage::disk($this->disk)->url($this->path);
    }

    public function signatureUrl(): ?string
    {
        return $this->signature_path ? Storage::disk($this->signature_disk ?: $this->disk)->url($this->signature_path) : null;
    }
}
