<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class RegistrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_registration_screen_can_be_rendered(): void
    {
        $response = $this->get('/register');

        $response->assertStatus(200);
    }

    public function test_new_users_can_register(): void
    {
        Notification::fake();

        $response = $this->post('/register', [
            'name' => 'Test User',
            'email' => 'test@example.com',
            'password' => 'password',
            'password_confirmation' => 'password',
        ]);

        $this->assertAuthenticated();
        $response->assertRedirect(route('dashboard', absolute: false));

        $user = User::where('email', 'test@example.com')->firstOrFail();
        $this->assertSame(User::ROLE_TEAM_LEAD, $user->role);
        Notification::assertNothingSent();
        $this->get('/dashboard')->assertOk();
    }

    public function test_gmail_registration_waits_for_admin_approval_without_sending_verification(): void
    {
        Notification::fake();

        $this->post('/register', [
            'name' => 'Public User',
            'email' => 'public.user@gmail.com',
            'password' => 'password',
            'password_confirmation' => 'password',
        ])->assertRedirect(route('dashboard', absolute: false));

        $user = User::where('email', 'public.user@gmail.com')->firstOrFail();
        $this->assertSame(User::ROLE_RIDER, $user->role);
        $this->assertSame('pending', $user->approval_status);
        $this->assertNull($user->email_verified_at);
        Notification::assertNothingSent();
    }

    public function test_registration_rejects_unsupported_email_domains(): void
    {
        $this->post('/register', [
            'name' => 'Unsupported User',
            'email' => 'user@outlook.com',
            'password' => 'password',
            'password_confirmation' => 'password',
        ])->assertSessionHasErrors('email');

        $this->assertGuest();
        $this->assertDatabaseMissing('users', ['email' => 'user@outlook.com']);
    }
}
