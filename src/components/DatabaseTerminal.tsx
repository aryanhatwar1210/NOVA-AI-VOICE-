import { useState, useEffect } from "react";
import { Terminal, Database, Play, BookOpen, Layers, CheckCircle2, AlertTriangle, HelpCircle } from "lucide-react";
import { SQLQueryResult } from "../types";

export default function DatabaseTerminal() {
  const [query, setQuery] = useState("SELECT * FROM users;");
  const [result, setResult] = useState<SQLQueryResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [tablesList, setTablesList] = useState<Array<{ TableName: string; Columns: string; Rows: number }>>([]);
  const [activeTable, setActiveTable] = useState<string>("users");
  const [explanation, setExplanation] = useState("");

  const presetQueries = [
    { label: "List Active Users", sql: "SELECT * FROM users;" },
    { label: "Voice Command Logs", sql: "SELECT * FROM voice_commands ORDER BY id DESC;" },
    { label: "Conversation History", sql: "SELECT * FROM conversation_history;" },
    { label: "Active Project Files", sql: "SELECT * FROM projects;" },
    { label: "Generated Code Stats", sql: "SELECT * FROM generated_code;" },
    { label: "Automation Trackers", sql: "SELECT * FROM automation_logs;" },
    { label: "Reminders Queue", sql: "SELECT * FROM reminders WHERE active = 1;" },
    { label: "System Operational Logs", sql: "SELECT * FROM system_logs;" },
    { label: "Current Tasks Queue", sql: "SELECT * FROM tasks WHERE done = 0;" }
  ];

  const fetchTables = async () => {
    try {
      const response = await fetch("/api/db/query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: "SHOW TABLES;" })
      });
      const data = await response.json();
      if (data.success && data.rows) {
        setTablesList(data.rows);
      }
    } catch (err) {
      console.error("Error loading tables list:", err);
    }
  };

  useEffect(() => {
    fetchTables();
    runQuery("SELECT * FROM users;");
  }, []);

  const runQuery = async (sqlToRun: string) => {
    setLoading(true);
    setResult(null);
    try {
      const response = await fetch("/api/db/query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: sqlToRun })
      });
      const data = await response.json();
      setResult(data);
      
      // Auto-refresh schema counts on mutating operations
      const lowerSql = sqlToRun.toLowerCase().trim();
      if (lowerSql.startsWith("insert") || lowerSql.startsWith("delete") || lowerSql.startsWith("update")) {
        fetchTables();
      }

      // Generate conversational explanation based on query keywords
      generateExplanation(sqlToRun);
    } catch (err: any) {
      setResult({
        success: false,
        columns: [],
        rows: [],
        error: err.message || "Failed to communicate with DB engine"
      });
    } finally {
      setLoading(false);
    }
  };

  const generateExplanation = (sql: string) => {
    const s = sql.toLowerCase().trim();
    if (s.startsWith("select")) {
      const match = s.match(/from\s+([a-zA-Z_0-9]+)/);
      const tableName = match ? match[1] : "the target table";
      const hasWhere = s.includes("where");
      setExplanation(
        `Executing SELECT query. This retrieves recorded cells from the '${tableName}' schema${hasWhere ? " matching specified key filters" : " with unrestricted bounds"}. Ideal for tracking live process memory.`
      );
    } else if (s.startsWith("insert")) {
      setExplanation(
        "Executing INSERT mutation. This inserts a newly compiled row into the local SQLite memory pool. This ensures session variables persist securely offline."
      );
    } else if (s.startsWith("update")) {
      setExplanation(
        "Executing UPDATE transaction. This modifies matching records in real-time, rewriting memory sectors inside the persistent layer safely."
      );
    } else if (s.startsWith("delete")) {
      setExplanation(
        "Executing DELETE transaction. This purges target rows from the local structure, clearing sector memory logs immediately."
      );
    } else {
      setExplanation("Executing custom diagnostic database query on local tables.");
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 h-[calc(100vh-140px)]" id="db-terminal-viewport">
      {/* Sidebar Schemas Panel */}
      <div className="lg:col-span-1 flex flex-col gap-4 bg-white/[0.03] border border-white/5 rounded-2xl p-4 backdrop-blur-xl overflow-y-auto relative overflow-hidden">
        <div className="flex items-center gap-2 border-b border-white/10 pb-3">
          <Database className="w-5 h-5 text-cyan-400" />
          <h3 className="font-sans font-bold text-sm text-slate-100 tracking-wider uppercase">
            Virtual MySQL Schemas
          </h3>
        </div>

        <div className="flex flex-col gap-2">
          {tablesList.map((tbl) => (
            <button
              key={tbl.TableName}
              onClick={() => {
                const sql = `SELECT * FROM ${tbl.TableName};`;
                setQuery(sql);
                setActiveTable(tbl.TableName);
                runQuery(sql);
              }}
              className={`flex items-start justify-between p-2.5 rounded-lg border text-left transition-all ${
                activeTable === tbl.TableName
                  ? "bg-cyan-500/15 border-cyan-500/40 text-cyan-200"
                  : "bg-white/5 border-transparent text-slate-400 hover:bg-white/10 hover:text-slate-200"
              }`}
            >
              <div className="flex flex-col gap-1 overflow-hidden">
                <span className="font-mono font-bold text-xs truncate">
                  {tbl.TableName}
                </span>
                <span className="text-[10px] text-slate-500 truncate font-mono">
                  Cols: {tbl.Columns}
                </span>
              </div>
              <span className="font-mono text-[10px] bg-white/10 px-1.5 py-0.5 rounded text-slate-300 self-center">
                {tbl.Rows}
              </span>
            </button>
          ))}
        </div>

        {/* Quick Help box */}
        <div className="mt-auto bg-blue-500/5 border border-blue-500/20 rounded-xl p-3">
          <div className="flex items-center gap-1.5 mb-1 text-blue-300">
            <HelpCircle className="w-4 h-4" />
            <h4 className="text-[11px] font-sans font-bold uppercase tracking-wider">SQL Help</h4>
          </div>
          <p className="text-[10px] text-slate-400 leading-relaxed font-mono">
            Tables are managed securely on SQLite modeled to mimic production MySQL. Feel free to use INSERT, UPDATE, or SELECT commands.
          </p>
        </div>
      </div>

      {/* Main Terminal Editor & Output Area */}
      <div className="lg:col-span-3 flex flex-col gap-4">
        {/* SQL Command Prompt */}
        <div className="bg-white/[0.03] border border-white/5 rounded-2xl p-4 backdrop-blur-xl flex flex-col gap-3 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Terminal className="w-4 h-4 text-purple-400" />
              <span className="text-xs font-mono font-bold text-slate-300">
                ACTIVE SQL QUERY CHANNEL
              </span>
            </div>
            
            <div className="flex flex-wrap gap-2">
              <button
                onClick={fetchTables}
                className="px-2 py-1 rounded text-[10px] font-mono bg-white/5 border border-white/10 text-slate-300 hover:bg-white/10 transition"
              >
                Refresh Schema
              </button>
              <button
                onClick={() => runQuery(query)}
                disabled={loading}
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold font-mono bg-gradient-to-r from-cyan-500 to-purple-600 text-white shadow-[0_0_15px_rgba(6,182,212,0.4)] hover:shadow-[0_0_25px_rgba(6,182,212,0.6)] hover:brightness-110 disabled:brightness-50 transition"
              >
                <Play className="w-3.5 h-3.5 fill-white" />
                EXECUTE (Ctrl+Enter)
              </button>
            </div>
          </div>

          {/* Quick presets row */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-white/5 scrollbar-thin">
            <span className="text-[10px] font-mono text-slate-500 shrink-0">Presets:</span>
            {presetQueries.map((preset) => (
              <button
                key={preset.label}
                onClick={() => {
                  setQuery(preset.sql);
                  runQuery(preset.sql);
                }}
                className="shrink-0 px-2 py-0.5 rounded bg-white/5 border border-white/5 text-[9px] font-mono text-slate-400 hover:border-cyan-500/30 hover:text-cyan-300 hover:bg-cyan-500/5 transition"
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="relative">
            <textarea
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                  e.preventDefault();
                  runQuery(query);
                }
              }}
              className="w-full h-24 bg-slate-900/80 border border-white/5 focus:border-cyan-500/40 rounded-xl p-3 font-mono text-xs text-cyan-200 placeholder-slate-600 focus:outline-none resize-none shadow-inner"
              placeholder="SELECT * FROM table;"
            />
            <div className="absolute bottom-2 right-3 pointer-events-none text-[9px] font-mono text-slate-500">
              Lines: {query.split("\n").length}
            </div>
          </div>
        </div>

        {/* SQL Output Results Pane */}
        <div className="flex-1 bg-white/[0.03] border border-white/5 rounded-2xl p-4 backdrop-blur-xl flex flex-col min-h-0 relative overflow-hidden">
          <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-3 shrink-0">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-cyan-400" />
              <span className="text-xs font-mono font-bold text-slate-300">
                RESULTSET TERMINAL
              </span>
            </div>

            {result && (
              <div className="flex items-center gap-3">
                {result.success ? (
                  <span className="flex items-center gap-1 text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                    <CheckCircle2 className="w-3 h-3" />
                    STATUS: OK
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-[10px] font-mono text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/20">
                    <AlertTriangle className="w-3 h-3" />
                    STATUS: FAILED
                  </span>
                )}
                <span className="text-[10px] font-mono text-slate-500">
                  Rows: {result.rows ? result.rows.length : 0}
                </span>
              </div>
            )}
          </div>

          {/* Explanation banner */}
          {explanation && result?.success && (
            <div className="mb-3 flex items-start gap-2 bg-purple-500/5 border border-purple-500/10 rounded-xl p-2.5 shrink-0">
              <BookOpen className="w-3.5 h-3.5 text-purple-400 mt-0.5 shrink-0" />
              <p className="text-[10px] text-slate-400 font-mono leading-relaxed">
                <span className="text-purple-300 font-semibold">Engine Context:</span> {explanation}
              </p>
            </div>
          )}

          {/* Table Container */}
          <div className="flex-1 overflow-auto min-h-0 scrollbar-thin">
            {loading ? (
              <div className="h-full flex flex-col items-center justify-center gap-3">
                <div className="w-6 h-6 border-2 border-t-cyan-400 border-r-cyan-400 border-b-transparent border-l-transparent rounded-full animate-spin" />
                <span className="text-xs font-mono text-slate-500 uppercase tracking-widest animate-pulse">
                  Polling SQL database sectors...
                </span>
              </div>
            ) : result ? (
              result.success ? (
                result.rows && result.rows.length > 0 ? (
                  <div className="inline-block min-w-full align-middle border border-white/5 rounded-xl overflow-hidden shadow-2xl bg-slate-900/40">
                    <table className="min-w-full divide-y divide-white/5">
                      <thead className="bg-white/5 font-mono text-[10px] text-cyan-300 font-bold uppercase tracking-wider">
                        <tr>
                          {result.columns.map((col) => (
                            <th key={col} className="px-4 py-3 text-left">
                              {col}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5 font-mono text-xs text-slate-300 bg-slate-950/20">
                        {result.rows.map((row, rowIdx) => (
                          <tr key={rowIdx} className="hover:bg-cyan-500/5 transition">
                            {result.columns.map((col) => (
                              <td key={col} className="px-4 py-2.5 max-w-xs truncate">
                                {row[col] !== null && row[col] !== undefined ? (
                                  typeof row[col] === "object" ? (
                                    JSON.stringify(row[col])
                                  ) : (
                                    String(row[col])
                                  )
                                ) : (
                                  <span className="text-slate-600 italic">NULL</span>
                                )}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center p-6 text-center">
                    <Database className="w-10 h-10 text-slate-600 mb-2" />
                    <p className="text-xs font-mono text-slate-400 font-semibold uppercase tracking-wider">
                      Empty Set Returned
                    </p>
                    <p className="text-[10px] font-mono text-slate-500 mt-1 max-w-xs leading-relaxed">
                      {result.message || "Query ran successfully, but no records were matching."}
                    </p>
                  </div>
                )
              ) : (
                <div className="bg-rose-500/5 border border-rose-500/10 rounded-xl p-4 flex flex-col gap-2">
                  <div className="flex items-center gap-2 text-rose-400">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span className="text-xs font-mono font-bold">SQL SYNTAX / COMPILER REJECTED:</span>
                  </div>
                  <pre className="font-mono text-[11px] text-rose-300 whitespace-pre-wrap leading-relaxed bg-slate-900/50 p-3 rounded-lg border border-rose-500/10">
                    {result.error}
                  </pre>
                  <div className="mt-1 text-[10px] font-mono text-slate-500">
                    💡 Hint: Ensure you are referencing real tables like <span className="text-slate-400 font-bold">users</span>, <span className="text-slate-400 font-bold">voice_commands</span>, or <span className="text-slate-400 font-bold">reminders</span>.
                  </div>
                </div>
              )
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-500">
                <Terminal className="w-8 h-8 text-slate-600 mb-2" />
                <p className="text-xs font-mono font-semibold uppercase tracking-widest">
                  Query Output Idle
                </p>
                <p className="text-[10px] font-mono text-slate-600 mt-1">
                  Draft a custom SQL statement or click a Quick Preset from the console.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
