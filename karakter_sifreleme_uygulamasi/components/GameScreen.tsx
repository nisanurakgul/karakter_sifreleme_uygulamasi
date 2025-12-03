import React, { useState, useEffect, useMemo } from 'react';
import { EMOJI_POOL } from '../constants';
import { PuzzleRound, Character } from '../types';
import { speakText } from '../services/geminiService';

interface Props {
  onBack: () => void;
  activeCharacter: Character | null;
}

const GameScreen: React.FC<Props> = ({ onBack, activeCharacter }) => {
  const [score, setScore] = useState(0);
  const [roundData, setRoundData] = useState<PuzzleRound | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error' | null; msg: string }>({ type: null, msg: '' });

  // Initialize Game Round
  const startNewRound = () => {
    // 1. Select 3 random unique emojis
    const shuffledEmojis = [...EMOJI_POOL].sort(() => 0.5 - Math.random());
    const symbols = shuffledEmojis.slice(0, 3);

    // 2. Assign random numbers 1-9
    const shuffledNumbers = [1, 2, 3, 4, 5, 6, 7, 8, 9].sort(() => 0.5 - Math.random());
    const values = shuffledNumbers.slice(0, 3);
    
    // Map for easy lookup
    const map: Record<string, number> = {};
    symbols.forEach((s, i) => map[s] = values[i]);

    // 3. Generate Clues (Static mapping display for this specific game type)
    // The prompt says: "Giraffe Elephant Tiger -> 4 8 5"
    // We will generate 3 permutations as "clues" to define the logic
    const clues = [
      { symbols: [symbols[0], symbols[1], symbols[2]] },
      { symbols: [symbols[1], symbols[2], symbols[0]] },
      { symbols: [symbols[2], symbols[0], symbols[1]] }
    ];

    // 4. Question
    // A random permutation
    const qSymbols = [...symbols].sort(() => 0.5 - Math.random());
    const correctAns = qSymbols.map(s => map[s]).join(' ');

    // 5. Options (1 correct, 2 random wrong)
    const optionsSet = new Set<string>();
    optionsSet.add(correctAns);
    while (optionsSet.size < 3) {
      // Generate plausible wrong answer (same numbers, diff order)
      const wrong = qSymbols.map(s => map[s]).sort(() => 0.5 - Math.random()).join(' ');
      optionsSet.add(wrong);
    }
    const options = Array.from(optionsSet).sort(() => 0.5 - Math.random()); // shuffle options

    setRoundData({
      symbols,
      values,
      clues,
      questionSequence: qSymbols,
      options,
      correctOptionIndex: options.indexOf(correctAns)
    });
    setFeedback({ type: null, msg: '' });
  };

  useEffect(() => {
    startNewRound();
  }, []);

  const handleOptionClick = (index: number) => {
    if (!roundData) return;

    const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();

    if (index === roundData.correctOptionIndex) {
      setScore(s => s + 1);
      setFeedback({ type: 'success', msg: 'Harika! Doğru Cevap!' });
      speakText('Tebrikler, doğru bildin!', audioCtx);
      setTimeout(() => {
        startNewRound();
      }, 2000);
    } else {
      setFeedback({ type: 'error', msg: 'Dikkatli bak, tekrar dene!' });
      speakText('Biraz daha dikkatli bakmalısın.', audioCtx);
    }
  };

  if (!roundData) return <div className="p-10 text-center text-2xl">Yükleniyor...</div>;

  return (
    <div className="flex flex-col h-full max-w-4xl mx-auto p-4">
      {/* Header */}
      <div className="flex justify-between items-center mb-6 bg-white p-4 rounded-3xl shadow-sm border-2 border-blue-100">
        <button onClick={onBack} className="bg-orange-100 text-orange-600 px-4 py-2 rounded-xl font-bold hover:bg-orange-200">
          ⬅ Menü
        </button>
        <div className="flex items-center gap-2">
            {activeCharacter && <img src={activeCharacter.imageUrl} className="w-10 h-10 rounded-full border border-gray-300" />}
            <div className="text-2xl font-black text-blue-600">PUAN: {score}</div>
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-6">
        {/* Left: Clues Board */}
        <div className="flex-1 bg-white p-6 rounded-3xl shadow-lg border-b-8 border-r-8 border-purple-200">
          <h3 className="text-xl font-bold text-purple-800 mb-4 flex items-center gap-2">
            📌 İPUÇLARI
          </h3>
          <div className="space-y-4">
            {roundData.clues.map((clue, idx) => {
               // Calculate values for display based on the symbol map
               // We need to retrieve the value for each symbol in the clue
               const displayVal = clue.symbols.map(s => {
                   const indexInMain = roundData.symbols.indexOf(s);
                   return roundData.values[indexInMain];
               }).join('  ');

               return (
                <div key={idx} className="flex justify-between items-center bg-purple-50 p-4 rounded-2xl">
                    <div className="text-3xl tracking-widest">{clue.symbols.join(' ')}</div>
                    <div className="text-2xl font-bold text-purple-600">➜</div>
                    <div className="text-3xl font-mono font-bold text-gray-700 tracking-widest">{displayVal}</div>
                </div>
               );
            })}
          </div>
        </div>

        {/* Right: Question & Options */}
        <div className="flex-1 flex flex-col gap-6">
          <div className="bg-blue-600 p-8 rounded-3xl shadow-lg text-white text-center relative overflow-hidden">
             <div className="absolute top-0 left-0 w-full h-full opacity-10 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]"></div>
             <h3 className="text-lg font-bold text-blue-200 mb-2 relative z-10">ŞİFREYİ ÇÖZ</h3>
             <div className="text-5xl mb-2 relative z-10 animate-bounce-short">❓</div>
             <div className="text-4xl tracking-[0.5em] font-bold relative z-10">
                {roundData.questionSequence.join('')}
             </div>
          </div>

          <div className="grid grid-cols-1 gap-3">
             {roundData.options.map((opt, idx) => (
               <button
                 key={idx}
                 onClick={() => handleOptionClick(idx)}
                 className="bg-white border-4 border-blue-200 hover:border-blue-400 hover:bg-blue-50 py-4 rounded-2xl text-3xl font-bold text-gray-700 shadow-sm transition-all active:scale-95"
               >
                 {opt}
               </button>
             ))}
          </div>

          {feedback.msg && (
            <div className={`p-4 rounded-2xl text-center font-bold text-lg animate-bounce ${
              feedback.type === 'success' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
            }`}>
              {feedback.msg}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default GameScreen;