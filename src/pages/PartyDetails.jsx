import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import ParlayBuilder from '../components/ParlayBuilder';   // ✅ Correcto
import ProposeProp from '../components/ProposeProp';       // ✅ Correcto
import { ArrowLeft, CheckCircle, XCircle, Lock } from 'lucide-react';

const PartyDetails = () => {
  const { partyId } = useParams();
  const navigate = useNavigate();
  const [party, setParty] = useState(null);
  const [props, setProps] = useState([]);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [isMember, setIsMember] = useState(false);
  const [isCreator, setIsCreator] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showPropose, setShowPropose] = useState(false);
  const [settlement, setSettlement] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate('/login');
        return;
      }
      setUser(user);
      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();
      setProfile(profileData);

      const { data: partyData } = await supabase
        .from('parties')
        .select('*')
        .eq('id', partyId)
        .single();
      setParty(partyData);
      if (partyData) {
        setIsCreator(partyData.creator_id === user.id);
      }

      const { data: memberData } = await supabase
        .from('party_members')
        .select('*')
        .eq('party_id', partyId)
        .eq('user_id', user.id)
        .single();
      setIsMember(!!memberData);

      fetchProps();

      if (partyData?.status === 'settled') {
        fetchSettlement();
      }

      setLoading(false);
    };

    const fetchProps = async () => {
      const { data } = await supabase
        .from('prop_lines')
        .select('*, profiles(username)')
        .eq('party_id', partyId)
        .order('created_at', { ascending: true });
      setProps(data || []);
    };

    const fetchSettlement = async () => {
      const { data } = await supabase
        .from('settlement_view')
        .select('*')
        .eq('party_id', partyId);
      setSettlement(data || []);
    };

    fetchData();

    const subscription = supabase
      .channel(`props-${partyId}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'prop_lines',
        filter: `party_id=eq.${partyId}`
      }, () => {
        fetchProps();
        if (party?.status === 'settled') fetchSettlement();
      })
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, [partyId, navigate, party?.status]);

  const handleJoinParty = async () => {
    if (!user) return;
    const { error } = await supabase
      .from('party_members')
      .insert({ party_id: partyId, user_id: user.id });
    if (error) {
      alert('Error al unirse: ' + error.message);
    } else {
      setIsMember(true);
    }
  };

  const handleLockParty = async () => {
    if (!isCreator) return;
    const { error } = await supabase
      .from('parties')
      .update({ status: 'locked' })
      .eq('id', partyId);
    if (error) alert(error.message);
    else setParty({ ...party, status: 'locked' });
  };

  const handleSettleParty = async () => {
    if (!isCreator) return;
    if (!window.confirm('¿Liquidar la fiesta? Se revelarán todos los parlays.')) return;
    const { error } = await supabase
      .from('parties')
      .update({ status: 'settled' })
      .eq('id', partyId);
    if (error) alert(error.message);
    else setParty({ ...party, status: 'settled' });
  };

  const handleMarkResult = async (propId, result) => {
    if (!isMember) return;
    const { error } = await supabase
      .from('prop_lines')
      .update({ result, resolved_at: new Date().toISOString() })
      .eq('id', propId);
    if (error) alert('Error al marcar resultado: ' + error.message);
  };

  const handleApproveProp = async (propId, approve) => {
    if (!isCreator) return;
    const status = approve ? 'approved' : 'rejected';
    const { error } = await supabase
      .from('prop_lines')
      .update({ approval_status: status })
      .eq('id', propId);
    if (error) alert(error.message);
  };

  if (loading) return <div className="p-4 text-center text-neon">Cargando...</div>;
  if (!party) return <div className="p-4 text-center text-red-400">Fiesta no encontrada</div>;

  return (
    <div className="pb-32">
      <div className="bg-dark-secondary border-b border-dark-border p-4 sticky top-0 z-10 flex items-center gap-4">
        <Link to="/" className="text-gray-400 hover:text-neon transition">
          <ArrowLeft size={24} />
        </Link>
        <h1 className="text-xl font-display flex-1 truncate">{party.name}</h1>
        <span className="badge-neon text-sm">
          {party.status === 'open' ? 'Abierta' : party.status === 'locked' ? '🔒 Cerrada' : '✅ Liquidada'}
        </span>
      </div>

      <div className="p-4 space-y-4">
        {!isMember && party.status !== 'settled' && (
          <div className="card text-center">
            <p className="text-gray-400 mb-3">No eres miembro de esta fiesta.</p>
            <button onClick={handleJoinParty} className="btn-primary w-full">Unirse</button>
          </div>
        )}

        {isCreator && party.status === 'open' && (
          <div className="card flex gap-2">
            <button onClick={handleLockParty} className="btn-secondary flex-1 flex items-center justify-center gap-2">
              <Lock size={20} /> Cerrar apuestas
            </button>
          </div>
        )}
        {isCreator && party.status === 'locked' && (
          <div className="card">
            <button onClick={handleSettleParty} className="btn-primary w-full flex items-center justify-center gap-2">
              <CheckCircle size={20} /> Liquidar fiesta
            </button>
            <p className="text-xs text-gray-400 mt-2 text-center">
              Al liquidar se revelarán todos los parlays y se calcularán pagos.
            </p>
          </div>
        )}

        <div>
          <div className="flex justify-between items-center mb-3">
            <h2 className="text-lg font-bold">Propuestas</h2>
            {isMember && party.status === 'open' && (
              <button
                onClick={() => setShowPropose(true)}
                className="text-sm text-neon hover:underline"
              >
                + Proponer
              </button>
            )}
          </div>

          {props.length === 0 ? (
            <div className="card text-center text-gray-400 py-6">No hay props aún. ¡Propón uno!</div>
          ) : (
            <div className="space-y-3">
              {props.map((prop) => (
                <div key={prop.id} className="card">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <p className="font-bold">{prop.description}</p>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        <span className="text-xs text-gray-400">Momio: {prop.odds.toFixed(2)}</span>
                        <span className="text-xs text-gray-400">• {prop.profiles?.username || 'alguien'}</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full border ${
                          prop.approval_status === 'approved' ? 'border-green-500/50 text-green-400 bg-green-500/10' :
                          prop.approval_status === 'rejected' ? 'border-red-500/50 text-red-400 bg-red-500/10' :
                          'border-yellow-500/50 text-yellow-400 bg-yellow-500/10'
                        }`}>
                          {prop.approval_status === 'approved' ? '✅ Aprobado' :
                           prop.approval_status === 'rejected' ? '❌ Rechazado' : '⏳ Pendiente'}
                        </span>
                      </div>
                    </div>
                    {isCreator && prop.approval_status === 'pending' && (
                      <div className="flex gap-1 ml-2">
                        <button
                          onClick={() => handleApproveProp(prop.id, true)}
                          className="text-green-400 hover:text-green-300"
                        >
                          <CheckCircle size={20} />
                        </button>
                        <button
                          onClick={() => handleApproveProp(prop.id, false)}
                          className="text-red-400 hover:text-red-300"
                        >
                          <XCircle size={20} />
                        </button>
                      </div>
                    )}
                  </div>

                  {prop.approval_status === 'approved' && isMember && party.status !== 'settled' && (
                    <div className="mt-3 flex items-center gap-3 border-t border-dark-border pt-3">
                      <span className="text-xs text-gray-400">Resultado en vivo:</span>
                      <button
                        onClick={() => handleMarkResult(prop.id, true)}
                        className={`px-3 py-1 rounded-full text-xs font-bold transition ${
                          prop.result === true ? 'bg-green-500 text-white' : 'bg-dark-secondary text-gray-400 hover:bg-green-500/20'
                        }`}
                      >
                        ✅ Sí
                      </button>
                      <button
                        onClick={() => handleMarkResult(prop.id, false)}
                        className={`px-3 py-1 rounded-full text-xs font-bold transition ${
                          prop.result === false ? 'bg-red-500 text-white' : 'bg-dark-secondary text-gray-400 hover:bg-red-500/20'
                        }`}
                      >
                        ❌ No
                      </button>
                      {prop.result !== null && (
                        <span className="text-xs text-gray-400 ml-auto">
                          {prop.resolved_at ? new Date(prop.resolved_at).toLocaleTimeString() : ''}
                        </span>
                      )}
                    </div>
                  )}
                  {prop.approval_status === 'approved' && prop.result !== null && party.status === 'settled' && (
                    <div className="mt-2 text-xs">
                      <span className={prop.result ? 'text-green-400' : 'text-red-400'}>
                        {prop.result ? '✅ Pasó' : '❌ No pasó'}
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {isMember && party.status === 'open' && (
          <ParlayBuilder partyId={partyId} props={props} userId={user.id} />
        )}

        {party.status === 'locked' && (
          <div className="card text-center text-yellow-400 flex items-center justify-center gap-2">
            <Lock size={20} /> Las apuestas están cerradas.
          </div>
        )}

        {party.status === 'settled' && (
          <div className="card">
            <h3 className="font-bold text-lg mb-3">📊 Liquidación</h3>
            {settlement.length === 0 ? (
              <p className="text-gray-400">No hay datos de liquidación.</p>
            ) : (
              <div className="space-y-2">
                {settlement.map((s) => (
                  <div key={s.user_id} className="flex justify-between items-center border-b border-dark-border pb-2 last:border-0">
                    <span>{s.username}</span>
                    <span className={`font-bold ${s.net_pesos > 0 ? 'text-green-400' : s.net_pesos < 0 ? 'text-red-400' : 'text-gray-400'}`}>
                      {s.net_pesos > 0 ? '+' : ''}{s.net_pesos?.toFixed(2)} MXN
                      <span className="text-xs font-normal text-gray-400 ml-1">
                        ({s.status === 'receives' ? 'recibe' : s.status === 'owes' ? 'debe' : 'empate'})
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {showPropose && (
        <ProposeProp
          partyId={partyId}
          userId={user.id}
          onClose={() => setShowPropose(false)}
        />
      )}
    </div>
  );
};

export default PartyDetails;