<?php

namespace Database\Factories;

use App\Models\DeliveryEvent;
use App\Models\DeliveryRecord;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<DeliveryEvent>
 */
class DeliveryEventFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'delivery_record_id' => DeliveryRecord::factory(),
            'user_id' => User::factory(),
            'status' => DeliveryRecord::STATUS_ASSIGNED,
            'label' => 'Assignment created',
            'latitude' => null,
            'longitude' => null,
        ];
    }
}
