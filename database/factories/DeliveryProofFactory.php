<?php

namespace Database\Factories;

use App\Models\DeliveryProof;
use App\Models\DeliveryRecord;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<DeliveryProof>
 */
class DeliveryProofFactory extends Factory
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
            'uploaded_by' => User::factory()->rider(),
            'disk' => 'public',
            'path' => 'delivery-proofs/example.jpg',
            'mime_type' => 'image/jpeg',
            'size' => 1024,
            'latitude' => fake()->optional()->latitude(),
            'longitude' => fake()->optional()->longitude(),
        ];
    }
}
