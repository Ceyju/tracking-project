<?php

namespace Database\Factories;

use App\Models\DeliveryRecord;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<DeliveryRecord>
 */
class DeliveryRecordFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'date' => fake()->date(),
            'campaign' => fake()->randomElement(['Field verification', 'Collections', 'Welcome call']),
            'client_name' => fake()->name(),
            'account_number' => fake()->bothify('ACCT-#####'),
            'address' => fake()->address(),
            'informant_name' => fake()->optional()->name(),
            'remarks' => fake()->optional()->sentence(),
            'new_info_gathered' => fake()->optional()->sentence(),
            'assigned_rider' => fake()->name(),
            'assigned_rider_id' => User::factory()->rider(),
            'status' => DeliveryRecord::STATUS_ASSIGNED,
        ];
    }
}
