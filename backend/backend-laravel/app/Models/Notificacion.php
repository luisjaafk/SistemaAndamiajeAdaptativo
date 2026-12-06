<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Notificacion extends Model
{
    protected $table = 'notificaciones';
    protected $guarded = [];
    protected $casts = ['leida' => 'boolean'];
}
