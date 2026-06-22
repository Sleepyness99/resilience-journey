import React, { useState, useEffect, useRef } from "react";
import {
  Shield,
  BookOpen,
  Compass,
  Sparkles,
  Wind,
  Heart,
  Smile,
  Volume2,
  VolumeX,
  ArrowRight,
  RotateCcw,
  MessageSquare,
  Leaf,
  Eye,
  Info,
  ChevronRight,
  Send,
  HelpCircle,
} from "lucide-react";

// --- Web Audio Synthesizer Class for Immersive Ambient Audio ---
class AmbientSynth {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.oscillators = [];
    this.isPlaying = false;
  }

  init() {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioContext();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.15, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
    } catch (e) {
      console.warn("Web Audio API not supported in this browser.");
    }
  }

  start() {
    if (!this.ctx) this.init();
    if (!this.ctx || this.isPlaying) return;

    this.isPlaying = true;

    // Low ambient drone
    this.drone1 = this.ctx.createOscillator();
    this.drone1.type = "sine";
    this.drone1.frequency.setValueAtTime(110, this.ctx.currentTime); // A2
    this.droneGain1 = this.ctx.createGain();
    this.droneGain1.gain.setValueAtTime(0.08, this.ctx.currentTime);
    this.drone1.connect(this.droneGain1);
    this.droneGain1.connect(this.masterGain);
    this.drone1.start();

    // Secondary warm fifth drone
    this.drone2 = this.ctx.createOscillator();
    this.drone2.type = "sine";
    this.drone2.frequency.setValueAtTime(165, this.ctx.currentTime); // E3
    this.droneGain2 = this.ctx.createGain();
    this.droneGain2.gain.setValueAtTime(0.04, this.ctx.currentTime);
    this.drone2.connect(this.droneGain2);
    this.droneGain2.connect(this.masterGain);
    this.drone2.start();

    // Slow LFO to swell the drones gently
    this.lfo = this.ctx.createOscillator();
    this.lfo.frequency.setValueAtTime(0.08, this.ctx.currentTime); // Very slow swell
    this.lfoGain = this.ctx.createGain();
    this.lfoGain.gain.setValueAtTime(0.02, this.ctx.currentTime);
    this.lfo.connect(this.lfoGain);
    this.lfoGain.connect(this.droneGain1.gain);
    this.lfo.start();
  }

  stop() {
    if (!this.isPlaying) return;
    try {
      this.drone1?.stop();
      this.drone2?.stop();
      this.lfo?.stop();
    } catch (e) {}
    this.isPlaying = false;
  }

  triggerChime(freq = 440) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, now);

    // Sweet overtone
    const overtone = this.ctx.createOscillator();
    const overtoneGain = this.ctx.createGain();
    overtone.type = "sine";
    overtone.frequency.setValueAtTime(freq * 2, now);
    overtoneGain.gain.setValueAtTime(0.02, now);

    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 2.5);

    overtoneGain.gain.exponentialRampToValueAtTime(0.001, now + 1.5);

    osc.connect(gain);
    overtone.connect(overtoneGain);

    gain.connect(this.masterGain);
    overtoneGain.connect(this.masterGain);

    osc.start(now);
    overtone.start(now);

    osc.stop(now + 3);
    overtone.stop(now + 3);
  }

  triggerBreathIn() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.breathFilter = this.ctx.createBiquadFilter();
    this.breathFilter.type = "lowpass";
    this.breathFilter.frequency.setValueAtTime(200, now);
    this.breathFilter.frequency.exponentialRampToValueAtTime(800, now + 4);

    this.breathNoise = this.ctx.createOscillator();
    this.breathNoise.type = "sawtooth";
    this.breathNoise.frequency.setValueAtTime(60, now);

    this.breathGain = this.ctx.createGain();
    this.breathGain.gain.setValueAtTime(0.01, now);
    this.breathGain.gain.exponentialRampToValueAtTime(0.04, now + 4);

    this.breathNoise.connect(this.breathFilter);
    this.breathFilter.connect(this.breathGain);
    this.breathGain.connect(this.masterGain);

    this.breathNoise.start(now);
    this.breathNoise.stop(now + 4);
  }

  triggerBreathOut() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.breathFilter = this.ctx.createBiquadFilter();
    this.breathFilter.type = "lowpass";
    this.breathFilter.frequency.setValueAtTime(800, now);
    this.breathFilter.frequency.exponentialRampToValueAtTime(200, now + 4);

    this.breathNoise = this.ctx.createOscillator();
    this.breathNoise.type = "sawtooth";
    this.breathNoise.frequency.setValueAtTime(50, now);

    this.breathGain = this.ctx.createGain();
    this.breathGain.gain.setValueAtTime(0.04, now);
    this.breathGain.gain.exponentialRampToValueAtTime(0.001, now + 4.5);

    this.breathNoise.connect(this.breathFilter);
    this.breathFilter.connect(this.breathGain);
    this.breathGain.connect(this.masterGain);

    this.breathNoise.start(now);
    this.breathNoise.stop(now + 4.5);
  }
}

const synth = new AmbientSynth();

export default function App() {
  const appId =
    typeof __app_id !== "undefined" ? __app_id : "resilience-journey";

  // Game States:
  // 'intro' -> 's1_intro' -> 's1_grounding' -> 's1_breath' ->
  // 's2_intro' -> 's2_sorting' -> 's2_journal' ->
  // 's3_intro' -> 's3_reconnect' -> 's3_garden' -> 'summary'
  const [gameState, setGameState] = useState("intro");
  const [playerName, setPlayerName] = useState("Kai");
  const [muted, setMuted] = useState(true);
  const [showInfo, setShowInfo] = useState(false);

  // Growth metrics representing Post-Traumatic Growth (PTG) Domains
  const [ptgPoints, setPtgPoints] = useState({
    personalStrength: 0,
    newPossibilities: 0,
    relationships: 0,
    appreciationOfLife: 0,
    existentialChange: 0,
  });

  // Level & Stage tracker
  const [currentHermanStage, setCurrentHermanStage] = useState(1);

  // --- Dynamic Audio Controls ---
  const toggleMute = () => {
    if (muted) {
      synth.start();
      synth.triggerChime(523.25); // high C
      setMuted(false);
    } else {
      synth.stop();
      setMuted(true);
    }
  };

  const handleNextStage = (nextState, stageNumber) => {
    if (!muted) {
      synth.triggerChime(
        stageNumber === 1 ? 329.63 : stageNumber === 2 ? 392.0 : 440.0
      );
    }
    setGameState(nextState);
    if (stageNumber) setCurrentHermanStage(stageNumber);
  };

  const addPtg = (domain, amount = 1) => {
    setPtgPoints((prev) => ({
      ...prev,
      [domain]: prev[domain] + amount,
    }));
  };

  // --- STATE 1: Grounding Mechanics (5-4-3-2-1 Grounding) ---
  const groundingItems = [
    {
      id: "plant",
      name: "Emerald Houseplant",
      type: "see",
      desc: "A lively snake plant gathering warm, natural light.",
      icon: "🌿",
    },
    {
      id: "mug",
      name: "Warm Mug of Cocoa",
      type: "touch",
      desc: "Feeling the radiating warmth through the ceramic ceramic surface.",
      icon: "☕",
    },
    {
      id: "chime",
      name: "Wind Chimes",
      type: "hear",
      desc: "Soft metallic tones dancing through the open window.",
      icon: "🎐",
    },
    {
      id: "candle",
      name: "Lavender Candle",
      type: "smell",
      desc: "A rich scent of dry lavender fields soothing your mind.",
      icon: "🕯️",
    },
    {
      id: "mint",
      name: "Fresh Mint Leaves",
      type: "taste",
      desc: "A cold, refreshing burst of crisp herbal freshness.",
      icon: "🍃",
    },
  ];
  const [groundedItems, setGroundedItems] = useState([]);
  const [groundingHover, setGroundingHover] = useState(null);

  const selectGroundingItem = (item) => {
    if (!groundedItems.includes(item.id)) {
      setGroundedItems([...groundedItems, item.id]);
      if (!muted) {
        // Different pitches per item
        const scale = [261.63, 293.66, 329.63, 349.23, 392.0];
        synth.triggerChime(scale[groundedItems.length] || 440);
      }
      addPtg("appreciationOfLife", 1);
    }
  };

  // --- STATE 1: Breathing Mechanics ---
  const [breathPhase, setBreathPhase] = useState("idle"); // 'inhale', 'hold', 'exhale', 'idle'
  const [breathCycles, setBreathCycles] = useState(0);
  const [breathProgress, setBreathProgress] = useState(0);
  const breathTimer = useRef(null);

  const startBreathingActivity = () => {
    setBreathPhase("inhale");
    setBreathProgress(0);
  };

  useEffect(() => {
    if (gameState !== "s1_breath" || breathPhase === "idle") return;

    let duration = breathPhase === "hold" ? 3000 : 4000;
    let step = 100;
    let current = 0;

    if (breathPhase === "inhale" && !muted) synth.triggerBreathIn();
    if (breathPhase === "exhale" && !muted) synth.triggerBreathOut();

    breathTimer.current = setInterval(() => {
      current += step;
      setBreathProgress((current / duration) * 100);

      if (current >= duration) {
        clearInterval(breathTimer.current);
        if (breathPhase === "inhale") {
          setBreathPhase("hold");
          setBreathProgress(0);
        } else if (breathPhase === "hold") {
          setBreathPhase("exhale");
          setBreathProgress(0);
        } else if (breathPhase === "exhale") {
          setBreathCycles((prev) => {
            const next = prev + 1;
            if (next >= 3) {
              addPtg("personalStrength", 2);
            }
            return next;
          });
          setBreathPhase("inhale");
          setBreathProgress(0);
        }
      }
    }, step);

    return () => clearInterval(breathTimer.current);
  }, [breathPhase, gameState, muted]);

  // --- STATE 2: Memory Sorting & Processing (Remembrance & Mourning) ---
  const memoryPool = [
    {
      id: "mem1",
      text: "The overwhelming day everything felt out of my control.",
      type: "pain",
      processState: "raw",
      processedText:
        "That day was deeply overwhelming, but I was doing the best I could with what I had.",
      ptg: "personalStrength",
    },
    {
      id: "mem2",
      text: "Feeling totally isolated and disconnected from friends.",
      type: "pain",
      processState: "raw",
      processedText:
        "It felt lonely, but it taught me the precious value of meaningful connections.",
      ptg: "relationships",
    },
    {
      id: "mem3",
      text: "The belief that I should have been stronger or avoided this entirely.",
      type: "pain",
      processState: "raw",
      processedText:
        "I release the pressure of self-blame. Healing is not a straight line.",
      ptg: "existentialChange",
    },
    {
      id: "mem4",
      text: "Losing a clear sense of what my future would look like.",
      type: "pain",
      processState: "raw",
      processedText:
        "Old plans changed, opening space for me to discover new paths forward.",
      ptg: "newPossibilities",
    },
  ];
  const [memories, setMemories] = useState(memoryPool);
  const [selectedMemoryId, setSelectedMemoryId] = useState(null);
  const [processedMemoriesCount, setProcessedMemoriesCount] = useState(0);

  const selectMemoryToProcess = (id) => {
    setSelectedMemoryId(id);
    if (!muted) synth.triggerChime(220);
  };

  const processSelectedMemory = () => {
    setMemories((prev) =>
      prev.map((m) => {
        if (m.id === selectedMemoryId) {
          addPtg(m.ptg, 2);
          return { ...m, processState: "processed" };
        }
        return m;
      })
    );
    setProcessedMemoriesCount((prev) => prev + 1);
    setSelectedMemoryId(null);
    if (!muted) synth.triggerChime(392);
  };

  // --- STATE 2: Interactive Letter to Self (Integration & Mourning) ---
  const [journalText, setJournalText] = useState("");
  const [journalSuccess, setJournalSuccess] = useState(false);
  const [prewrittenPrompts, setPrewrittenPrompts] = useState([
    "I survived a difficult path, and I am still here.",
    "My grief is valid, and I deserve gentle self-kindness.",
    "The pieces of my story are shaping who I am, not limiting who I can be.",
  ]);

  const addPromptToJournal = (prompt) => {
    setJournalText((prev) => prev + (prev ? " " : "") + prompt);
    if (!muted) synth.triggerChime(329.63);
  };

  // --- STATE 3: Reconnection Chat Simulator (Interactive Trust Steps) ---
  const [chatMessages, setChatMessages] = useState([
    {
      sender: "friend",
      text: "Hey! Just wanted to check in. I've missed hanging out with you lately. How are you holding up?",
    },
  ]);
  const [chatStep, setChatStep] = useState(0);
  const chatOptions = [
    [
      {
        text: "Honestly, it's been pretty rough, but I am working my way back step by step.",
        label: "Honest & Brave",
        ptg: "relationships",
      },
      {
        text: "I'm okay! Just trying out some breathing and self-care tools recently.",
        label: "Optimistic",
        ptg: "personalStrength",
      },
    ],
    [
      {
        text: "I'd love to grab a quiet coffee or take a walk sometime soon if you're up for it.",
        label: "Reconnecting",
        ptg: "relationships",
      },
      {
        text: "Thank you for holding space for me. It means more than I can easily put into words.",
        label: "Appreciative",
        ptg: "appreciationOfLife",
      },
    ],
  ];

  const handleChatSelection = (option) => {
    const nextUserMsg = { sender: "player", text: option.text };
    let replyMsg = null;

    if (chatStep === 0) {
      replyMsg = {
        sender: "friend",
        text: "That is so incredibly strong of you to share. I'm always here for you. We can go completely at your pace. Want to hang out sometime?",
      };
    } else {
      replyMsg = {
        sender: "friend",
        text: "Absolutely, I would love that! Let's do next Tuesday. No pressure, just tea and laughs. Proud of you!",
      };
    }

    setChatMessages((prev) => [...prev, nextUserMsg]);
    addPtg(option.ptg, 2);

    setTimeout(() => {
      if (replyMsg) {
        setChatMessages((prev) => [...prev, replyMsg]);
        if (!muted) synth.triggerChime(440);
      }
      setChatStep((prev) => prev + 1);
    }, 1200);
  };

  // --- STATE 3: Gardening/Integration (Selecting Seeds of Growth) ---
  const seedOptions = [
    {
      key: "personalStrength",
      title: "Seed of Resilience",
      desc: "Developing a stronger, quieter inner voice of personal strength.",
      color: "from-amber-400 to-amber-600",
      flower: "🌼 Golden Marigold",
    },
    {
      key: "newPossibilities",
      title: "Seed of Ambition",
      desc: "Opening up new directions, hopes, and futures.",
      color: "from-blue-400 to-cyan-500",
      flower: "🪻 Blue Delphinium",
    },
    {
      key: "relationships",
      title: "Seed of Connection",
      desc: "Deepening empathy, authenticity, and relational safety.",
      color: "from-rose-400 to-pink-500",
      flower: "🌹 Crimson Rose",
    },
    {
      key: "appreciationOfLife",
      title: "Seed of Mindfulness",
      desc: "Cultivating wonder, curiosity, and fresh daily gratitude.",
      color: "from-emerald-400 to-teal-500",
      flower: "🌿 Sweet Jasmine",
    },
    {
      key: "existentialChange",
      title: "Seed of Philosophy",
      desc: "Synthesizing trauma into deep purpose and spiritual awareness.",
      color: "from-purple-400 to-indigo-600",
      flower: "🪷 Purple Lotus",
    },
  ];
  const [plantedSeeds, setPlantedSeeds] = useState([]);

  const plantSeed = (key) => {
    if (plantedSeeds.includes(key)) {
      setPlantedSeeds((prev) => prev.filter((s) => s !== key));
    } else {
      if (plantedSeeds.length < 3) {
        setPlantedSeeds((prev) => [...prev, key]);
        addPtg(key, 3);
        if (!muted) synth.triggerChime(523.25);
      }
    }
  };

  // Helper helper to interpret Herman's current stage title
  const getStageHeader = () => {
    switch (currentHermanStage) {
      case 1:
        return {
          title: "Stage 1: Safety & Stabilization",
          color: "bg-teal-50 text-teal-800 border-teal-200",
          icon: Shield,
        };
      case 2:
        return {
          title: "Stage 2: Remembrance & Mourning",
          color: "bg-indigo-50 text-indigo-800 border-indigo-200",
          icon: BookOpen,
        };
      case 3:
        return {
          title: "Stage 3: Reconnection & Integration",
          color: "bg-emerald-50 text-emerald-800 border-emerald-200",
          icon: Compass,
        };
      default:
        return {
          title: "The Journey of Growth",
          color: "bg-slate-50 text-slate-800 border-slate-200",
          icon: Sparkles,
        };
    }
  };

  const stageHeader = getStageHeader();
  const HeaderIcon = stageHeader.icon;

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col items-center justify-between font-sans selection:bg-teal-500 selection:text-white transition-all duration-300">
      {/* Header Bar */}
      <header className="w-full max-w-4xl mx-auto px-4 py-4 flex items-center justify-between border-b border-slate-800">
        <div className="flex items-center gap-2">
          <Leaf className="w-6 h-6 text-emerald-400 animate-pulse" />
          <h1 className="text-xl font-bold tracking-tight bg-gradient-to-r from-teal-400 to-emerald-400 bg-clip-text text-transparent">
            Resilience
          </h1>
          <span className="text-xs text-slate-400 hidden sm:inline">
            The Journey Within
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowInfo(!showInfo)}
            className="p-2 rounded-full hover:bg-slate-800 text-slate-300 transition-colors relative group"
            title="Psychological Framework Info"
          >
            <Info className="w-5 h-5" />
            <span className="absolute hidden group-hover:block bg-slate-800 text-xs text-slate-200 p-2 rounded shadow-lg right-0 top-10 w-64 z-50">
              Explore Judith Herman's 3-Stage Model of Trauma Recovery &
              Post-Traumatic Growth!
            </span>
          </button>

          <button
            onClick={toggleMute}
            className={`p-2 rounded-full transition-all flex items-center gap-1 ${
              muted
                ? "bg-slate-800/60 text-slate-400"
                : "bg-teal-500/20 text-teal-300 hover:bg-teal-500/30"
            }`}
          >
            {muted ? (
              <VolumeX className="w-5 h-5" />
            ) : (
              <Volume2 className="w-5 h-5 animate-bounce" />
            )}
            <span className="text-xs font-semibold px-1">
              {muted ? "Muted" : "Sound On"}
            </span>
          </button>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 w-full max-w-3xl mx-auto px-4 py-6 flex flex-col justify-center">
        {/* Psychological Info Overlay */}
        {showInfo && (
          <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6 mb-6 shadow-xl relative animate-fadeIn">
            <button
              onClick={() => setShowInfo(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-200 text-lg font-bold"
            >
              ✕
            </button>
            <h3 className="text-lg font-bold text-teal-300 mb-3 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-teal-400" />
              The Therapeutic Framework
            </h3>
            <div className="space-y-4 text-sm text-slate-300 leading-relaxed">
              <p>
                <strong>Judith Herman’s 3 Stages of Trauma Recovery:</strong>
              </p>
              <ul className="list-disc pl-5 space-y-1">
                <li>
                  <strong className="text-teal-400">
                    1. Safety & Stabilization:
                  </strong>{" "}
                  Rebuilding bodily boundaries, self-regulation, mindfulness,
                  and a sense of absolute physical and psychological safety.
                </li>
                <li>
                  <strong className="text-indigo-400">
                    2. Remembrance & Mourning:
                  </strong>{" "}
                  Confronting the story of trauma, processing losses, validating
                  the feelings of pain, and letting go of silent, heavy grief.
                </li>
                <li>
                  <strong className="text-emerald-400">
                    3. Reconnection & Integration:
                  </strong>{" "}
                  Forging dynamic plans for a new future, restoring interactive,
                  loving networks of relationships, and creating renewed
                  purpose.
                </li>
              </ul>
              <p>
                <strong>Post-Traumatic Growth (PTG):</strong> The concept that
                individuals can experience profound, life-affirming changes as a
                result of rising through trauma. These are modeled in your final
                ending garden!
              </p>
            </div>
          </div>
        )}

        {/* Current Stage Context Indicator */}
        {gameState !== "intro" && gameState !== "summary" && (
          <div
            className={`mb-6 p-3 rounded-xl border flex items-center justify-between transition-all duration-300 ${stageHeader.color}`}
          >
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-white/80 shadow-sm">
                <HeaderIcon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider opacity-85">
                  Psychological State
                </p>
                <h4 className="text-sm font-bold">{stageHeader.title}</h4>
              </div>
            </div>
            <div className="text-xs px-2 py-1 bg-white/60 rounded-full font-medium shadow-sm">
              Stage {currentHermanStage} of 3
            </div>
          </div>
        )}

        {/* Stage Content */}
        <div className="bg-slate-800/80 border border-slate-700/60 rounded-3xl p-6 md:p-8 shadow-2xl backdrop-blur-md min-h-[460px] flex flex-col justify-between">
          {/* INTRO SCREEN */}
          {gameState === "intro" && (
            <div className="space-y-6 flex flex-col justify-between h-full">
              <div className="space-y-4">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-teal-500/10 text-teal-400 border border-teal-500/20 text-xs font-semibold uppercase tracking-wider">
                  <Sparkles className="w-3.5 h-3.5" /> Healing & Discovery Game
                </div>
                <h2 className="text-3xl md:text-4xl font-extrabold text-slate-100 leading-tight">
                  Resilience: <br />
                  <span className="bg-gradient-to-r from-teal-400 to-emerald-400 bg-clip-text text-transparent">
                    The Journey Within
                  </span>
                </h2>
                <p className="text-slate-300 text-base md:text-lg leading-relaxed">
                  Welcome. This is an interactive, gentle exploration designed
                  to help teenagers, young adults, and allies navigate the
                  healing journey after difficult life events.
                </p>
                <p className="text-slate-400 text-sm leading-relaxed border-l-2 border-teal-500 pl-4 bg-slate-900/40 p-3 rounded-r-lg">
                  💡 <strong>Note:</strong> While inspired by Judith Herman's
                  validated psychiatric model of recovery, this game is an
                  educational guide and does not replace professional therapy.
                </p>

                <div className="pt-2">
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                    Enter a name for your traveler (or keep default):
                  </label>
                  <input
                    type="text"
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value || "Kai")}
                    className="w-full md:w-80 px-4 py-3 bg-slate-900/80 border border-slate-700 rounded-xl focus:outline-none focus:border-teal-400 text-slate-100 placeholder-slate-500 font-medium transition-all"
                    placeholder="Enter name..."
                  />
                </div>
              </div>

              <div className="pt-6 flex flex-col sm:flex-row gap-3 items-center">
                <button
                  onClick={() => handleNextStage("s1_intro", 1)}
                  className="w-full sm:w-auto px-8 py-4 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-400 hover:to-emerald-400 text-slate-950 font-bold transition-all transform hover:-translate-y-0.5 active:translate-y-0 shadow-lg shadow-teal-500/25 flex items-center justify-center gap-2 group"
                >
                  Begin Journey{" "}
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </button>
                {muted && (
                  <button
                    onClick={toggleMute}
                    className="text-xs text-slate-400 hover:text-slate-200 transition-colors flex items-center gap-1 py-2 px-3"
                  >
                    💡 Enable sound for procedural ambient music
                  </button>
                )}
              </div>
            </div>
          )}

          {/* STAGE 1 INTRO */}
          {gameState === "s1_intro" && (
            <div className="space-y-6 flex flex-col justify-between h-full">
              <div className="space-y-4 animate-fadeIn">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-teal-500/15 rounded-2xl border border-teal-500/30 text-teal-400">
                    <Shield className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold text-slate-100">
                      Establish Safety & Stabilization
                    </h3>
                    <p className="text-sm text-teal-400 font-medium">
                      Stage 1 of the Healing Path
                    </p>
                  </div>
                </div>

                <p className="text-slate-300 leading-relaxed text-base">
                  When {playerName} encounters painful triggers or severe
                  anxiety, the body often forgets it is safe. The nervous system
                  goes into fight, flight, or freeze.
                </p>
                <p className="text-slate-300 leading-relaxed text-base">
                  Before we can process the past or look to the future, we must
                  plant our feet on solid ground. This is the stage of{" "}
                  <strong className="text-teal-400">
                    Safety & Stabilization
                  </strong>
                  .
                </p>
                <div className="bg-slate-900/50 p-4 rounded-xl border border-slate-700/50 space-y-2">
                  <h4 className="text-sm font-semibold text-slate-200 flex items-center gap-1.5">
                    🎯 In this section, you will:
                  </h4>
                  <ul className="text-xs text-slate-400 space-y-1.5 list-disc pl-5">
                    <li>
                      Engage in sensory exploration to ground yourself in the
                      physical room.
                    </li>
                    <li>
                      Utilize a gentle, synchronized breathing tool to settle
                      the nervous system.
                    </li>
                  </ul>
                </div>
              </div>

              <div className="pt-6">
                <button
                  onClick={() => handleNextStage("s1_grounding", 1)}
                  className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold transition-all flex items-center justify-center gap-2 group"
                >
                  Step to the Grounding Room{" "}
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </button>
              </div>
            </div>
          )}

          {/* STAGE 1: GROUNDING ROOM */}
          {gameState === "s1_grounding" && (
            <div className="space-y-6 flex flex-col justify-between h-full">
              <div className="space-y-4 animate-fadeIn">
                <h3 className="text-xl font-bold text-slate-100 flex items-center gap-2">
                  <Eye className="text-teal-400 w-5 h-5" /> Grounding: The
                  5-4-3-2-1 Technique
                </h3>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Find the five therapeutic objects around the room. Connecting
                  to your immediate physical senses teaches your amygdala that
                  you are safe in the present moment.
                </p>

                {/* Grounding Room Board */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2">
                  {groundingItems.map((item) => {
                    const isSelected = groundedItems.includes(item.id);
                    return (
                      <button
                        key={item.id}
                        onClick={() => selectGroundingItem(item)}
                        onMouseEnter={() => setGroundingHover(item)}
                        onMouseLeave={() => setGroundingHover(null)}
                        className={`p-4 rounded-2xl flex flex-col items-center justify-center gap-2 border transition-all text-center ${
                          isSelected
                            ? "bg-teal-500/20 border-teal-500 text-teal-300 scale-105 shadow-md shadow-teal-500/10"
                            : "bg-slate-900/60 border-slate-700/60 text-slate-400 hover:border-teal-500/50 hover:bg-slate-900"
                        }`}
                      >
                        <span className="text-3xl filter drop-shadow">
                          {item.icon}
                        </span>
                        <span className="text-xs font-semibold">
                          {item.name}
                        </span>
                        <div className="mt-1">
                          <span
                            className={`text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded-md ${
                              item.type === "see"
                                ? "bg-cyan-950 text-cyan-300"
                                : item.type === "touch"
                                ? "bg-amber-950 text-amber-300"
                                : item.type === "hear"
                                ? "bg-purple-950 text-purple-300"
                                : item.type === "smell"
                                ? "bg-rose-950 text-rose-300"
                                : "bg-emerald-950 text-emerald-300"
                            }`}
                          >
                            {item.type}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Grounding Info / Sensory description box */}
                <div className="min-h-[80px] bg-slate-900/50 border border-slate-700 rounded-2xl p-4 flex items-center justify-center text-center">
                  {groundingHover ? (
                    <div className="animate-fadeIn">
                      <p className="text-xs font-semibold text-teal-400 uppercase tracking-widest mb-1">
                        Sensing: {groundingHover.name}
                      </p>
                      <p className="text-sm text-slate-200">
                        {groundingHover.desc}
                      </p>
                    </div>
                  ) : (
                    <p className="text-sm text-slate-400 italic">
                      {groundedItems.length === 5
                        ? "✨ Excellent. You feel fully locked into the room, calm and present."
                        : "Hover over/click the elements above to explore and ground yourself."}
                    </p>
                  )}
                </div>

                {/* Progress Indicators */}
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Grounded Items: {groundedItems.length} / 5</span>
                  <div className="flex gap-1.5">
                    {groundingItems.map((_, i) => (
                      <div
                        key={i}
                        className={`w-4 h-2 rounded-full transition-all duration-300 ${
                          i < groundedItems.length
                            ? "bg-teal-400 w-6"
                            : "bg-slate-700"
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-4 flex justify-between items-center">
                <p className="text-xs text-slate-500 italic max-w-xs">
                  "Establishing safety allows the nervous system to process
                  deeper memories."
                </p>
                <button
                  onClick={() => handleNextStage("s1_breath", 1)}
                  disabled={groundedItems.length < 5}
                  className={`px-6 py-3 rounded-xl font-bold transition-all flex items-center gap-2 ${
                    groundedItems.length === 5
                      ? "bg-teal-500 hover:bg-teal-400 text-slate-950 shadow-lg shadow-teal-500/20"
                      : "bg-slate-700 text-slate-500 cursor-not-allowed"
                  }`}
                >
                  Continue to Breathing <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STAGE 1: BREATH PACER */}
          {gameState === "s1_breath" && (
            <div className="space-y-6 flex flex-col justify-between h-full">
              <div className="space-y-4 animate-fadeIn">
                <h3 className="text-xl font-bold text-slate-100 flex items-center gap-2">
                  <Wind className="text-teal-400 w-5 h-5 animate-pulse" />{" "}
                  Resonant Breathing Control
                </h3>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Slow, rhythmic breathing directly activates the vagus nerve,
                  sending a powerful biological signal to your brain that the
                  immediate crisis has passed.
                </p>

                {/* Breathing Visualizer */}
                <div className="relative h-64 bg-slate-900/60 rounded-3xl border border-slate-800 flex flex-col items-center justify-center overflow-hidden">
                  {/* Expanding Circle Background */}
                  <div
                    className={`absolute rounded-full transition-all duration-300 ease-linear ${
                      breathPhase === "inhale"
                        ? "bg-teal-500/10 border-2 border-teal-500/40"
                        : breathPhase === "hold"
                        ? "bg-amber-500/10 border-2 border-amber-500/40"
                        : breathPhase === "exhale"
                        ? "bg-emerald-500/10 border-2 border-emerald-500/40"
                        : "bg-slate-800"
                    }`}
                    style={{
                      width:
                        breathPhase === "idle"
                          ? "100px"
                          : `${100 + breathProgress * 1.5}px`,
                      height:
                        breathPhase === "idle"
                          ? "100px"
                          : `${100 + breathProgress * 1.5}px`,
                    }}
                  />

                  {/* Core Inner Circle */}
                  <div
                    className={`w-28 h-28 rounded-full flex flex-col items-center justify-center text-center z-10 shadow-lg transition-all ${
                      breathPhase === "inhale"
                        ? "bg-teal-500 text-slate-950 scale-110"
                        : breathPhase === "hold"
                        ? "bg-amber-400 text-slate-950 scale-115 animate-pulse"
                        : breathPhase === "exhale"
                        ? "bg-emerald-500 text-slate-950 scale-100"
                        : "bg-slate-800 text-slate-400"
                    }`}
                  >
                    {breathPhase === "idle" && (
                      <Wind className="w-8 h-8 opacity-70" />
                    )}
                    <span className="text-sm font-bold uppercase tracking-wider block mt-1">
                      {breathPhase === "idle" ? "Ready" : breathPhase}
                    </span>
                  </div>

                  {/* Status Overlay */}
                  <div className="absolute bottom-4 text-center z-10">
                    {breathPhase === "idle" ? (
                      <button
                        onClick={startBreathingActivity}
                        className="px-6 py-2 rounded-full bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs uppercase tracking-wider shadow-md transition-all"
                      >
                        Start Breathing Pacer
                      </button>
                    ) : (
                      <p className="text-xs font-semibold text-slate-400 mt-2">
                        Complete 3 cycles to stabilize. Current cycle:{" "}
                        <span className="text-teal-300 font-bold">
                          {breathCycles} / 3
                        </span>
                      </p>
                    )}
                  </div>
                </div>

                {/* Progress bar inside visualizer */}
                {breathPhase !== "idle" && (
                  <div className="w-full bg-slate-900 rounded-full h-2 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-100 ${
                        breathPhase === "inhale"
                          ? "bg-teal-400"
                          : breathPhase === "hold"
                          ? "bg-amber-400"
                          : "bg-emerald-400"
                      }`}
                      style={{ width: `${breathProgress}%` }}
                    />
                  </div>
                )}
              </div>

              <div className="pt-4 flex justify-between items-center">
                <div className="text-xs text-slate-500 max-w-[200px]">
                  {breathCycles >= 3
                    ? "✨ Your physical baseline is steady and strong."
                    : "Steady breathing relaxes the autonomic nervous system."}
                </div>
                <button
                  onClick={() => handleNextStage("s2_intro", 2)}
                  disabled={breathCycles < 3}
                  className={`px-6 py-3 rounded-xl font-bold transition-all flex items-center gap-2 ${
                    breathCycles >= 3
                      ? "bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-400 hover:to-emerald-400 text-slate-950 shadow-lg"
                      : "bg-slate-700 text-slate-500 cursor-not-allowed"
                  }`}
                >
                  Enter Stage 2: Remembrance <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STAGE 2 INTRO */}
          {gameState === "s2_intro" && (
            <div className="space-y-6 flex flex-col justify-between h-full">
              <div className="space-y-4 animate-fadeIn">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-indigo-500/15 rounded-2xl border border-indigo-500/30 text-indigo-400">
                    <BookOpen className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold text-slate-100">
                      Remembrance & Mourning
                    </h3>
                    <p className="text-sm text-indigo-400 font-medium">
                      Stage 2 of the Healing Path
                    </p>
                  </div>
                </div>

                <p className="text-slate-300 leading-relaxed text-base">
                  Now that we have built structural safety, {playerName} is
                  ready to approach the memory bank. In Judith Herman’s model,
                  Stage 2 is{" "}
                  <strong className="text-indigo-400">
                    Remembrance & Mourning
                  </strong>
                  .
                </p>
                <p className="text-slate-300 leading-relaxed text-base">
                  Instead of burying the painful parts of our past or living
                  under their shadow, we gently unpack them, name them, validate
                  our legitimate pain, and mourn what we have lost.
                </p>

                <div className="bg-slate-900/50 p-4 rounded-xl border border-slate-700/50 space-y-2">
                  <h4 className="text-sm font-semibold text-slate-200 flex items-center gap-1.5">
                    🎯 In this section, you will:
                  </h4>
                  <ul className="text-xs text-slate-400 space-y-1.5 list-disc pl-5">
                    <li>
                      Unpack and process fragmented painful thoughts, converting
                      self-blame to self-compassion.
                    </li>
                    <li>
                      Compose an intimate letter or reflection to honor your
                      personal journey.
                    </li>
                  </ul>
                </div>
              </div>

              <div className="pt-6">
                <button
                  onClick={() => handleNextStage("s2_sorting", 2)}
                  className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-slate-950 font-bold transition-all flex items-center justify-center gap-2 group"
                >
                  Unpack Memories{" "}
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </button>
              </div>
            </div>
          )}

          {/* STAGE 2: MEMORY SORTING / REFRAIMING */}
          {gameState === "s2_sorting" && (
            <div className="space-y-6 flex flex-col justify-between h-full">
              <div className="space-y-4 animate-fadeIn">
                <h3 className="text-xl font-bold text-slate-100 flex items-center gap-2">
                  <BookOpen className="text-indigo-400 w-5 h-5" /> Reframing Our
                  Story
                </h3>
                <p className="text-sm text-slate-300 leading-relaxed">
                  We don't erase history; we alter our relationship to it.
                  Choose a heavy, raw thought below to explore and translate
                  into a balanced, caring perspective.
                </p>

                {/* Memory Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {memories.map((mem) => {
                    const isSelected = selectedMemoryId === mem.id;
                    const isProcessed = mem.processState === "processed";

                    return (
                      <div
                        key={mem.id}
                        className={`p-4 rounded-2xl border text-left transition-all ${
                          isProcessed
                            ? "bg-emerald-950/20 border-emerald-900/80 text-emerald-300/80"
                            : isSelected
                            ? "bg-indigo-950 border-indigo-400 text-indigo-100 scale-102 shadow-lg shadow-indigo-500/10"
                            : "bg-slate-900/60 border-slate-700/60 hover:border-indigo-500/40 text-slate-300 cursor-pointer"
                        }`}
                        onClick={() =>
                          !isProcessed && selectMemoryToProcess(mem.id)
                        }
                      >
                        <div className="flex justify-between items-start mb-2">
                          <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-slate-800 text-slate-400">
                            {isProcessed ? "✓ Reframed" : "Raw Story Point"}
                          </span>
                          {isProcessed && (
                            <span className="text-xs">🌱 Growth Added</span>
                          )}
                        </div>
                        <p className="text-sm italic">
                          "{isProcessed ? mem.processedText : mem.text}"
                        </p>
                      </div>
                    );
                  })}
                </div>

                {/* Reframing Zone */}
                {selectedMemoryId && (
                  <div className="bg-indigo-950/40 border border-indigo-500/30 rounded-2xl p-4 animate-fadeIn space-y-4">
                    <div>
                      <p className="text-xs uppercase font-bold text-indigo-400 tracking-wider mb-1">
                        Active Unpacking Tool
                      </p>
                      <h4 className="text-sm font-bold text-slate-200">
                        {memories.find((m) => m.id === selectedMemoryId)?.text}
                      </h4>
                    </div>

                    <div className="bg-slate-900/80 p-3 rounded-xl border border-slate-800 text-xs text-slate-300 leading-relaxed italic">
                      💡 <strong>Reframing to self-compassion:</strong> "
                      {
                        memories.find((m) => m.id === selectedMemoryId)
                          ?.processedText
                      }
                      "
                    </div>

                    <button
                      onClick={processSelectedMemory}
                      className="w-full py-2.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-slate-950 font-bold text-xs uppercase tracking-wider transition-all"
                    >
                      Process & Reframe Memory
                    </button>
                  </div>
                )}

                {/* Counter */}
                <div className="text-xs text-slate-400 text-right">
                  Processed: {processedMemoriesCount} / {memories.length}
                </div>
              </div>

              <div className="pt-4 flex justify-between items-center">
                <p className="text-xs text-slate-500 max-w-[240px]">
                  "Mourning the narrative we lost opens paths to build
                  completely new ones."
                </p>
                <button
                  onClick={() => handleNextStage("s2_journal", 2)}
                  disabled={processedMemoriesCount < memories.length}
                  className={`px-6 py-3 rounded-xl font-bold transition-all flex items-center gap-2 ${
                    processedMemoriesCount === memories.length
                      ? "bg-indigo-500 hover:bg-indigo-400 text-slate-950 shadow-lg shadow-indigo-500/20"
                      : "bg-slate-700 text-slate-500 cursor-not-allowed"
                  }`}
                >
                  Write Letter to Self <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STAGE 2: LETTER TO SELF */}
          {gameState === "s2_journal" && (
            <div className="space-y-6 flex flex-col justify-between h-full">
              <div className="space-y-4 animate-fadeIn">
                <h3 className="text-xl font-bold text-slate-100 flex items-center gap-2">
                  <Heart className="text-rose-400 w-5 h-5 animate-pulse" />{" "}
                  Compassionate Letter to {playerName}
                </h3>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Put your feelings into words. You can click on the
                  compassionate anchors below to add them to your healing
                  journal, or write completely freeform.
                </p>

                {/* Prewritten Anchors */}
                <div className="flex flex-wrap gap-2 pt-1">
                  {prewrittenPrompts.map((prompt, i) => (
                    <button
                      key={i}
                      onClick={() => addPromptToJournal(prompt)}
                      className="text-xs bg-slate-900/80 hover:bg-slate-900 text-indigo-300 border border-indigo-500/30 hover:border-indigo-400 px-3 py-2 rounded-xl transition-all text-left"
                    >
                      + "{prompt}"
                    </button>
                  ))}
                </div>

                {/* Text Area */}
                <div className="relative">
                  <textarea
                    rows={4}
                    value={journalText}
                    onChange={(e) => setJournalText(e.target.value)}
                    placeholder="Type or click the anchors above to compile your emotional letter here..."
                    className="w-full px-4 py-3 bg-slate-900/80 border border-slate-700 rounded-2xl focus:outline-none focus:border-indigo-400 text-slate-100 text-sm placeholder-slate-500 transition-all resize-none"
                  />
                  {journalText && (
                    <button
                      onClick={() => setJournalText("")}
                      className="absolute bottom-4 right-4 text-xs text-slate-500 hover:text-slate-300 transition-colors"
                    >
                      Clear Letter
                    </button>
                  )}
                </div>
              </div>

              <div className="pt-4 flex justify-between items-center">
                <p className="text-xs text-slate-500 max-w-xs">
                  Writing and putting words to pain organizes emotional
                  narratives in the brain.
                </p>
                <button
                  onClick={() => {
                    addPtg("personalStrength", 2);
                    addPtg("existentialChange", 2);
                    handleNextStage("s3_intro", 3);
                  }}
                  disabled={!journalText.trim()}
                  className={`px-6 py-3 rounded-xl font-bold transition-all flex items-center gap-2 ${
                    journalText.trim()
                      ? "bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-400 hover:to-purple-400 text-slate-950 shadow-lg"
                      : "bg-slate-700 text-slate-500 cursor-not-allowed"
                  }`}
                >
                  Save & Reconnect <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STAGE 3 INTRO */}
          {gameState === "s3_intro" && (
            <div className="space-y-6 flex flex-col justify-between h-full">
              <div className="space-y-4 animate-fadeIn">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-emerald-500/15 rounded-2xl border border-emerald-500/30 text-emerald-400">
                    <Compass className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold text-slate-100">
                      Reconnection & Integration
                    </h3>
                    <p className="text-sm text-emerald-400 font-medium">
                      Stage 3 of the Healing Path
                    </p>
                  </div>
                </div>

                <p className="text-slate-300 leading-relaxed text-base">
                  You are making incredible progress, {playerName}. Once the
                  nervous system is safe and the old stories are organized and
                  mourned, we enter Stage 3:{" "}
                  <strong className="text-emerald-400">
                    Reconnection & Integration
                  </strong>
                  .
                </p>
                <p className="text-slate-300 leading-relaxed text-base">
                  Here, we take the active step to rebuild trust, restore human
                  relationships, discover new boundaries, and find renewed
                  purpose. The trauma ceases to define you; it becomes just one
                  integrated chapter of a larger, vibrant, and evolving life
                  book.
                </p>

                <div className="bg-slate-900/50 p-4 rounded-xl border border-slate-700/50 space-y-2">
                  <h4 className="text-sm font-semibold text-slate-200 flex items-center gap-1.5">
                    🎯 In this final section, you will:
                  </h4>
                  <ul className="text-xs text-slate-400 space-y-1.5 list-disc pl-5">
                    <li>
                      Simulate safe relational risk-taking by checking in with
                      an empathetic friend.
                    </li>
                    <li>
                      Sow therapeutic "Seeds of Growth" to customize your
                      Post-Traumatic Growth Garden.
                    </li>
                  </ul>
                </div>
              </div>

              <div className="pt-6">
                <button
                  onClick={() => handleNextStage("s3_reconnect", 3)}
                  className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold transition-all flex items-center justify-center gap-2 group"
                >
                  Step to Reconnection{" "}
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </button>
              </div>
            </div>
          )}

          {/* STAGE 3: CHAT SIMULATOR */}
          {gameState === "s3_reconnect" && (
            <div className="space-y-6 flex flex-col justify-between h-full">
              <div className="space-y-4 animate-fadeIn">
                <h3 className="text-xl font-bold text-slate-100 flex items-center gap-2">
                  <MessageSquare className="text-emerald-400 w-5 h-5" /> Human
                  Reconnection Chat
                </h3>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Supportive networks are vital for permanent recovery. Practice
                  opening up at your comfort level. Choose a meaningful response
                  below.
                </p>

                {/* Chat Display Box */}
                <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 h-60 overflow-y-auto space-y-3 flex flex-col justify-end">
                  {chatMessages.map((msg, i) => (
                    <div
                      key={i}
                      className={`max-w-[80%] px-4 py-2.5 rounded-2xl text-xs md:text-sm animate-fadeIn ${
                        msg.sender === "friend"
                          ? "bg-slate-800 text-slate-200 self-start rounded-tl-none"
                          : "bg-emerald-500 text-slate-950 self-end rounded-tr-none font-medium"
                      }`}
                    >
                      {msg.text}
                    </div>
                  ))}
                </div>

                {/* Dynamic Options Input */}
                <div className="pt-2">
                  {chatStep < chatOptions.length ? (
                    <div className="space-y-2">
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">
                        Select {playerName}'s reply:
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {chatOptions[chatStep].map((opt, i) => (
                          <button
                            key={i}
                            onClick={() => handleChatSelection(opt)}
                            className="p-3 text-left bg-slate-900/60 hover:bg-slate-900 border border-slate-800 hover:border-emerald-500/50 rounded-xl text-xs text-slate-200 transition-all flex flex-col justify-between"
                          >
                            <span>{opt.text}</span>
                            <span className="text-[9px] uppercase tracking-wider text-emerald-400 font-bold mt-2">
                              Type: {opt.label}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="bg-emerald-950/20 border border-emerald-900/50 p-3 rounded-xl text-center text-xs text-emerald-300 italic animate-pulse">
                      🌱 Reconnection successful! You have initiated mutual,
                      safe relational contact.
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-4 flex justify-between items-center">
                <p className="text-xs text-slate-500 max-w-xs">
                  Reconnecting is a reciprocal pathway that rebuilds social
                  safety.
                </p>
                <button
                  onClick={() => handleNextStage("s3_garden", 3)}
                  disabled={chatStep < chatOptions.length}
                  className={`px-6 py-3 rounded-xl font-bold transition-all flex items-center gap-2 ${
                    chatStep >= chatOptions.length
                      ? "bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-500/20"
                      : "bg-slate-700 text-slate-500 cursor-not-allowed"
                  }`}
                >
                  Sow Seeds of Growth <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STAGE 3: SEED PLANTING & POST TRAUMATIC GROWTH */}
          {gameState === "s3_garden" && (
            <div className="space-y-6 flex flex-col justify-between h-full">
              <div className="space-y-4 animate-fadeIn">
                <h3 className="text-xl font-bold text-slate-100 flex items-center gap-2">
                  <Leaf className="text-emerald-400 w-5 h-5 animate-pulse" />{" "}
                  Sowing the Seeds of Post-Traumatic Growth
                </h3>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Post-Traumatic Growth occurs when overcoming heavy life events
                  produces beautiful new mental realities. Select exactly{" "}
                  <strong className="text-emerald-400">3 Seeds</strong> to plant
                  in your integrated mental garden.
                </p>

                {/* Seed Options */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-2">
                  {seedOptions.map((seed) => {
                    const isPlanted = plantedSeeds.includes(seed.key);
                    const disabled = !isPlanted && plantedSeeds.length >= 3;

                    return (
                      <button
                        key={seed.key}
                        disabled={disabled}
                        onClick={() => plantSeed(seed.key)}
                        className={`p-4 rounded-2xl border text-left flex flex-col justify-between transition-all h-44 ${
                          isPlanted
                            ? `bg-gradient-to-br ${seed.color} text-slate-950 scale-102 border-transparent font-bold shadow-lg`
                            : disabled
                            ? "bg-slate-900/30 border-slate-800 text-slate-600 cursor-not-allowed"
                            : "bg-slate-900/60 border-slate-700/60 hover:border-emerald-500/40 text-slate-300"
                        }`}
                      >
                        <div>
                          <div className="text-2xl mb-1">
                            {isPlanted ? "🌱" : "🫘"}
                          </div>
                          <h4 className="text-xs font-bold uppercase tracking-wider">
                            {seed.title}
                          </h4>
                        </div>
                        <p
                          className={`text-[10px] leading-relaxed mt-2 ${
                            isPlanted
                              ? "text-slate-900 font-medium"
                              : "text-slate-400"
                          }`}
                        >
                          {seed.desc}
                        </p>
                        <div className="mt-2 text-[10px] font-semibold">
                          {isPlanted ? "Selected" : "Click to Plant"}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Seeds Sown: {plantedSeeds.length} / 3</span>
                  <span>
                    Select any three categories you want to cherish most.
                  </span>
                </div>
              </div>

              <div className="pt-4 flex justify-between items-center">
                <p className="text-xs text-slate-500 max-w-xs">
                  "Trauma is a crack in the foundation, but a crack is where the
                  light enters."
                </p>
                <button
                  onClick={() => handleNextStage("summary", 4)}
                  disabled={plantedSeeds.length < 3}
                  className={`px-6 py-3 rounded-xl font-bold transition-all flex items-center gap-2 ${
                    plantedSeeds.length === 3
                      ? "bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 shadow-lg"
                      : "bg-slate-700 text-slate-500 cursor-not-allowed"
                  }`}
                >
                  Generate Garden of Resilience{" "}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* SUMMARY & GARDEN VIEW */}
          {gameState === "summary" && (
            <div className="space-y-6 flex flex-col justify-between h-full">
              <div className="space-y-4 animate-fadeIn">
                <div className="text-center pb-2 border-b border-slate-700/50">
                  <span className="text-xs font-bold uppercase tracking-widest text-emerald-400">
                    The Ultimate Harvest
                  </span>
                  <h3 className="text-2xl font-extrabold text-slate-100 mt-1">
                    {playerName}'s Garden of Post-Traumatic Growth
                  </h3>
                </div>

                {/* Blooming Garden Visualization */}
                <div className="bg-gradient-to-b from-slate-900 to-slate-950 border border-slate-800 rounded-3xl p-6 text-center space-y-4">
                  <div className="flex justify-center gap-8 py-4">
                    {plantedSeeds.map((seedKey) => {
                      const seedInfo = seedOptions.find(
                        (s) => s.key === seedKey
                      );
                      return (
                        <div
                          key={seedKey}
                          className="flex flex-col items-center gap-2 animate-bounceSlow"
                        >
                          <span className="text-6xl filter drop-shadow-[0_10px_10px_rgba(16,185,129,0.3)]">
                            {seedInfo?.flower.split(" ")[0]}
                          </span>
                          <span className="text-xs font-bold text-slate-300">
                            {seedInfo?.flower.split(" ").slice(1).join(" ")}
                          </span>
                          <span className="text-[9px] uppercase tracking-widest px-2 py-0.5 rounded-full bg-slate-800 text-slate-400">
                            {seedKey.replace(/([A-Z])/g, " $1")}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <p className="text-sm text-slate-300 max-w-xl mx-auto leading-relaxed">
                    By walking through{" "}
                    <strong className="text-teal-400">Stabilization</strong>,{" "}
                    <strong className="text-indigo-400">Mourning</strong>, and{" "}
                    <strong className="text-emerald-400">Reconnection</strong>,
                    you've transformed your internal blueprint. You have earned
                    a powerful, integrated narrative.
                  </p>
                </div>

                {/* Score breakdown in domains */}
                <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4 space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-widest text-slate-400">
                    Growth Domain Index (Based on your in-game journeys)
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center">
                    {Object.entries(ptgPoints).map(([key, val]) => (
                      <div
                        key={key}
                        className="bg-slate-900 border border-slate-800/80 p-2.5 rounded-xl"
                      >
                        <span className="text-sm font-bold text-emerald-400 block">
                          {val} pts
                        </span>
                        <span className="text-[10px] text-slate-400 block uppercase tracking-wider leading-tight mt-1">
                          {key.replace(/([A-Z])/g, " $1")}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Helpful Real-world resources block */}
                <div className="bg-teal-950/20 border border-teal-500/20 p-4 rounded-2xl space-y-2">
                  <h4 className="text-xs font-bold text-teal-300 flex items-center gap-1.5 uppercase tracking-wider">
                    <HelpCircle className="w-4 h-4" /> Real-World Help &
                    Resources:
                  </h4>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    If you or a loved one is going through a difficult emotional
                    storm, remember you are never alone. Reach out to supportive
                    guides, trusted therapists, or secure youth helplines:
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-slate-300 font-mono mt-1">
                    <div>
                      📞 <strong>988 Suicide & Crisis Lifeline:</strong>{" "}
                      Call/Text 988 (USA/Canada)
                    </div>
                    <div>
                      💬 <strong>Crisis Text Line:</strong> Text HOME to 741741
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-6 border-t border-slate-800/80 flex flex-col sm:flex-row gap-2 justify-between items-center">
                <span className="text-xs text-slate-500">
                  Thank you for traveling this path. Peace to you.
                </span>
                <button
                  onClick={() => {
                    setGameState("intro");
                    setGroundedItems([]);
                    setBreathCycles(0);
                    setMemories(memoryPool);
                    setSelectedMemoryId(null);
                    setProcessedMemoriesCount(0);
                    setJournalText("");
                    setChatMessages([
                      {
                        sender: "friend",
                        text: "Hey! Just wanted to check in. I've missed hanging out with you lately. How are you holding up?",
                      },
                    ]);
                    setChatStep(0);
                    setPlantedSeeds([]);
                    setPtgPoints({
                      personalStrength: 0,
                      newPossibilities: 0,
                      relationships: 0,
                      appreciationOfLife: 0,
                      existentialChange: 0,
                    });
                  }}
                  className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-all flex items-center gap-1.5"
                >
                  <RotateCcw className="w-4 h-4" /> Restart Journey
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Footer / Copyright */}
      <footer className="w-full max-w-4xl mx-auto px-4 py-4 text-center border-t border-slate-800 mt-6">
        <p className="text-[10px] text-slate-500">
          Created with deep care for mental wellness & recovery. Inspired by
          Judith Herman, M.D. (1992) and Tedeschi & Calhoun (1996).
        </p>
      </footer>
    </div>
  );
}
