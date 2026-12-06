<?php

namespace App\Services;

use App\Models\Notificacion;
use App\Models\Reto;
use App\Models\RetoUsuario;
use App\Models\User;

/** Gamificación como complemento: puntos, niveles y retos. */
class Gamificacion
{
    /** Hace avanzar los retos cuyo "tipo" coincide con el evento. */
    public function evento(User $u, string $tipo, int $cantidad = 1): void
    {
        foreach (Reto::where('tipo', $tipo)->get() as $reto) {
            $ru = RetoUsuario::firstOrCreate(['user_id' => $u->id, 'reto_id' => $reto->id]);
            if ($ru->completado_at) continue;

            $ru->progreso = min($reto->meta_cantidad, $ru->progreso + $cantidad);
            if ($ru->progreso >= $reto->meta_cantidad) {
                $ru->completado_at = now();
                $this->puntos($u, $reto->puntos);
                Notificacion::create([
                    'user_id' => $u->id, 'tipo' => 'logro', 'titulo' => '¡Felicidades!',
                    'mensaje' => "Completaste el reto '{$reto->titulo}'. Ganaste {$reto->puntos} puntos.",
                ]);
            }
            $ru->save();
        }
    }

    public function puntos(User $u, int $cantidad): void
    {
        $antes = $this->nivel($u->puntos)['nombre'];
        $u->increment('puntos', $cantidad);
        $u->refresh();
        $despues = $this->nivel($u->puntos)['nombre'];
        if ($antes !== $despues) {
            Notificacion::create([
                'user_id' => $u->id, 'tipo' => 'nivel', 'titulo' => 'Nuevo nivel desbloqueado',
                'mensaje' => "¡Has alcanzado el nivel '{$despues}'!",
            ]);
        }
    }

    /** Nivel actual, siguiente y porcentaje que falta. */
    public function nivel(int $puntos): array
    {
        $niveles = config('andamiaje.niveles_usuario');
        $actual = $niveles[0];
        $siguiente = null;
        foreach ($niveles as $i => $n) {
            if ($puntos >= $n['desde']) {
                $actual = $n;
                $siguiente = $niveles[$i + 1] ?? null;
            }
        }
        $falta = 0; $pct = 100;
        if ($siguiente) {
            $rango = $siguiente['desde'] - $actual['desde'];
            $pct = (int) round(($puntos - $actual['desde']) / $rango * 100);
            $falta = 100 - $pct;
        }
        return [
            'nombre' => $actual['nombre'], 'siguiente' => $siguiente['nombre'] ?? null,
            'porcentaje' => $pct, 'falta_porcentaje' => $falta,
        ];
    }
}
