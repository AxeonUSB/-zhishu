import React, { useState, useEffect, useRef } from 'react';
import { fetchAnswers } from './services/geminiService';
import LoadingSpinner from './components/LoadingSpinner';
import { BookIcon } from './components/BookIcon';
import { HistoryIcon } from './components/HistoryIcon';

type Language = 'en' | 'zh' | 'ms' | 'la';

interface HistoryItem {
    id: number;
    question: string;
    answer: string;
    timestamp: Date;
}

const translations = {
  en: {
    title: "The Digital Book of Answers",
    subtitle: "Focus on your question. Clear your mind. The answer awaits within.",
    placeholder: "Type your question here (optional)",
    reveal: "Reveal Answer",
    askAnother: "Ask Another Question",
    yourAnswer: "Your Answer",
    history: "History",
    noHistory: "The pages are yet to be written.",
    unspoken: "Unspoken Question",
    close: "Close"
  },
  zh: {
    title: "电子版答案之书",
    subtitle: "专注于你的问题。清空思绪。答案就在其中。",
    placeholder: "在此输入你的问题（可选）",
    reveal: "揭晓答案",
    askAnother: "再问一个问题",
    yourAnswer: "你的答案",
    history: "历史记录",
    noHistory: "篇章尚未开启。",
    unspoken: "默念的问题",
    close: "关闭"
  },
  ms: {
    title: "Buku Jawapan Digital",
    subtitle: "Fokus pada soalan anda. Kosongkan fikiran anda. Jawapan menanti di dalamnya.",
    placeholder: "Taip soalan anda di sini (pilihan)",
    reveal: "Dedahkan Jawapan",
    askAnother: "Tanya Soalan Lain",
    yourAnswer: "Jawapan Anda",
    history: "Sejarah",
    noHistory: "Halaman belum ditulis.",
    unspoken: "Soalan Tidak Terucap",
    close: "Tutup"
  },
  la: {
    title: "Liber Responsorum Digitalis",
    subtitle: "In quaestionem tuam intende. Mentem tuam serena. Responsum intus manet.",
    placeholder: "Hic quaestionem tuam scribe (optional)",
    reveal: "Responsum Revela",
    askAnother: "Aliam Quaestionem Roga",
    yourAnswer: "Responsum Tuum",
    history: "Historia",
    noHistory: "Paginae nondum scriptae sunt.",
    unspoken: "Quaestio Tacita",
    close: "Claudere"
  }
};

const App: React.FC = () => {
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [isBookOpen, setIsBookOpen] = useState<boolean>(false);
    const [answers, setAnswers] = useState<string[]>([]);
    const [currentAnswer, setCurrentAnswer] = useState<string>('');
    const [question, setQuestion] = useState<string>('');
    const [isFlipping, setIsFlipping] = useState<boolean>(false);
    const [language, setLanguage] = useState<Language>('zh');
    const [history, setHistory] = useState<HistoryItem[]>([]);
    const [isHistoryOpen, setIsHistoryOpen] = useState<boolean>(false);
    
    const audioContextRef = useRef<AudioContext | null>(null);

    const playSound = (type: 'turn' | 'reveal') => {
        if (!audioContextRef.current) return;
        const context = audioContextRef.current;
        
        if (type === 'turn') {
            const oscillator = context.createOscillator();
            const gainNode = context.createGain();
            
            oscillator.type = 'brown'; 
            gainNode.gain.setValueAtTime(0.3, context.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.5);
            
            oscillator.connect(gainNode);
            gainNode.connect(context.destination);
            
            oscillator.start();
            oscillator.stop(context.currentTime + 0.5);
        } else if (type === 'reveal') {
            const oscillator = context.createOscillator();
            const gainNode = context.createGain();

            oscillator.type = 'sine';
            oscillator.frequency.setValueAtTime(880, context.currentTime);
            gainNode.gain.setValueAtTime(0, context.currentTime);
            gainNode.gain.linearRampToValueAtTime(0.2, context.currentTime + 0.05);
            gainNode.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 1);

            oscillator.connect(gainNode);
            gainNode.connect(context.destination);

            oscillator.start();
            oscillator.stop(context.currentTime + 1);
        }
    };

    useEffect(() => {
        const loadAnswers = async () => {
            setIsLoading(true);
            setIsBookOpen(false);
            setCurrentAnswer('');
            setQuestion('');
            const fetchedAnswers = await fetchAnswers(language);
            setAnswers(fetchedAnswers);
            setIsLoading(false);
        };
        loadAnswers();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [language]);

    useEffect(() => {
        if (isBookOpen && currentAnswer) {
            const timer = setTimeout(() => {
                playSound('reveal');
            }, 500); // Delay to sync with book opening
            return () => clearTimeout(timer);
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isBookOpen, currentAnswer]);

    const addToHistory = (q: string, a: string) => {
        const newItem: HistoryItem = {
            id: Date.now(),
            question: q || translations[language].unspoken,
            answer: a,
            timestamp: new Date()
        };
        
        setHistory(prev => {
            const newHistory = [newItem, ...prev];
            return newHistory.slice(0, 10); // Keep last 10
        });
    };

    const handleBookClick = () => {
        if (isFlipping || isLoading || answers.length === 0) return;

        if (!audioContextRef.current) {
            try {
                audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
            } catch (e) {
                console.error("Web Audio API is not supported in this browser");
            }
        }
        
        playSound('turn');
        setIsFlipping(true);

        if (isBookOpen) {
            setIsBookOpen(false);
            setTimeout(() => {
                setQuestion('');
                setCurrentAnswer('');
                setIsFlipping(false);
            }, 1000); 
        } else {
            const randomIndex = Math.floor(Math.random() * answers.length);
            const selectedAnswer = answers[randomIndex];
            setCurrentAnswer(selectedAnswer);
            
            // Add to history
            addToHistory(question, selectedAnswer);

            setIsBookOpen(true);
            setTimeout(() => {
                setIsFlipping(false);
            }, 1000);
        }
    };

    const LanguageSelector = () => (
      <div className="flex justify-center space-x-2 sm:space-x-4 mb-6">
        {(Object.keys(translations) as Language[]).map((lang) => {
           const names: Record<Language, string> = {
                en: 'English',
                zh: '中文',
                ms: 'Bahasa Melayu',
                la: 'Latina'
           }
           return (
            <button
                key={lang}
                onClick={() => setLanguage(lang)}
                className={`px-3 py-1 sm:px-4 sm:py-2 text-sm sm:text-base rounded-full transition-colors duration-300 ${
                language === lang
                    ? 'bg-yellow-400 text-indigo-900 font-bold shadow-lg'
                    : 'bg-slate-800/50 border border-yellow-400/30 text-yellow-100 hover:bg-slate-700/70'
                }`}
            >
                {names[lang]}
            </button>
           )
        })}
      </div>
    );

    const HistoryPanel = () => (
        <div 
            className={`fixed inset-y-0 right-0 w-80 bg-slate-900 border-l border-yellow-400/30 shadow-2xl transform transition-transform duration-300 ease-in-out z-50 flex flex-col ${isHistoryOpen ? 'translate-x-0' : 'translate-x-full'}`}
        >
            <div className="p-6 border-b border-yellow-400/20 flex justify-between items-center bg-indigo-950/50">
                <h2 className="font-cinzel text-xl text-yellow-200 font-bold">{translations[language].history}</h2>
                <button onClick={() => setIsHistoryOpen(false)} className="text-yellow-100/60 hover:text-yellow-200 transition-colors">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {history.length === 0 ? (
                    <div className="text-center text-yellow-100/40 italic font-cinzel mt-10">
                        {translations[language].noHistory}
                    </div>
                ) : (
                    history.map((item) => (
                        <div key={item.id} className="bg-slate-800/50 rounded-lg p-4 border border-yellow-400/10 hover:border-yellow-400/30 transition-colors">
                            <div className="text-xs text-yellow-100/40 mb-1 font-cinzel">
                                {item.timestamp.toLocaleTimeString()}
                            </div>
                            <div className="text-sm font-semibold text-yellow-100/80 mb-2 font-serif italic">
                                "{item.question}"
                            </div>
                            <div className="text-base text-yellow-300 font-cinzel border-l-2 border-yellow-400/50 pl-3">
                                {item.answer}
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );

    const Book = () => (
      <div 
        className="w-[300px] h-[450px] sm:w-[400px] sm:h-[600px] relative cursor-pointer group"
        style={{ perspective: '2000px' }}
        onClick={handleBookClick}
        aria-label={translations[language].title}
        role="button"
        tabIndex={0}
      >
        <div 
            className={`w-full h-full absolute bg-slate-800 rounded-lg shadow-2xl flex items-center justify-center`}
            style={{ 
                transformStyle: 'preserve-3d', 
                transformOrigin: 'left center', 
                transform: isBookOpen ? 'rotateY(-180deg)' : 'rotateY(0deg)',
                transition: 'transform 1s cubic-bezier(0.68, -0.55, 0.27, 1.55)'
            }}
        >
          <div className="absolute w-full h-full bg-indigo-900 backface-hidden rounded-lg border-2 border-yellow-400/50 p-6 flex flex-col items-center justify-center text-center">
             <h2 className="font-cinzel text-3xl sm:text-4xl font-bold text-yellow-200" style={{textShadow: '2px 2px 4px rgba(0,0,0,0.5)'}}>{translations[language].title}</h2>
             <div className="w-24 h-24 my-6 text-yellow-300 animate-wobble">
                <BookIcon className="w-full h-full" />
             </div>
             <p className="text-yellow-100/80">Click to reveal your answer</p>
          </div>
           <div className="absolute w-full h-full bg-stone-200 backface-hidden rounded-lg" style={{transform: 'rotateY(180deg)'}}>
                <div className="w-full h-full bg-gradient-to-r from-stone-300 to-stone-200"></div>
            </div>
        </div>

        <div className="w-full h-full absolute bg-indigo-900 rounded-lg shadow-2xl border-2 border-yellow-400/50 flex items-center justify-center p-8 text-slate-800">
           <div className="absolute top-2 bottom-2 -right-1 w-1 bg-stone-200/80 rounded-r-sm shadow-inner"></div>
           <div className="absolute top-4 bottom-4 -right-2 w-1 bg-stone-200/80 rounded-r-sm shadow-inner"></div>
           <div className="w-full h-full bg-stone-100 rounded-md p-6 sm:p-10 border-l-4 border-stone-300" style={{ boxShadow: 'inset 10px 0px 15px -10px rgba(0,0,0,0.3)' }}>
                <div className={`transition-opacity duration-500 ${isBookOpen ? 'opacity-100 delay-500' : 'opacity-0'}`}>
                    <h3 className="font-cinzel text-lg sm:text-xl font-bold mb-4 text-indigo-900 border-b-2 border-indigo-200 pb-2">{question || translations[language].yourAnswer}</h3>
                    <p 
                      className={`text-base sm:text-lg leading-relaxed opacity-0 ${isBookOpen ? 'animate-fadeInUp' : ''}`}
                      style={{ animationDelay: '0.6s' }}
                    >
                      {currentAnswer}
                    </p>
                </div>
            </div>
        </div>
      </div>
    );

    return (
        <main className="min-h-screen bg-gradient-to-br from-gray-900 via-indigo-950 to-slate-900 text-white flex flex-col items-center justify-center p-4 overflow-hidden relative">
            {/* History Overlay Backdrop */}
            {isHistoryOpen && (
                <div 
                    className="fixed inset-0 bg-black/50 z-40 transition-opacity duration-300"
                    onClick={() => setIsHistoryOpen(false)}
                />
            )}
            
            {/* History Panel */}
            <HistoryPanel />

            {/* Top Bar */}
            <div className="absolute top-4 right-4 z-30">
                <button 
                    onClick={() => setIsHistoryOpen(true)}
                    className="p-3 bg-slate-800/80 border border-yellow-400/30 rounded-full text-yellow-200 hover:bg-slate-700 hover:text-yellow-100 transition-all shadow-lg group"
                    title={translations[language].history}
                >
                    <HistoryIcon className="w-6 h-6 transform group-hover:rotate-12 transition-transform" />
                </button>
            </div>

            {isLoading ? (
                <LoadingSpinner />
            ) : (
                <div className="flex flex-col items-center w-full z-10">
                    <h1 className="font-cinzel text-3xl sm:text-5xl font-bold text-yellow-200 mb-4 sm:mb-2 text-center" style={{textShadow: '2px 2px 8px rgba(253, 224, 71, 0.3)'}}>
                      {translations[language].title}
                    </h1>
                    <p className="text-yellow-100/70 mb-8 max-w-lg text-center">{translations[language].subtitle}</p>
                    
                    <LanguageSelector />

                    <div className="w-full max-w-lg mb-8">
                       <input 
                         type="text"
                         value={question}
                         onChange={(e) => setQuestion(e.target.value)}
                         placeholder={translations[language].placeholder}
                         className="w-full bg-slate-800/50 border border-yellow-400/30 rounded-full px-6 py-3 text-yellow-100 placeholder-yellow-100/40 focus:ring-2 focus:ring-yellow-400 focus:outline-none transition-all duration-300 text-center"
                         disabled={isBookOpen || isFlipping}
                         aria-label="Your question"
                       />
                    </div>
                    
                    <Book />

                    <div className="mt-8">
                      <button 
                         onClick={handleBookClick}
                         disabled={isFlipping || isLoading}
                         className="flex items-center gap-2 bg-yellow-400 text-indigo-900 font-bold font-cinzel py-3 px-8 rounded-full shadow-lg hover:bg-yellow-300 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-105"
                      >
                         <BookIcon className="w-6 h-6" />
                         {isBookOpen ? translations[language].askAnother : translations[language].reveal}
                      </button>
                    </div>
                </div>
            )}
        </main>
    );
};

export default App;