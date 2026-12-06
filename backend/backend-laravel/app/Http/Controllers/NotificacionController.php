<?php

namespace App\Http\Controllers;

use App\Models\Notificacion;
use Illuminate\Http\Request;

class NotificacionController extends Controller
{
    public function index(Request $r)
    {
        $lista = Notificacion::where('user_id', $r->user()->id)->latest()->take(40)->get();
        return [
            'resumen' => [
                'completados'  => $lista->whereIn('tipo', ['logro', 'nivel'])->count(),
                'pendientes'   => $lista->whereIn('tipo', ['pendiente', 'andamio', 'fecha'])->count(),
                'motivaciones' => $lista->where('tipo', 'motivacion')->count(),
            ],
            'notificaciones' => $lista,
        ];
    }

    public function leer(Request $r, Notificacion $notificacion)
    {
        abort_unless($notificacion->user_id === $r->user()->id, 403, 'No autorizado.');
        $notificacion->update(['leida' => true]);
        return $notificacion;
    }
}
