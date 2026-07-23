<?php

namespace App\Http\Controllers;

use App\Models\DeliveryProof;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class EvidenceController extends Controller
{
    public function admin(Request $request, DeliveryProof $deliveryProof, string $kind): StreamedResponse
    {
        abort_unless($request->user()?->isTeamLead(), 403);

        return $this->stream($deliveryProof, $kind);
    }

    public function public(string $trackingToken, DeliveryProof $deliveryProof, string $kind): StreamedResponse
    {
        abort_unless(hash_equals($deliveryProof->deliveryRecord->tracking_token, $trackingToken), 404);
        abort_unless($deliveryProof->deliveryRecord->status === 'delivered', 404);

        return $this->stream($deliveryProof, $kind);
    }

    private function stream(DeliveryProof $proof, string $kind): StreamedResponse
    {
        abort_unless(in_array($kind, ['photo', 'signature'], true), 404);
        $signature = $kind === 'signature';
        $path = $signature ? $proof->signature_path : $proof->path;
        $disk = $signature ? ($proof->signature_disk ?: $proof->disk) : $proof->disk;
        abort_unless($path && Storage::disk($disk)->exists($path), 404);

        return Storage::disk($disk)->response($path, null, [
            'Cache-Control' => 'private, max-age=300',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }
}
