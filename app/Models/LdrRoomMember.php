<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['room_id', 'user_id', 'nickname', 'joined_at'])]
class LdrRoomMember extends Model
{
    protected $table = 'fotoskuy_ldr_room_members';

    public function room(): BelongsTo
    {
        return $this->belongsTo(LdrRoom::class, 'room_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
