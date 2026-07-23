<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureApprovedFieldManager
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        abort_unless($user?->isRider(), 403, 'Field manager access is required.');
        abort_unless($user->is_active && $user->approval_status === 'approved', 403, 'Your field manager account is not approved.');
        return $next($request);
    }
}
