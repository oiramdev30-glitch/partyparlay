import React, { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import { Link } from 'react-router-dom';
import { ArrowLeft, Trophy, Medal } from 'lucide-react';

const Leaderboard = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setUser(user);

      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, username, avatar_url, balance_pesos')
        .order('balance_pesos', { ascending: false });

      setUsers(profiles || []);
      setLoading(false);
    };

    fetchData();
  }, []);

  const getMedal = (index) => {
    if (index === 0) return <Trophy className="text-yellow-400" size={28} />;
    if (index === 1) return <Medal className="text-gray-300" size={28} />;
    if (index === 2) return <Medal className="text-amber-600" size={28} />;
    return null;
  };

  if (loading) return <div className="p-4 text-center text-neon">Cargando...</div>;

  return (
    <div className="pb-20">
      <div className="bg-dark-secondary border-b border-dark-border p-4 sticky top-0 z-10 flex items-center gap-4">
        <Link to="/" className="text-gray-400 hover:text-neon transition">
          <ArrowLeft size={24} />
        </Link>
        <h1 className="text-xl font-display">🏆 Leaderboard</h1>
      </div>

      <div className="p-4 space-y-4">
        <div className="card">
          <p className="text-sm text-gray-400 mb-2">
            Ranking basado en ganancias netas en todas las fiestas (en pesos).
          </p>
          <div className="space-y-3">
            {users.map((u, index) => (
              <div
                key={u.id}
                className={`flex items-center gap-4 p-2 rounded-xl transition ${
                  u.id === user?.id ? 'bg-neon/10 border border-neon/20' : ''
                }`}
              >
                <div className="w-10 flex justify-center">
                  {getMedal(index) || <span className="text-gray-400 font-bold">{index + 1}</span>}
                </div>
                <div className="flex-1">
                  <span className="font-bold">{u.username}</span>
                  {u.id === user?.id && <span className="text-xs text-neon ml-2">(tú)</span>}
                </div>
                <div className="text-right">
                  <span className={`font-bold ${u.balance_pesos >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    ${u.balance_pesos?.toFixed(2)}
                  </span>
                  <span className="text-xs text-gray-400 block">MXN</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Leaderboard;