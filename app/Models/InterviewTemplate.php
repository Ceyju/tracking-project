<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class InterviewTemplate extends Model
{
    protected $fillable = ['name', 'description', 'is_active', 'created_by'];
    protected function casts(): array { return ['is_active' => 'boolean']; }
    public function questions(): HasMany { return $this->hasMany(InterviewQuestion::class)->orderBy('position'); }
}
