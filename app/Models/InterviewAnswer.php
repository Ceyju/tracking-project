<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class InterviewAnswer extends Model
{
    protected $fillable = ['interview_response_id', 'interview_question_id', 'value'];
    public function question(): BelongsTo { return $this->belongsTo(InterviewQuestion::class, 'interview_question_id'); }
}
