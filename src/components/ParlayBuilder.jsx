import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';

const ParlayBuilder = ({ partyId, props, userId }) => {
  const [selections, setSelections] = useState([]);
  const [amount, setAmount] = useState(100);
  const [totalOdds, setTotalOdds] = useState(0);
  const [potentialPayout, setPotentialPayout] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const availableProps = props.filter(p => p.approval_status === 'approved');

  useEffect(() => {
    let odds = 1;
    selections.forEach(sel => {
      const prop = availableProps.find(p => p.id === sel.prop_line_id);
      if (prop) odds *= prop.odds;
    });
    setTotalOdds(odds);
    setPotentialPayout(amount * odds);
  }, [selections, availableProps, amount]);

  const toggleSelection = (propId, choice) => {
    setSelections(prev => {
      const existing = prev.findIndex(s => s.prop_line_id === propId);
      if (existing >= 0) {
        if (prev[existing].choice === choice) {
          return prev.filter(s => s.prop_line_id !== propId);
        } else {
          const newSelections = [...prev];
          newSelections[existing] = { prop_line_id: propId, choice };
          return newSelections;
        }
      } else {
        return [...prev, { prop_line_id: propId, choice }];
      }
    });
  };

  const handleSubmit = async () => {
    if (selections.length === 0) {
      alert('Selecciona al menos un prop.');
      return;
    }
    if (amount <= 0) {
      alert('Monto debe ser mayor a 0.');
      return;
    }

    setSubmitting(true);
    const { error } = await supabase
      .from('parlays')
      .insert({
        party_id: partyId,
        user_id: userId,
        selections: selections,
        amount_wagered: amount,
        total_odds: totalOdds,
        potential_payout: potentialPayout,
      });

    if (error) {
      alert('Error al fijar el parlay: ' + error.message);
    } else {
      alert('¡Parlay fijado en secreto!');
      setSelections([]);
      setAmount(100);
    }
    setSubmitting(false);
  };

  return (
    <div className="card mt-4">
      <h3 className="font-bold text-lg flex items-center gap-2">
        📋 Boleto de apuesta
        {selections.length > 0 && (
          <span className="badge-neon text-sm">{selections.length} props</span>
        )}
      </h3>

      {availableProps.length === 0 ? (
        <p className="text-gray-400 text-sm">No hay props aprobados aún.</p>
      ) : (
        <div className="space-y-2 mt-2">
          {availableProps.map(prop => {
            const selected = selections.find(s => s.prop_line_id === prop.id);
            return (
              <div key={prop.id} className="flex items-center gap-2 bg-dark-secondary p-2 rounded-xl">
                <span className="text-sm flex-1 truncate">{prop.description}</span>
                <div className="flex gap-1">
                  <button
                    onClick={() => toggleSelection(prop.id, true)}
                    className={`px-3 py-1 rounded-full text-xs font-bold transition ${
                      selected?.choice === true ? 'bg-green-500 text-white' : 'bg-dark border border-dark-border text-gray-400'
                    }`}
                  >
                    Sí
                  </button>
                  <button
                    onClick={() => toggleSelection(prop.id, false)}
                    className={`px-3 py-1 rounded-full text-xs font-bold transition ${
                      selected?.choice === false ? 'bg-red-500 text-white' : 'bg-dark border border-dark-border text-gray-400'
                    }`}
                  >
                    No
                  </button>
                </div>
                <span className="text-xs text-gray-400">{prop.odds.toFixed(2)}</span>
              </div>
            );
          })}
        </div>
      )}

      {selections.length > 0 && (
        <div className="mt-4 border-t border-dark-border pt-4">
          <div className="flex justify-between text-sm">
            <span className="text-gray-400">Momio total:</span>
            <span className="font-bold">{totalOdds.toFixed(2)}</span>
          </div>
          <div className="mt-2">
            <label className="text-sm text-gray-400">Monto a apostar (MXN)</label>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(parseFloat(e.target.value) || 0)}
              className="input-dark w-full mt-1"
              min="1"
              step="1"
            />
          </div>
          <div className="flex justify-between text-sm mt-2">
            <span className="text-gray-400">Ganancia potencial:</span>
            <span className="font-bold text-neon">${potentialPayout.toFixed(2)} MXN</span>
          </div>
          <button
            onClick={handleSubmit}
            disabled={submitting || selections.length === 0}
            className="btn-primary w-full mt-3 disabled:opacity-50"
          >
            {submitting ? 'Fijando...' : '🔒 Fijar Parlay Secreto'}
          </button>
          <p className="text-xs text-gray-400 mt-2 text-center">
            Tu selección permanecerá oculta hasta que la fiesta se liquide.
          </p>
        </div>
      )}
    </div>
  );
};

export default ParlayBuilder;  // ← ¡ESTA LÍNEA ES CRUCIAL!