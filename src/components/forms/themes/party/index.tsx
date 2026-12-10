import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";
import { ThemeProps } from "../ThemeProps";

// Simple Web Audio API Party Groove Synthesizer
class PartyMusicSystem {
  private ctx: AudioContext | null = null;
  private isPlaying = false;
  private intervalId: ReturnType<typeof setInterval> | null = null;
  private masterGain: GainNode | null = null;
  private step = 0;

  public start() {
    if (this.isPlaying) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume();
      }
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(1.0, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
      this.isPlaying = true;

      // 120 BPM -> 125ms per 16th note, play every 250ms (8th notes)
      const bassNotes = [110, 110, 130.81, 146.83, 110, 110, 164.81, 146.83];
      this.intervalId = setInterval(() => {
        if (!this.ctx || !this.masterGain || !this.isPlaying) return;
        const now = this.ctx.currentTime;

        // Kick on every 2nd step (quarter notes)
        if (this.step % 2 === 0) {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(140, now);
          osc.frequency.exponentialRampToValueAtTime(40, now + 0.12);
          gain.gain.setValueAtTime(0.7, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
          osc.connect(gain);
          gain.connect(this.masterGain);
          osc.start(now);
          osc.stop(now + 0.19);
        }

        // Groovy bassline
        const freq = bassNotes[this.step % bassNotes.length];
        const bassOsc = this.ctx.createOscillator();
        const bassGain = this.ctx.createGain();
        bassOsc.type = "triangle";
        bassOsc.frequency.setValueAtTime(freq, now);
        bassGain.gain.setValueAtTime(0.28, now);
        bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
        bassOsc.connect(bassGain);
        bassGain.connect(this.masterGain);
        bassOsc.start(now);
        bassOsc.stop(now + 0.21);

        // Soft hi-hat on off-beats
        if (this.step % 2 === 1) {
          const hatOsc = this.ctx.createOscillator();
          const hatGain = this.ctx.createGain();
          hatOsc.type = "square";
          hatOsc.frequency.setValueAtTime(6000, now);
          hatGain.gain.setValueAtTime(0.05, now);
          hatGain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
          hatOsc.connect(hatGain);
          hatGain.connect(this.masterGain);
          hatOsc.start(now);
          hatOsc.stop(now + 0.05);
        }

        this.step++;
      }, 250);
    } catch {
      // Ignore audio errors if blocked by browser
    }
  }

  public setMuted(muted: boolean) {
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(muted ? 0 : 1.0, this.ctx.currentTime);
    }
  }

  public stop() {
    this.isPlaying = false;
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

// Pre-computed floating disco bokeh & light glints (kept lightweight for mobile 60fps)
const DISCO_PARTICLES = Array.from({ length: 12 }, (_, i) => {
  const colors = [
    "bg-fuchsia-400",
    "bg-cyan-400",
    "bg-purple-400",
    "bg-amber-300",
    "bg-white",
  ];
  return {
    id: i,
    left: `${(i * 8.2 + ((i * 11) % 13)) % 92}%`,
    top: `${(i * 7.5 + ((i * 13) % 19)) % 88}%`,
    size: 3 + (i % 3) * 1.5,
    color: colors[i % colors.length],
    delay: (i % 6) * 0.4,
    duration: 3 + (i % 4) * 0.7,
    xDrift: (i % 2 === 0 ? 1 : -1) * (10 + (i % 3) * 6),
  };
});

function DiscoBall({ size = 140 }: { size?: number }) {
  const tileSize = Math.max(8, Math.round(size / 11));
  return (
    <div
      className="relative flex flex-col items-center select-none pointer-events-none"
      style={{ width: size }}
    >
      {/* Hanging metallic chain */}
      <div className="w-[2px] h-16 bg-gradient-to-b from-transparent via-gray-300 to-white shadow-[0_0_8px_rgba(255,255,255,0.6)]" />

      {/* Outer Halo Glow */}
      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        <motion.div
          animate={{ scale: [1, 1.12, 1], opacity: [0.45, 0.75, 0.45] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
          className="absolute -inset-4 rounded-full bg-[radial-gradient(circle,_rgba(232,121,249,0.45),_rgba(34,211,238,0.25),_transparent_70%)] blur-xl"
        />

        {/* Mirror Ball Sphere */}
        <div
          style={{ width: size, height: size }}
          className="relative rounded-full overflow-hidden shadow-[0_0_45px_rgba(217,70,239,0.5),0_0_85px_rgba(34,211,238,0.3),inset_-12px_-12px_28px_rgba(0,0,0,0.85)] border border-white/30 bg-[#0f172a]"
        >
          {/* Spherical base shading */}
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_32%_28%,_#ffffff_0%,_#e2e8f0_18%,_#64748b_50%,_#090d16_92%)]" />

          {/* Rotating mirror facet band */}
          <motion.div
            animate={{ x: ["-50%", "0%"] }}
            transition={{ duration: 4.5, repeat: Infinity, ease: "linear" }}
            className="absolute inset-y-0 left-0 w-[200%] opacity-90 mix-blend-overlay"
            style={{
              backgroundImage: `
                linear-gradient(to right, rgba(255,255,255,0.7) 1px, transparent 1px),
                linear-gradient(to bottom, rgba(255,255,255,0.7) 1px, transparent 1px),
                radial-gradient(circle at 25% 35%, rgba(255,255,255,0.9), transparent 18%),
                radial-gradient(circle at 75% 60%, rgba(34,211,238,0.85), transparent 20%)
              `,
              backgroundSize: `${tileSize}px ${tileSize}px, ${tileSize}px ${tileSize}px, 100% 100%, 100% 100%`,
            }}
          />

          {/* Neon club reflections sweeping across the sphere */}
          <motion.div
            animate={{ opacity: [0.4, 0.85, 0.4], x: ["-25%", "25%", "-25%"] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
            className="absolute inset-0 bg-[radial-gradient(circle_at_72%_32%,_rgba(232,121,249,0.75),_transparent_45%),radial-gradient(circle_at_28%_68%,_rgba(34,211,238,0.75),_transparent_45%)] mix-blend-screen"
          />

          {/* Crisp spherical vignette & top-left specular shine */}
          <div className="absolute inset-0 rounded-full shadow-[inset_0_0_22px_rgba(0,0,0,0.75)]" />
          <div className="absolute top-[10%] left-[16%] w-[24%] h-[24%] rounded-full bg-white/80 blur-[3px]" />
        </div>
      </div>
    </div>
  );
}

export default function PartyTheme({
  form,
  responses,
  setResponses,
  isSubmitting,
  paymentConfirmed,
  setPaymentConfirmed,
  isSuccess,
  errorMsg,
  errorField,
  handleSubmit,
  showUndertakingModal,
  setShowUndertakingModal,
  currentUndertakingField,
  setCurrentUndertakingField,
  totalPaymentAmount
}: ThemeProps) {
  const [stage, setStage] = useState<"intro" | "door" | "form">("intro");
  const [isDoorOpening, setIsDoorOpening] = useState(false);
  const [dbLevel, setDbLevel] = useState(0);
  const [micActive, setMicActive] = useState(false);
  const [micDenied, setMicDenied] = useState(false);
  const [isMuted, setIsMuted] = useState(false);

  const musicRef = useRef<PartyMusicSystem | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const stopMic = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setMicActive(false);
  };

  const openDoorAndEnter = () => {
    if (isDoorOpening || stage === "form") return;
    setIsDoorOpening(true);
    stopMic();
    if (!musicRef.current) {
      musicRef.current = new PartyMusicSystem();
    }
    musicRef.current.start();

    // Confetti burst!
    confetti({
      particleCount: 90,
      spread: 80,
      origin: { y: 0.55 },
      colors: ["#e879f9", "#22d3ee", "#a855f7", "#fbbf24", "#ffffff"],
    });

    setStage("form");
  };

  const startMicListener = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: false,
        },
      });
      streamRef.current = stream;
      setMicActive(true);
      setMicDenied(false);

      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);

      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const tick = () => {
        analyser.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
          sum += dataArray[i];
        }
        const avg = sum / dataArray.length;
        // Map roughly 0..120 -> 20..110 dB so quiet room stays ~25-35 dB and only loud shout/clap hits 100 dB
        const approxDb = Math.min(110, Math.max(20, Math.round(20 + avg * 0.9)));
        setDbLevel(approxDb);

        if (approxDb >= 100) {
          openDoorAndEnter();
          return;
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch {
      setMicDenied(true);
      setMicActive(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      setStage("door");
      startMicListener();
    }, 2200);
    return () => {
      clearTimeout(timer);
      stopMic();
      musicRef.current?.stop();
    };
  }, []);

  const toggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    musicRef.current?.setMuted(next);
  };

  return (
    <div className="min-h-screen flex items-start sm:items-center justify-center pt-8 sm:pt-6 pb-6 px-4 bg-[#07070c] relative overflow-hidden font-sans text-gray-200">
      
      {/* Club Lighting / Laser Effects Background (GPU-friendly for mobile) */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
        {/* Deep bass radial glow */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_20%,_rgba(168,85,247,0.22),_rgba(0,0,0,1))]" />

        {/* Sweeping Disco Light Beams (no heavy blur filter) */}
        <motion.div
          animate={{ rotate: [-15, 15, -15] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
          style={{ transformOrigin: "50% 0%", willChange: "transform" }}
          className="absolute -top-20 left-1/2 -translate-x-1/2 w-[140vw] h-[120vh] bg-[conic-gradient(from_180deg_at_50%_0%,transparent_0deg,rgba(232,121,249,0.09)_18deg,transparent_36deg,rgba(34,211,238,0.09)_54deg,transparent_72deg)]"
        />
        
        {/* Lightweight Static Neon Ambient Glows (zero per-frame blur cost) */}
        <div className="absolute top-0 left-0 w-[60vw] h-[60vw] bg-[radial-gradient(circle,_rgba(217,70,239,0.16),_transparent_70%)]" />
        <div className="absolute bottom-0 right-0 w-[65vw] h-[65vw] bg-[radial-gradient(circle,_rgba(34,211,238,0.14),_transparent_70%)]" />
        
        {/* Subtle Grid overlay for texture */}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:32px_32px] opacity-20"></div>

        {/* Floating Disco Bokeh & Sparkle Particles (transform + opacity only) */}
        {DISCO_PARTICLES.map((p) => (
          <motion.div
            key={p.id}
            style={{ left: p.left, top: p.top, width: p.size, height: p.size, willChange: "transform, opacity" }}
            animate={{
              opacity: [0.2, 0.85, 0.2],
              x: [0, p.xDrift, 0],
              y: [0, -14, 0],
            }}
            transition={{
              duration: p.duration,
              delay: p.delay,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            className={`absolute rounded-full ${p.color}`}
          />
        ))}
      </div>


      {/* Stage 1: Disco Ball Intro Overlay | Stage 2: VIP Door | Stage 3: Form */}
      <AnimatePresence mode="wait">
        {stage === "intro" ? (
          <motion.div
            key="disco-intro"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.08, filter: "blur(10px)" }}
            transition={{ duration: 0.5 }}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#07070c]/95 backdrop-blur-md"
          >
            <motion.div
              initial={{ y: -260, scale: 0.7 }}
              animate={{ y: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 120, damping: 14 }}
              className="flex flex-col items-center"
            >
              <DiscoBall size={160} />
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.45, duration: 0.5 }}
                className="mt-8 text-center px-4"
              >
                <p className="text-xs font-bold tracking-[0.35em] uppercase text-fuchsia-400 mb-2">
                  VIP Guestlist
                </p>
                <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-white to-fuchsia-400">
                  {form.name}
                </h2>
              </motion.div>
            </motion.div>
          </motion.div>
        ) : stage === "door" ? (
          <motion.div
            key="shormeter-gate"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.05, filter: "blur(6px)" }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-20 flex flex-col items-center justify-center w-full max-w-md px-4 text-center"
          >
            {/* Shormeter Card (Noise-First) */}
            <div className="w-full bg-[#12121a]/90 backdrop-blur-2xl border border-white/10 rounded-3xl p-6 sm:p-8 shadow-[0_0_60px_rgba(217,70,239,0.2)]">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gradient-to-br from-fuchsia-500/20 to-cyan-500/20 border border-fuchsia-400/40 flex items-center justify-center shadow-[0_0_30px_rgba(217,70,239,0.35)]">
                <span className="text-3xl">🔊</span>
              </div>

              <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-wide text-white mb-2">
                Shout &ldquo;WOOAAHHH!&rdquo;
              </h2>
              <p className="text-xs sm:text-sm text-gray-400 mb-6">
                Hit <span className="text-fuchsia-400 font-bold">100 dB</span> on the Shormeter to unlock the party
              </p>

              {/* Live Shormeter */}
              {micActive ? (
                <div className="space-y-3 mb-6">
                  <div className="flex justify-between items-end">
                    <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                      🎤 Shormeter Live
                    </span>
                    <span className={`text-2xl font-black tabular-nums ${dbLevel >= 100 ? "text-green-400" : "text-white"}`}>
                      {dbLevel} <span className="text-xs font-semibold text-gray-400">/ 100 dB</span>
                    </span>
                  </div>

                  {/* Segmented Equalizer / Shormeter Bar */}
                  <div className="w-full h-5 bg-black/60 rounded-full overflow-hidden border border-white/10 p-0.5">
                    <div
                      style={{ width: `${Math.min(100, (dbLevel / 100) * 100)}%` }}
                      className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-fuchsia-500 to-rose-500 shadow-[0_0_15px_rgba(232,121,249,0.7)] transition-all duration-75"
                    />
                  </div>
                </div>
              ) : (
                <div className="mb-6">
                  <button
                    type="button"
                    onClick={startMicListener}
                    className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-fuchsia-600 to-purple-600 hover:from-fuchsia-500 hover:to-purple-500 text-white text-sm font-bold uppercase tracking-wider transition-all shadow-[0_0_25px_rgba(217,70,239,0.4)]"
                  >
                    {micDenied ? "🎤 Mic Blocked — Allow Mic to Shout" : "🎤 Enable Mic & Shout"}
                  </button>
                </div>
              )}

              {/* Minimal CTA to enter without noise */}
              <button
                type="button"
                onClick={openDoorAndEnter}
                className="text-xs font-medium text-gray-400 hover:text-cyan-400 transition-colors underline underline-offset-4"
              >
                Enter quietly without noise →
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.main 
            key="party-form"
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-xl bg-[#12121a]/95 sm:bg-[#12121a]/80 sm:backdrop-blur-xl border border-white/10 shadow-[0_0_40px_rgba(168,85,247,0.2)] rounded-3xl p-6 sm:p-10 relative z-10 my-3"
          >
            {/* Mini hanging disco ball accent with interactive party controls */}
            <div className="relative flex flex-col items-center -mt-14 mb-4">
              <div className="w-full flex items-center justify-between px-1 sm:px-4 absolute top-14">
                <button
                  type="button"
                  onClick={() =>
                    confetti({
                      particleCount: 45,
                      spread: 60,
                      origin: { y: 0.35 },
                      colors: ["#e879f9", "#22d3ee", "#a855f7", "#fbbf24"],
                    })
                  }
                  className="px-2.5 py-1 rounded-full bg-white/5 hover:bg-fuchsia-500/20 border border-white/10 hover:border-fuchsia-400/50 text-[10px] font-bold tracking-wider uppercase text-fuchsia-300 transition-all active:scale-95"
                >
                  🎉 Confetti
                </button>
                <button
                  type="button"
                  onClick={toggleMute}
                  className="px-2.5 py-1 rounded-full bg-white/5 hover:bg-cyan-500/20 border border-white/10 hover:border-cyan-400/50 text-[10px] font-bold tracking-wider uppercase text-cyan-300 transition-all active:scale-95"
                >
                  {isMuted ? "🔇 Muted" : "🎵 Beat On"}
                </button>
              </div>
              <DiscoBall size={56} />
            </div>

        {isSuccess ? (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-16"
          >
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-gradient-to-br from-cyan-500 to-purple-600 mb-8 shadow-[0_0_30px_rgba(168,85,247,0.4)]">
              <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h2 className="text-4xl font-black text-white mb-4 tracking-tight uppercase">You&apos;re On The List</h2>
            <p className="text-gray-400 text-lg">
              Tickets will be sent on mail.
            </p>
          </motion.div>
        ) : (
          <>
            <div className="mb-12 text-center">
              <h1 className="text-3xl sm:text-4xl font-black mb-4 text-transparent bg-clip-text bg-gradient-to-r from-white to-gray-400 tracking-tight uppercase break-words">
                {form.name}
              </h1>
              {form.description ? (
                <p className="text-gray-400 whitespace-pre-wrap text-sm leading-relaxed">{form.description}</p>
              ) : (
                <p className="text-purple-400 font-semibold tracking-widest text-sm uppercase">Guestlist Registration</p>
              )}
            </div>

            <form onSubmit={handleSubmit} className="space-y-6" noValidate>
              
              <AnimatePresence>
                {errorMsg && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0 }} 
                    animate={{ opacity: 1, height: 'auto' }} 
                    exit={{ opacity: 0, height: 0 }}
                    className="bg-red-500/10 text-red-400 px-4 py-3 rounded-xl border border-red-500/20 text-sm font-medium flex items-center gap-3 overflow-hidden"
                  >
                    <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                    <span>{errorMsg}</span>
                  </motion.div>
                )}
              </AnimatePresence>

              {form.fields.map((field: any, idx: number) => (
                <div 
                  key={idx} 
                  id={`field-${field.label.replace(/\s+/g, '-')}`}
                  className={`space-y-2 transition-all ${errorField === field.label ? 'ring-1 ring-red-500/50 bg-red-500/5 p-4 rounded-2xl -mx-4' : ''}`}
                >
                  <label className="block text-sm font-semibold text-gray-300 tracking-wide">
                    {field.label} {field.required && <span className="text-cyan-500 ml-1">*</span>}
                  </label>
                  {field.type === 'dropdown' ? (
                    <div className="relative">
                      <select
                        required={field.required}
                        value={responses[field.label] || ""}
                        onChange={(e) => setResponses({ ...responses, [field.label]: e.target.value })}
                        disabled={isSubmitting}
                        className="w-full bg-[#1a1a24] border border-white/10 rounded-xl px-4 py-3.5 text-white appearance-none focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-all cursor-pointer disabled:opacity-50 text-base"
                      >
                        <option value="" disabled>Select an option</option>
                        {(field.type === 'dynamic_pricing' ? (field.dynamicPricingOptions || []).map((o: any) => o.label) : field.options)?.map((opt: string, i: number) => (
                          <option key={i} value={opt}>{opt}</option>
                        ))}
                      </select>
                      <div className="absolute inset-y-0 right-0 flex items-center px-4 pointer-events-none text-gray-400">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                      </div>
                    </div>
                  ) : field.type === 'radio' || field.type === 'dynamic_pricing' ? (
                    <div className="space-y-3 pt-2">
                      {(field.type === 'dynamic_pricing' ? (field.dynamicPricingOptions || []).map((o: any) => o.label) : field.options)?.map((opt: string, i: number) => (
                        <label key={i} className="flex items-center gap-4 cursor-pointer group bg-[#1a1a24] border border-white/5 p-3.5 rounded-xl hover:border-purple-500/50 transition-colors">
                          <input
                            type="radio"
                            name={field.label}
                            value={opt}
                            required={field.required}
                            checked={responses[field.label] === opt}
                            onChange={(e) => setResponses({ ...responses, [field.label]: e.target.value })}
                            disabled={isSubmitting}
                            className="w-5 h-5 text-purple-600 bg-black/50 border-white/20 focus:ring-purple-600 focus:ring-offset-[#12121a] cursor-pointer"
                          />
                          <span className="text-gray-300 group-hover:text-white font-medium transition-colors">{opt}</span>
                        </label>
                      ))}
                    </div>
                  ) : field.type === 'checkbox' ? (
                    <div className="space-y-3 pt-2">
                      {field.options?.map((opt: string, i: number) => {
                        const currentVal = responses[field.label] || "";
                        const selectedArr = (field.options || []).filter((o: string) => currentVal.includes(o));
                        const isChecked = selectedArr.includes(opt);
                        return (
                          <label key={i} className="flex items-center gap-4 cursor-pointer group bg-[#1a1a24] border border-white/5 p-3.5 rounded-xl hover:border-cyan-500/50 transition-colors">
                            <input
                              type="checkbox"
                              name={field.label}
                              value={opt}
                              checked={isChecked}
                              onChange={(e) => {
                                const arr = [...selectedArr];
                                if (e.target.checked) {
                                  if (!arr.includes(opt)) arr.push(opt);
                                } else {
                                  const idx = arr.indexOf(opt);
                                  if (idx > -1) arr.splice(idx, 1);
                                }
                                setResponses({ ...responses, [field.label]: arr.join(", ") });
                              }}
                              disabled={isSubmitting}
                              className="w-5 h-5 text-cyan-500 bg-black/50 border-white/20 rounded focus:ring-cyan-500 focus:ring-offset-[#12121a] cursor-pointer"
                            />
                            <span className="text-gray-300 group-hover:text-white font-medium transition-colors">{opt}</span>
                          </label>
                        );
                      })}
                    </div>
                  ) : field.type === 'undertaking' ? (
                    <div className="pt-2">
                      {responses[field.label] === "Accepted" ? (
                        <div className="flex items-center gap-3 bg-green-500/10 border border-green-500/20 text-green-400 p-4 rounded-xl">
                          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                          <span className="font-semibold tracking-wide">Terms Accepted</span>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setCurrentUndertakingField(field.label);
                            setShowUndertakingModal(true);
                          }}
                          disabled={isSubmitting}
                          className="w-full bg-[#1a1a24] hover:bg-[#232333] border border-white/10 text-white p-4 rounded-xl font-semibold tracking-wide transition-colors flex items-center justify-between group"
                        >
                          <span>Review Terms & Conditions</span>
                          <svg className="w-5 h-5 text-gray-500 group-hover:text-white transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                        </button>
                      )}
                    </div>
                  ) : field.type === 'file' ? (
                    <div className="pt-2">
                      <input
                        type="file"
                        accept="image/*"
                        required={field.required}
                        disabled={isSubmitting}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onloadend = () => {
                              setResponses({ ...responses, [field.label]: reader.result as string });
                            };
                            reader.readAsDataURL(file);
                          } else {
                            const newResponses = { ...responses };
                            delete newResponses[field.label];
                            setResponses(newResponses);
                          }
                        }}
                        className="w-full text-sm text-gray-400 file:mr-4 file:py-2.5 file:px-5 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-white/10 file:text-white hover:file:bg-white/20 transition-all cursor-pointer"
                      />
                      {responses[field.label] && responses[field.label].startsWith('data:image') && (
                        <div className="mt-4 rounded-xl overflow-hidden w-32 h-32 border border-white/10 shadow-lg relative group">
                          <img src={responses[field.label]} alt="Preview" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                        </div>
                      )}
                    </div>
                  ) : (
                    <div>
                      <input
                        type={field.type === 'number' ? 'number' : field.type === 'email' ? 'email' : 'text'}
                        min={field.type === 'number' ? field.min : undefined}
                        max={field.type === 'number' ? field.max : undefined}
                        required={field.required}
                        value={responses[field.label] || ""}
                        onChange={(e) => setResponses({ ...responses, [field.label]: e.target.value })}
                        disabled={isSubmitting}
                        className="w-full bg-[#1a1a24] border border-white/10 rounded-xl px-4 py-3.5 text-white focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-all placeholder-gray-600 font-medium"
                        placeholder={field.type === 'email' ? 'email@example.com' : field.type === 'number' ? '0' : 'Enter details...'}
                      />
                      {field.type === 'number' && responses[field.label] !== undefined && responses[field.label] !== '' && (
                        <>
                          {field.min !== undefined && field.min !== null && Number(responses[field.label]) < field.min && (
                            <p className="text-red-400 text-xs font-medium mt-1.5 px-1">Please enter {field.label} above {field.min}</p>
                          )}
                          {field.max !== undefined && field.max !== null && Number(responses[field.label]) > field.max && (
                            <p className="text-red-400 text-xs font-medium mt-1.5 px-1">Please enter {field.label} below {field.max}</p>
                          )}
                        </>
                      )}
                    </div>
                  )}
                </div>
              ))}

              {form.isPaymentEnabled && totalPaymentAmount > 0 && (
                <div className="bg-[#1a1a24] p-6 rounded-2xl border border-white/5 space-y-5 mt-8 shadow-inner relative overflow-hidden">
                  <div className="absolute -right-10 -top-10 w-32 h-32 bg-purple-500/10 blur-[30px] rounded-full"></div>
                  
                  <div className="relative z-10">
                    <h3 className="text-xl font-bold text-white tracking-wide">Cover Charge</h3>
                    <p className="text-gray-400 text-sm mt-1">Amount required for entry: <span className="text-white font-mono bg-white/10 px-2 py-0.5 rounded">₹{totalPaymentAmount}</span></p>
                  </div>
                  
                  <div className="w-48 h-48 bg-white rounded-xl p-2 mx-auto shadow-lg relative z-10">
                    <img src="/payment QR.jpeg" alt="Payment QR Code" className="w-full h-full object-cover rounded-lg" />
                  </div>
                  
                  <div className="pt-2 text-center relative z-10">
                    <a 
                      href={`upi://pay?pa=musabansariofficial212005@oksbi&pn=Rtr.%20Musab%20Ansari&aid=uGICAgKDGwvbnHg&am=${totalPaymentAmount}&cu=INR`}
                      className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white px-6 py-3 rounded-xl font-semibold transition-colors border border-white/10"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>
                      Pay via UPI App
                    </a>
                  </div>

                  <div className="pt-5 border-t border-white/5 relative z-10">
                    <label className="flex items-center justify-center gap-3 cursor-pointer group">
                      <input 
                        type="checkbox" 
                        checked={paymentConfirmed} 
                        onChange={(e) => setPaymentConfirmed(e.target.checked)} 
                        className="w-5 h-5 bg-black/50 border-white/20 text-purple-500 focus:ring-purple-500 rounded cursor-pointer"
                      />
                      <span className="text-sm font-medium text-gray-300 group-hover:text-white transition-colors">I have completed the payment of ₹{totalPaymentAmount}</span>
                    </label>
                  </div>
                </div>
              )}

              <div className="pt-4 mt-8">
                <button
                  type="submit"
                  disabled={isSubmitting || (form.isPaymentEnabled && totalPaymentAmount > 0 && !paymentConfirmed)}
                  className="w-full bg-gradient-to-r from-cyan-600 to-purple-600 hover:from-cyan-500 hover:to-purple-500 text-white font-bold py-4 px-8 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_0_20px_rgba(147,51,234,0.3)] hover:shadow-[0_0_30px_rgba(147,51,234,0.5)] tracking-wide"
                >
                  {isSubmitting ? "Processing..." : form.isPaymentEnabled && totalPaymentAmount > 0 ? "Pay & RSVP" : "Confirm RSVP"}
                </button>
              </div>

            </form>
          </>
        )}
          </motion.main>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showUndertakingModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="bg-[#12121a] rounded-2xl border border-white/10 p-6 sm:p-8 max-w-lg w-full shadow-2xl relative"
            >
              <h3 className="text-2xl font-bold text-white mb-6">Terms & Conditions</h3>
              
              <div className="bg-[#0a0a0f] border border-white/5 rounded-xl p-5 mb-8 h-[300px] overflow-y-auto text-sm text-gray-400 space-y-4 font-medium scrollbar-thin scrollbar-thumb-white/10">
                <ol className="list-decimal pl-4 space-y-4 marker:text-purple-500">
                  <li><strong className="text-gray-200">Accurate Info &amp; ID:</strong> All details provided are true and accurate. I understand a valid government-issued ID may be required at the venue gate.</li>
                  <li><strong className="text-gray-200">Dress Code &amp; Security:</strong> I agree to abide by the event&apos;s dress code, venue rules, and mandatory security/bag checks at entry.</li>
                  <li><strong className="text-gray-200">Code of Conduct:</strong> I will maintain respectful behavior. Harassment, violence, or prohibited substances will result in immediate removal without refund.</li>
                  <li><strong className="text-gray-200">Media &amp; Photo Consent:</strong> I grant the organizers full consent to capture and use photos/videos of me from the event for social media, promotional, and recap purposes.</li>
                  <li><strong className="text-gray-200">Data &amp; Ticketing:</strong> I consent to my registration data being used for guestlist management, ticket delivery, and event communications.</li>
                  <li><strong className="text-gray-200">Personal Belongings &amp; Liability:</strong> I attend at my own risk and release the organizers, artists, and venue from any liability for personal injury, loss, or stolen/damaged belongings.</li>
                  <li><strong className="text-gray-200">Right of Admission:</strong> The organizers reserve the right of admission. Entry is subject to venue capacity, safety, and compliance with all event terms.</li>
                </ol>
              </div>
              
              <div className="flex flex-col sm:flex-row gap-3 justify-end">
                <button
                  type="button"
                  onClick={() => setShowUndertakingModal(false)}
                  className="py-3 px-6 text-gray-400 font-medium hover:text-white bg-white/5 hover:bg-white/10 rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (currentUndertakingField) {
                      setResponses({ ...responses, [currentUndertakingField]: "Accepted" });
                    }
                    setShowUndertakingModal(false);
                  }}
                  className="py-3 px-6 bg-white text-black font-bold rounded-xl hover:bg-gray-200 transition-colors"
                >
                  I Accept
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
