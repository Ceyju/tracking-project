<?php

namespace App\Http\Middleware;

use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that is loaded on the first page visit.
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determine the current asset version.
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'auth' => [
                'user' => $request->user(),
                'pendingFieldManagerApprovals' => function () use ($request): array {
                    if (! $request->user()?->isTeamLead()) {
                        return ['count' => 0, 'accounts' => []];
                    }

                    $pending = User::query()
                        ->where('role', User::ROLE_RIDER)
                        ->where('approval_status', 'pending');

                    return [
                        'count' => (clone $pending)->count(),
                        'accounts' => $pending
                            ->latest()
                            ->limit(4)
                            ->get(['id', 'name', 'email'])
                            ->map(fn (User $user) => [
                                'id' => $user->id,
                                'name' => $user->name,
                                'email' => $user->email,
                            ])
                            ->values(),
                    ];
                },
            ],
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
            ],
        ];
    }
}
