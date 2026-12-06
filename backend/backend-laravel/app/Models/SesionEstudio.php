<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SesionEstudio extends Model
{
    protected $table = 'sesiones_estudio';
    protected $guarded = [];
    protected $casts = ['inicio' => 'datetime'];
}
