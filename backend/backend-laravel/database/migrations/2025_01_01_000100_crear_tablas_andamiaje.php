<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Todas las tablas del sistema de andamiaje adaptativo.
 * La tabla "users" de Laravel se reutiliza: "name" = nombre.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $t) {
            $t->string('apellido')->nullable();
            $t->unsignedInteger('puntos')->default(0);
        });

        // Actividades académicas del estudiante (fase de PREVISIÓN)
        Schema::create('actividades', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('titulo');
            $t->text('descripcion')->nullable();
            $t->date('fecha_limite')->nullable();
            $t->string('estado')->default('pendiente'); // pendiente | en_progreso | completada
            $t->timestamp('completada_at')->nullable();
            $t->text('revision')->nullable();           // retroalimentación (fase de AUTORREFLEXIÓN)
            $t->timestamps();
        });

        // Pasos en que se divide cada actividad (fase de EJECUCIÓN / monitoreo)
        Schema::create('pasos', function (Blueprint $t) {
            $t->id();
            $t->foreignId('actividad_id')->constrained('actividades')->cascadeOnDelete();
            $t->string('titulo');
            $t->boolean('completado')->default(false);
            $t->unsignedSmallInteger('orden')->default(0);
            $t->timestamp('completado_at')->nullable();
            $t->timestamps();
        });

        Schema::create('metas', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('titulo');
            $t->string('especifica')->nullable();  // SMART: ¿qué quiero lograr?
            $t->string('medible')->nullable();     // SMART: ¿cómo sabré que lo logré?
            $t->date('fecha_limite')->nullable();
            $t->unsignedTinyInteger('progreso')->default(0);
            $t->timestamps();
        });

        Schema::create('autoevaluaciones', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->json('respuestas');                 // lista de calificaciones 1-5
            $t->decimal('promedio', 3, 1);
            $t->text('reflexion')->nullable();
            $t->timestamps();
        });

        Schema::create('sesiones_estudio', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->foreignId('actividad_id')->nullable()->constrained('actividades')->nullOnDelete();
            $t->unsignedSmallInteger('minutos');
            $t->timestamp('inicio');
            $t->timestamps();
        });

        // Gamificación (complemento)
        Schema::create('retos', function (Blueprint $t) {
            $t->id();
            $t->string('titulo');
            $t->text('descripcion');
            $t->string('dimension');
            $t->unsignedSmallInteger('puntos');
            $t->string('tipo');                      // evento que hace avanzar el reto
            $t->unsignedSmallInteger('meta_cantidad');
            $t->timestamps();
        });

        Schema::create('reto_usuario', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->foreignId('reto_id')->constrained('retos')->cascadeOnDelete();
            $t->unsignedSmallInteger('progreso')->default(0);
            $t->timestamp('completado_at')->nullable();
            $t->timestamps();
            $t->unique(['user_id', 'reto_id']);
        });

        Schema::create('recursos', function (Blueprint $t) {
            $t->id();
            $t->string('titulo');
            $t->text('descripcion');
            $t->string('dimension');
            $t->unsignedSmallInteger('minutos');
            $t->string('icono')->default('bulb-outline');
            $t->timestamps();
        });

        Schema::create('recursos_usados', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->foreignId('recurso_id')->constrained('recursos')->cascadeOnDelete();
            $t->timestamps();
            $t->unique(['user_id', 'recurso_id']);
        });

        Schema::create('notificaciones', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('tipo'); // logro | pendiente | andamio | fecha | nivel | motivacion
            $t->string('titulo');
            $t->text('mensaje');
            $t->boolean('leida')->default(false);
            $t->timestamps();
        });

        // ===== NÚCLEO ADAPTATIVO =====

        // Nivel de apoyo actual por dimensión (0 = sin apoyo ... 3 = apoyo alto). Aquí vive el FADING.
        Schema::create('niveles_apoyo', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('dimension');
            $t->unsignedTinyInteger('nivel')->default(2);
            $t->unsignedTinyInteger('racha_buena')->default(0);
            $t->date('ultima_evaluacion')->nullable();
            $t->timestamps();
            $t->unique(['user_id', 'dimension']);
        });

        // Trazabilidad: indicador -> regla -> andamio -> respuesta del estudiante
        Schema::create('andamio_eventos', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('dimension');
            $t->string('indicador');
            $t->decimal('valor', 8, 2);
            $t->string('regla');
            $t->string('andamio');
            $t->unsignedTinyInteger('nivel_apoyo');
            $t->text('mensaje');
            $t->string('respuesta')->nullable(); // util | no_util | aplicado | ignorado
            $t->timestamps();
        });

        Schema::create('mensajes_chat', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('rol'); // user | assistant
            $t->text('contenido');
            $t->timestamps();
        });
    }

    public function down(): void
    {
        foreach (['mensajes_chat','andamio_eventos','niveles_apoyo','notificaciones','recursos_usados','recursos',
                  'reto_usuario','retos','sesiones_estudio','autoevaluaciones','metas','pasos','actividades'] as $tabla) {
            Schema::dropIfExists($tabla);
        }
        Schema::table('users', fn (Blueprint $t) => $t->dropColumn(['apellido', 'puntos']));
    }
};
