import { useState, useEffect, useRef } from "react";
import { Folder, FileCode, Play, Save, RefreshCw, Terminal as TermIcon, Layers, File, AlertCircle, ChevronRight, ChevronDown, CheckCircle2 } from "lucide-react";
import { FSNode } from "../types";

interface VscodeIDEProps {
  activeFile: string;
  setActiveFile: (p: string) => void;
  onCodeChange?: (c: string) => void;
  virtualFsVer?: number;
  triggerFsReload?: () => void;
}

export default function VscodeIDE({
  activeFile,
  setActiveFile,
  onCodeChange,
  virtualFsVer = 0,
  triggerFsReload
}: VscodeIDEProps) {
  const [fsTree, setFsTree] = useState<FSNode[]>([]);
  const [fileContent, setFileContent] = useState<string>("");
  const [loadingFile, setLoadingFile] = useState(false);
  const [terminalOutput, setTerminalOutput] = useState<string>("NOVA Compiler Terminal initialized.\nReady to parse instructions...\n");
  const [isRunning, setIsRunning] = useState(false);
  const [expandedDirs, setExpandedDirs] = useState<{ [path: string]: boolean }>({ "AI_Project": true });
  const [isSaving, setIsSaving] = useState(false);

  // Load the File System Tree from Server
  const loadFsTree = async () => {
    try {
      const response = await fetch("/api/fs");
      const data = await response.json();
      if (data.files) {
        setFsTree(data.files);
      }
    } catch (err) {
      console.error("Error loading filesystem tree:", err);
    }
  };

  // Load Active File Content
  const loadFileContent = async (filePath: string) => {
    setLoadingFile(true);
    try {
      const response = await fetch(`/api/fs/file?path=${encodeURIComponent(filePath)}`);
      const data = await response.json();
      if (data.content !== undefined) {
        setFileContent(data.content);
        if (onCodeChange) onCodeChange(data.content);
      } else {
        setFileContent("");
      }
    } catch (err: any) {
      setFileContent(`Error loading file: ${err.message}`);
    } finally {
      setLoadingFile(false);
    }
  };

  useEffect(() => {
    loadFsTree();
  }, [virtualFsVer]);

  useEffect(() => {
    if (activeFile) {
      loadFileContent(activeFile);
    } else {
      setFileContent("");
    }
  }, [activeFile]);

  // Save Current File to Server
  const handleSave = async () => {
    if (!activeFile) return;
    setIsSaving(true);
    try {
      const response = await fetch("/api/fs/file", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: activeFile, content: fileContent })
      });
      const data = await response.json();
      if (data.success) {
        setTerminalOutput((prev) => prev + `[SYSTEM] ${activeFile} saved successfully.\n`);
        if (triggerFsReload) triggerFsReload();
      } else {
        setTerminalOutput((prev) => prev + `[ERROR] Failed to save ${activeFile}: ${data.error}\n`);
      }
    } catch (err: any) {
      setTerminalOutput((prev) => prev + `[ERROR] Save failure: ${err.message}\n`);
    } finally {
      setIsSaving(false);
    }
  };

  // Run File in Container Environment
  const handleRun = async () => {
    if (!activeFile) return;
    setIsRunning(true);
    setTerminalOutput((prev) => prev + `[RUN] python3 ${activeFile}\nExecuting environment...\n`);
    try {
      // First auto-save
      await fetch("/api/fs/file", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: activeFile, content: fileContent })
      });

      // Then execute
      const ext = activeFile.split(".").pop();
      const response = await fetch("/api/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: fileContent,
          language: ext === "py" ? "python" : "javascript"
        })
      });
      const data = await response.json();
      setTerminalOutput((prev) => prev + `[STDOUT]\n${data.output}\n[PROCESS COMPLETE]\n\n`);
    } catch (err: any) {
      setTerminalOutput((prev) => prev + `[ERROR] Runtime execution error: ${err.message}\n`);
    } finally {
      setIsRunning(false);
    }
  };

  const toggleDirectory = (path: string) => {
    setExpandedDirs((prev) => ({ ...prev, [path]: !prev[path] }));
  };

  // Render File Tree Nodes Recursively
  const renderFsNode = (node: FSNode) => {
    if (node.type === "directory") {
      const isExpanded = expandedDirs[node.path];
      return (
        <div key={node.path} className="flex flex-col select-none">
          <button
            onClick={() => toggleDirectory(node.path)}
            className="flex items-center gap-1.5 py-1 px-2 hover:bg-white/5 rounded text-slate-300 hover:text-white font-mono text-xs text-left w-full transition-all"
          >
            {isExpanded ? (
              <ChevronDown className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            )}
            <Folder className="w-4 h-4 text-cyan-400 shrink-0" />
            <span className="truncate">{node.name}</span>
          </button>

          {isExpanded && node.children && (
            <div className="pl-4 border-l border-white/5 ml-3 flex flex-col gap-0.5">
              {node.children.map(renderFsNode)}
            </div>
          )}
        </div>
      );
    } else {
      const isActive = activeFile === node.path;
      const ext = node.name.split(".").pop();
      return (
        <button
          key={node.path}
          onClick={() => setActiveFile(node.path)}
          className={`flex items-center gap-2 py-1 px-2 rounded font-mono text-xs text-left w-full transition-all ${
            isActive
              ? "bg-cyan-500/15 border-l-2 border-cyan-400 text-cyan-200"
              : "hover:bg-white/5 text-slate-400 hover:text-slate-200"
          }`}
        >
          {ext === "py" ? (
            <FileCode className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : ext === "md" ? (
            <File className="w-4 h-4 text-sky-400 shrink-0" />
          ) : (
            <File className="w-4 h-4 text-amber-400 shrink-0" />
          )}
          <span className="truncate">{node.name}</span>
        </button>
      );
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 h-[calc(100vh-140px)]" id="vscode-viewport">
      {/* 1. IDE Sidebar Explorer */}
      <div className="md:col-span-1 bg-white/[0.03] border border-white/5 rounded-2xl flex flex-col backdrop-blur-xl min-h-0 overflow-hidden shadow-2xl relative">
        <div className="flex items-center justify-between p-3 border-b border-white/5 shrink-0 bg-slate-950/20">
          <span className="text-[10px] font-sans font-bold text-slate-400 uppercase tracking-widest">
            IDE WORKSPACE
          </span>
          <button
            onClick={loadFsTree}
            className="p-1 rounded text-slate-500 hover:text-slate-200 hover:bg-white/5 transition"
            title="Reload Project Tree"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-1 select-none scrollbar-thin">
          {fsTree.length > 0 ? (
            fsTree.map(renderFsNode)
          ) : (
            <div className="text-center py-8 text-slate-600 font-mono text-[11px]">
              No files found. Click "Create Project" or use voice commands to generate structure.
            </div>
          )}
        </div>
      </div>

      {/* 2. IDE Active Editor and Sub-Console */}
      <div className="md:col-span-3 flex flex-col gap-4 min-h-0">
        <div className="flex-1 bg-white/[0.03] border border-white/5 rounded-2xl flex flex-col backdrop-blur-xl min-h-0 overflow-hidden shadow-2xl relative">
          {/* Editor Header Tab Bar */}
          <div className="flex items-center justify-between px-3 py-2 bg-[#05060b] border-b border-white/5 shrink-0 select-none">
            <div className="flex items-center gap-2">
              <FileCode className="w-4 h-4 text-emerald-400" />
              <span className="font-mono text-xs text-slate-200 font-semibold truncate">
                {activeFile ? activeFile : "No Active Buffer"}
              </span>
              {activeFile && (
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleSave}
                disabled={!activeFile || isSaving}
                className="flex items-center gap-1.5 px-3 py-1 rounded bg-white/5 border border-white/10 hover:bg-white/10 text-slate-300 text-xs font-mono disabled:brightness-50 transition"
              >
                <Save className="w-3.5 h-3.5" />
                {isSaving ? "Saving..." : "Save (Ctrl+S)"}
              </button>
              <button
                onClick={handleRun}
                disabled={!activeFile || isRunning}
                className="flex items-center gap-1.5 px-4 py-1 rounded-lg bg-gradient-to-r from-emerald-500 to-cyan-500 text-white shadow-[0_0_15px_rgba(16,185,129,0.3)] hover:brightness-115 text-xs font-mono font-bold disabled:brightness-50 transition"
              >
                <Play className="w-3.5 h-3.5 fill-white" />
                {isRunning ? "Running..." : "Run"}
              </button>
            </div>
          </div>

          {/* Active TextArea Area with line numbers simulation */}
          <div className="flex-1 flex min-h-0 relative bg-[#090b14]/50">
            {loadingFile ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-950/40 backdrop-blur-sm z-10">
                <div className="w-6 h-6 border-2 border-t-cyan-400 border-r-cyan-400 border-b-transparent border-l-transparent rounded-full animate-spin" />
                <span className="text-[10px] font-mono text-slate-500">READING BLOCKS...</span>
              </div>
            ) : activeFile ? (
              <div className="flex-1 flex min-h-0 w-full overflow-hidden">
                {/* Line Numbers column */}
                <div className="w-10 bg-slate-950/40 text-slate-600 font-mono text-xs select-none py-4 text-right pr-2.5 border-r border-white/5 overflow-hidden">
                  {fileContent.split("\n").map((_, i) => (
                    <div key={i} className="leading-5 h-5">{i + 1}</div>
                  ))}
                </div>

                {/* Main Code editing workspace */}
                <textarea
                  value={fileContent}
                  onChange={(e) => {
                    setFileContent(e.target.value);
                    if (onCodeChange) onCodeChange(e.target.value);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "s" && (e.ctrlKey || e.metaKey)) {
                      e.preventDefault();
                      handleSave();
                    }
                  }}
                  className="flex-1 bg-transparent p-4 font-mono text-xs text-emerald-300 leading-5 placeholder-slate-600 focus:outline-none resize-none overflow-y-auto scrollbar-thin h-full"
                  spellCheck="false"
                  placeholder="# Type code here, or command NOVA voice to write code for you..."
                />
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-500">
                <FileCode className="w-12 h-12 text-slate-600 mb-2" />
                <p className="text-xs font-mono font-semibold uppercase tracking-widest">
                  No Buffer Selected
                </p>
                <p className="text-[10px] font-mono text-slate-600 mt-1 max-w-xs leading-relaxed">
                  Select a python or markdown template file from the workspace explorer, or speak "Nova, create python file sort.py" to initiate code.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* 3. Output Compiler Console */}
        <div className="h-44 bg-white/[0.03] border border-white/5 rounded-2xl flex flex-col backdrop-blur-xl overflow-hidden shrink-0 shadow-2xl relative">
          <div className="flex items-center justify-between px-3 py-1.5 bg-[#030408] border-b border-white/5 shrink-0 select-none">
            <div className="flex items-center gap-1.5">
              <TermIcon className="w-3.5 h-3.5 text-cyan-400" />
              <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">
                COMPILER CONSOLE STDOUT
              </span>
            </div>
            <button
              onClick={() => setTerminalOutput("")}
              className="px-2 py-0.5 rounded text-[9px] font-mono text-slate-500 hover:text-slate-300 hover:bg-white/5 transition"
            >
              Clear
            </button>
          </div>

          <div className="flex-1 p-3 overflow-y-auto font-mono text-xs text-cyan-100 bg-black/40 scrollbar-thin select-text selection:bg-cyan-500/20">
            <pre className="whitespace-pre-wrap font-mono leading-relaxed">{terminalOutput}</pre>
          </div>
        </div>
      </div>
    </div>
  );
}
