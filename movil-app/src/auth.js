import React, { createContext, useContext } from 'react';

// Contexto con el usuario actual y las funciones de entrar / salir
export const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);
