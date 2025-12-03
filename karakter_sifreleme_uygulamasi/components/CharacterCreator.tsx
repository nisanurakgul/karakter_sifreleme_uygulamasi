import React, { useState } from 'react';
import { generateCharacterImage } from '../services/geminiService';
import { Character } from '../types';

interface Props {
  onBack: () => void;
  onSave: (char: Character) => void;
}

const CharacterCreator: React.FC<Props> = ({ onBack, onSave }) => {
  const [description, setDescription] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);

  const handleGenerate = async () => {
    if (!description.trim()) return;
    setIsLoading(true);
    setGeneratedImage(null);
    try {
      const base64 = await generateCharacterImage(description);
      setGeneratedImage(base64);
    } catch (e) {
      alert("Bir hata oluştu. Lütfen tekrar dene.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = () => {
    if (generatedImage) {
      const newChar: Character = {
        id: Date.now().toString(),
        name: description.split(' ').slice(0, 2).join(' '),
        imageUrl: generatedImage
      };
      onSave(newChar);
      onBack();
    }
  };

  return (
    <div className="flex flex-col items-center w-full max-w-2xl mx-auto p-6 bg-white rounded-3xl shadow-xl border-4 border-yellow-400">
      <h2 className="text-3xl font-bold text-purple-600 mb-6">Yeni Karakter Tasarla</h2>
      
      <div className="w-full mb-6">
        <label className="block text-gray-700 text-lg font-semibold mb-2">
          Nasıl bir karakter olsun?
        </label>
        <div className="flex gap-2">
            <input
            type="text"
            className="flex-1 p-4 rounded-2xl border-2 border-purple-200 focus:border-purple-500 outline-none text-lg bg-purple-50"
            placeholder="Örn: Mavi gözlü uçan kedi..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            disabled={isLoading}
            />
            <button
            onClick={handleGenerate}
            disabled={!description || isLoading}
            className={`px-6 py-4 rounded-2xl font-bold text-white transition-all ${
                !description || isLoading 
                ? 'bg-gray-300' 
                : 'bg-green-500 hover:bg-green-600 active:scale-95'
            }`}
            >
            {isLoading ? 'Çiziliyor...' : 'Oluştur!'}
            </button>
        </div>
      </div>

      <div className="w-64 h-64 bg-gray-100 rounded-3xl border-4 border-dashed border-gray-300 flex items-center justify-center mb-6 overflow-hidden relative">
        {isLoading ? (
          <div className="text-purple-500 font-bold animate-pulse text-center">
            Sihirli fırçalar çalışıyor...<br/>🎨 ✨
          </div>
        ) : generatedImage ? (
          <img src={generatedImage} alt="Generated" className="w-full h-full object-cover" />
        ) : (
          <span className="text-gray-400">Görsel burada belirecek</span>
        )}
      </div>

      <div className="flex gap-4 w-full">
        <button 
          onClick={onBack}
          className="flex-1 py-4 rounded-2xl font-bold text-purple-600 bg-purple-100 hover:bg-purple-200 transition-colors"
        >
          Vazgeç
        </button>
        {generatedImage && (
          <button 
            onClick={handleSave}
            className="flex-1 py-4 rounded-2xl font-bold text-white bg-blue-500 hover:bg-blue-600 shadow-lg active:translate-y-1 transition-all"
          >
            Kaydet ve Kullan
          </button>
        )}
      </div>
    </div>
  );
};

export default CharacterCreator;