<?php

namespace Tests\Feature;

use App\Models\GalleryPhoto;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class GalleryTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_cannot_open_or_save_to_the_gallery(): void
    {
        $this->get(route('gallery.index'))
            ->assertRedirect(route('login'));

        $this->post(route('gallery.store'), [
            'photo' => $this->pngUpload('strip.png'),
        ])->assertRedirect(route('login'));
    }

    public function test_user_can_save_and_view_their_private_photo(): void
    {
        Storage::fake('local');
        $user = User::factory()->create();

        $this->actingAs($user)
            ->post(route('gallery.store'), [
                'photo' => $this->pngUpload('strip.png'),
            ])
            ->assertRedirect();

        $photo = GalleryPhoto::query()->sole();
        Storage::disk('local')->assertExists($photo->path);

        $this->get(route('gallery.photos.file', $photo))
            ->assertOk()
            ->assertHeader('Content-Type', 'image/png');

        $this->get(route('gallery.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Gallery')
                ->has('photos', 1));
    }

    public function test_users_cannot_view_or_delete_another_users_photo(): void
    {
        Storage::fake('local');
        $owner = User::factory()->create();
        $photo = $owner->galleryPhotos()->create([
            'path' => 'gallery/'.$owner->id.'/private.png',
            'mime_type' => 'image/png',
            'file_size' => 10,
        ]);
        Storage::disk('local')->put($photo->path, 'not a public file');

        $otherUser = User::factory()->create();

        $this->actingAs($otherUser)
            ->get(route('gallery.photos.file', $photo))
            ->assertNotFound();

        $this->delete(route('gallery.photos.destroy', $photo))
            ->assertNotFound();

        $this->assertDatabaseHas('gallery_photos', ['id' => $photo->id]);
    }

    public function test_gallery_is_limited_to_one_hundred_photos_per_user(): void
    {
        Storage::fake('local');
        $user = User::factory()->create();

        for ($index = 1; $index <= 100; $index++) {
            $user->galleryPhotos()->create([
                'path' => "gallery/{$user->id}/{$index}.png",
                'mime_type' => 'image/png',
                'file_size' => 10,
            ]);
        }

        $this->actingAs($user)
            ->from(route('gallery.index'))
            ->post(route('gallery.store'), [
                'photo' => $this->pngUpload('extra.png'),
            ])
            ->assertSessionHasErrors('photo');

        $this->assertDatabaseCount('gallery_photos', 100);
    }

    private function pngUpload(string $name): UploadedFile
    {
        $contents = base64_decode(
            'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR4nGNgYAAAAAMAASsJTYQAAAAASUVORK5CYII=',
            true,
        );
        if ($contents === false) {
            throw new \RuntimeException('The test PNG fixture is invalid.');
        }

        return UploadedFile::fake()->createWithContent(
            $name,
            $contents,
        );
    }
}
