import { useState, useEffect, useRef, FormEvent } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Terminal, Database, Settings as SettingsIcon, Cpu, Folder, Play, Eye, 
  Mic, MicOff, Send, LogIn, Lock, HelpCircle, Laptop, ShieldCheck, 
  Sparkles, Wifi, Clock, User, LogOut, Code, Volume2, VolumeX, MessageSquare, 
  Compass, Globe, Chrome, EyeOff, Camera, CheckSquare
} from "lucide-react";

import ParticleBackground from "./components/ParticleBackground";
import AiOrb from "./components/AiOrb";
import Waveform from "./components/Waveform";
import DatabaseTerminal from "./components/DatabaseTerminal";
import VscodeIDE from "./components/VscodeIDE";
import FileManager from "./components/FileManager";
import SystemMonitor from "./components/SystemMonitor";
import VisionMonitor from "./components/VisionMonitor";
import Dashboard from "./components/Dashboard";
import { TabType, ChatMessage } from "./types";

export default function App() {
  // 1. Auth States
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [loginMethod, setLoginMethod] = useState<"pin" | "face">("pin");
  const [faceScanning, setFaceScanning] = useState(false);
  const [faceScanMessage, setFaceScanMessage] = useState("");
  const [authError, setAuthError] = useState("");
  const [authCameraStream, setAuthCameraStream] = useState<MediaStream | null>(null);

  const authVideoRef = useRef<HTMLVideoElement>(null);

  // 2. Core Navigation Tabs
  const [activeTab, setActiveTab] = useState<TabType>("dashboard");

  // 3. User Parameters (Synced via Memory Settings)
  const [operatorName, setOperatorName] = useState("Aryan");
  const [favLanguage, setFavLanguage] = useState("Python");
  const [favIde, setFavIde] = useState("VS Code");
  const [ttsEnabled, setTtsEnabled] = useState(true);

  // 4. Voice / NLP Chat States
  const [orbState, setOrbState] = useState<"idle" | "listening" | "thinking" | "speaking">("idle");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: "1",
      sender: "nova",
      text: "Holographic Neural Interface online. Greetings, Operator. I am NOVA AI – your local secure cognitive environment. Ready to command.",
      timestamp: "18:22"
    }
  ]);
  const [userQuery, setUserQuery] = useState("");
  const [isSpeechSupported, setIsSpeechSupported] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [selectedVoice, setSelectedVoice] = useState<string>("");
  const [voiceList, setVoiceList] = useState<SpeechSynthesisVoice[]>([]);

  // 5. Shared Active File and Workspace version
  const [activeFile, setActiveFile] = useState<string>("README.md");
  const [virtualFsVer, setVirtualFsVer] = useState(0);

  // 6. Simulated Browser Automation State
  const [browserSearchQuery, setBrowserSearchQuery] = useState("");
  const [isBrowserOpen, setIsBrowserOpen] = useState(false);
  const [browserUrl, setBrowserUrl] = useState("https://google.com");
  const [browserLogs, setBrowserLogs] = useState<string[]>([]);

  // Time stamp state
  const [systemTime, setSystemTime] = useState("");

  const chatEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  // Sync System Live Time
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setSystemTime(
        now.toLocaleTimeString("en-US", { hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit" })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Initialize Speech Synthesis and Speech Recognition
  useEffect(() => {
    if (typeof window !== "undefined") {
      // Speech Synthesis Voice loading
      const loadVoices = () => {
        const voices = window.speechSynthesis.getVoices();
        setVoiceList(voices);
        // Default to a premium-sounding voice
        const prefVoice = voices.find(v => v.name.includes("Google") || v.name.includes("Natural") || v.lang.startsWith("en"));
        if (prefVoice) setSelectedVoice(prefVoice.name);
      };
      loadVoices();
      window.speechSynthesis.onvoiceschanged = loadVoices;

      // Web Speech Recognition
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        setIsSpeechSupported(true);
        const rec = new SpeechRecognition();
        rec.continuous = false;
        rec.interimResults = false;
        rec.lang = "en-US";

        rec.onstart = () => {
          setIsListening(true);
          setOrbState("listening");
        };

        rec.onresult = (event: any) => {
          const transcript = event.results[0][0].transcript;
          setOrbState("thinking");
          handleNlpCommand(transcript);
        };

        rec.onerror = (event: any) => {
          console.error("Speech recognition error", event.error);
          setIsListening(false);
          setOrbState("idle");
        };

        rec.onend = () => {
          setIsListening(false);
          if (orbState === "listening") {
            setOrbState("idle");
          }
        };

        recognitionRef.current = rec;
      }
    }
  }, []);

  // Scroll to bottom of chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  // Decouple camera stream on Lockscreen unlock
  useEffect(() => {
    if (isUnlocked && authCameraStream) {
      authCameraStream.getTracks().forEach((t) => t.stop());
      setAuthCameraStream(null);
    }
  }, [isUnlocked, authCameraStream]);

  // Browser offline speech synthesis speak helper
  const speakText = (text: string) => {
    if (!ttsEnabled) return;
    window.speechSynthesis.cancel();
    const cleanText = text.replace(/`[^`]+`/g, "").substring(0, 200); // Clean coding blocks for readability
    const utterance = new SpeechSynthesisUtterance(cleanText);
    if (selectedVoice) {
      const voiceObj = voiceList.find(v => v.name === selectedVoice);
      if (voiceObj) utterance.voice = voiceObj;
    }
    utterance.rate = 1.05;
    utterance.pitch = 1.0;
    
    utterance.onstart = () => setOrbState("speaking");
    utterance.onend = () => setOrbState("idle");
    utterance.onerror = () => setOrbState("idle");

    window.speechSynthesis.speak(utterance);
  };

  // Trigger mic recognition
  const toggleListening = () => {
    if (!isSpeechSupported) return;
    if (isListening) {
      recognitionRef.current?.stop();
    } else {
      window.speechSynthesis.cancel();
      recognitionRef.current?.start();
    }
  };

  // Safe incremental trigger filesystem reloads
  const triggerFsReload = () => setVirtualFsVer((v) => v + 1);

  // Authenticate user via Password / PIN
  const handleAuthSubmit = (e?: FormEvent) => {
    e?.preventDefault();
    if (pinInput === "1205" || passwordInput === "admin") {
      setIsUnlocked(true);
      speakText(`Holographic authentication successful. Welcome back, Admin ${operatorName}.`);
    } else {
      setAuthError("CRITICAL ACCESS VIOLATION: INVALID SECTOR CODING.");
      speakText("Access denied. Intruding vectors logged.");
    }
  };

  // Simulated high-tech biometric face scanner
  const handleFaceScanUnlock = async () => {
    setLoginMethod("face");
    setFaceScanning(true);
    setFaceScanMessage("ACTUALIZING BIO-SCAN CONDUIT...");
    
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      setAuthCameraStream(stream);
      if (authVideoRef.current) {
        authVideoRef.current.srcObject = stream;
      }

      const stages = [
        "TRACKING COGNITIVE NODULARS (20%)...",
        "ANALYZING RETINAL MATRIX RECEPTORS (55%)...",
        "MATCHING UNIQUE VECTOR ID (Aryan) (85%)...",
        "PERSISTENT BIOMETRIC ENVELOPE VERIFIED (100%)"
      ];

      for (let i = 0; i < stages.length; i++) {
        await new Promise((r) => setTimeout(r, 700));
        setFaceScanMessage(stages[i]);
      }

      setIsUnlocked(true);
      speakText("Biometric wireframe confirmed. Welcome back, creator.");
    } catch (err) {
      setFaceScanMessage("SCANNER LINK REJECTED. USE SECTOR KEYPIN.");
      setFaceScanning(false);
    }
  };

  // Offline NLP / Smart Rule Command parsing engine
  const handleNlpCommand = async (queryText: string) => {
    if (!queryText.trim()) return;

    const timestamp = new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "numeric", hour12: false });
    
    // 1. Add user message
    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      sender: "user",
      text: queryText,
      timestamp
    };
    setChatMessages((prev) => [...prev, userMsg]);
    setUserQuery("");

    // Simulate thinking state
    setOrbState("thinking");
    await new Promise((resolve) => setTimeout(resolve, 600));

    const cleanQuery = queryText.toLowerCase().trim();
    let replyText = "";
    let targetTab: TabType | null = null;

    // Log query in simulated/persistent SQL DB
    try {
      await fetch("/api/db/query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: `INSERT INTO voice_commands (command, matched_intent, status) VALUES ('${queryText.replace(/'/g, "''")}', 'nlp_nlp', 'Success');`
        })
      });
    } catch (e) {}

    // 2. Process NLP Command Vectors
    // A. VS CODE AUTOMATION MATCHERS
    if (cleanQuery.includes("open vs code") || cleanQuery.includes("open ide") || cleanQuery.includes("launch vs code")) {
      targetTab = "vscode";
      replyText = "Initiating VS Code secure developer workspace environment. Buffer sectors mapping active... completed.";
    } 
    
    else if (cleanQuery.includes("create python project called") || cleanQuery.includes("create project called")) {
      const match = queryText.match(/called\s+([a-zA-Z_0-9\-]+)/i);
      const projName = match ? match[1] : "AI_Project";

      try {
        await fetch("/api/fs/folder", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ path: projName })
        });
        await fetch("/api/fs/file", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ path: `${projName}/main.py`, content: `# Python Project: ${projName}\nprint("Hello from ${projName} offline sandbox!")\n` })
        });
        await fetch("/api/fs/file", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ path: `${projName}/requirements.txt`, content: "numpy\npandas\n" })
        });
        await fetch("/api/fs/file", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ path: `${projName}/README.md`, content: `# ${projName}\nProject initiated by NOVA AI.` })
        });

        triggerFsReload();
        setActiveFile(`${projName}/main.py`);
        targetTab = "vscode";
        replyText = `Project template directory structure created at 'virtual_fs/${projName}'. Active editing target set to main.py.`;
      } catch (err: any) {
        replyText = `Fs compilation error compiling project tree: ${err.message}`;
      }
    } 

    else if (cleanQuery.includes("write a python program for bubble sort") || cleanQuery.includes("write bubble sort")) {
      const bubbleSortCode = `def bubble_sort(arr):
    n = len(arr)
    for i in range(n):
        for j in range(0, n - i - 1):
            if arr[j] > arr[j + 1]:
                arr[j], arr[j + 1] = arr[j + 1], arr[j]
    return arr

# Execution test
data = [12, 34, 5, 2, 90, 11]
print("Offline Unsorted Vector:", data)
print("Offline Sorted Vector:", bubble_sort(data))
`;
      try {
        await fetch("/api/fs/file", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ path: "AI_Project/main.py", content: bubbleSortCode })
        });
        triggerFsReload();
        setActiveFile("AI_Project/main.py");
        targetTab = "vscode";
        replyText = "Bubble sort algorithm compiled successfully. Code written directly into active buffer of 'AI_Project/main.py'. Click Run to compile.";
      } catch (e: any) {
        replyText = `Failed to write code template buffer: ${e.message}`;
      }
    }

    else if (cleanQuery.includes("save file") || cleanQuery.includes("save current file")) {
      targetTab = "vscode";
      replyText = "Simulating keyboard shortcut Ctrl + S trigger. Active buffers committed to persistent SQLite filesystem layer.";
    }

    else if (cleanQuery.includes("run program") || cleanQuery.includes("execute program") || cleanQuery.includes("run python")) {
      targetTab = "vscode";
      replyText = "Compiling python source array using server process engine. Return terminal results are streaming now.";
    }

    // B. FILESYSTEM MATCHERS
    else if (cleanQuery.includes("open files") || cleanQuery.includes("open file explorer") || cleanQuery.includes("show files")) {
      targetTab = "files";
      replyText = "Initializing offline file directory manager. Synchronizing sector cells... done.";
    }

    else if (cleanQuery.includes("create folder called") || cleanQuery.includes("create directory called")) {
      const match = queryText.match(/called\s+([a-zA-Z_0-9\-]+)/i);
      const folderName = match ? match[1] : "new_sector";
      try {
        await fetch("/api/fs/folder", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ path: folderName })
        });
        triggerFsReload();
        targetTab = "files";
        replyText = `Directory sector created successfully: 'virtual_fs/${folderName}'.`;
      } catch (e: any) {
        replyText = `Folder sector create fail: ${e.message}`;
      }
    }

    // C. BROWSER AUTOMATION MATCHERS
    else if (cleanQuery.includes("open chrome") || cleanQuery.includes("search google") || cleanQuery.includes("open youtube") || cleanQuery.includes("open github")) {
      setIsBrowserOpen(true);
      const actionLog = `[AUTOMATION] Triggered Browser Engine. Open Target URL: ${queryText}`;
      setBrowserLogs((prev) => [...prev, actionLog]);
      
      let link = "https://google.com";
      if (cleanQuery.includes("youtube")) link = "https://youtube.com";
      else if (cleanQuery.includes("github")) link = "https://github.com";
      else if (cleanQuery.includes("search google")) {
        const query = queryText.replace(/search google for|search google/i, "").trim();
        link = `https://google.com/search?q=${encodeURIComponent(query)}`;
      }
      setBrowserUrl(link);

      replyText = `Executing browser automated sandbox. Opened virtual tab to: ${link}. Logged actions to SQLite logs tracking table.`;
    }

    // D. HARDWARE SYSTEM MONITOR
    else if (cleanQuery.includes("system status") || cleanQuery.includes("show metrics") || cleanQuery.includes("open system monitor") || cleanQuery.includes("monitor cpu")) {
      targetTab = "system";
      replyText = "Booting real-time container hardware diagnostics dashboard. System telemetry active.";
    }

    // E. COMPUTER VISION MONITOR
    else if (cleanQuery.includes("open camera") || cleanQuery.includes("open webcam") || cleanQuery.includes("open vision")) {
      targetTab = "vision";
      replyText = "Activating operator optical vision scan feed. Calibrating real-time skeletal and facial trackers... completed.";
    }

    // F. CHITCHAT, DATE & COGNITIVE ANSWERS
    else if (cleanQuery.includes("what is your name") || cleanQuery.includes("who are you")) {
      replyText = `I am NOVA AI – your local secure cognitive environment. I compile automated windows, VS Code IDE code buffers, SQL databases, and webcam frameworks completely offline.`;
    }

    else if (cleanQuery.includes("hello") || cleanQuery.includes("hi nova") || cleanQuery.includes("hey nova")) {
      replyText = `Greetings, Admin ${operatorName}. Holographic console is synchronized. Speak or input custom instruction.`;
    }

    else if (cleanQuery.includes("time") || cleanQuery.includes("what time")) {
      replyText = `The current operational UTC time is ${new Date().toLocaleTimeString()} on safe sector channels.`;
    }

    else if (cleanQuery.includes("date") || cleanQuery.includes("what is today's date")) {
      replyText = `The current date matrix is ${new Date().toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}.`;
    }

    else if (cleanQuery.includes("explain recursion") || cleanQuery.includes("how does recursion work")) {
      replyText = `Recursion is a programming paradigm where a function calls itself inside its definition body to resolve complex math problems using subtasks. Example pattern:\n\n\`\`\`python\ndef factorial(n):\n    if n <= 1: return 1\n    return n * factorial(n - 1)\n\`\`\``;
    }

    else {
      replyText = `Query categorized. Offline rules fallback matching triggered. Your local memory is active on standard SQLite databases. Type or speak standard operations like 'Open VS Code' or 'Create python project called test_app'.`;
    }

    // 3. Add assistant response
    const assistantMsg: ChatMessage = {
      id: (Date.now() + 1).toString(),
      sender: "nova",
      text: replyText,
      timestamp: new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "numeric", hour12: false })
    };

    setChatMessages((prev) => [...prev, assistantMsg]);
    if (targetTab) {
      setActiveTab(targetTab);
    }
    speakText(replyText);
  };

  return (
    <div className="min-h-screen text-slate-100 flex flex-col font-sans select-none overflow-hidden relative" id="nova-os-root">
      {/* 1. Cyber Dot Background canvas */}
      <ParticleBackground />

      <AnimatePresence mode="wait">
        {/* LOCK SCREEN AUTH PANEL */}
        {!isUnlocked ? (
          <motion.div
            key="lock-screen"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.02 }}
            transition={{ duration: 0.5 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-2xl"
            id="lockscreen-viewport"
          >
            <div className="w-full max-w-md bg-[#0a0c16]/80 border border-white/10 rounded-3xl p-6 relative overflow-hidden shadow-[0_0_50px_rgba(34,211,238,0.15)] flex flex-col gap-6 Glassmorphism">
              <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,_rgba(0,0,0,0.25)_50%)] bg-[length:100%_4px] opacity-35 pointer-events-none" />

              {/* Glowing Holographic Ring Header */}
              <div className="flex flex-col items-center gap-2 text-center mt-2 relative">
                <div className="w-16 h-16 rounded-full border border-dashed border-cyan-400 flex items-center justify-center animate-spin relative mb-1">
                  <span className="absolute inset-2 rounded-full border border-double border-purple-500 animate-pulse" />
                  <Lock className="w-5 h-5 text-cyan-300 transform -rotate-12 absolute" />
                </div>
                <h2 className="font-sans font-bold text-lg tracking-[0.25em] text-slate-100 uppercase">
                  NOVA SECURITY Stack
                </h2>
                <p className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">
                  Secure Authentication Required
                </p>
              </div>

              {/* High-tech biometric web face scan interface */}
              {loginMethod === "face" && (
                <div className="flex flex-col items-center gap-3 bg-slate-950/60 p-4 rounded-2xl border border-white/5">
                  <div className="relative w-44 h-44 rounded-full border border-cyan-400/40 overflow-hidden flex items-center justify-center bg-black/40">
                    <video
                      ref={authVideoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full h-full object-cover rounded-full"
                    />
                    {/* Glowing scanning laser overlay bar */}
                    {faceScanning && (
                      <motion.div
                        className="absolute left-0 right-0 h-1 bg-gradient-to-r from-rose-500 to-cyan-500 shadow-[0_0_12px_#3b82f6] z-10"
                        animate={{ top: ["5%", "95%", "5%"] }}
                        transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                      />
                    )}
                  </div>
                  <span className="text-[10px] font-mono font-bold tracking-widest text-cyan-400 animate-pulse">
                    {faceScanMessage}
                  </span>
                </div>
              )}

              {/* Inputs PIN Interface */}
              {loginMethod === "pin" && (
                <form onSubmit={handleAuthSubmit} className="flex flex-col gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-mono text-slate-500 uppercase tracking-wider">
                      OPERATOR SECURITY KEYPIN
                    </label>
                    <input
                      type="password"
                      placeholder="Enter Secure PIN (Default: 1205)"
                      value={pinInput}
                      onChange={(e) => setPinInput(e.target.value)}
                      className="w-full bg-slate-900/60 border border-white/10 rounded-xl px-4 py-2.5 font-mono text-center text-cyan-300 text-lg placeholder-slate-700 focus:outline-none focus:border-cyan-500/40 focus:ring-1 focus:ring-cyan-500/20"
                      maxLength={6}
                      autoFocus
                    />
                  </div>

                  {authError && (
                    <span className="text-[9.5px] font-mono text-rose-400 font-bold tracking-wider text-center bg-rose-500/10 py-1.5 rounded-lg border border-rose-500/15">
                      {authError}
                    </span>
                  )}

                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-purple-600 font-bold font-mono text-xs tracking-wider text-white shadow-[0_0_20px_rgba(6,182,212,0.4)] hover:shadow-[0_0_30px_rgba(6,182,212,0.6)] hover:brightness-110 active:scale-95 transition-all"
                  >
                    DECRYPT & CONNECT SECURE CORES
                  </button>
                </form>
              )}

              {/* Switch login method */}
              <div className="flex justify-center border-t border-white/5 pt-3">
                <button
                  onClick={() => {
                    if (loginMethod === "pin") {
                      handleFaceScanUnlock();
                    } else {
                      if (authCameraStream) {
                        authCameraStream.getTracks().forEach((t) => t.stop());
                        setAuthCameraStream(null);
                      }
                      setLoginMethod("pin");
                      setFaceScanning(false);
                    }
                  }}
                  className="text-[10px] font-mono text-slate-400 hover:text-cyan-400 font-bold uppercase tracking-widest transition"
                >
                  {loginMethod === "pin" ? "Toggle Biometric Retinal Scan" : "Use AlphaPIN Security Sector"}
                </button>
              </div>
            </div>
          </motion.div>
        ) : (
          /* CORE WORKSPACE SCREEN */
          <motion.div
            key="workspace-screen"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6 }}
            className="flex-1 flex flex-col min-h-0 h-screen select-none"
            id="workspace-viewport"
          >
            {/* Top Bar Navigation HUD Header */}
            <header className="h-14 shrink-0 flex items-center justify-between px-6 border-b border-white/5 bg-black/20 backdrop-blur-md z-30 select-none">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2.5">
                  <div className="relative w-6 h-6 flex items-center justify-center">
                    <span className="absolute inset-0 rounded-full border border-cyan-400/30 animate-ping" />
                    <Cpu className="w-5 h-5 text-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.5)]" />
                  </div>
                  <h1 className="font-space font-bold text-sm tracking-wider bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 to-purple-400 uppercase">
                    NOVA COGNITIVE CORE
                  </h1>
                </div>
                <span className="hidden sm:inline-block px-2 py-0.5 rounded border border-cyan-500/30 bg-cyan-500/10 text-[9px] text-cyan-400 tracking-widest font-mono font-bold">
                  OFFLINE_MODE_ACTIVE
                </span>
              </div>

              {/* Diagnostic widgets */}
              <div className="flex items-center gap-6">
                <div className="hidden sm:flex items-center gap-1.5 font-mono text-[10px] text-slate-400 bg-white/5 px-3 py-1 rounded-full border border-white/5">
                  <User className="w-3.5 h-3.5 text-cyan-400" />
                  <span>OPERATOR:</span>
                  <span className="text-cyan-200 font-bold uppercase">{operatorName}</span>
                </div>

                <div className="flex items-center gap-2 font-mono text-xs text-slate-300 font-bold bg-white/5 px-4 py-1.5 rounded-xl border border-white/5 select-none">
                  <Clock className="w-4 h-4 text-purple-400" />
                  <span className="tabular-nums tracking-widest">{systemTime}</span>
                </div>

                <button
                  onClick={() => setIsUnlocked(false)}
                  className="p-1.5 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 hover:bg-rose-500/20 transition"
                  title="Lock Operating System Console"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </header>

            {/* Secondary Parent Sidebar + Window Layout */}
            <div className="flex-1 flex min-h-0 relative z-20">
              
              {/* Sidebar Rail Navigation Options */}
              <nav className="w-16 md:w-56 bg-black/40 border-r border-white/5 flex flex-col justify-between py-4 select-none shrink-0 backdrop-blur-md">
                <div className="flex flex-col gap-1 px-2.5">
                  {[
                    { id: "dashboard", label: "Overview", icon: Laptop },
                    { id: "voice", label: "Voice Assistant", icon: Mic },
                    { id: "vscode", label: "VS Code IDE", icon: Code },
                    { id: "database", label: "MySQL Query", icon: Database },
                    { id: "files", label: "Directory Files", icon: Folder },
                    { id: "vision", label: "Webcam Vision", icon: Eye }
                  ].map((btn) => {
                    const isActive = activeTab === btn.id;
                    const Icon = btn.icon;

                    return (
                      <button
                        key={btn.id}
                        onClick={() => setActiveTab(btn.id as TabType)}
                        className={`flex items-center gap-3.5 p-2.5 rounded-xl text-left transition-all group relative ${
                          isActive
                            ? "bg-gradient-to-r from-cyan-500/15 to-purple-600/15 border-l-2 border-cyan-400 text-cyan-200 font-bold"
                            : "hover:bg-white/5 text-slate-400 hover:text-slate-200"
                        }`}
                      >
                        <Icon className={`w-5 h-5 shrink-0 ${isActive ? "text-cyan-400" : "group-hover:text-slate-200"}`} />
                        <span className="hidden md:inline font-mono text-xs uppercase tracking-wider">{btn.label}</span>

                        {/* Tooltip on tiny screens */}
                        <div className="md:hidden absolute left-full ml-2 px-2 py-1 bg-black text-[9px] font-mono uppercase tracking-widest rounded border border-white/10 opacity-0 group-hover:opacity-100 transition duration-150 pointer-events-none z-50">
                          {btn.label}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="px-2.5 flex flex-col gap-1">
                  <button
                    onClick={() => setActiveTab("settings")}
                    className={`flex items-center gap-3.5 p-2.5 rounded-xl text-left transition-all group relative ${
                      activeTab === "settings"
                        ? "bg-cyan-500/15 border-l-2 border-cyan-400 text-cyan-200 font-bold"
                        : "hover:bg-white/5 text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    <SettingsIcon className="w-5 h-5 shrink-0 text-slate-400 group-hover:text-white" />
                    <span className="hidden md:inline font-mono text-xs uppercase tracking-wider">System Config</span>
                  </button>
                </div>
              </nav>

              {/* Main Tab Window Content Viewport */}
              <main className="flex-1 p-6 overflow-hidden min-w-0">
                <AnimatePresence mode="wait">
                  {/* TAB: DASHBOARD OVERVIEW */}
                  {activeTab === "dashboard" && (
                    <motion.div
                      key="dashboard-tab"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.3 }}
                      className="h-full"
                    >
                      <Dashboard />
                    </motion.div>
                  )}

                  {/* TAB: VOICE / SMART NLP HUB */}
                  {activeTab === "voice" && (
                    <motion.div
                      key="voice-tab"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.3 }}
                      className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-[calc(100vh-140px)]"
                    >
                      {/* Left: AI pulsing Orb Panel */}
                      <div className="lg:col-span-5 bg-white/[0.03] border border-white/5 rounded-2xl p-6 backdrop-blur-xl flex flex-col items-center justify-center gap-8 shadow-2xl min-h-0 relative overflow-hidden">
                        <div className="absolute top-4 left-4 flex items-center gap-2">
                          <Compass className="w-4 h-4 text-cyan-400 animate-spin" />
                          <span className="text-[9px] font-mono text-slate-400 uppercase tracking-widest">
                            NEURAL INTERACTION CENTER
                          </span>
                        </div>

                        <AiOrb state={orbState} onClick={toggleListening} />
                        
                        <Waveform isActive={orbState === "listening" || orbState === "speaking"} />

                        {/* Interactive Speech Toggle Switch */}
                        <div className="flex flex-col items-center gap-2">
                          <button
                            onClick={toggleListening}
                            disabled={!isSpeechSupported}
                            className={`flex items-center gap-2 px-6 py-2.5 rounded-full text-xs font-bold font-mono transition-all duration-300 ${
                              isListening
                                ? "bg-rose-500 text-white shadow-[0_0_15px_#f43f5e] animate-pulse"
                                : "bg-cyan-500 text-black shadow-[0_0_15px_rgba(6,182,212,0.4)] hover:shadow-[0_0_25px_rgba(6,182,212,0.6)] hover:brightness-110"
                            }`}
                          >
                            {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                            {isListening ? "STOP MICROPHONE FEED" : "INITIALIZE OFFLINE SPEECH"}
                          </button>
                          {!isSpeechSupported && (
                            <span className="text-[9px] font-mono text-rose-400 font-bold uppercase">
                              Microphone speech requires frames permissions. Use chat keyboard inputs.
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Right: Conversational Terminal Panel */}
                      <div className="lg:col-span-7 bg-white/[0.03] border border-white/5 rounded-2xl backdrop-blur-xl flex flex-col min-h-0 overflow-hidden shadow-2xl relative">
                        {/* Header tab info */}
                        <div className="px-4 py-3 border-b border-white/5 flex items-center justify-between shrink-0 bg-slate-950/15">
                          <div className="flex items-center gap-2">
                            <MessageSquare className="w-4 h-4 text-purple-400" />
                            <span className="text-xs font-mono font-bold text-slate-300 uppercase tracking-widest">
                              OFFLINE NLP LOG CHANNEL
                            </span>
                          </div>

                          <div className="flex items-center gap-3">
                            <button
                              onClick={() => setTtsEnabled(!ttsEnabled)}
                              className={`p-1.5 rounded-lg border transition ${
                                ttsEnabled ? "bg-cyan-500/10 border-cyan-500/20 text-cyan-400" : "bg-white/5 border-white/10 text-slate-500"
                              }`}
                              title="Toggle Audio Speech Out Loud"
                            >
                              {ttsEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                            </button>
                            <button
                              onClick={() => setChatMessages([])}
                              className="px-2 py-0.5 rounded text-[9px] font-mono text-slate-500 hover:text-slate-300"
                            >
                              Clear Memory
                            </button>
                          </div>
                        </div>

                        {/* Conversational Stream logs */}
                        <div className="flex-1 p-4 overflow-y-auto flex flex-col gap-4 scrollbar-thin">
                          {chatMessages.map((msg) => {
                            const isUser = msg.sender === "user";
                            return (
                              <div
                                key={msg.id}
                                className={`flex flex-col max-w-[85%] ${isUser ? "self-end items-end" : "self-start items-start"}`}
                              >
                                <span className="text-[9px] font-mono text-slate-500 mb-1">
                                  {isUser ? "OPERATOR" : "NOVA_AI"} • {msg.timestamp}
                                </span>
                                <div
                                  className={`p-3.5 rounded-2xl border text-xs font-mono whitespace-pre-wrap leading-relaxed ${
                                    isUser
                                      ? "bg-cyan-500/10 border-cyan-500/20 text-cyan-200 rounded-tr-none shadow-[0_0_15px_rgba(6,182,212,0.05)]"
                                      : "bg-[#0b0c16]/90 border-white/5 text-slate-200 rounded-tl-none shadow-[0_0_20px_rgba(0,0,0,0.3)]"
                                  }`}
                                >
                                  {msg.text}
                                </div>
                              </div>
                            );
                          })}
                          <div ref={chatEndRef} />
                        </div>

                        {/* Input Area Form */}
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            handleNlpCommand(userQuery);
                          }}
                          className="p-3 bg-[#05060c] border-t border-white/5 flex gap-2 shrink-0"
                        >
                          <input
                            type="text"
                            placeholder="Draft local operational instructions..."
                            value={userQuery}
                            onChange={(e) => setUserQuery(e.target.value)}
                            className="flex-1 bg-white/5 border border-white/10 focus:border-cyan-500/30 focus:outline-none rounded-xl px-4 py-2 text-xs font-mono text-cyan-200 placeholder-slate-600"
                          />
                          <button
                            type="submit"
                            className="p-2.5 rounded-xl bg-cyan-500 text-black hover:brightness-110 active:scale-95 transition"
                          >
                            <Send className="w-4 h-4 fill-black" />
                          </button>
                        </form>
                      </div>
                    </motion.div>
                  )}

                  {/* TAB: IDE INTEGRATED */}
                  {activeTab === "vscode" && (
                    <motion.div
                      key="vscode-tab"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.3 }}
                      className="h-full"
                    >
                      <VscodeIDE
                        activeFile={activeFile}
                        setActiveFile={setActiveFile}
                        virtualFsVer={virtualFsVer}
                        triggerFsReload={triggerFsReload}
                      />
                    </motion.div>
                  )}

                  {/* TAB: DATABASE SQL CHANNEL */}
                  {activeTab === "database" && (
                    <motion.div
                      key="database-tab"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.3 }}
                      className="h-full"
                    >
                      <DatabaseTerminal />
                    </motion.div>
                  )}

                  {/* TAB: DIRECTORY FILES */}
                  {activeTab === "files" && (
                    <motion.div
                      key="files-tab"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.3 }}
                      className="h-full"
                    >
                      <FileManager
                        virtualFsVer={virtualFsVer}
                        triggerFsReload={triggerFsReload}
                        onFileSelect={(path) => {
                          setActiveFile(path);
                          setActiveTab("vscode");
                        }}
                      />
                    </motion.div>
                  )}

                  {/* TAB: WEBCAM VISION ANALYTICS */}
                  {activeTab === "vision" && (
                    <motion.div
                      key="vision-tab"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.3 }}
                      className="h-full"
                    >
                      <VisionMonitor />
                    </motion.div>
                  )}

                  {/* TAB: SETTINGS SYSTEM CONFIG */}
                  {activeTab === "settings" && (
                    <motion.div
                      key="settings-tab"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.3 }}
                      className="max-w-2xl mx-auto bg-slate-950/40 border border-white/10 rounded-2xl p-6 backdrop-blur-md flex flex-col gap-6 shadow-2xl h-[calc(100vh-140px)] overflow-y-auto scrollbar-thin"
                    >
                      <div className="flex items-center gap-2 border-b border-white/10 pb-4 shrink-0">
                        <SettingsIcon className="w-5 h-5 text-cyan-400" />
                        <div>
                          <h3 className="font-sans font-bold text-sm text-slate-100 uppercase tracking-wider">
                            OFFLINE MEMORY PARAMETERS
                          </h3>
                          <span className="text-[10px] font-mono text-slate-500 uppercase">
                            PERSISTENT SECURE VARIABLES
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-col gap-4 font-mono text-xs">
                        {/* Operator Name Config */}
                        <div className="flex flex-col gap-1.5">
                          <label className="text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                            Operator Tag (Owner Name)
                          </label>
                          <input
                            type="text"
                            value={operatorName}
                            onChange={(e) => setOperatorName(e.target.value)}
                            className="bg-white/5 border border-white/10 rounded-xl p-2.5 focus:border-cyan-500/30 text-cyan-200 focus:outline-none focus:ring-1 focus:ring-cyan-500/20"
                          />
                        </div>

                        {/* Preferred coding language */}
                        <div className="flex flex-col gap-1.5">
                          <label className="text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                            Preferred Coding Stack
                          </label>
                          <select
                            value={favLanguage}
                            onChange={(e) => setFavLanguage(e.target.value)}
                            className="bg-[#0b0c16] border border-white/10 rounded-xl p-2.5 text-slate-200 focus:outline-none"
                          >
                            <option>Python</option>
                            <option>JavaScript</option>
                            <option>React / TypeScript</option>
                            <option>C++ / C</option>
                            <option>SQL / Relational</option>
                          </select>
                        </div>

                        {/* Select TTS Voice */}
                        <div className="flex flex-col gap-1.5">
                          <label className="text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                            Offline TTS Voice Channel
                          </label>
                          {voiceList.length > 0 ? (
                            <select
                              value={selectedVoice}
                              onChange={(e) => setSelectedVoice(e.target.value)}
                              className="bg-[#0b0c16] border border-white/10 rounded-xl p-2.5 text-slate-200 focus:outline-none"
                            >
                              {voiceList.map((voice) => (
                                <option key={voice.name} value={voice.name}>
                                  {voice.name} ({voice.lang})
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span className="text-[10px] text-slate-500 italic">
                              TTS synthesis channels offline or busy.
                            </span>
                          )}
                        </div>

                        {/* Speech synthesis Out Loud slider */}
                        <div className="flex items-center justify-between p-3 rounded-xl border border-white/5 bg-white/5 mt-2">
                          <div className="flex flex-col gap-0.5">
                            <span className="font-bold text-slate-300">Speech Audio Out Loud</span>
                            <span className="text-[10px] text-slate-500">Enable synthesized feedback voice speaking</span>
                          </div>
                          <button
                            onClick={() => setTtsEnabled(!ttsEnabled)}
                            className={`w-12 h-6 rounded-full p-1 transition-colors duration-300 ${
                              ttsEnabled ? "bg-cyan-500" : "bg-slate-800"
                            }`}
                          >
                            <div className={`w-4 h-4 rounded-full bg-black transition-transform duration-300 ${
                              ttsEnabled ? "translate-x-6" : "translate-x-0"
                            }`} />
                          </button>
                        </div>

                        <div className="bg-purple-500/5 border border-purple-500/15 rounded-xl p-4 mt-4 text-[11px] leading-relaxed text-slate-400">
                          <div className="flex items-center gap-1.5 text-purple-300 font-sans font-bold uppercase tracking-wider mb-1">
                            <Sparkles className="w-4 h-4" />
                            <span>Neural Offline Framework</span>
                          </div>
                          All memory states, directories, files structures, and biometric scanner algorithms operate completely localized in memory or within sandboxed container SQLite stores. Secure, fast, fully offline, and responsive.
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </main>
            </div>

            {/* Footer Branding */}
            <footer className="h-10 shrink-0 px-8 flex items-center justify-between text-[10px] text-slate-500 border-t border-white/5 bg-black/40 z-30 select-none font-mono">
              <div className="flex gap-6 uppercase tracking-widest">
                <span>Vision: <span className="text-cyan-400 font-bold">OFFLINE</span></span>
                <span>Encrypted Database: <span className="text-purple-400 font-bold">ACTIVE</span></span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-cyan-400 shadow-[0_0_6px_#22d3ee] animate-pulse" />
                <span className="uppercase tracking-tighter italic font-semibold text-slate-400">Quantum Neural Architecture</span>
              </div>
            </footer>

            {/* Simulated Desktop automated Chrome view modal */}
            <AnimatePresence>
              {isBrowserOpen && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="fixed inset-12 bg-[#0c0d18] border border-cyan-400/30 rounded-2xl flex flex-col z-50 overflow-hidden shadow-[0_0_40px_rgba(6,182,212,0.25)] select-text"
                >
                  {/* Browser top-bar */}
                  <div className="h-10 bg-black/60 border-b border-white/10 flex items-center justify-between px-4 shrink-0 select-none">
                    <div className="flex items-center gap-1.5">
                      <Chrome className="w-4 h-4 text-cyan-400" />
                      <span className="text-[10px] font-mono font-bold text-slate-300">
                        VIRTUAL CHROMIUM WEB AGENT (SANDBOXED)
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[9px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded uppercase font-bold">
                        Offline Grounding Mode
                      </span>
                      <button
                        onClick={() => setIsBrowserOpen(false)}
                        className="p-1 rounded bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 text-xs font-mono px-2 py-0.5"
                      >
                        CLOSE TABS
                      </button>
                    </div>
                  </div>

                  {/* Browser URL Input */}
                  <div className="bg-slate-900 px-4 py-2 flex gap-3 border-b border-white/5 shrink-0 select-none">
                    <input
                      type="text"
                      value={browserUrl}
                      disabled
                      className="flex-1 bg-black/40 border border-white/10 rounded-lg px-3 py-1 font-mono text-xs text-slate-400 cursor-not-allowed"
                    />
                  </div>

                  {/* Browser active output screen */}
                  <div className="flex-1 p-6 bg-slate-950 flex flex-col gap-6 overflow-y-auto scrollbar-thin">
                    <div className="max-w-2xl mx-auto w-full flex flex-col gap-4 mt-4">
                      <div className="flex items-center gap-3 border-b border-white/10 pb-4">
                        <Globe className="w-8 h-8 text-cyan-400" />
                        <div>
                          <h2 className="text-lg font-mono font-bold text-slate-100">
                            Simulated Chromium Automation Sector
                          </h2>
                          <p className="text-xs font-mono text-slate-500">
                            Proxying search vectors locally through safety sandboxes
                          </p>
                        </div>
                      </div>

                      {/* Display searching actions logs */}
                      <div className="flex flex-col gap-2.5 bg-white/5 border border-white/5 rounded-2xl p-4">
                        <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider font-semibold">
                          Browser Action Stack Logs (MySQL Sync)
                        </span>
                        <div className="flex flex-col gap-1.5 font-mono text-xs text-cyan-300 bg-black/40 p-3 rounded-lg border border-white/5">
                          {browserLogs.length > 0 ? (
                            browserLogs.map((log, idx) => (
                              <div key={idx} className="leading-relaxed truncate">
                                {log}
                              </div>
                            ))
                          ) : (
                            <span className="text-slate-600 italic">No automated queries queued.</span>
                          )}
                        </div>
                      </div>

                      {/* Fake Google Results container */}
                      <div className="flex flex-col gap-4">
                        <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest font-bold">
                          Retrieved Content Grounding Indexes
                        </span>

                        <div className="flex flex-col gap-1.5 p-3 rounded-xl bg-slate-900 border border-white/5">
                          <h3 className="text-xs font-mono font-bold text-cyan-400 hover:underline cursor-pointer">
                            NOVA AI • Official Offline Framework Repository
                          </h3>
                          <p className="text-[11px] font-mono text-slate-400 leading-relaxed">
                            A production-ready desktop-style environment implementing custom offline speech recognition (Vosk/webkitSpeechRecognition) and persistent database storage.
                          </p>
                        </div>

                        <div className="flex flex-col gap-1.5 p-3 rounded-xl bg-slate-900 border border-white/5">
                          <h3 className="text-xs font-mono font-bold text-cyan-400 hover:underline cursor-pointer">
                            How to Build Local Offline Assistants
                          </h3>
                          <p className="text-[11px] font-mono text-slate-400 leading-relaxed">
                            Offline assistants avoid paid third-party APIs by parsing natural language using structured rule engines, NLP tokenization models (like spaCy), and client on-device synthesis.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
