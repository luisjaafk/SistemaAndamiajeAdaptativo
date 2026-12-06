<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class NivelApoyo extends Model
{
    protected $table = 'niveles_apoyo';
    protected $guarded = [];
    protected $casts = ['ultima_evaluacion' => 'date'];
}
