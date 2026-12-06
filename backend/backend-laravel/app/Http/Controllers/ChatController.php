<?php

namespace App\Http\Controllers;

use App\Models\MensajeChat;
use App\Services\IaService;
use App\Services\MotorAdaptativo;
use Illuminate\Http\Request;

class ChatController extends Controller
{
    public function index(Request $r, MotorAdaptativo $motor)
    {
        return [
            'mensajes' => MensajeChat::where('user_id', $r->user()->id)->orderBy('id')->get()->takeLast(50)->values(),
            'nivel_apoyo' => MotorAdaptativo::nombreNivel(max($motor->niveles($r->user()))),
        ];
    }

    public function store(Request $r, IaService $ia)
    {
        $d = $r->validate(['mensaje' => 'required|string|max:1000']);
        $u = $r->user();

        $historial = MensajeChat::where('user_id', $u->id)->latest('id')->take(10)->get()->reverse()->values()->all();
        $historial = array_map(fn ($m) => ['rol' => $m->rol, 'contenido' => $m->contenido], $historial);

        $usuario = MensajeChat::create(['user_id' => $u->id, 'rol' => 'user', 'contenido' => $d['mensaje']]);
        $respuesta = $ia->conversar($u, $historial, $d['mensaje']);
        $asistente = MensajeChat::create(['user_id' => $u->id, 'rol' => 'assistant', 'contenido' => $respuesta]);

        return response()->json(['usuario' => $usuario, 'asistente' => $asistente], 201);
    }

    public function vaciar(Request $r)
    {
        MensajeChat::where('user_id', $r->user()->id)->delete();
        return response()->json(['message' => 'Conversación reiniciada.']);
    }
}
