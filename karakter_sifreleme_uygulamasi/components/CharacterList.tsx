import React from 'react';
import { Character } from '../types';

interface Props {
  characters: Character[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
  onBack: () => void;
}

const CharacterList: React.FC<Props> = ({ characters, activeId, onSelect, onDelete, onBack }) => {
  return (
    <div className="w-full max-w-4xl mx-auto">
      <div className="flex items-center mb-6">
          <button onClick={onBack} className="mr-4 bg-gray-200 px-4 py-2 rounded-full font-bold">⬅ Geri</button>
          <h2 className="text-3xl font-bold text-gray-800">Karakterlerin</h2>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {characters.map(char => (
          <div 
            key={char.id} 
            className={`relative group bg-white rounded-3xl p-4 shadow-md border-4 transition-all ${
              activeId === char.id ? 'border-green-500 scale-105' : 'border-transparent hover:border-blue-300'
            }`}
          >
            <div 
              className="aspect-square rounded-2xl overflow-hidden mb-3 bg-gray-100 cursor-pointer"
              onClick={() => onSelect(char.id)}
            >
              <img src={char.imageUrl} alt={char.name} className="w-full h-full object-cover" />
            </div>
            <h3 className="text-center font-bold text-gray-700 truncate">{char.name}</h3>
            
            {activeId === char.id && (
              <div className="absolute top-2 right-2 bg-green-500 text-white p-1 rounded-full text-xs font-bold">
                 ✓ Seçili
              </div>
            )}
            
            <button 
              onClick={(e) => { e.stopPropagation(); onDelete(char.id); }}
              className="absolute top-2 left-2 bg-red-100 text-red-500 p-2 rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-200"
              title="Sil"
            >
              🗑️
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default CharacterList;