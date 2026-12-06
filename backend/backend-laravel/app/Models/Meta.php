<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Meta extends Model
{
    protected $table = 'metas';
    protected $guarded = [];
    protected $casts = ['fecha_limite' => 'date:Y-m-d'];
}
