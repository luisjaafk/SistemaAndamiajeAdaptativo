<?php

use App\Http\Controllers\ActividadController;
use App\Http\Controllers\AndamioController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\AutoevaluacionController;
use App\Http\Controllers\ChatController;
use App\Http\Controllers\MetaController;
use App\Http\Controllers\NotificacionController;
use App\Http\Controllers\ProgresoController;
use App\Http\Controllers\RecursoController;
use App\Http\Controllers\RetoController;
use App\Http\Controllers\SesionController;
use Illuminate\Support\Facades\Route;

// Todas las rutas quedan con el prefijo /api (ej: http://IP:8000/api/login)

Route::get('/salud', fn () => ['estado' => 'ok']);
Route::post('/registro', [AuthController::class, 'registro']);
Route::post('/login', [AuthController::class, 'login']);

Route::middleware('auth:sanctum')->group(function () {
    // Cuenta
    Route::get('/yo', [AuthController::class, 'yo']);
    Route::post('/logout', [AuthController::class, 'logout']);

    // Pantallas de resumen
    Route::get('/inicio', [ProgresoController::class, 'inicio']);
    Route::get('/progreso', [ProgresoController::class, 'resumen']);

    // Actividades y pasos (planificador)
    Route::get('/actividades', [ActividadController::class, 'index']);
    Route::post('/actividades', [ActividadController::class, 'store']);
    Route::get('/actividades/{actividad}', [ActividadController::class, 'show']);
    Route::put('/actividades/{actividad}', [ActividadController::class, 'update']);
    Route::delete('/actividades/{actividad}', [ActividadController::class, 'destroy']);
    Route::post('/actividades/{actividad}/sugerir-pasos', [ActividadController::class, 'sugerirPasos']);
    Route::post('/actividades/{actividad}/pasos', [ActividadController::class, 'guardarPasos']);
    Route::post('/actividades/{actividad}/revision', [ActividadController::class, 'revisar']);
    Route::patch('/pasos/{paso}', [ActividadController::class, 'alternarPaso']);

    // Metas SMART, autoevaluación y sesiones
    Route::get('/metas', [MetaController::class, 'index']);
    Route::post('/metas', [MetaController::class, 'store']);
    Route::patch('/metas/{meta}', [MetaController::class, 'update']);
    Route::delete('/metas/{meta}', [MetaController::class, 'destroy']);
    Route::get('/autoevaluaciones', [AutoevaluacionController::class, 'index']);
    Route::post('/autoevaluaciones', [AutoevaluacionController::class, 'store']);
    Route::post('/sesiones', [SesionController::class, 'store']);

    // Gamificación, recursos y notificaciones
    Route::get('/retos', [RetoController::class, 'index']);
    Route::get('/recursos', [RecursoController::class, 'index']);
    Route::post('/recursos/{recurso}/usar', [RecursoController::class, 'usar']);
    Route::get('/notificaciones', [NotificacionController::class, 'index']);
    Route::patch('/notificaciones/{notificacion}/leer', [NotificacionController::class, 'leer']);

    // Núcleo adaptativo
    Route::get('/andamios', [AndamioController::class, 'evaluar']);
    Route::get('/andamios/historial', [AndamioController::class, 'historial']);
    Route::patch('/andamios/{evento}/respuesta', [AndamioController::class, 'responder']);

    // Chat con IA
    Route::get('/chat', [ChatController::class, 'index']);
    Route::post('/chat', [ChatController::class, 'store']);
    Route::delete('/chat', [ChatController::class, 'vaciar']);
});
