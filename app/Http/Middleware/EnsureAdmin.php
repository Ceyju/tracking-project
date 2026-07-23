<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureAdmin
{
    public function handle(Request $request, Closure $next): Response
    {
        abort_if($request->user()?->isRider(), 403, 'Field manager accounts cannot access administration.');
        return $next($request);
    }
}
