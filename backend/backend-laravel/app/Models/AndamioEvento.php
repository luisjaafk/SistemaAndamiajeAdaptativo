<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AndamioEvento extends Model
{
    protected $table = 'andamio_eventos';
    protected $guarded = [];
    protected $casts = ['valor' => 'float'];
}
