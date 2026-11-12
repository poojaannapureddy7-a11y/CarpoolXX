import React, { useState, useEffect } from 'react';
import { Database, Terminal, ShieldCheck } from 'lucide-react';
import { api } from '../../services/api.ts';
import { useAuth } from '../../context/AuthContext.tsx';

export const DbStatusBadge: React.FC = () => {
  const { openSqlWorkbench } = useAuth();
  const [status, setStatus] = useState<{ isConnectedToMysql: boolean; activeEngine: string } | null>(null);

  useEffect(() => {
    api.getDbStatus()
      .then((data) => {
        setStatus({
          isConnectedToMysql: data.isConnectedToMysql,
          activeEngine: data.activeEngine,
        });
      })
      .catch(() => {});
  }, []);

  return (
    <button
      onClick={openSqlWorkbench}
      title="Click to open CarpoolX DBMS SQL Workbench & 22-Test Suite Runner"
      className="group flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0D1628] border border-cyan-500/20 hover:border-cyan-400/40 text-xs text-slate-300 hover:text-white transition-all shadow-sm cursor-pointer whitespace-nowrap shrink-0"
    >
      <div className="relative flex items-center justify-center">
        <Database className="w-3.5 h-3.5 text-cyan-400 group-hover:scale-110 transition-transform" />
      </div>
      <span className="font-mono text-[11px] font-medium text-cyan-200">
        {status?.isConnectedToMysql ? 'MySQL: carpoolx' : 'ACID RDBMS'}
      </span>
      <span className="text-slate-500 text-[10px]">·</span>
      <span className="flex items-center gap-1 text-[11px] text-slate-400 group-hover:text-cyan-300">
        <Terminal className="w-3 h-3 text-cyan-400" />
        SQL Studio
      </span>
    </button>
  );
};
