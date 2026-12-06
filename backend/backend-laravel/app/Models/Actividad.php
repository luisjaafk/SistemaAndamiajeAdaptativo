<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Actividad extends Model
{
    protected $table = 'actividades';
    protected $guarded = [];
    protected $appends = ['progreso'];
    protected $casts = ['fecha_limite' => 'date:Y-m-d', 'completada_at' => 'datetime'];

    public function pasos() { return $this->hasMany(Paso::class)->orderBy('orden'); }

    /** Porcentaje de pasos completados (0-100). */
    public function getProgresoAttribute(): int
    {
        if ($this->estado === 'completada') return 100;
        $total = $this->pasos->count();
        return $total ? (int) round($this->pasos->where('completado', true)->count() / $total * 100) : 0;
    }
}
