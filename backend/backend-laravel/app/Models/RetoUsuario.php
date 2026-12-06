<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class RetoUsuario extends Model
{
    protected $table = 'reto_usuario';
    protected $guarded = [];
    protected $casts = ['completado_at' => 'datetime'];
}
