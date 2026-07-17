<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DeliveryItem extends Model
{
    protected $fillable = ['delivery_record_id', 'name', 'reference', 'quantity', 'notes'];
    public function deliveryRecord(): BelongsTo { return $this->belongsTo(DeliveryRecord::class); }
}
