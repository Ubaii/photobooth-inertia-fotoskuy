<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $created_by
 * @property string $code
 * @property string $status
 * @property Carbon $expires_at
 * @property Carbon|null $closed_at
 */
#[Fillable(['created_by', 'code', 'status', 'expires_at', 'closed_at'])]
class LdrRoom extends Model
{
    protected $table = 'fotoskuy_ldr_rooms';

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function members(): HasMany
    {
        return $this->hasMany(LdrRoomMember::class, 'room_id');
    }

    public function photos(): HasMany
    {
        return $this->hasMany(LdrRoomPhoto::class, 'room_id');
    }

    protected function casts(): array
    {
        return [
            'expires_at' => 'datetime',
            'closed_at' => 'datetime',
        ];
    }
}
