<?php

namespace Database\Factories;

use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * @extends Factory<User>
 */
class UserFactory extends Factory
{
    /**
     * The current password being used by the factory.
     */
    protected static ?string $password;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'name' => fake()->name(),
            'email' => fake()->unique()->userName().'@gmail.com',
            'password' => static::$password ??= Hash::make('password'),
            'role' => User::ROLE_TEAM_LEAD,
            'is_active' => true,
            'approval_status' => 'approved',
            'remember_token' => Str::random(10),
        ];
    }

    public function rider(): static
    {
        return $this->state(fn (array $attributes) => [
            'role' => User::ROLE_RIDER,
            'approval_status' => 'approved',
        ]);
    }

    public function teamLead(): static
    {
        return $this->state(fn (array $attributes) => [
            'role' => User::ROLE_TEAM_LEAD,
        ]);
    }
}
