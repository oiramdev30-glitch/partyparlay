import React, { useState } from 'react';
import { auth } from '../supabaseClient';
import { useNavigate } from 'react-router-dom';

const Login = () => {
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault(); // ← ESTO EVITA QUE EL FORMULARIO SE REINICIE
    
    if (!username.trim()) {
      setError('Ingresa un nombre de usuario');
      return;
    }

    setLoading(true);
    setError('');
    
    try {
      // Guarda el usuario en localStorage
      const userData = auth.setUser(username.trim());
      console.log('Usuario guardado:', userData); // Para debug
      
      // Redirige al dashboard
      navigate('/');
    } catch (error) {
      console.error('Error al iniciar sesión:', error);
      setError('Error al iniciar sesión');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-dark px-6">
      <div className="w-full max-w-md">
        <h1 className="text-4xl font-display font-bold text-center text-neon mb-2">PartyParlay</h1>
        <p className="text-center text-gray-400 mb-8">Apuestas en vivo entre amigos</p>
        <div className="card">
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Tu nombre</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="input-dark w-full"
                placeholder="Ej: Juan"
                required
                autoFocus
              />
              <p className="text-xs text-gray-400 mt-1">
                Escribe tu nombre para unirte a la fiesta
              </p>
            </div>
            {error && <p className="text-red-400 text-sm">{error}</p>}
            <button 
              type="submit" 
              className="btn-primary w-full" 
              disabled={loading}
            >
              {loading ? 'Entrando...' : '🎉 Entrar a la fiesta'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Login;