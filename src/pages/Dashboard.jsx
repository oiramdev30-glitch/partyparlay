import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase, auth } from '../supabaseClient';
import { PlusCircle, Home, Trophy, Users } from 'lucide-react';

const Dashboard = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [parties, setParties] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadUser = async () => {
      // Obtiene el usuario de localStorage
      const currentUser = auth.getUser();
      console.log('Usuario en Dashboard:', currentUser);
      
      if (!currentUser) {
        navigate('/login');
        return;
      }
      
      setUser(currentUser);
      
      // Verifica si el usuario existe en Supabase (si no, lo crea)
      const { data: existingProfile, error: fetchError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', currentUser.id)
        .single();
      
      if (!existingProfile) {
        // Crea el perfil en Supabase
        const { error: insertError } = await supabase
          .from('profiles')
          .insert({
            id: currentUser.id,
            username: currentUser.username,
            balance_pesos: 0
          });
        
        if (insertError) {
          console.error('Error al crear perfil:', insertError);
        }
      }
      
      // Obtiene el perfil actualizado
      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', currentUser.id)
        .single();
      
      setProfile(profileData);
      
      // Obtiene las fiestas donde el usuario es miembro o creador
      const { data: memberParties } = await supabase
        .from('party_members')
        .select('party_id')
        .eq('user_id', currentUser.id);
      
      const partyIds = memberParties?.map(p => p.party_id) || [];
      
      // Si el usuario es creador o miembro, obtiene las fiestas
      let query = supabase
        .from('parties')
        .select('*, party_members(count)')
        .order('created_at', { ascending: false });
      
      if (partyIds.length > 0) {
        query = query.or(`creator_id.eq.${currentUser.id},id.in.(${partyIds.join(',')})`);
      } else {
        query = query.eq('creator_id', currentUser.id);
      }
      
      const { data: partiesData } = await query;
      
      setParties(partiesData || []);
      setLoading(false);
    };
    
    loadUser();
    
    // Suscripción a cambios en tiempo real para las fiestas
    const subscription = supabase
      .channel('public:parties')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'parties' }, () => {
        loadUser();
      })
      .subscribe();
    
    return () => {
      subscription.unsubscribe();
    };
  }, [navigate]);

  const handleCreateParty = async () => {
    if (!user) return;
    
    const name = prompt('Nombre de la fiesta:');
    if (!name) return;
    
    const buyIn = parseFloat(prompt('Buy-in (en pesos):') || '0');
    if (isNaN(buyIn) || buyIn < 0) return;

    const { data, error } = await supabase
      .from('parties')
      .insert({ 
        name: name.trim(), 
        creator_id: user.id, 
        buy_in: buyIn 
      })
      .select()
      .single();

    if (error) {
      alert('Error al crear la fiesta: ' + error.message);
      return;
    }

    // Agrega al creador como miembro automáticamente
    const { error: memberError } = await supabase
      .from('party_members')
      .insert({ party_id: data.id, user_id: user.id });

    if (memberError) {
      console.error('Error al agregar miembro:', memberError);
    }

    navigate(`/party/${data.id}`);
  };

  const handleLogout = () => {
    auth.logout();
    navigate('/login');
  };

  const getStatusBadge = (status) => {
    const colors = {
      open: 'bg-green-500/20 text-green-400 border-green-500/30',
      locked: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
      settled: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
    };
    return `badge-neon ${colors[status] || colors.open}`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-neon text-xl">Cargando...</div>
      </div>
    );
  }

  return (
    <div className="pb-20">
      {/* Header */}
      <div className="bg-dark-secondary border-b border-dark-border p-4 sticky top-0 z-10">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-display text-neon">PartyParlay</h1>
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-400 hidden sm:inline">Saldo neto:</span>
            <span className="badge-neon text-lg">
              ${profile?.balance_pesos?.toFixed(2) || '0.00'}
            </span>
          </div>
        </div>
        {user && (
          <div className="text-xs text-gray-400 mt-1 text-right">
            👤 {user.username}
          </div>
        )}
      </div>

      {/* Lista de fiestas */}
      <div className="p-4 space-y-4">
        <h2 className="text-lg font-bold text-gray-200">Fiestas Activas</h2>
        
        {parties.length === 0 ? (
          <div className="card text-center py-8 text-gray-400">
            <p>No estás en ninguna fiesta aún.</p>
            <p className="text-sm mt-2">Crea una nueva fiesta o espera la invitación.</p>
          </div>
        ) : (
          parties.map((party) => (
            <Link key={party.id} to={`/party/${party.id}`} className="block">
              <div className="card hover:border-neon/50 transition">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-bold text-xl">{party.name}</h3>
                    <p className="text-sm text-gray-400">
                      Creada por {party.creator_id === user?.id ? 'ti' : 'otro'} · Buy-in: ${party.buy_in}
                    </p>
                  </div>
                  <span className={getStatusBadge(party.status)}>
                    {party.status === 'open' ? 'Abierta' : party.status === 'locked' ? 'Cerrada' : 'Liquidada'}
                  </span>
                </div>
                <div className="mt-2 flex items-center gap-4 text-xs text-gray-400">
                  <span>👥 {party.party_members?.[0]?.count || 0} participantes</span>
                </div>
              </div>
            </Link>
          ))
        )}
      </div>

      {/* Botón flotante para crear fiesta */}
      <button
        onClick={handleCreateParty}
        className="fixed bottom-24 right-6 bg-neon text-dark p-4 rounded-full shadow-2xl shadow-neon/30 hover:scale-105 transition z-20"
        aria-label="Crear fiesta"
      >
        <PlusCircle size={28} />
      </button>

      {/* Navegación inferior */}
      <nav className="fixed bottom-0 left-0 right-0 bg-dark-secondary border-t border-dark-border flex justify-around py-3 z-10">
        <Link to="/" className="flex flex-col items-center text-neon">
          <Home size={24} />
          <span className="text-xs">Inicio</span>
        </Link>
        <Link to="/leaderboard" className="flex flex-col items-center text-gray-400 hover:text-neon transition">
          <Trophy size={24} />
          <span className="text-xs">Leaderboard</span>
        </Link>
        <button
          onClick={handleLogout}
          className="flex flex-col items-center text-gray-400 hover:text-red-400 transition"
        >
          <Users size={24} />
          <span className="text-xs">Salir</span>
        </button>
      </nav>
    </div>
  );
};

export default Dashboard;