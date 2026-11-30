<?php

namespace App\Http\Controllers;

use App\Models\GalleryPhoto;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class GalleryController extends Controller
{
    private const MAX_PHOTOS_PER_USER = 100;

    public function index(Request $request): Response
    {
        $user = $request->user();
        abort_unless($user instanceof User, 401);

        $photos = $user->galleryPhotos()
            ->latest()
            ->get()
            ->map(fn (GalleryPhoto $photo) => [
                'id' => $photo->id,
                'url' => route('gallery.photos.file', $photo),
                'createdAt' => $photo->created_at?->toIso8601String(),
            ]);

        return Inertia::render('Gallery', [
            'photos' => $photos,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $user = $request->user();
        abort_unless($user instanceof User, 401);

        $validated = $request->validate([
            'photo' => ['required', 'file', 'mimes:png,gif', 'max:20480'],
        ]);

        if ($user->galleryPhotos()->count() >= self::MAX_PHOTOS_PER_USER) {
            return back()->withErrors([
                'photo' => 'Galeri akun sudah mencapai batas 100 foto. Hapus foto lama untuk menyimpan yang baru.',
            ]);
        }

        $file = $validated['photo'];
        abort_unless($file instanceof UploadedFile, 422);

        $mimeType = $file->getMimeType();
        abort_unless(in_array($mimeType, ['image/png', 'image/gif'], true), 422);

        $fileSize = $file->getSize();
        abort_unless(is_int($fileSize), 422);

        $extension = $mimeType === 'image/gif' ? 'gif' : 'png';
        $directory = "gallery/{$user->id}";
        $path = "{$directory}/".Str::uuid().".{$extension}";
        $photo = $user->galleryPhotos()->create([
            'path' => $path,
            'mime_type' => $mimeType,
            'file_size' => $fileSize,
        ]);

        if (Storage::disk('local')->putFileAs($directory, $file, basename($path)) === false) {
            $photo->delete();

            return back()->withErrors([
                'photo' => 'Foto gagal disimpan. Periksa ruang dan izin penyimpanan server.',
            ]);
        }

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Foto berhasil disimpan ke galeri akunmu.',
        ]);

        return back();
    }

    public function file(Request $request, int $galleryPhoto)
    {
        $user = $request->user();
        abort_unless($user instanceof User, 401);

        $photo = $user->galleryPhotos()->findOrFail($galleryPhoto);
        abort_unless(Storage::disk('local')->exists($photo->path), 404);

        return Storage::disk('local')->response(
            $photo->path,
            "fotoskuy-{$photo->id}.".($photo->mime_type === 'image/gif' ? 'gif' : 'png'),
            [
                'Cache-Control' => 'private, no-store',
                'X-Content-Type-Options' => 'nosniff',
                'Content-Type' => $photo->mime_type,
            ],
            'inline',
        );
    }

    public function destroy(Request $request, int $galleryPhoto): RedirectResponse
    {
        $user = $request->user();
        abort_unless($user instanceof User, 401);

        $photo = $user->galleryPhotos()->findOrFail($galleryPhoto);

        if (Storage::disk('local')->exists($photo->path)
            && ! Storage::disk('local')->delete($photo->path)) {
            return back()->withErrors([
                'photo' => 'Foto gagal dihapus dari penyimpanan.',
            ]);
        }

        $photo->delete();

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Foto dihapus dari galeri.',
        ]);

        return back();
    }
}
