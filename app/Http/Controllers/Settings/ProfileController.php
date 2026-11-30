<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use App\Http\Requests\Settings\ProfileDeleteRequest;
use App\Http\Requests\Settings\ProfileUpdateRequest;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class ProfileController extends Controller
{
    /**
     * Show the user's profile settings page.
     */
    public function edit(Request $request): Response
    {
        return Inertia::render('settings/profile', [
            'status' => $request->session()->get('status'),
        ]);
    }

    /**
     * Update the user's profile information.
     */
    public function update(ProfileUpdateRequest $request): RedirectResponse
    {
        $request->user()->fill($request->validated());

        if ($request->user()->isDirty('email')) {
            $request->user()->email_verified_at = null;
        }

        $request->user()->save();

        return to_route('profile.edit')
            ->with('status', 'Informasi akun berhasil diperbarui.');
    }

    /**
     * Delete the user's profile.
     */
    public function destroy(ProfileDeleteRequest $request): RedirectResponse
    {
        $user = $request->user();

        foreach ($user->galleryPhotos as $photo) {
            if (Storage::disk('local')->exists($photo->path)
                && ! Storage::disk('local')->delete($photo->path)) {
                return back()->withErrors([
                    'account' => 'Foto galeri gagal dihapus. Akun belum dihapus.',
                ]);
            }
        }

        foreach ($user->ldrRoomPhotos as $photo) {
            if (Storage::disk('local')->exists($photo->path)
                && ! Storage::disk('local')->delete($photo->path)) {
                return back()->withErrors([
                    'account' => 'Foto room LDR gagal dihapus. Akun belum dihapus.',
                ]);
            }
        }

        $memberships = $user->ldrRoomMemberships()->with('room.photos')->get();
        foreach ($memberships as $membership) {
            $room = $membership->room;
            if (! $room) {
                continue;
            }

            $photos = $room->created_by === $user->id
                ? $room->photos
                : $room->photos->where('user_id', $user->id);

            foreach ($photos as $photo) {
                if (Storage::disk('local')->exists($photo->path)
                    && ! Storage::disk('local')->delete($photo->path)) {
                    return back()->withErrors([
                        'account' => 'Foto room LDR gagal dihapus. Akun belum dihapus.',
                    ]);
                }
            }
        }

        Auth::logout();

        $user->delete();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect('/');
    }
}
