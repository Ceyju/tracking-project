<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

class FieldVisit extends Model
{
    public const STATE_QUEUED = 'queued';
    public const STATE_ACTIVE = 'active';
    public const STATE_FINALIZED = 'finalized';
    public const STATE_FAILED = 'failed';
    public const STATE_CANCELLED = 'cancelled';

    protected $fillable = ['delivery_record_id', 'field_manager_id', 'interview_template_id', 'assignment_type', 'state', 'queue_position', 'queue_version', 'visit_started_at', 'client_signed_at', 'evidence_captured_at', 'finalized_at', 'service_duration_seconds', 'offline_permit_hash', 'offline_permit_expires_at'];
    protected function casts(): array
    {
        return [
            'delivery_record_id' => 'integer',
            'field_manager_id' => 'integer',
            'interview_template_id' => 'integer',
            'queue_position' => 'integer',
            'queue_version' => 'integer',
            'service_duration_seconds' => 'integer',
            'visit_started_at' => 'datetime',
            'client_signed_at' => 'datetime',
            'evidence_captured_at' => 'datetime',
            'finalized_at' => 'datetime',
            'offline_permit_expires_at' => 'datetime',
        ];
    }
    public function deliveryRecord(): BelongsTo { return $this->belongsTo(DeliveryRecord::class); }
    public function fieldManager(): BelongsTo { return $this->belongsTo(User::class, 'field_manager_id'); }
    public function interviewTemplate(): BelongsTo { return $this->belongsTo(InterviewTemplate::class); }
    public function interviewResponse(): HasOne { return $this->hasOne(InterviewResponse::class); }
}
