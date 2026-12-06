<?php

namespace App\Services;

use App\Models\Actividad;
use App\Models\AndamioEvento;
use App\Models\Autoevaluacion;
use App\Models\NivelApoyo;
use App\Models\Notificacion;
use App\Models\Paso;
use App\Models\SesionEstudio;
use App\Models\User;
use Carbon\Carbon;

/**
 * MOTOR ADAPTATIVO basado en reglas explícitas (config/andamiaje.php).
 *
 *  1. indicadores()  -> convierte datos del estudiante en indicadores
 *  2. evaluar()      -> aplica el catálogo de reglas y genera andamios (con trazabilidad)
 *  3. ajustarNivel() -> sube o DESVANECE (fading) el nivel de apoyo por dimensión
 */
class MotorAdaptativo
{
    /** Días enteros entre dos fechas (negativo si $hasta es anterior). */
    public static function dias(Carbon $desde, Carbon $hasta): int
    {
        return (int) round(($hasta->copy()->startOfDay()->timestamp - $desde->copy()->startOfDay()->timestamp) / 86400);
    }

    public function indicadores(User $u): array
    {
        $hoy = Carbon::today();
        $activas = Actividad::where('user_id', $u->id)->where('estado', '!=', 'completada')->with('pasos')->get();

        $vencidas = $activas->filter(fn ($a) => $a->fecha_limite && $a->fecha_limite->lt($hoy))->count();
        $sinPlan  = $activas->filter(fn ($a) => $a->pasos->isEmpty())->count();
        $enRiesgo = $activas->filter(function ($a) use ($hoy) {
            if (!$a->fecha_limite) return false;
            $d = self::dias($hoy, $a->fecha_limite);
            return $d >= 0 && $d <= 3 && $a->progreso < 50;
        })->count();

        // Última actividad registrada del estudiante
        $marcas = array_filter([
            Actividad::where('user_id', $u->id)->max('updated_at'),
            Paso::whereHas('actividad', fn ($q) => $q->where('user_id', $u->id))->max('completado_at'),
            SesionEstudio::where('user_id', $u->id)->max('inicio'),
            $u->created_at,
        ]);
        $ultima = collect($marcas)->map(fn ($m) => Carbon::parse($m))->max();

        $promedio = Autoevaluacion::where('user_id', $u->id)->latest()->take(3)->get()->avg('promedio');

        return [
            'actividades_vencidas'  => $vencidas,
            'actividades_sin_plan'  => $sinPlan,
            'actividades_en_riesgo' => $enRiesgo,
            'dias_inactividad'      => max(0, self::dias($ultima, Carbon::now())),
            'autoeval_promedio'     => $promedio === null ? null : round($promedio, 1),
            'metas_activas'         => $u->metas()->where('progreso', '<', 100)->count(),
        ];
    }

    private function cumple(float $valor, string $op, float $umbral): bool
    {
        return match ($op) {
            '>=' => $valor >= $umbral, '>' => $valor > $umbral,
            '<=' => $valor <= $umbral, '<' => $valor < $umbral,
            default => $valor == $umbral,
        };
    }

    /** Evalúa todas las reglas. Devuelve los andamios NUEVOS generados. */
    public function evaluar(User $u): array
    {
        $ind = $this->indicadores($u);
        $creados = [];
        $disparadas = [];

        foreach (config('andamiaje.reglas') as $r) {
            $valor = $ind[$r['indicador']];
            if ($valor === null || !$this->cumple($valor, $r['operador'], $r['umbral'])) continue;

            $disparadas[$r['dimension']] = true;

            // Evita repetir el mismo andamio durante 24 horas
            $yaExiste = AndamioEvento::where('user_id', $u->id)->where('regla', $r['id'])
                ->where('created_at', '>=', now()->subDay())->exists();
            if ($yaExiste) continue;

            $evento = AndamioEvento::create([
                'user_id' => $u->id, 'dimension' => $r['dimension'], 'indicador' => $r['indicador'],
                'valor' => $valor, 'regla' => $r['id'], 'andamio' => $r['andamio'],
                'nivel_apoyo' => $this->nivel($u, $r['dimension'])->nivel, 'mensaje' => $r['mensaje'],
            ]);
            Notificacion::create([
                'user_id' => $u->id, 'tipo' => 'andamio', 'titulo' => $r['titulo'], 'mensaje' => $r['mensaje'],
            ]);
            $creados[] = $evento;
        }

        foreach (array_keys(config('andamiaje.dimensiones')) as $dim) {
            $this->ajustarNivel($u, $dim, isset($disparadas[$dim]));
        }

        return $creados;
    }

    public function nivel(User $u, string $dimension): NivelApoyo
    {
        return NivelApoyo::firstOrCreate(
            ['user_id' => $u->id, 'dimension' => $dimension],
            ['nivel' => config('andamiaje.fading.nivel_inicial'), 'racha_buena' => 0]
        );
    }

    /** SUBE el apoyo si hubo necesidad; lo DESVANECE si hay una racha sin necesidad. Una vez por día. */
    private function ajustarNivel(User $u, string $dimension, bool $huboNecesidad): void
    {
        $n = $this->nivel($u, $dimension);
        if ($n->ultima_evaluacion && $n->ultima_evaluacion->isToday()) return;

        $cfg = config('andamiaje.fading');
        if ($huboNecesidad) {
            $n->nivel = min($cfg['nivel_maximo'], $n->nivel + 1);
            $n->racha_buena = 0;
        } else {
            $n->racha_buena++;
            if ($n->racha_buena >= $cfg['racha_para_reducir'] && $n->nivel > 0) {
                $n->nivel--;           // <-- FADING
                $n->racha_buena = 0;
            }
        }
        $n->ultima_evaluacion = today();
        $n->save();
    }

    /** Nivel de apoyo por dimensión: ['gestion_tiempo' => 2, ...] */
    public function niveles(User $u): array
    {
        $r = [];
        foreach (array_keys(config('andamiaje.dimensiones')) as $dim) {
            $r[$dim] = $this->nivel($u, $dim)->nivel;
        }
        return $r;
    }

    public static function nombreNivel(int $n): string
    {
        return ['Sin apoyo', 'Bajo', 'Medio', 'Alto'][$n] ?? 'Medio';
    }
}
