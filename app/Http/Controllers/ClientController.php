<?php

namespace App\Http\Controllers;

use App\Models\Client;
use Illuminate\Http\Request;
use Inertia\Inertia;

class ClientController extends Controller
{
    public function index()
    {
        return Inertia::render('Clients/Index', ['clients' => Client::withCount('deliveries')->orderBy('name')->get()]);
    }

    public function store(Request $request)
    {
        Client::create($this->validated($request));
        return back()->with('success', 'Client added.');
    }

    public function update(Request $request, Client $client)
    {
        $client->update($this->validated($request));
        return back()->with('success', 'Client updated.');
    }

    public function destroy(Client $client)
    {
        abort_if($client->deliveries()->exists(), 422, 'Clients with delivery history cannot be deleted.');
        $client->delete();
        return back()->with('success', 'Client deleted.');
    }

    private function validated(Request $request): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:255'], 'account_number' => ['nullable', 'string', 'max:255'],
            'contact_name' => ['nullable', 'string', 'max:255'], 'contact_email' => ['nullable', 'email', 'max:255'],
            'contact_phone' => ['nullable', 'string', 'max:50'], 'address' => ['required', 'string', 'max:500'],
            'latitude' => ['nullable', 'numeric', 'between:-90,90'], 'longitude' => ['nullable', 'numeric', 'between:-180,180'],
            'notes' => ['nullable', 'string', 'max:2000'], 'is_active' => ['boolean'],
        ]);
    }
}
