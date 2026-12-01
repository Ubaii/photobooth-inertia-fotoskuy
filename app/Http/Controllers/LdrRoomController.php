<?php

namespace App\Http\Controllers;

use App\Models\LdrRoom;
use App\Models\LdrRoomMember;
use App\Models\LdrRoomPhoto;
use App\Models\LdrRoomSignal;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class LdrRoomController extends Controller
{
    private const MAX_MEMBERS = 2;

    private const MAX_PHOTOS = 30;

    public function index(Request $request): Response
    {
        $user = $this->user($request);

        $activeRooms = LdrRoomMember::query()
            ->where('user_id', $user->id)
            ->whereHas('room', fn ($query) => $query
                ->where('status', 'open')
                ->where('expires_at', '>', now()))
            ->with(['room.members.user', 'room.photos.user'])
            ->latest('joined_at')
            ->get()
            ->map(fn (LdrRoomMember $membership) => $this->roomPayload($membership->room, $user))
            ->values()
            ->all();

        return Inertia::render('LdrRoom', [
            'room' => null,
            'activeRooms' => $activeRooms,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $user = $this->user($request);
        $validated = $request->validate([
            'nickname' => ['nullable', 'string', 'max:24', 'regex:/^[\pL\pN\s\-_.]+$/u'],
        ]);

        $room = DB::transaction(function () use ($user, $validated): LdrRoom {
            $room = LdrRoom::query()->create([
                'created_by' => $user->id,
                'code' => 'FSK-'.Str::upper(Str::random(7)),
                'status' => 'open',
                'expires_at' => now()->addHours(24),
            ]);

            $room->members()->create([
                'user_id' => $user->id,
                'nickname' => $this->nickname($validated['nickname'] ?? null, $user),
                'joined_at' => now(),
            ]);

            return $room;
        });

        return to_route('ldr.rooms.show', ['room' => $room->code]);
    }

    public function join(Request $request): RedirectResponse
    {
        $user = $this->user($request);
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:11', 'regex:/^FSK-[A-Z0-9]{7}$/i'],
            'nickname' => ['nullable', 'string', 'max:24', 'regex:/^[\pL\pN\s\-_.]+$/u'],
        ]);
        $code = Str::upper(trim($validated['code']));

        $room = DB::transaction(function () use ($code, $user, $validated): LdrRoom {
            $room = LdrRoom::query()->where('code', $code)->lockForUpdate()->first();
            if (! $room || $room->status !== 'open' || ! $room->expires_at->isFuture()) {
                throw ValidationException::withMessages([
                    'code' => 'Kode room tidak ditemukan atau sudah berakhir.',
                ]);
            }

            $existingMember = $room->members()->where('user_id', $user->id)->exists();
            if (! $existingMember && $room->members()->count() >= self::MAX_MEMBERS) {
                throw ValidationException::withMessages([
                    'code' => 'Room ini sudah penuh.',
                ]);
            }

            if (! $existingMember) {
                $room->members()->create([
                    'user_id' => $user->id,
                    'nickname' => $this->nickname($validated['nickname'] ?? null, $user),
                    'joined_at' => now(),
                ]);
            }

            return $room;
        });

        return to_route('ldr.rooms.show', ['room' => $room->code]);
    }

    public function show(Request $request, LdrRoom $room): Response
    {
        $user = $this->user($request);
        $this->ensureMember($room, $user);
        if (! $this->isOpen($room)) {
            $this->clearRoomSignals($room);
        }

        return Inertia::render('LdrRoom', [
            'room' => $this->roomPayload($room, $user),
            'activeRooms' => [],
        ]);
    }

    public function state(Request $request, LdrRoom $room)
    {
        $user = $this->user($request);
        $this->ensureMember($room, $user);
        if (! $this->isOpen($room)) {
            $this->clearRoomSignals($room);
        }

        return response()->json([
            'room' => $this->roomPayload($room, $user),
        ]);
    }

    public function signals(Request $request, LdrRoom $room): JsonResponse
    {
        $user = $this->user($request);
        $this->ensureMember($room, $user);
        if (! $this->isOpen($room)) {
            $this->clearRoomSignals($room);
            abort(410, 'Room ini sudah berakhir.');
        }

        $validated = $request->validate([
            'after' => ['nullable', 'integer', 'min:0'],
            'call_id' => ['nullable', 'uuid'],
        ]);
        $activeCall = LdrRoomSignal::query()
            ->where('room_id', $room->id)
            ->where('type', 'offer')
            ->latest('id')
            ->first();

        if (! $activeCall) {
            return response()->json([
                'callId' => null,
                'signals' => [],
            ]);
        }

        $sameCall = ($validated['call_id'] ?? null) === $activeCall->call_id;
        $after = $sameCall ? (int) ($validated['after'] ?? 0) : 0;
        $signals = LdrRoomSignal::query()
            ->where('room_id', $room->id)
            ->where('call_id', $activeCall->call_id)
            ->where('id', '>', $after)
            ->where('user_id', '!=', $user->id)
            ->orderBy('id')
            ->limit(100)
            ->get(['id', 'user_id', 'type', 'payload'])
            ->map(fn (LdrRoomSignal $signal) => [
                'id' => $signal->id,
                'userId' => $signal->user_id,
                'type' => $signal->type,
                'payload' => $signal->payload,
            ]);

        return response()->json([
            'callId' => $activeCall->call_id,
            'signals' => $signals,
        ]);
    }

    public function storeSignal(Request $request, LdrRoom $room): JsonResponse
    {
        $user = $this->user($request);
        $this->ensureMember($room, $user);
        if (! $this->isOpen($room)) {
            $this->clearRoomSignals($room);
            abort(410, 'Room ini sudah berakhir.');
        }
        abort_if($room->members()->count() < self::MAX_MEMBERS, 409, 'Menunggu pasangan bergabung.');

        $validated = $request->validate([
            'call_id' => ['required', 'uuid'],
            'type' => ['required', 'in:offer,answer,candidate'],
            'payload' => ['required', 'array'],
            'payload.type' => ['required_if:type,offer,answer', 'in:offer,answer'],
            'payload.sdp' => ['required_if:type,offer,answer', 'string', 'max:65536'],
            'payload.candidate' => ['required_if:type,candidate', 'string', 'max:4096'],
            'payload.sdpMid' => ['nullable', 'string', 'max:256'],
            'payload.sdpMLineIndex' => ['nullable', 'integer', 'min:0'],
            'payload.usernameFragment' => ['nullable', 'string', 'max:256'],
        ]);

        if (
            in_array($validated['type'], ['offer', 'answer'], true)
            && $validated['payload']['type'] !== $validated['type']
        ) {
            throw ValidationException::withMessages([
                'payload.type' => 'Jenis deskripsi panggilan tidak cocok.',
            ]);
        }

        if ($validated['type'] === 'offer') {
            abort_unless($room->created_by === $user->id, 403);
            LdrRoomSignal::query()->where('room_id', $room->id)->delete();
        } else {
            $activeCallId = LdrRoomSignal::query()
                ->where('room_id', $room->id)
                ->where('type', 'offer')
                ->latest('id')
                ->value('call_id');
            abort_unless($activeCallId === $validated['call_id'], 409, 'Panggilan sudah diperbarui.');
            abort_if(
                $validated['type'] === 'answer' && $room->created_by === $user->id,
                403,
            );
        }

        $signal = LdrRoomSignal::query()->create([
            'room_id' => $room->id,
            'user_id' => $user->id,
            'call_id' => $validated['call_id'],
            'type' => $validated['type'],
            'payload' => $validated['payload'],
        ]);

        return response()->json([
            'signalId' => $signal->id,
        ], 201);
    }

    public function storePhoto(Request $request, LdrRoom $room): RedirectResponse
    {
        $user = $this->user($request);
        $this->ensureMember($room, $user);
        abort_unless($this->isOpen($room), 410, 'Room ini sudah berakhir.');

        $validated = $request->validate([
            'photo' => ['required', 'file', 'image', 'mimes:jpg,jpeg,png,webp', 'max:10240'],
        ]);

        if ($room->photos()->count() >= self::MAX_PHOTOS) {
            return back()->withErrors([
                'photo' => 'Room sudah mencapai batas 30 foto.',
            ]);
        }

        $file = $validated['photo'];
        abort_unless($file instanceof UploadedFile, 422);

        $mimeType = $file->getMimeType();
        $extensions = [
            'image/jpeg' => 'jpg',
            'image/png' => 'png',
            'image/webp' => 'webp',
        ];
        abort_unless(is_string($mimeType) && isset($extensions[$mimeType]), 422);

        $fileSize = $file->getSize();
        abort_unless(is_int($fileSize), 422);

        $path = "ldr-rooms/{$room->id}/".Str::uuid().'.'.$extensions[$mimeType];
        $photo = $room->photos()->create([
            'user_id' => $user->id,
            'path' => $path,
            'mime_type' => $mimeType,
            'file_size' => $fileSize,
        ]);

        if (Storage::disk('local')->putFileAs(
            dirname($path),
            $file,
            basename($path),
        ) === false) {
            $photo->delete();

            return back()->withErrors([
                'photo' => 'Foto gagal disimpan. Periksa ruang dan izin penyimpanan server.',
            ]);
        }

        return back();
    }

    public function file(Request $request, LdrRoom $room, LdrRoomPhoto $photo)
    {
        $user = $this->user($request);
        $this->ensureMember($room, $user);
        abort_unless($room->expires_at->isFuture(), 410);

        $roomPhoto = $room->photos()->findOrFail($photo->id);
        abort_unless(Storage::disk('local')->exists($roomPhoto->path), 404);

        return Storage::disk('local')->response(
            $roomPhoto->path,
            "fotoskuy-ldr-{$roomPhoto->id}.".pathinfo($roomPhoto->path, PATHINFO_EXTENSION),
            [
                'Cache-Control' => 'private, no-store',
                'X-Content-Type-Options' => 'nosniff',
                'Content-Type' => $roomPhoto->mime_type,
            ],
            'inline',
        );
    }

    public function leave(Request $request, LdrRoom $room): RedirectResponse
    {
        $user = $this->user($request);
        $membership = $room->members()->where('user_id', $user->id)->firstOrFail();
        $this->clearRoomSignals($room);

        if ($room->created_by === $user->id) {
            $room->update([
                'status' => 'closed',
                'closed_at' => now(),
            ]);
        } else {
            $membership->delete();
        }

        return to_route('ldr');
    }

    private function user(Request $request): User
    {
        $user = $request->user();
        abort_unless($user instanceof User, 401);

        return $user;
    }

    private function nickname(?string $nickname, User $user): string
    {
        $value = trim($nickname ?? '') ?: $user->name;
        $cleaned = strip_tags($value);
        $cleaned = preg_replace('/[^\pL\pN\s\-_.]/u', '', $cleaned) ?? '';

        return Str::limit($cleaned, 24, '');
    }

    private function ensureMember(LdrRoom $room, User $user): void
    {
        abort_unless($room->members()->where('user_id', $user->id)->exists(), 403);
    }

    private function isOpen(LdrRoom $room): bool
    {
        return $room->status === 'open' && $room->expires_at->isFuture();
    }

    private function clearRoomSignals(LdrRoom $room): void
    {
        LdrRoomSignal::query()->where('room_id', $room->id)->delete();
    }

    /**
     * @return array<string, mixed>
     */
    private function roomPayload(LdrRoom $room, User $user): array
    {
        $room->loadMissing(['members.user', 'photos.user']);
        $status = $room->status === 'open' && $room->expires_at->isPast()
            ? 'expired'
            : $room->status;

        return [
            'id' => $room->id,
            'code' => $room->code,
            'status' => $status,
            'isHost' => $room->created_by === $user->id,
            'expiresAt' => $room->expires_at->toIso8601String(),
            'url' => route('ldr.rooms.show', ['room' => $room->code]),
            'stateUrl' => route('ldr.rooms.state', ['room' => $room->code]),
            'uploadUrl' => route('ldr.rooms.photos.store', ['room' => $room->code]),
            'signalUrl' => route('ldr.rooms.signals.index', ['room' => $room->code]),
            'signalStoreUrl' => route('ldr.rooms.signals.store', ['room' => $room->code]),
            'leaveUrl' => route('ldr.rooms.leave', ['room' => $room->code]),
            'members' => $room->members
                ->map(fn (LdrRoomMember $member) => [
                    'id' => $member->user_id,
                    'nickname' => $member->nickname,
                    'isHost' => $member->user_id === $room->created_by,
                ])
                ->values(),
            'photos' => $status === 'expired'
                ? collect()
                : $room->photos
                    ->sortBy('created_at')
                    ->map(fn (LdrRoomPhoto $photo) => [
                        'id' => $photo->id,
                        'url' => route('ldr.rooms.photos.file', [
                            'room' => $room->code,
                            'photo' => $photo->id,
                        ]),
                        'nickname' => $room->members
                            ->firstWhere('user_id', $photo->user_id)
                            ?->nickname ?? $photo->user->name,
                        'createdAt' => $photo->created_at?->toIso8601String(),
                    ])
                    ->values(),
        ];
    }
}
