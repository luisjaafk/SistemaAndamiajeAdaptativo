<?php

namespace App\Http\Controllers;

use App\Models\Notificacion;
use App\Models\User;
use App\Services\Gamificacion;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    public function registro(Request $request)
    {
        $datos = $request->validate([
            'nombre'   => 'required|string|max:100',
            'apellido' => 'required|string|max:100',
            'email'    => 'required|email|unique:users,email',
            'password' => 'required|string|min:6|confirmed',
        ]);

        $user = User::create([
            'name' => $datos['nombre'], 'apellido' => $datos['apellido'],
            'email' => $datos['email'], 'password' => $datos['password'],
        ]);
        Notificacion::create([
            'user_id' => $user->id, 'tipo' => 'motivacion', 'titulo' => '¡Bienvenido!',
            'mensaje' => 'Tu camino de aprendizaje comienza hoy. Empieza agregando tu primera actividad.',
        ]);

        return response()->json(['token' => $user->createToken('movil')->plainTextToken, 'usuario' => $this->perfil($user)], 201);
    }

    public function login(Request $request)
    {
        $datos = $request->validate(['email' => 'required|email', 'password' => 'required|string']);

        // API con tokens: se verifica la contraseña a mano (sin sesión web)
        $user = User::where('email', $datos['email'])->first();
        if (!$user || !Hash::check($datos['password'], $user->password)) {
            return response()->json(['message' => 'Correo o contraseña incorrectos.'], 422);
        }
        return response()->json(['token' => $user->createToken('movil')->plainTextToken, 'usuario' => $this->perfil($user)]);
    }

    public function yo(Request $request)
    {
        return response()->json($this->perfil($request->user()));
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();
        return response()->json(['message' => 'Sesión cerrada.']);
    }

    private function perfil(User $u): array
    {
        return [
            'id' => $u->id, 'nombre' => $u->name, 'apellido' => $u->apellido, 'email' => $u->email,
            'puntos' => $u->puntos, 'nivel' => (new Gamificacion)->nivel($u->puntos),
        ];
    }
}
