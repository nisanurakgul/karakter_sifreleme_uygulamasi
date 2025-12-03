import React, { useState, useEffect } from 'react';
import { GameView, Character } from './types';
import { INITIAL_CHARACTERS } from './constants';
import GameScreen from './components/GameScreen';
import CharacterCreator from './components/CharacterCreator';
import CharacterList from './components/CharacterList';
import { LiveSessionManager } from './services/geminiService';

export default function App() {
  const [view, setView] = useState<GameView>(GameView.MENU);
  const [characters, setCharacters] = useState<Character[]>(INITIAL_CHARACTERS);
  const [activeCharacterId, setActiveCharacterId] = useState<string>(INITIAL_CHARACTERS[0].id);
  const [isVoiceActive, setIsVoiceActive] = useState(false);
  
  // Live Voice Service
  const [liveSession] = useState(() => new LiveSessionManager((active) => setIsVoiceActive(active)));

  // Load chars from localstorage if available (simple persistence)
  useEffect(() => {
    const saved = localStorage.getItem('characters');
    if (saved) {
      try {
        setCharacters(JSON.parse(saved));
      } catch (e) {}
    }
  }, []);

  const saveCharacters = (newChars: Character[]) => {
    setCharacters(newChars);
    localStorage.setItem('characters', JSON.stringify(newChars));
  };

  const handleCreateSave = (char: Character) => {
    const updated = [...characters, char];
    saveCharacters(updated);
    setActiveCharacterId(char.id);
  };

  const handleDelete = (id: string) => {
    const updated = characters.filter(c => c.id !== id);
    saveCharacters(updated);
    if (activeCharacterId === id && updated.length > 0) {
      setActiveCharacterId(updated[0].id);
    }
  };

  const toggleVoice = () => {
    if (isVoiceActive) {
      liveSession.stop();
    } else {
      liveSession.start();
    }
  };

  // --- Views ---

  const renderMainMenu = () => (
    <div className="flex flex-col items-center justify-center min-h-screen p-4 space-y-8 animate-fade-in">
      <div className="text-center">
        <h1 className="text-5xl md:text-7xl font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-500 to-purple-600 mb-4 drop-shadow-sm">
          ŞİFRELİ DÜNYA
        </h1>
        <p className="text-xl text-gray-500 font-semibold">Mantık ve Eğlence Bir Arada!</p>
      </div>

      <div className="relative w-40 h-40">
        <img 
          src={characters.find(c => c.id === activeCharacterId)?.imageUrl} 
          className="w-full h-full rounded-full border-8 border-yellow-400 shadow-xl object-cover bg-white"
          alt="Avatar"
        />
        <div className="absolute bottom-0 right-0 bg-yellow-400 text-white p-2 rounded-full border-4 border-white">
          👤
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full max-w-lg">
        <button 
          onClick={() => setView(GameView.GAME)}
          className="bg-green-500 hover:bg-green-600 text-white text-2xl font-bold py-6 px-8 rounded-3xl shadow-lg transform transition hover:scale-105 active:scale-95 flex items-center justify-center gap-3"
        >
          🎮 OYNA
        </button>
        
        <button 
          onClick={() => setView(GameView.CREATE_CHARACTER)}
          className="bg-purple-500 hover:bg-purple-600 text-white text-xl font-bold py-6 px-8 rounded-3xl shadow-lg transform transition hover:scale-105 active:scale-95 flex items-center justify-center gap-3"
        >
          🎨 KARAKTER YAP
        </button>

        <button 
          onClick={() => setView(GameView.CHARACTER_LIST)}
          className="bg-blue-400 hover:bg-blue-500 text-white text-xl font-bold py-4 px-8 rounded-3xl shadow-lg transform transition hover:scale-105 active:scale-95 flex items-center justify-center gap-3"
        >
          📋 KARAKTERLERİM
        </button>

        <button 
          onClick={toggleVoice}
          className={`${isVoiceActive ? 'bg-red-500 animate-pulse' : 'bg-orange-400'} hover:opacity-90 text-white text-xl font-bold py-4 px-8 rounded-3xl shadow-lg transform transition hover:scale-105 active:scale-95 flex items-center justify-center gap-3`}
        >
          {isVoiceActive ? '🎤 DİNLİYOR...' : '🎤 SESLİ ASİSTAN'}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-purple-50 font-sans text-gray-800 relative overflow-hidden">
      
      {/* Decorative BG Elements */}
      <div className="absolute top-10 left-10 text-6xl opacity-10 rotate-12">🦒</div>
      <div className="absolute bottom-20 right-10 text-8xl opacity-10 -rotate-12">🐘</div>

      {view === GameView.MENU && renderMainMenu()}
      
      {view === GameView.GAME && (
        <GameScreen 
          onBack={() => setView(GameView.MENU)}
          activeCharacter={characters.find(c => c.id === activeCharacterId) || null}
        />
      )}
      
      {view === GameView.CREATE_CHARACTER && (
        <div className="min-h-screen flex items-center justify-center p-4">
          <CharacterCreator 
            onBack={() => setView(GameView.MENU)}
            onSave={handleCreateSave}
          />
        </div>
      )}

      {view === GameView.CHARACTER_LIST && (
        <div className="min-h-screen p-8">
          <CharacterList 
            characters={characters}
            activeId={activeCharacterId}
            onSelect={(id) => setActiveCharacterId(id)}
            onDelete={handleDelete}
            onBack={() => setView(GameView.MENU)}
          />
        </div>
      )}

      {/* Floating Voice Indicator if active and not in menu (or keep persistent) */}
      {isVoiceActive && view !== GameView.MENU && (
        <div className="fixed bottom-4 right-4 bg-red-500 text-white p-4 rounded-full shadow-2xl animate-bounce z-50 flex items-center gap-2 cursor-pointer" onClick={toggleVoice}>
          <span className="text-xl">🎤</span>
          <span className="font-bold text-sm">Açık</span>
        </div>
      )}
    </div>
  );
}