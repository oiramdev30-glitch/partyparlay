import React, { useState } from 'react';
import { supabase } from '../supabaseClient';
import { X } from 'lucide-react';

const ProposeProp = ({ partyId, userId, onClose }) => {
  const [description, setDescription] = useState('');
  const [odds, setOdds] = useState(1.85);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!description.trim()) {
      alert('Describe el prop.');
      return;
    }
    if (odds < 1.01) {
      alert('El momio debe ser al menos 1.01.');
      return;
    }

    setSubmitting(true);
    const { error } = await supabase
      .from('prop_lines')
      .insert({
        party_id: partyId,
        description: description.trim(),
        odds: odds,
        proposed_by: userId,
        approval_status: 'pending',
      });

    if (error) {
      alert('Error al proponer: ' + error.message);
    } else {
      alert('Propuesta enviada. Espera la aprobación del creador.');
      onClose();
    }
    setSubmitting(false);
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-dark-card rounded-2xl border border-dark-border p-6 max-w-md w-full relative">
        <button
          onClick={onClose}
          className="absolute top-3 right-3 text-gray-400 hover:text-white"
        >
          <X size={24} />
        </button>

        <h2 className="text-xl font-bold mb-4">Proponer una línea</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Descripción</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="input-dark w-full"
              placeholder="Ej: Luis le habla a > 3 mujeres"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Momio (ej. 1.85)</label>
            <input
              type="number"
              step="0.01"
              min="1.01"
              value={odds}
              onChange={(e) => setOdds(parseFloat(e.target.value) || 1.01)}
              className="input-dark w-full"
              required
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="btn-primary w-full"
          >
            {submitting ? 'Enviando...' : 'Proponer'}
          </button>
          <p className="text-xs text-gray-400 text-center">
            Si eres el creador, la línea se aprobará automáticamente.
          </p>
        </form>
      </div>
    </div>
  );
};

export default ProposeProp;  // ← ¡ESTA LÍNEA ES CRUCIAL!