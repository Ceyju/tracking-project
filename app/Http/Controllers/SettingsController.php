<?php

namespace App\Http\Controllers;

use App\Models\OperationalSetting;
use Illuminate\Http\Request;
use Inertia\Inertia;

class SettingsController extends Controller
{
    public function index() { return Inertia::render('Settings/Index', ['settings' => OperationalSetting::current()]); }
    public function update(Request $request)
    {
        $data = $request->validate([
            'office_name' => ['required', 'string', 'max:255'], 'office_address' => ['required', 'string', 'max:500'],
            'office_latitude' => ['required', 'numeric', 'between:-90,90'], 'office_longitude' => ['required', 'numeric', 'between:-180,180'],
            'tile_url' => ['required', 'string', 'max:500'], 'tile_attribution' => ['required', 'string', 'max:500'],
            'poll_seconds' => ['required', 'integer', 'between:5,300'], 'stale_seconds' => ['required', 'integer', 'between:30,3600'],
            'offline_seconds' => ['required', 'integer', 'between:60,86400'], 'location_retention_days' => ['required', 'integer', 'between:1,3650'], 'mock_mode' => ['boolean'],
        ]);
        OperationalSetting::current()->update($data);
        return back()->with('success', 'Operations settings saved.');
    }
}
