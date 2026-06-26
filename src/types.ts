export type TabType = 
  | "dashboard" 
  | "voice" 
  | "vscode" 
  | "database" 
  | "system" 
  | "files" 
  | "vision" 
  | "settings";

export interface ChatMessage {
  id: string;
  sender: "user" | "nova";
  text: string;
  timestamp: string;
  isGenerating?: boolean;
}

export interface FSNode {
  name: string;
  path: string;
  type: "file" | "directory";
  size?: number;
  children?: FSNode[];
}

export interface SystemProcess {
  name: string;
  pid: number;
  cpu: number;
  ram: string;
  status: string;
}

export interface SystemStats {
  cpu: {
    model: string;
    cores: number;
    usagePercent: number;
  };
  ram: {
    total: string;
    used: string;
    free: string;
    usagePercent: string;
  };
  disk: {
    total: string;
    used: string;
    free: string;
    usagePercent: string;
  };
  gpu: {
    model: string;
    usagePercent: number;
    temp: string;
  };
  battery: {
    charging: boolean;
    percentage: number;
  };
  network: {
    status: string;
    pingMs: number;
  };
  processes: SystemProcess[];
}

export interface SQLQueryResult {
  success: boolean;
  columns: string[];
  rows: any[];
  error?: string;
  message?: string;
  affectedRows?: number;
}

export interface ProjectTemplate {
  name: string;
  language: string;
  files: { [path: string]: string };
}
