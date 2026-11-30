<?php

namespace Tests\Feature;

use App\Models\LdrRoom;
use App\Models\LdrRoomPhoto;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Tests\TestCase;

class LdrRoomTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_cannot_create_or_join_a_room(): void
    {
        $this->post(route('ldr.rooms.store'))
            ->assertRedirect(route('login'));

        $this->post(route('ldr.rooms.join'), [
            'code' => 'FSK-ABC1234',
        ])->assertRedirect(route('login'));
    }

    public function test_user_can_create_a_room_and_receive_a_private_invite_code(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user)
            ->post(route('ldr.rooms.store'), [
                'nickname' => 'Ubai',
            ]);

        $room = LdrRoom::query()->sole();

        $response->assertRedirect(route('ldr.rooms.show', ['room' => $room->code]));
        $this->assertMatchesRegularExpression('/^FSK-[A-Z0-9]{7}$/', $room->code);
        $this->assertDatabaseHas('fotoskuy_ldr_room_members', [
            'room_id' => $room->id,
            'user_id' => $user->id,
            'nickname' => 'Ubai',
        ]);

        $this->get(route('ldr.rooms.show', ['room' => $room->code]))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('LdrRoom')
                ->where('room.code', $room->code)
                ->where('room.members.0.nickname', 'Ubai'));
    }

    public function test_invited_user_joins_and_room_state_updates_for_both_members(): void
    {
        $host = User::factory()->create();
        $room = $this->createRoomWithMember($host, 'Host');
        $partner = User::factory()->create();

        $this->actingAs($partner)
            ->post(route('ldr.rooms.join'), [
                'code' => strtolower($room->code),
                'nickname' => 'Partner',
            ])
            ->assertRedirect(route('ldr.rooms.show', ['room' => $room->code]));

        $this->assertDatabaseCount('fotoskuy_ldr_room_members', 2);

        $this->get(route('ldr.rooms.state', ['room' => $room->code]))
            ->assertOk()
            ->assertJsonPath('room.status', 'open')
            ->assertJsonCount(2, 'room.members')
            ->assertJsonPath('room.members.1.nickname', 'Partner');
    }

    public function test_room_members_can_exchange_call_signals_but_outsiders_cannot(): void
    {
        $host = User::factory()->create();
        $room = $this->createRoomWithMember($host, 'Host');
        $partner = User::factory()->create();
        $this->actingAs($partner)->post(route('ldr.rooms.join'), [
            'code' => $room->code,
        ])->assertRedirect(route('ldr.rooms.show', ['room' => $room->code]));

        $callId = (string) Str::uuid();
        $offer = [
            'call_id' => $callId,
            'type' => 'offer',
            'payload' => [
                'type' => 'offer',
                'sdp' => 'v=0',
            ],
        ];

        $this->actingAs($host)
            ->postJson(route('ldr.rooms.signals.store', ['room' => $room->code]), $offer)
            ->assertCreated()
            ->assertJsonStructure(['signalId']);

        $this->actingAs($partner)
            ->getJson(route('ldr.rooms.signals.index', ['room' => $room->code]))
            ->assertOk()
            ->assertJsonPath('callId', $callId)
            ->assertJsonPath('signals.0.type', 'offer');

        $this->actingAs($partner)
            ->postJson(route('ldr.rooms.signals.store', ['room' => $room->code]), [
                'call_id' => $callId,
                'type' => 'answer',
                'payload' => [
                    'type' => 'answer',
                    'sdp' => 'v=0',
                ],
            ])
            ->assertCreated();

        $this->actingAs($host)
            ->getJson(route('ldr.rooms.signals.index', [
                'room' => $room->code,
                'call_id' => $callId,
                'after' => 0,
            ]))
            ->assertOk()
            ->assertJsonPath('signals.0.type', 'answer');

        $outsider = User::factory()->create();
        $this->actingAs($outsider)
            ->getJson(route('ldr.rooms.signals.index', ['room' => $room->code]))
            ->assertForbidden();

        $this->actingAs($host)
            ->post(route('ldr.rooms.leave', ['room' => $room->code]))
            ->assertRedirect(route('ldr'));

        $this->assertDatabaseCount('fotoskuy_ldr_room_signals', 0);
    }

    public function test_expired_room_signals_are_removed_when_accessed(): void
    {
        $host = User::factory()->create();
        $room = $this->createRoomWithMember($host, 'Host');
        $partner = User::factory()->create();
        $this->actingAs($partner)->post(route('ldr.rooms.join'), [
            'code' => $room->code,
        ]);

        $this->actingAs($host)->postJson(
            route('ldr.rooms.signals.store', ['room' => $room->code]),
            [
                'call_id' => (string) Str::uuid(),
                'type' => 'offer',
                'payload' => [
                    'type' => 'offer',
                    'sdp' => 'v=0',
                ],
            ]
        )->assertCreated();

        $room->update(['expires_at' => now()->subMinute()]);

        $this->actingAs($partner)
            ->getJson(route('ldr.rooms.signals.index', ['room' => $room->code]))
            ->assertGone();

        $this->assertDatabaseCount('fotoskuy_ldr_room_signals', 0);
    }

    public function test_each_room_receives_a_distinct_invitation_code(): void
    {
        $users = User::factory()->count(2)->create();

        foreach ($users as $user) {
            $this->actingAs($user)
                ->post(route('ldr.rooms.store'))
                ->assertRedirect();
        }

        $codes = LdrRoom::query()->pluck('code');

        $this->assertCount(2, $codes->unique());
    }

    public function test_room_is_limited_to_two_members_and_hidden_from_non_members(): void
    {
        $host = User::factory()->create();
        $room = $this->createRoomWithMember($host, 'Host');
        $partner = User::factory()->create();

        $this->actingAs($partner)->post(route('ldr.rooms.join'), [
            'code' => $room->code,
        ])->assertRedirect(route('ldr.rooms.show', ['room' => $room->code]));

        $outsider = User::factory()->create();
        $this->actingAs($outsider)
            ->from(route('ldr'))
            ->post(route('ldr.rooms.join'), [
                'code' => $room->code,
            ])
            ->assertSessionHasErrors('code');

        $this->get(route('ldr.rooms.show', ['room' => $room->code]))
            ->assertForbidden();
    }

    public function test_room_photos_are_private_to_room_members(): void
    {
        Storage::fake('local');
        $host = User::factory()->create();
        $room = $this->createRoomWithMember($host, 'Host');

        $this->actingAs($host)
            ->post(route('ldr.rooms.photos.store', ['room' => $room->code]), [
                'photo' => $this->pngUpload(),
            ])
            ->assertRedirect();

        $photo = LdrRoomPhoto::query()->sole();
        Storage::disk('local')->assertExists($photo->path);

        $this->get(route('ldr.rooms.photos.file', [
            'room' => $room->code,
            'photo' => $photo->id,
        ]))->assertOk()->assertHeader('Content-Type', 'image/png');

        $outsider = User::factory()->create();
        $this->actingAs($outsider)
            ->get(route('ldr.rooms.photos.file', [
                'room' => $room->code,
                'photo' => $photo->id,
            ]))
            ->assertForbidden();
    }

    private function createRoomWithMember(User $user, string $nickname): LdrRoom
    {
        $room = LdrRoom::query()->create([
            'created_by' => $user->id,
            'code' => 'FSK-ABC1234',
            'status' => 'open',
            'expires_at' => now()->addHours(24),
        ]);

        $room->members()->create([
            'user_id' => $user->id,
            'nickname' => $nickname,
            'joined_at' => now(),
        ]);

        return $room;
    }

    private function pngUpload(): UploadedFile
    {
        $contents = base64_decode(
            'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR4nGNgYAAAAAMAASsJTYQAAAAASUVORK5CYII=',
            true,
        );
        if ($contents === false) {
            throw new \RuntimeException('The test PNG fixture is invalid.');
        }

        return UploadedFile::fake()->createWithContent('shared.png', $contents);
    }
}
