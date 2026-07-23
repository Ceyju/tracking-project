<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\MobileDevice;
use App\Models\MobileRefreshToken;
use App\Models\User;
use App\Rules\SupportedAccountEmail;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

class MobileAuthController extends Controller
{
    public function register(Request $request): JsonResponse
    {
        $request->merge(['email' => Str::lower(trim((string) $request->email))]);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', new SupportedAccountEmail(allowInternal: false), 'unique:users,email'],
            'mobile_number' => ['required', 'string', 'max:50'],
            'employee_id' => ['required', 'string', 'max:100', 'unique:users,employee_id'],
            'password' => ['required', 'confirmed', Password::defaults()],
            'privacy_consent' => ['accepted'],
        ]);

        $user = User::create([
            'name' => $data['name'],
            'email' => Str::lower($data['email']),
            'mobile_number' => $data['mobile_number'],
            'employee_id' => $data['employee_id'],
            'password' => $data['password'],
            'role' => User::ROLE_RIDER,
            'availability' => 'unavailable',
            'is_active' => true,
            'approval_status' => 'pending',
            'privacy_consent_at' => now(),
            'privacy_consent_version' => '2026-07',
        ]);

        return response()->json(['data' => $this->userPayload($user), 'message' => 'Registration received. Wait for administrator approval before starting field operations.'], 201);
    }

    public function login(Request $request): JsonResponse
    {
        $platforms = app()->environment(['local', 'testing'])
            ? ['ios', 'android', 'web']
            : ['ios', 'android'];

        $data = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
            'installation_id' => ['required', 'uuid'],
            'platform' => ['required', Rule::in($platforms)],
            'device_name' => ['nullable', 'string', 'max:255'],
            'app_version' => ['nullable', 'string', 'max:30'],
            'push_token' => ['nullable', 'string', 'max:500'],
        ]);

        $user = User::where('email', Str::lower($data['email']))->first();
        abort_unless($user && Hash::check($data['password'], $user->password), 422, 'The provided credentials are incorrect.');
        abort_unless($user->isRider(), 403, 'This application is for field manager accounts.');
        abort_unless($user->is_active, 403, 'This account has been disabled.');

        $device = MobileDevice::updateOrCreate(
            ['installation_id' => $data['installation_id']],
            ['user_id' => $user->id, 'platform' => $data['platform'], 'name' => $data['device_name'] ?? null, 'app_version' => $data['app_version'] ?? null, 'push_token' => $data['push_token'] ?? null, 'last_seen_at' => now(), 'revoked_at' => null]
        );

        return response()->json(['data' => $this->issueSession($user, $device)]);
    }

    public function refresh(Request $request): JsonResponse
    {
        $data = $request->validate(['refresh_token' => ['required', 'string'], 'installation_id' => ['required', 'uuid']]);
        $record = MobileRefreshToken::with(['user', 'device'])
            ->where('token_hash', hash('sha256', $data['refresh_token']))
            ->whereNull('revoked_at')
            ->where('expires_at', '>', now())
            ->first();

        abort_unless($record && $record->device?->installation_id === $data['installation_id'], 401, 'The refresh token is invalid or expired.');
        abort_unless($record->user->is_active, 403, 'This account has been disabled.');
        $record->update(['revoked_at' => now()]);

        return response()->json(['data' => $this->issueSession($record->user, $record->device)]);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json(['data' => $this->userPayload($request->user())]);
    }

    public function logout(Request $request): JsonResponse
    {
        $installationId = $request->input('installation_id');
        if ($installationId) {
            $device = $request->user()->mobileDevices()->where('installation_id', $installationId)->first();
            if ($device) {
                $device->refreshTokens()->whereNull('revoked_at')->update(['revoked_at' => now()]);
                $device->update(['revoked_at' => now(), 'push_token' => null]);
            }
        }
        $request->user()->currentAccessToken()?->delete();
        return response()->json(['message' => 'Signed out.']);
    }

    private function issueSession(User $user, MobileDevice $device): array
    {
        $access = $user->createToken('mobile-'.$device->installation_id, ['mobile'], now()->addHours(12));
        $plainRefresh = Str::random(80);
        MobileRefreshToken::create(['user_id' => $user->id, 'mobile_device_id' => $device->id, 'token_hash' => hash('sha256', $plainRefresh), 'expires_at' => now()->addDays(30)]);

        return ['access_token' => $access->plainTextToken, 'refresh_token' => $plainRefresh, 'expires_at' => now()->addHours(12)->toIso8601String(), 'user' => $this->userPayload($user)];
    }

    private function userPayload(User $user): array
    {
        return ['id' => $user->id, 'name' => $user->name, 'email' => $user->email, 'mobile_number' => $user->mobile_number, 'employee_id' => $user->employee_id, 'approval_status' => $user->approval_status, 'rejection_reason' => $user->rejection_reason, 'is_active' => $user->is_active];
    }
}
