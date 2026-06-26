import { useState, useEffect } from "react";
import { Clock, Play, Pause, RotateCcw, CheckSquare, Plus, Trash2, Calendar, AlertCircle, Bell, User } from "lucide-react";

export default function Dashboard() {
  // Pomodoro State
  const [pomoTime, setPomoTime] = useState(25 * 60);
  const [pomoActive, setPomoActive] = useState(false);
  const [pomoMode, setPomoMode] = useState<"work" | "break">("work");

  // Tasks State
  const [tasks, setTasks] = useState<Array<{ id: number; title: string; priority: string; done: boolean }>>([
    { id: 1, title: "Initialize Nova neural memory stack", priority: "High", done: true },
    { id: 2, title: "Integrate offline Vosk voice parser", priority: "Medium", done: false },
    { id: 3, title: "Configure local persistent SQLite layer", priority: "High", done: false }
  ]);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskPriority, setNewTaskPriority] = useState("Medium");

  // Alarms/Reminders state
  const [alarms, setAlarms] = useState<Array<{ id: number; text: string; time: string; active: boolean }>>([
    { id: 1, text: "Sync voice indexing parameters", time: "22:00", active: true }
  ]);
  const [newAlarmText, setNewAlarmText] = useState("");
  const [newAlarmTime, setNewAlarmTime] = useState("");

  // Pomodoro countdown timer logic
  useEffect(() => {
    let interval: any = null;
    if (pomoActive && pomoTime > 0) {
      interval = setInterval(() => {
        setPomoTime((prev) => prev - 1);
      }, 1000);
    } else if (pomoTime === 0) {
      setPomoActive(false);
      if (pomoMode === "work") {
        setPomoMode("break");
        setPomoTime(5 * 60);
        alert("Pomodoro Work Session complete! Take a virtual break.");
      } else {
        setPomoMode("work");
        setPomoTime(25 * 60);
        alert("Break complete! Resume your virtual coding sprint.");
      }
    }
    return () => clearInterval(interval);
  }, [pomoActive, pomoTime, pomoMode]);

  const formatPomoTime = () => {
    const mins = Math.floor(pomoTime / 60);
    const secs = pomoTime % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const toggleTask = (id: number) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t))
    );
  };

  const handleAddTask = () => {
    if (!newTaskTitle.trim()) return;
    setTasks((prev) => [
      ...prev,
      {
        id: Date.now(),
        title: newTaskTitle,
        priority: newTaskPriority,
        done: false
      }
    ]);
    setNewTaskTitle("");
  };

  const handleDeleteTask = (id: number) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  const handleAddAlarm = () => {
    if (!newAlarmText.trim() || !newAlarmTime) return;
    setAlarms((prev) => [
      ...prev,
      {
        id: Date.now(),
        text: newAlarmText,
        time: newAlarmTime,
        active: true
      }
    ]);
    setNewAlarmText("");
    setNewAlarmTime("");
  };

  const handleDeleteAlarm = (id: number) => {
    setAlarms((prev) => prev.filter((a) => a.id !== id));
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[calc(100vh-140px)] overflow-y-auto pr-1 scrollbar-thin" id="dashboard-viewport">
      {/* 1. Core Welcome & Pomodoro Clock Widget */}
      <div className="bg-white/[0.03] border border-white/5 rounded-2xl p-6 backdrop-blur-xl flex flex-col gap-6 shadow-2xl relative overflow-hidden">
        <div className="flex items-center gap-3 border-b border-white/10 pb-4">
          <Clock className="w-6 h-6 text-cyan-400" />
          <div>
            <h3 className="font-sans font-bold text-sm text-slate-100 uppercase tracking-wider">
              OPERATIONAL TIME CORE
            </h3>
            <span className="text-[10px] font-mono text-slate-500 uppercase">
              DEEP MIND OFF-GRID INFRASTRUCTURE
            </span>
          </div>
        </div>

        {/* Central clock */}
        <div className="flex flex-col items-center justify-center p-6 bg-slate-900/30 rounded-2xl border border-white/5 relative overflow-hidden group">
          <span className={`text-[11px] font-mono font-bold px-3 py-1 rounded-full uppercase tracking-widest ${
            pomoMode === "work" ? "bg-cyan-500/10 text-cyan-300 border border-cyan-500/20" : "bg-emerald-500/10 text-emerald-300 border border-emerald-500/20"
          }`}>
            {pomoMode === "work" ? "SESSION: CODE WORK" : "SESSION: BIO BREAK"}
          </span>

          <span className="text-5xl font-mono font-bold text-slate-100 tracking-wider mt-4 drop-shadow-[0_0_15px_rgba(255,255,255,0.15)] select-none">
            {formatPomoTime()}
          </span>

          {/* Pomodoro controls */}
          <div className="flex items-center gap-4 mt-6">
            <button
              onClick={() => setPomoActive(!pomoActive)}
              className="p-2.5 rounded-full bg-cyan-500 text-black hover:brightness-110 shadow-[0_0_10px_rgba(34,211,238,0.3)] transition-all"
            >
              {pomoActive ? <Pause className="w-4 h-4 fill-black" /> : <Play className="w-4 h-4 fill-black" />}
            </button>
            <button
              onClick={() => {
                setPomoActive(false);
                setPomoTime(pomoMode === "work" ? 25 * 60 : 5 * 60);
              }}
              className="p-2.5 rounded-full bg-white/5 border border-white/10 text-slate-300 hover:bg-white/10 transition-all"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* System parameters feedback */}
        <div className="bg-cyan-500/5 border border-cyan-500/10 rounded-xl p-4 flex flex-col gap-2 font-mono text-[10px] text-slate-400">
          <div className="flex justify-between">
            <span>Security Stack:</span>
            <span className="text-emerald-400 font-bold">100% SECURE</span>
          </div>
          <div className="flex justify-between">
            <span>Offline Weights Link:</span>
            <span className="text-cyan-300">SPACY_NLP_LOCAL</span>
          </div>
          <div className="flex justify-between">
            <span>Container Ingress:</span>
            <span className="text-slate-200">PORT 3000 ROOTED</span>
          </div>
        </div>
      </div>

      {/* 2. Cyber Task Planner Widget */}
      <div className="bg-white/[0.03] border border-white/5 rounded-2xl p-6 backdrop-blur-xl flex flex-col gap-4 shadow-2xl relative overflow-hidden">
        <div className="flex items-center gap-2.5 border-b border-white/10 pb-4 shrink-0">
          <CheckSquare className="w-5 h-5 text-emerald-400" />
          <div>
            <h3 className="font-sans font-bold text-sm text-slate-100 uppercase tracking-wider">
              OPERATIONAL OBJECTIVES
            </h3>
            <span className="text-[10px] font-mono text-slate-500 uppercase">
              PERSISTENT MEMORY TASKS
            </span>
          </div>
        </div>

        {/* Task Creator Row */}
        <div className="flex gap-2 shrink-0">
          <input
            type="text"
            placeholder="Log new sector task..."
            value={newTaskTitle}
            onChange={(e) => setNewTaskTitle(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleAddTask()}
            className="flex-1 bg-white/5 border border-white/10 focus:border-emerald-500/30 rounded-xl px-3 py-1.5 text-xs font-mono text-slate-200 placeholder-slate-600 focus:outline-none"
          />
          <select
            value={newTaskPriority}
            onChange={(e) => setNewTaskPriority(e.target.value)}
            className="bg-[#0b0c16] border border-white/10 rounded-xl text-[10px] font-mono text-slate-300 focus:outline-none p-1 shrink-0"
          >
            <option>High</option>
            <option>Medium</option>
            <option>Low</option>
          </select>
          <button
            onClick={handleAddTask}
            className="p-2 rounded-xl bg-emerald-500 text-black hover:brightness-110 shadow-[0_0_10px_rgba(16,185,129,0.3)] shrink-0 transition"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        {/* Task list container */}
        <div className="flex-1 overflow-y-auto flex flex-col gap-2 pr-1 scrollbar-thin">
          {tasks.map((task) => (
            <div
              key={task.id}
              className={`flex items-center justify-between p-2.5 rounded-xl border transition-all ${
                task.done
                  ? "bg-white/[0.01] border-white/5 opacity-50"
                  : "bg-white/5 border-white/10 hover:border-emerald-500/20"
              }`}
            >
              <div className="flex items-start gap-2.5 overflow-hidden">
                <input
                  type="checkbox"
                  checked={task.done}
                  onChange={() => toggleTask(task.id)}
                  className="mt-1 accent-emerald-500 rounded cursor-pointer"
                />
                <div className="flex flex-col overflow-hidden">
                  <span className={`font-mono text-xs truncate max-w-[150px] ${task.done ? "line-through text-slate-500" : "text-slate-200"}`}>
                    {task.title}
                  </span>
                  <span className={`text-[8px] font-mono font-bold uppercase ${
                    task.priority === "High" ? "text-rose-400" : task.priority === "Medium" ? "text-cyan-400" : "text-slate-500"
                  }`}>
                    Priority: {task.priority}
                  </span>
                </div>
              </div>

              <button
                onClick={() => handleDeleteTask(task.id)}
                className="p-1 rounded text-slate-600 hover:text-rose-400 hover:bg-rose-500/10 transition"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* 3. Cyber alarms / alerts planner */}
      <div className="bg-white/[0.03] border border-white/5 rounded-2xl p-6 backdrop-blur-xl flex flex-col gap-4 shadow-2xl relative overflow-hidden">
        <div className="flex items-center gap-2.5 border-b border-white/10 pb-4 shrink-0">
          <Bell className="w-5 h-5 text-purple-400" />
          <div>
            <h3 className="font-sans font-bold text-sm text-slate-100 tracking-wider uppercase">
              BIOMETRIC ALARMS
            </h3>
            <span className="text-[10px] font-mono text-slate-500 uppercase">
              CHRONOS TARGET CHANNELS
            </span>
          </div>
        </div>

        {/* Alarm addition form */}
        <div className="flex flex-col gap-2 shrink-0">
          <input
            type="text"
            placeholder="Alarm reminder alert text..."
            value={newAlarmText}
            onChange={(e) => setNewAlarmText(e.target.value)}
            className="bg-white/5 border border-white/10 focus:border-purple-500/30 rounded-xl px-3 py-1.5 text-xs font-mono text-slate-200 placeholder-slate-600 focus:outline-none"
          />
          <div className="flex gap-2">
            <input
              type="time"
              value={newAlarmTime}
              onChange={(e) => setNewAlarmTime(e.target.value)}
              className="flex-1 bg-white/5 border border-white/10 rounded-xl px-2.5 py-1.5 text-xs font-mono text-slate-300 focus:outline-none"
            />
            <button
              onClick={handleAddAlarm}
              className="px-4 py-1.5 rounded-xl bg-purple-500 text-white font-mono text-xs font-bold hover:brightness-110 shadow-[0_0_10px_rgba(168,85,247,0.4)] transition"
            >
              Set Alert
            </button>
          </div>
        </div>

        {/* Alarm list container */}
        <div className="flex-1 overflow-y-auto flex flex-col gap-2 pr-1 scrollbar-thin">
          {alarms.map((alarm) => (
            <div
              key={alarm.id}
              className="flex items-center justify-between p-2.5 rounded-xl border border-white/10 bg-white/5 hover:border-purple-500/20 transition-all"
            >
              <div className="flex flex-col overflow-hidden">
                <span className="font-mono text-xs font-bold text-slate-200 truncate max-w-[150px]">
                  {alarm.text}
                </span>
                <span className="text-[9px] font-mono text-purple-400 font-bold mt-0.5">
                  Trigger Point: {alarm.time}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_6px_#34d399]" />
                <button
                  onClick={() => handleDeleteAlarm(alarm.id)}
                  className="p-1 rounded text-slate-600 hover:text-rose-400 hover:bg-rose-500/10 transition"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
