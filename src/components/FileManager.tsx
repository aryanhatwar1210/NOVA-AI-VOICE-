import { useState, useEffect } from "react";
import { Folder, File, Plus, Trash2, ArrowLeft, Download, Upload, Search, Archive, FileText, Sparkles, Navigation, FileCode } from "lucide-react";
import { FSNode } from "../types";

interface FileManagerProps {
  virtualFsVer: number;
  triggerFsReload: () => void;
  onFileSelect: (path: string) => void;
}

export default function FileManager({ virtualFsVer, triggerFsReload, onFileSelect }: FileManagerProps) {
  const [currentPath, setCurrentPath] = useState<string>(""); // empty is root
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [fsTree, setFsTree] = useState<FSNode[]>([]);
  const [newFileName, setNewFileName] = useState("");
  const [newFolderName, setNewFolderName] = useState("");
  const [showNewFileModal, setShowNewFileModal] = useState(false);
  const [showNewFolderModal, setShowNewFolderModal] = useState(false);
  const [notification, setNotification] = useState("");

  const loadFs = async () => {
    try {
      const response = await fetch("/api/fs");
      const data = await response.json();
      if (data.files) {
        setFsTree(data.files);
      }
    } catch (err) {
      console.error("Error loading fs tree in manager:", err);
    }
  };

  useEffect(() => {
    loadFs();
  }, [virtualFsVer]);

  // Navigate the filesystem tree based on currentPath breadcrumbs
  const getCurrentDirectoryContents = (): FSNode[] => {
    if (!currentPath) return fsTree;
    const parts = currentPath.split("/");
    let current: FSNode[] = fsTree;

    for (const part of parts) {
      const found = current.find((node) => node.name === part && node.type === "directory");
      if (found && found.children) {
        current = found.children;
      } else {
        return [];
      }
    }
    return current;
  };

  const handleNavigate = (pathName: string) => {
    if (!currentPath) {
      setCurrentPath(pathName);
    } else {
      setCurrentPath(`${currentPath}/${pathName}`);
    }
  };

  const handleBack = () => {
    if (!currentPath) return;
    const parts = currentPath.split("/");
    parts.pop();
    setCurrentPath(parts.join("/"));
  };

  // Create folder
  const handleCreateFolder = async () => {
    if (!newFolderName.trim()) return;
    const pathToAdd = currentPath ? `${currentPath}/${newFolderName}` : newFolderName;
    try {
      const response = await fetch("/api/fs/folder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: pathToAdd })
      });
      const data = await response.json();
      if (data.success) {
        setNotification(`Folder '${newFolderName}' created successfully.`);
        setNewFolderName("");
        setShowNewFolderModal(false);
        triggerFsReload();
        loadFs();
      } else {
        setNotification(`Error: ${data.error}`);
      }
    } catch (err: any) {
      setNotification(`Failed to create directory: ${err.message}`);
    }
  };

  // Create file
  const handleCreateFile = async () => {
    if (!newFileName.trim()) return;
    const pathToAdd = currentPath ? `${currentPath}/${newFileName}` : newFileName;
    try {
      const response = await fetch("/api/fs/file", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: pathToAdd, content: "" })
      });
      const data = await response.json();
      if (data.success) {
        setNotification(`File '${newFileName}' created successfully.`);
        setNewFileName("");
        setShowNewFileModal(false);
        triggerFsReload();
        loadFs();
      } else {
        setNotification(`Error: ${data.error}`);
      }
    } catch (err: any) {
      setNotification(`Failed to write file: ${err.message}`);
    }
  };

  // Delete node
  const handleDeleteNode = async (nodePath: string) => {
    if (!confirm(`Are you sure you want to delete ${nodePath}?`)) return;
    try {
      const response = await fetch("/api/fs/file", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: nodePath })
      });
      const data = await response.json();
      if (data.success) {
        setNotification(`Purged resource at '${nodePath}' successfully.`);
        triggerFsReload();
        loadFs();
      } else {
        setNotification(`Error: ${data.error}`);
      }
    } catch (err: any) {
      setNotification(`Deletion failed: ${err.message}`);
    }
  };

  // Compress simulation
  const handleCompress = async (nodePath: string) => {
    try {
      const response = await fetch("/api/fs/zip", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: nodePath })
      });
      const data = await response.json();
      setNotification(data.message);
    } catch (err: any) {
      setNotification(`Zip failure: ${err.message}`);
    }
  };

  // Filter current folder nodes
  const nodes = getCurrentDirectoryContents();
  const filteredNodes = nodes.filter((node) =>
    node.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 h-[calc(100vh-140px)]" id="file-manager-viewport">
      {/* Short-cuts panel */}
      <div className="lg:col-span-1 flex flex-col gap-4 bg-white/[0.03] border border-white/5 rounded-2xl p-4 backdrop-blur-xl relative overflow-hidden">
        <div className="flex items-center gap-2 border-b border-white/10 pb-3">
          <Navigation className="w-5 h-5 text-cyan-400" />
          <h3 className="font-sans font-bold text-sm text-slate-100 tracking-wider uppercase">
            Virtual Shortcuts
          </h3>
        </div>

        <div className="flex flex-col gap-1.5">
          <button
            onClick={() => setCurrentPath("")}
            className={`flex items-center gap-2.5 p-2 rounded-lg text-left font-mono text-xs transition-all ${
              currentPath === ""
                ? "bg-cyan-500/15 border border-cyan-500/30 text-cyan-200"
                : "bg-white/5 border border-transparent text-slate-400 hover:bg-white/10 hover:text-slate-200"
            }`}
          >
            <Folder className="w-4 h-4 text-cyan-400 shrink-0" />
            <span>Root /</span>
          </button>

          <button
            onClick={() => setCurrentPath("AI_Project")}
            className={`flex items-center gap-2.5 p-2 rounded-lg text-left font-mono text-xs transition-all ${
              currentPath === "AI_Project"
                ? "bg-cyan-500/15 border border-cyan-500/30 text-cyan-200"
                : "bg-white/5 border border-transparent text-slate-400 hover:bg-white/10 hover:text-slate-200"
            }`}
          >
            <Folder className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>AI Project /</span>
          </button>

          <button
            onClick={() => {
              setCurrentPath("Desktop");
              setNotification("Virtual Desktop directory loaded.");
            }}
            className={`flex items-center gap-2.5 p-2 rounded-lg text-left font-mono text-xs transition-all ${
              currentPath === "Desktop"
                ? "bg-cyan-500/15 border border-cyan-500/30 text-cyan-200"
                : "bg-white/5 border border-transparent text-slate-400 hover:bg-white/10 hover:text-slate-200"
            }`}
          >
            <Folder className="w-4 h-4 text-purple-400 shrink-0" />
            <span>Desktop /</span>
          </button>

          <button
            onClick={() => {
              setCurrentPath("Downloads");
              setNotification("Virtual Downloads folder loaded.");
            }}
            className={`flex items-center gap-2.5 p-2 rounded-lg text-left font-mono text-xs transition-all ${
              currentPath === "Downloads"
                ? "bg-cyan-500/15 border border-cyan-500/30 text-cyan-200"
                : "bg-white/5 border border-transparent text-slate-400 hover:bg-white/10 hover:text-slate-200"
            }`}
          >
            <Folder className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Downloads /</span>
          </button>
        </div>

        {/* Quick notification bubble */}
        {notification && (
          <div className="mt-auto bg-cyan-500/10 border border-cyan-500/20 rounded-xl p-3">
            <div className="flex items-center gap-1 text-cyan-300 font-sans font-bold text-[10px] uppercase tracking-wider mb-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>System Log</span>
            </div>
            <p className="text-[10px] text-slate-300 font-mono leading-relaxed truncate-2-lines">
              {notification}
            </p>
          </div>
        )}
      </div>

      {/* Primary Files View */}
      <div className="lg:col-span-3 flex flex-col gap-4 bg-white/[0.03] border border-white/5 rounded-2xl p-4 backdrop-blur-xl min-h-0 relative overflow-hidden">
        {/* Navigation/Actions Header */}
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            {currentPath && (
              <button
                onClick={handleBack}
                className="p-1.5 rounded-lg bg-white/5 border border-white/10 text-slate-300 hover:bg-white/10 hover:text-white transition"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <div className="flex flex-col">
              <span className="text-[10px] font-sans font-bold text-slate-500 uppercase tracking-widest">
                DIRECTORY PATH
              </span>
              <span className="font-mono text-xs font-bold text-slate-200">
                virtual_fs/{currentPath ? currentPath : ""}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap md:flex-nowrap">
            {/* Search */}
            <div className="relative">
              <input
                type="text"
                placeholder="Search sectors..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-1.5 bg-white/5 border border-white/10 focus:border-cyan-500/40 focus:outline-none rounded-lg text-xs font-mono text-slate-200 placeholder-slate-500"
              />
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2.5" />
            </div>

            {/* Actions */}
            <button
              onClick={() => setShowNewFileModal(true)}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 text-xs font-mono text-slate-300 font-bold transition"
            >
              <Plus className="w-3.5 h-3.5 text-cyan-400" />
              New File
            </button>
            <button
              onClick={() => setShowNewFolderModal(true)}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 text-xs font-mono text-slate-300 font-bold transition"
            >
              <Plus className="w-3.5 h-3.5 text-emerald-400" />
              New Folder
            </button>
          </div>
        </div>

        {/* Modal Popups */}
        {showNewFileModal && (
          <div className="bg-slate-900 border border-white/10 rounded-xl p-3.5 flex items-center gap-3">
            <input
              type="text"
              placeholder="filename.py"
              value={newFileName}
              onChange={(e) => setNewFileName(e.target.value)}
              className="flex-1 bg-black/40 border border-white/10 focus:border-cyan-500/40 focus:outline-none p-1.5 rounded font-mono text-xs text-cyan-200 placeholder-slate-600"
            />
            <button
              onClick={handleCreateFile}
              className="px-3 py-1.5 bg-cyan-500 text-black text-xs font-bold font-mono rounded hover:brightness-110 transition"
            >
              Create File
            </button>
            <button
              onClick={() => setShowNewFileModal(false)}
              className="text-xs font-mono text-slate-500 hover:text-slate-300"
            >
              Cancel
            </button>
          </div>
        )}

        {showNewFolderModal && (
          <div className="bg-slate-900 border border-white/10 rounded-xl p-3.5 flex items-center gap-3">
            <input
              type="text"
              placeholder="folder_name"
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              className="flex-1 bg-black/40 border border-white/10 focus:border-cyan-500/40 focus:outline-none p-1.5 rounded font-mono text-xs text-emerald-200 placeholder-slate-600"
            />
            <button
              onClick={handleCreateFolder}
              className="px-3 py-1.5 bg-emerald-500 text-black text-xs font-bold font-mono rounded hover:brightness-110 transition"
            >
              Create Folder
            </button>
            <button
              onClick={() => setShowNewFolderModal(false)}
              className="text-xs font-mono text-slate-500 hover:text-slate-300"
            >
              Cancel
            </button>
          </div>
        )}

        {/* Directory Listing Grid */}
        <div className="flex-1 overflow-y-auto scrollbar-thin">
          {filteredNodes.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {filteredNodes.map((node) => {
                const isDir = node.type === "directory";
                const ext = node.name.split(".").pop();

                return (
                  <div
                    key={node.path}
                    className="flex flex-col justify-between p-3 rounded-xl border border-white/5 bg-slate-900/30 hover:bg-cyan-500/[0.03] hover:border-cyan-500/25 group transition-all"
                  >
                    <div
                      className="flex items-start gap-3 cursor-pointer"
                      onClick={() => {
                        if (isDir) {
                          handleNavigate(node.name);
                        } else {
                          onFileSelect(node.path);
                          setNotification(`Opened file '${node.name}' inside Editor console.`);
                        }
                      }}
                    >
                      <div className="shrink-0 p-1 rounded-lg bg-white/5">
                        {isDir ? (
                          <Folder className="w-8 h-8 text-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.2)]" />
                        ) : ext === "py" ? (
                          <FileCode className="w-8 h-8 text-emerald-400" />
                        ) : ext === "md" ? (
                          <FileText className="w-8 h-8 text-sky-400" />
                        ) : (
                          <File className="w-8 h-8 text-amber-400" />
                        )}
                      </div>

                      <div className="flex flex-col overflow-hidden">
                        <span className="font-mono text-xs font-bold text-slate-200 group-hover:text-cyan-200 truncate transition-colors">
                          {node.name}
                        </span>
                        <span className="text-[10px] font-mono text-slate-500 mt-0.5">
                          {isDir ? "Folder sector" : `${node.size || 0} bytes`}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2 mt-4 pt-2 border-t border-white/5 opacity-40 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => handleCompress(node.path)}
                        className="p-1 rounded bg-white/5 border border-white/5 text-slate-400 hover:text-cyan-400 hover:border-cyan-500/20 transition-all"
                        title="Archive Zip"
                      >
                        <Archive className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteNode(node.path)}
                        className="p-1 rounded bg-white/5 border border-white/5 text-slate-400 hover:text-rose-400 hover:border-rose-500/20 transition-all"
                        title="Delete Permanently"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center p-8 text-slate-500">
              <Folder className="w-10 h-10 text-slate-700 mb-2" />
              <p className="text-xs font-mono font-semibold uppercase tracking-wider">
                Directory Sector Empty
              </p>
              <p className="text-[10px] font-mono text-slate-600 mt-1">
                No items matching filters were found in this partition directory.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
