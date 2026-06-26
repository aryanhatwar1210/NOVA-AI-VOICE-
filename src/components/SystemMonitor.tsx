import { useState, useEffect } from "react";
import { Cpu, HardDrive, ShieldCheck, RefreshCw, Zap, Wifi, Search, AlertCircle, XCircle } from "lucide-react";
import { SystemStats } from "../types";

export default function SystemMonitor() {
  const [stats, setStats] = useState<SystemStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [killedPids, setKilledPids] = useState<number[]>([]);

  const fetchStats = async () => {
    try {
      const response = await fetch("/api/system-stats");
      const data = await response.json();
      setStats(data);
    } catch (err) {
      console.error("Error fetching system stats:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
    const interval = setInterval(fetchStats, 3000); // Poll every 3s
    return () => clearInterval(interval);
  }, []);

  const handleKillProcess = (pid: number, name: string) => {
    if (confirm(`Are you sure you want to terminate process ${name} (PID: ${pid})?`)) {
      setKilledPids((prev) => [...prev, pid]);
    }
  };

  const activeProcesses = stats?.processes.filter(
    (p) => !killedPids.includes(p.pid) && p.name.toLowerCase().includes(searchQuery.toLowerCase())
  ) || [];

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-4 gap-4 h-[calc(100vh-140px)]" id="system-monitor-viewport">
      {/* 1. Bento Dashboard Metrics Row (3 Columns) */}
      <div className="md:col-span-3 xl:col-span-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 auto-rows-max overflow-y-auto pr-1 scrollbar-thin">
        {/* CPU Grid */}
        <div className="bg-white/[0.03] border border-white/5 rounded-2xl p-4 backdrop-blur-xl flex flex-col gap-3 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-cyan-400">
              <Cpu className="w-5 h-5" />
              <span className="font-sans font-bold text-xs uppercase tracking-wider text-slate-200">
                Central Core (CPU)
              </span>
            </div>
            <span className="text-xs font-mono font-bold text-cyan-400">
              {stats?.cpu.usagePercent}%
            </span>
          </div>

          <div className="w-full bg-white/5 rounded-full h-2.5 overflow-hidden border border-white/5">
            <div
              className="bg-gradient-to-r from-cyan-500 to-blue-500 h-full rounded-full transition-all duration-1000 shadow-[0_0_10px_#06b6d4]"
              style={{ width: `${stats?.cpu.usagePercent || 0}%` }}
            />
          </div>

          <div className="flex flex-col gap-1.5 font-mono text-[10px] text-slate-400 mt-2">
            <div className="flex justify-between">
              <span>Model Name:</span>
              <span className="text-slate-200 text-right truncate max-w-[150px]">{stats?.cpu.model}</span>
            </div>
            <div className="flex justify-between">
              <span>Logical Sectors:</span>
              <span className="text-slate-200">{stats?.cpu.cores} Processors</span>
            </div>
            <div className="flex justify-between">
              <span>Architecture:</span>
              <span className="text-slate-200">x64 Linux Cloud Sandbox</span>
            </div>
          </div>
        </div>

        {/* RAM Grid */}
        <div className="bg-white/[0.03] border border-white/5 rounded-2xl p-4 backdrop-blur-xl flex flex-col gap-3 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-purple-400">
              <HardDrive className="w-5 h-5" />
              <span className="font-sans font-bold text-xs uppercase tracking-wider text-slate-200">
                Memory Array (RAM)
              </span>
            </div>
            <span className="text-xs font-mono font-bold text-purple-400">
              {stats?.ram.usagePercent}%
            </span>
          </div>

          <div className="w-full bg-white/5 rounded-full h-2.5 overflow-hidden border border-white/5">
            <div
              className="bg-gradient-to-r from-purple-500 to-pink-500 h-full rounded-full transition-all duration-1000 shadow-[0_0_10px_#a855f7]"
              style={{ width: `${stats?.ram.usagePercent || 0}%` }}
            />
          </div>

          <div className="flex flex-col gap-1.5 font-mono text-[10px] text-slate-400 mt-2">
            <div className="flex justify-between">
              <span>Configured Pool:</span>
              <span className="text-slate-200">{stats?.ram.total}</span>
            </div>
            <div className="flex justify-between">
              <span>Sectors Allocated:</span>
              <span className="text-slate-200">{stats?.ram.used}</span>
            </div>
            <div className="flex justify-between">
              <span>Free Sector Space:</span>
              <span className="text-slate-200">{stats?.ram.free}</span>
            </div>
          </div>
        </div>

        {/* Disk Storage Grid */}
        <div className="bg-white/[0.03] border border-white/5 rounded-2xl p-4 backdrop-blur-xl flex flex-col gap-3 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-emerald-400">
              <HardDrive className="w-5 h-5" />
              <span className="font-sans font-bold text-xs uppercase tracking-wider text-slate-200">
                Persistent Drive (SSD)
              </span>
            </div>
            <span className="text-xs font-mono font-bold text-emerald-400">
              {stats?.disk.usagePercent}%
            </span>
          </div>

          <div className="w-full bg-white/5 rounded-full h-2.5 overflow-hidden border border-white/5">
            <div
              className="bg-gradient-to-r from-emerald-500 to-teal-500 h-full rounded-full transition-all duration-1000 shadow-[0_0_10px_#10b981]"
              style={{ width: `${stats?.disk.usagePercent || 0}%` }}
            />
          </div>

          <div className="flex flex-col gap-1.5 font-mono text-[10px] text-slate-400 mt-2">
            <div className="flex justify-between">
              <span>Solid Storage Total:</span>
              <span className="text-slate-200">{stats?.disk.total}</span>
            </div>
            <div className="flex justify-between">
              <span>Sectors Occupied:</span>
              <span className="text-slate-200">{stats?.disk.used}</span>
            </div>
            <div className="flex justify-between">
              <span>Free Sectors Left:</span>
              <span className="text-slate-200">{stats?.disk.free}</span>
            </div>
          </div>
        </div>

        {/* GPU Grid */}
        <div className="bg-white/[0.03] border border-white/5 rounded-2xl p-4 backdrop-blur-xl flex flex-col gap-3 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-rose-400">
              <Cpu className="w-5 h-5" />
              <span className="font-sans font-bold text-xs uppercase tracking-wider text-slate-200">
                Neural Processor (GPU)
              </span>
            </div>
            <span className="text-xs font-mono font-bold text-rose-400">
              {stats?.gpu.usagePercent}%
            </span>
          </div>

          <div className="w-full bg-white/5 rounded-full h-2.5 overflow-hidden border border-white/5">
            <div
              className="bg-gradient-to-r from-rose-500 to-orange-500 h-full rounded-full transition-all duration-1000 shadow-[0_0_10px_#f43f5e]"
              style={{ width: `${stats?.gpu.usagePercent || 0}%` }}
            />
          </div>

          <div className="flex flex-col gap-1.5 font-mono text-[10px] text-slate-400 mt-2">
            <div className="flex justify-between">
              <span>Engine Core:</span>
              <span className="text-slate-200 truncate max-w-[150px]">{stats?.gpu.model}</span>
            </div>
            <div className="flex justify-between">
              <span>Thermal Sensor:</span>
              <span className="text-rose-400 font-bold">{stats?.gpu.temp}</span>
            </div>
            <div className="flex justify-between">
              <span>Hardware Linkage:</span>
              <span className="text-emerald-400 font-bold">ONLINE</span>
            </div>
          </div>
        </div>

        {/* Battery Capacity Grid */}
        <div className="bg-white/[0.03] border border-white/5 rounded-2xl p-4 backdrop-blur-xl flex flex-col gap-3 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-amber-400">
              <Zap className="w-5 h-5" />
              <span className="font-sans font-bold text-xs uppercase tracking-wider text-slate-200">
                Energy Core (Battery)
              </span>
            </div>
            <span className="text-xs font-mono font-bold text-amber-400">
              {stats?.battery.percentage}%
            </span>
          </div>

          <div className="w-full bg-white/5 rounded-full h-2.5 overflow-hidden border border-white/5">
            <div
              className="bg-gradient-to-r from-amber-500 to-yellow-400 h-full rounded-full transition-all duration-1000 shadow-[0_0_10px_#f59e0b]"
              style={{ width: `${stats?.battery.percentage || 0}%` }}
            />
          </div>

          <div className="flex flex-col gap-1.5 font-mono text-[10px] text-slate-400 mt-2">
            <div className="flex justify-between">
              <span>Charging Conduit:</span>
              <span className="text-slate-200 font-bold text-emerald-400">CONNECTED</span>
            </div>
            <div className="flex justify-between">
              <span>Source Connection:</span>
              <span className="text-slate-200">AC Power Rail 12V</span>
            </div>
            <div className="flex justify-between">
              <span>Efficiency Index:</span>
              <span className="text-slate-200">1.0 nominal</span>
            </div>
          </div>
        </div>

        {/* Connection status */}
        <div className="bg-white/[0.03] border border-white/5 rounded-2xl p-4 backdrop-blur-xl flex flex-col gap-3 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sky-400">
              <Wifi className="w-5 h-5" />
              <span className="font-sans font-bold text-xs uppercase tracking-wider text-slate-200">
                Comms Network
              </span>
            </div>
            <span className="text-xs font-mono font-bold text-emerald-400">
              {stats?.network.pingMs} ms
            </span>
          </div>

          <div className="flex items-center gap-1.5 font-mono text-[11px] text-slate-300 mt-1">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_8px_#10b981] animate-ping shrink-0" />
            <span className="font-bold tracking-wider">OFFLINE FALLBACK SECURE</span>
          </div>

          <div className="flex flex-col gap-1.5 font-mono text-[10px] text-slate-400 mt-1">
            <div className="flex justify-between">
              <span>Internet State:</span>
              <span className="text-emerald-400 font-bold">{stats?.network.status}</span>
            </div>
            <div className="flex justify-between">
              <span>Gateway Relay:</span>
              <span className="text-slate-200">Docker Bridge Veth0</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Right Processes Console (1 Column) */}
      <div className="md:col-span-3 xl:col-span-1 bg-white/[0.03] border border-white/5 rounded-2xl flex flex-col backdrop-blur-xl min-h-0 overflow-hidden shadow-2xl relative">
        {/* Header */}
        <div className="p-3 border-b border-white/5 flex flex-col gap-2 shrink-0 bg-slate-950/20">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-sans font-bold text-slate-400 uppercase tracking-widest">
              ACTIVE CONTAINER SECTORS
            </span>
            <span className="text-[10px] font-mono text-cyan-400 font-bold">
              Active: {activeProcesses.length}
            </span>
          </div>

          {/* Search process input */}
          <div className="relative">
            <input
              type="text"
              placeholder="Search PID or sectors..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 bg-white/5 border border-white/5 focus:border-cyan-500/40 rounded-lg text-[10px] font-mono text-slate-200 focus:outline-none placeholder-slate-600"
            />
            <Search className="w-3.5 h-3.5 text-slate-600 absolute left-2.5 top-2.5" />
          </div>
        </div>

        {/* Process list */}
        <div className="flex-1 overflow-y-auto p-2 flex flex-col gap-1.5 scrollbar-thin">
          {activeProcesses.length > 0 ? (
            activeProcesses.map((proc) => (
              <div
                key={proc.pid}
                className="flex items-center justify-between p-2 rounded-lg border border-white/5 bg-slate-900/30 hover:border-cyan-500/10 hover:bg-cyan-500/[0.01] group transition-all"
              >
                <div className="flex flex-col gap-0.5 overflow-hidden">
                  <span className="font-mono text-xs font-bold text-slate-200 truncate">
                    {proc.name}
                  </span>
                  <div className="flex items-center gap-2 text-[9px] font-mono text-slate-500">
                    <span>PID: {proc.pid}</span>
                    <span>•</span>
                    <span className="text-purple-400">RAM: {proc.ram}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="font-mono text-[9px] font-bold text-cyan-400 bg-cyan-500/10 px-1 py-0.5 rounded">
                    CPU: {proc.cpu}%
                  </span>
                  <button
                    onClick={() => handleKillProcess(proc.pid, proc.name)}
                    className="p-1 rounded bg-white/5 text-slate-500 hover:text-rose-400 hover:bg-rose-500/15 opacity-0 group-hover:opacity-100 transition-all"
                    title="Terminate Process"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-600">
              <ShieldCheck className="w-8 h-8 text-slate-700 mb-2" />
              <span className="text-xs font-mono font-bold uppercase tracking-wider">
                All Sectors Nominals
              </span>
              <span className="text-[9px] font-mono text-slate-700 mt-1">
                No custom rogue operations detected in process stack.
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
