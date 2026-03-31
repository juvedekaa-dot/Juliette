import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Mic, MicOff, Globe, Briefcase, GraduationCap, Heart, AlertCircle, Key } from 'lucide-react';
import { LiveVoiceService } from './services/liveVoiceService';

declare global {
  interface Window {
    aistudio: {
      hasSelectedApiKey: () => Promise<boolean>;
      openSelectKey: () => Promise<void>;
    };
  }
}

export default function App() {
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasKey, setHasKey] = useState<boolean | null>(null);
  const liveService = useRef<LiveVoiceService | null>(null);

  useEffect(() => {
    const checkKey = async () => {
      if (window.aistudio) {
        const selected = await window.aistudio.hasSelectedApiKey();
        setHasKey(selected);
      } else {
        setHasKey(true); // Fallback for local dev
      }
    };
    checkKey();
  }, []);

  const handleOpenKey = async () => {
    if (window.aistudio) {
      await window.aistudio.openSelectKey();
      setHasKey(true);
    }
  };

  const toggleConnection = async () => {
    setError(null);
    if (isConnected) {
      liveService.current?.disconnect();
      setIsConnected(false);
    } else {
      if (!hasKey && window.aistudio) {
        await handleOpenKey();
      }

      setIsConnecting(true);
      try {
        if (!liveService.current) {
          liveService.current = new LiveVoiceService();
        }
        await liveService.current.connect({
          onOpen: () => {
            setIsConnected(true);
            setIsConnecting(false);
          },
          onClose: () => {
            setIsConnected(false);
            setIsConnecting(false);
          },
          onError: (err) => {
            setIsConnected(false);
            setIsConnecting(false);
            setError(err?.message || "An unexpected error occurred.");
          }
        });
      } catch (err: any) {
        console.error("Connection failed", err);
        setIsConnecting(false);
        setError(err?.message || "Failed to connect to the voice server.");
        
        if (err?.message?.includes("Requested entity was not found")) {
          setHasKey(false);
        }
      }
    }
  };

  useEffect(() => {
    return () => {
      liveService.current?.disconnect();
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#050505] text-white font-sans selection:bg-[#F27D26] selection:text-black overflow-hidden">
      {/* Background Atmosphere */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[60%] h-[60%] rounded-full bg-radial from-[#3a1510] to-transparent blur-[120px] opacity-40" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-radial from-[#F27D26] to-transparent blur-[100px] opacity-20" />
      </div>

      <main className="relative z-10 max-w-7xl mx-auto px-6 pt-24 pb-12 min-h-screen flex flex-col">
        {/* Header Section */}
        <header className="mb-16">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="flex flex-col md:flex-row md:items-end justify-between gap-8"
          >
            <div>
              <span className="text-[10px] uppercase tracking-[0.3em] text-[#F27D26] font-semibold mb-4 block">
                Digital Portfolio Assistant
              </span>
              <h1 className="text-6xl md:text-8xl font-bold tracking-tighter leading-[0.9] uppercase">
                Juliette <br />
                <span className="text-transparent bg-clip-text bg-linear-to-r from-white to-white/30">Vandekerckhove</span>
              </h1>
            </div>
            <div className="flex flex-col items-start md:items-end gap-2">
              <div className="flex items-center gap-4 text-xs font-mono text-white/50">
                <span className="flex items-center gap-1"><Globe size={12} /> EN / FR / NL</span>
                <span className="h-1 w-1 rounded-full bg-white/20" />
                <span>PARIS, FRANCE</span>
              </div>
              <p className="text-sm text-white/60 max-w-xs md:text-right italic font-serif">
                "Passion for discovery, energy for every opportunity."
              </p>
            </div>
          </motion.div>
        </header>

        {/* Main Interaction Area */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left: Info Cards */}
          <div className="lg:col-span-4 space-y-6 order-2 lg:order-1">
            <InfoCard 
              icon={<GraduationCap size={18} />} 
              title="Education" 
              content="ESMOD Paris • Fashion Business"
              delay={0.2}
            />
            <InfoCard 
              icon={<Briefcase size={18} />} 
              title="Experience" 
              content="Smets Store • Shuting Qiu • Ralph Lauren"
              delay={0.3}
            />
            <InfoCard 
              icon={<Heart size={18} />} 
              title="Interests" 
              content="Art • Sustainable Fashion • Sports"
              delay={0.4}
            />
          </div>

          {/* Center: Voice Interface */}
          <div className="lg:col-span-4 flex flex-col items-center justify-center order-1 lg:order-2 py-12">
            <div className="relative">
              {/* Pulsing rings when connected */}
              <AnimatePresence>
                {isConnected && (
                  <>
                    <motion.div 
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1.5, opacity: 0.2 }}
                      exit={{ scale: 0.8, opacity: 0 }}
                      transition={{ repeat: Infinity, duration: 2, ease: "easeOut" }}
                      className="absolute inset-0 rounded-full border border-[#F27D26]"
                    />
                    <motion.div 
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 2, opacity: 0.1 }}
                      exit={{ scale: 0.8, opacity: 0 }}
                      transition={{ repeat: Infinity, duration: 2, delay: 0.5, ease: "easeOut" }}
                      className="absolute inset-0 rounded-full border border-[#F27D26]"
                    />
                  </>
                )}
              </AnimatePresence>

              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={toggleConnection}
                disabled={isConnecting}
                className={`relative z-20 w-48 h-48 rounded-full flex items-center justify-center transition-all duration-500 ${
                  isConnected 
                    ? 'bg-[#F27D26] text-black shadow-[0_0_50px_rgba(242,125,38,0.4)]' 
                    : 'bg-white/5 border border-white/10 hover:bg-white/10'
                }`}
              >
                {isConnecting ? (
                  <div className="w-8 h-8 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : isConnected ? (
                  <Mic size={48} />
                ) : (
                  <MicOff size={48} className="text-white/40" />
                )}
              </motion.button>
            </div>

            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="mt-12 text-center"
            >
              <h2 className="text-xl font-medium mb-2">
                {isConnected ? "Listening..." : isConnecting ? "Connecting..." : "Voice Assistant"}
              </h2>
              <p className="text-sm text-white/40 max-w-[240px]">
                {isConnected 
                  ? "Ask anything about Juliette's career, education, or skills." 
                  : "Click to start a professional conversation with Juliette's agent."}
              </p>
              
              {error && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-center gap-2 max-w-xs mx-auto"
                >
                  <AlertCircle size={14} className="shrink-0" />
                  <span>{error}</span>
                </motion.div>
              )}

              {!hasKey && window.aistudio && (
                <button 
                  onClick={handleOpenKey}
                  className="mt-6 flex items-center gap-2 mx-auto text-[10px] uppercase tracking-widest text-[#F27D26] hover:text-white transition-colors"
                >
                  <Key size={12} />
                  Setup API Key
                </button>
              )}
            </motion.div>
          </div>

          {/* Right: Skills/Languages */}
          <div className="lg:col-span-4 space-y-8 order-3">
            <div className="p-8 rounded-3xl bg-white/5 border border-white/10 backdrop-blur-xl">
              <h3 className="text-[10px] uppercase tracking-[0.2em] text-white/40 mb-6 font-bold">Core Competencies</h3>
              <div className="space-y-4">
                <SkillBar label="Digital Marketing" level={90} />
                <SkillBar label="Brand Storytelling" level={85} />
                <SkillBar label="Fashion Styling" level={80} />
                <SkillBar label="CLO 3D" level={75} />
              </div>
            </div>

            <div className="flex items-center justify-between px-4">
              <div className="text-center">
                <div className="text-2xl font-bold">C1</div>
                <div className="text-[8px] uppercase tracking-widest text-white/40">English</div>
              </div>
              <div className="h-8 w-px bg-white/10" />
              <div className="text-center">
                <div className="text-2xl font-bold">Native</div>
                <div className="text-[8px] uppercase tracking-widest text-white/40">French</div>
              </div>
              <div className="h-8 w-px bg-white/10" />
              <div className="text-center">
                <div className="text-2xl font-bold">Native</div>
                <div className="text-[8px] uppercase tracking-widest text-white/40">Dutch</div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <footer className="mt-auto pt-12 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="text-[10px] uppercase tracking-widest text-white/20">
            © 2026 Juliette Vandekerckhove
          </div>
          <div className="flex gap-8">
            <FooterLink label="LinkedIn" href="https://www.linkedin.com/in/juliette-vandekerckhove" />
            <FooterLink label="Instagram" href="https://instagram.com/juvandekerckhove" />
            <FooterLink label="Email" href="mailto:juvedeka@icloud.com" />
          </div>
        </footer>
      </main>
    </div>
  );
}

function InfoCard({ icon, title, content, delay }: { icon: any, title: string, content: string, delay: number }) {
  return (
    <motion.div 
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.5, delay }}
      className="group p-6 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors cursor-default"
    >
      <div className="flex items-center gap-4">
        <div className="w-10 h-10 rounded-full bg-[#F27D26]/10 flex items-center justify-center text-[#F27D26] group-hover:scale-110 transition-transform">
          {icon}
        </div>
        <div>
          <h4 className="text-[10px] uppercase tracking-widest text-white/40 font-bold">{title}</h4>
          <p className="text-sm font-medium">{content}</p>
        </div>
      </div>
    </motion.div>
  );
}

function SkillBar({ label, level }: { label: string, level: number }) {
  return (
    <div className="space-y-2">
      <div className="flex justify-between text-[10px] uppercase tracking-wider">
        <span className="text-white/60">{label}</span>
        <span className="text-[#F27D26]">{level}%</span>
      </div>
      <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden">
        <motion.div 
          initial={{ width: 0 }}
          animate={{ width: `${level}%` }}
          transition={{ duration: 1, delay: 0.5 }}
          className="h-full bg-[#F27D26]"
        />
      </div>
    </div>
  );
}

function FooterLink({ label, href }: { label: string, href: string }) {
  return (
    <a 
      href={href} 
      target="_blank" 
      rel="noopener noreferrer"
      className="text-[10px] uppercase tracking-widest text-white/40 hover:text-[#F27D26] transition-colors"
    >
      {label}
    </a>
  );
}
