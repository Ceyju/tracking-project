<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class InterviewResponse extends Model
{
    protected $fillable = ['field_visit_id', 'interview_template_id', 'submitted_by', 'submitted_at'];
    protected function casts(): array { return ['submitted_at' => 'datetime']; }
    public function answers(): HasMany { return $this->hasMany(InterviewAnswer::class); }
    public function fieldVisit(): BelongsTo { return $this->belongsTo(FieldVisit::class); }
}
