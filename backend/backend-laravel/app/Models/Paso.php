<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Paso extends Model
{
    protected $table = 'pasos';
    protected $guarded = [];
    protected $casts = ['completado' => 'boolean', 'completado_at' => 'datetime'];

    public function actividad() { return $this->belongsTo(Actividad::class); }
}
