<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class InterviewQuestion extends Model
{
    protected $fillable = ['interview_template_id', 'label', 'type', 'options', 'is_required', 'position'];
    protected function casts(): array { return ['options' => 'array', 'is_required' => 'boolean']; }
    public function template(): BelongsTo { return $this->belongsTo(InterviewTemplate::class, 'interview_template_id'); }
}
