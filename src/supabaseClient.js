import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Sistema simple de autenticación sin contraseña
export const auth = {
  // Guarda el usuario en localStorage
  setUser: (username) => {
    const userData = {
      id: username.trim(),
      username: username.trim(),
      created_at: new Date().toISOString()
    };
    localStorage.setItem('partyparlay_user', JSON.stringify(userData));
    return userData;
  },
  
  // Obtiene el usuario actual
  getUser: () => {
    try {
      const user = localStorage.getItem('partyparlay_user');
      return user ? JSON.parse(user) : null;
    } catch (error) {
      console.error('Error al obtener usuario:', error);
      return null;
    }
  },
  
  // Elimina el usuario (logout)
  logout: () => {
    localStorage.removeItem('partyparlay_user');
  },
  
  // Verifica si hay usuario
  isAuthenticated: () => {
    return !!localStorage.getItem('partyparlay_user');
  }
};