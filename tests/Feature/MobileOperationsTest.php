<?php

namespace Tests\Feature;

use App\Models\DeliveryRecord;
use App\Models\FieldVisit;
use App\Models\MobileDevice;
use App\Models\TimekeepingLog;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class MobileOperationsTest extends TestCase
{
    use RefreshDatabase;

    public function test_field_manager_registration_sends_no_email_and_admin_approval_is_the_only_access_gate(): void
    {
        Notification::fake();

        $this->postJson('/api/v2/mobile/auth/register', [
            'name' => 'Alex Field',
            'email' => 'alex@gmail.com',
            'mobile_number' => '+63 917 000 0000',
            'employee_id' => 'FM-204',
            'password' => 'secure-field-password',
            'password_confirmation' => 'secure-field-password',
            'privacy_consent' => true,
        ])->assertCreated()->assertJsonPath('data.approval_status', 'pending');

        $manager = User::where('email', 'alex@gmail.com')->firstOrFail();
        $this->assertTrue(Hash::check('secure-field-password', $manager->password));
        $this->assertSame(User::ROLE_RIDER, $manager->role);
        $this->assertNotNull($manager->privacy_consent_at);
        $this->assertNull($manager->email_verified_at);
        Notification::assertNothingSent();

        $this->actingAs($manager, 'sanctum')->getJson('/api/v2/mobile/queue')->assertForbidden();

        $manager->update([
            'approval_status' => 'approved',
            'approved_at' => now(),
            'is_active' => true,
        ]);

        $this->actingAs($manager, 'sanctum')->getJson('/api/v2/mobile/queue')->assertOk();
    }

    public function test_mobile_registration_reserves_example_domain_for_admin_accounts(): void
    {
        $this->postJson('/api/v2/mobile/auth/register', [
            'name' => 'Internal Admin',
            'email' => 'admin@example.com',
            'mobile_number' => '+63 917 000 0001',
            'employee_id' => 'ADMIN-1',
            'password' => 'secure-admin-password',
            'password_confirmation' => 'secure-admin-password',
            'privacy_consent' => true,
        ])->assertUnprocessable()->assertJsonValidationErrors('email');

        $this->assertDatabaseMissing('users', ['email' => 'admin@example.com']);
    }

    public function test_admin_navigation_receives_pending_field_manager_approval_count(): void
    {
        $admin = User::factory()->teamLead()->create();
        User::factory()->rider()->create(['approval_status' => 'pending']);
        User::factory()->rider()->create(['approval_status' => 'approved']);

        $this->actingAs($admin)
            ->get('/dashboard')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Dashboard')
                ->where('auth.pendingFieldManagerApprovals.count', 1)
                ->has('auth.pendingFieldManagerApprovals.accounts', 1)
                ->where('auth.pendingFieldManagerApprovals.accounts.0.id', User::where('approval_status', 'pending')->value('id')));
    }

    public function test_mobile_login_registers_device_and_issues_rotating_session(): void
    {
        $manager = User::factory()->rider()->create(['email' => 'field@example.test', 'password' => 'password123']);
        $installation = (string) Str::uuid();

        $response = $this->postJson('/api/v2/mobile/auth/login', [
            'email' => 'field@example.test',
            'password' => 'password123',
            'installation_id' => $installation,
            'platform' => 'android',
            'device_name' => 'Test handset',
            'app_version' => '2.0.0',
        ])->assertOk();

        $response->assertJsonStructure(['data' => ['access_token', 'refresh_token', 'expires_at', 'user']]);
        $this->assertDatabaseHas('mobile_devices', ['user_id' => $manager->id, 'installation_id' => $installation, 'platform' => 'android']);
        $this->assertDatabaseHas('mobile_refresh_tokens', ['user_id' => $manager->id]);
    }

    public function test_local_mobile_login_accepts_web_preview_device(): void
    {
        $manager = User::factory()->rider()->create(['email' => 'preview@gmail.com', 'password' => 'password123']);
        $installation = (string) Str::uuid();

        $this->postJson('/api/v2/mobile/auth/login', [
            'email' => 'preview@gmail.com',
            'password' => 'password123',
            'installation_id' => $installation,
            'platform' => 'web',
            'device_name' => 'Windows web preview',
            'app_version' => '2.0.0',
        ])->assertOk();

        $this->assertDatabaseHas('mobile_devices', [
            'user_id' => $manager->id,
            'installation_id' => $installation,
            'platform' => 'web',
            'name' => 'Windows web preview',
        ]);
    }

    public function test_production_mobile_login_rejects_web_preview_device(): void
    {
        $manager = User::factory()->rider()->create(['email' => 'native-only@yahoo.com', 'password' => 'password123']);
        $originalEnvironment = $this->app['env'];
        $this->app['env'] = 'production';

        try {
            $this->postJson('/api/v2/mobile/auth/login', [
                'email' => $manager->email,
                'password' => 'password123',
                'installation_id' => (string) Str::uuid(),
                'platform' => 'web',
                'device_name' => 'Windows web preview',
                'app_version' => '2.0.0',
            ])->assertUnprocessable()->assertJsonValidationErrors('platform');
        } finally {
            $this->app['env'] = $originalEnvironment;
        }
    }

    public function test_clock_in_and_queue_enforce_a_single_ordered_active_visit(): void
    {
        [$manager, $device] = $this->managerAndDevice();
        $first = $this->queuedVisit($manager, 1);
        $second = $this->queuedVisit($manager, 2);

        $this->actingAs($manager, 'sanctum')->postJson('/api/v2/mobile/shifts/clock-in', $this->event($device, 1))
            ->assertCreated()->assertJsonPath('data.status', 'clocked_in');

        $this->actingAs($manager, 'sanctum')->postJson("/api/v2/mobile/assignments/{$second->id}/start", $this->event($device, 2))
            ->assertConflict();

        $this->actingAs($manager, 'sanctum')->postJson("/api/v2/mobile/assignments/{$first->id}/start", $this->event($device, 3))
            ->assertOk()->assertJsonPath('data.state', 'active');

        $this->assertDatabaseHas('field_visits', ['id' => $first->id, 'state' => FieldVisit::STATE_ACTIVE]);
        $this->assertDatabaseHas('delivery_records', ['id' => $first->delivery_record_id, 'status' => DeliveryRecord::STATUS_IN_TRANSIT]);
        $this->actingAs($manager, 'sanctum')->postJson('/api/v2/mobile/shifts/clock-out', $this->event($device, 4))->assertStatus(422);
    }

    public function test_client_brief_rejects_another_manager_with_a_readable_error(): void
    {
        $owner = User::factory()->rider()->create();
        $otherManager = User::factory()->rider()->create();
        $visit = $this->queuedVisit($owner, 1);

        $this->actingAs($otherManager, 'sanctum')
            ->getJson("/api/v2/mobile/assignments/{$visit->id}")
            ->assertForbidden()
            ->assertJsonPath('message', 'This assignment is no longer assigned to your field manager account. Refresh your queue.');
    }

    public function test_final_capture_is_immutable_and_completes_the_timed_visit(): void
    {
        Storage::fake('local');
        [$manager, $device] = $this->managerAndDevice();
        TimekeepingLog::create(['user_id' => $manager->id, 'mobile_device_id' => $device->id, 'status' => 'clocked_in', 'clocked_in_at' => now()->subMinutes(5)]);
        $visit = $this->queuedVisit($manager, 1);
        $visit->update(['state' => FieldVisit::STATE_ACTIVE, 'visit_started_at' => now()->subSeconds(75)]);
        $photo = UploadedFile::fake()->image('proof.jpg', 800, 600);
        $signature = UploadedFile::fake()->image('signature.png', 600, 180);
        $hash = hash_file('sha256', $photo->getRealPath());
        $captureUuid = (string) Str::uuid();

        $this->actingAs($manager, 'sanctum')->post("/api/v2/mobile/assignments/{$visit->id}/evidence", [
            ...$this->event($device, 5),
            'photo' => $photo,
            'signature' => $signature,
            'recipient_name' => 'Client Recipient',
            'capture_uuid' => $captureUuid,
            'sha256' => $hash,
            'captured_at' => now()->toIso8601String(),
            'client_signed_at' => now()->toIso8601String(),
        ])->assertCreated()->assertJsonPath('data.capture_uuid', $captureUuid);

        $this->assertDatabaseHas('delivery_proofs', ['delivery_record_id' => $visit->delivery_record_id, 'capture_uuid' => $captureUuid, 'is_final' => true, 'capture_source' => 'camera']);
        $this->assertDatabaseHas('field_visits', ['id' => $visit->id, 'state' => FieldVisit::STATE_FINALIZED]);
        $this->assertDatabaseHas('delivery_records', ['id' => $visit->delivery_record_id, 'status' => DeliveryRecord::STATUS_DELIVERED]);

        $this->actingAs($manager, 'sanctum')->postJson("/api/v2/mobile/assignments/{$visit->id}/evidence", [])->assertConflict();
    }

    private function managerAndDevice(): array
    {
        $manager = User::factory()->rider()->create();
        $device = MobileDevice::create(['user_id' => $manager->id, 'installation_id' => (string) Str::uuid(), 'platform' => 'android']);

        return [$manager, $device];
    }

    private function queuedVisit(User $manager, int $position): FieldVisit
    {
        $record = DeliveryRecord::factory()->create(['assigned_rider_id' => $manager->id, 'status' => DeliveryRecord::STATUS_ACCEPTED]);

        return FieldVisit::create(['delivery_record_id' => $record->id, 'field_manager_id' => $manager->id, 'assignment_type' => 'delivery', 'state' => FieldVisit::STATE_QUEUED, 'queue_position' => $position, 'queue_version' => 1]);
    }

    private function event(MobileDevice $device, int $sequence): array
    {
        return ['installation_id' => $device->installation_id, 'event_uuid' => (string) Str::uuid(), 'device_sequence' => $sequence, 'client_occurred_at' => now()->toIso8601String(), 'latitude' => 14.5995, 'longitude' => 120.9842];
    }
}
