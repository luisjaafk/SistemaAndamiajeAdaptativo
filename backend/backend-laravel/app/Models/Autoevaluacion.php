<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Autoevaluacion extends Model
{
    protected $table = 'autoevaluaciones';
    protected $guarded = [];
    protected $casts = ['respuestas' => 'array', 'promedio' => 'float'];
}
