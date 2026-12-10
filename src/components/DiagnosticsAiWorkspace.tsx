import React, { useState } from 'react';
import {
  Bot,
  HeartPulse,
  Bell,
  Send,
  Check,
  ShieldAlert,
  Sparkles,
  PlusCircle,
  BrainCircuit,
} from 'lucide-react';
import {
  AiDiagnosticReport,
  AiHealthAudit,
  AlertItem,
  CognitiveMessage,
  SubsystemId,
} from '../types/workbench';

interface HealthBreakdownItem {
  label: string;
  score: number;
  detail: string;
}

interface DiagnosticsAiWorkspaceProps {
  focusedSubsystem: SubsystemId | null;
  compositeHealthScore: number;
  healthBreakdown: HealthBreakdownItem[];
  alerts: AlertItem[];
  aiReport: AiDiagnosticReport | null;
  aiAudit: AiHealthAudit | null;
  cognitiveMessages: CognitiveMessage[];
  aiLoading: boolean;
  auditLoading: boolean;
  cognitiveLoading: boolean;
  aiError: string | null;
  onAskAiAgent: (prompt: string) => void;
  onSendCognitiveMessage: (message: string) => void;
  onResetCognitiveSession: () => void;
  onRunHealthAudit: () => void;
  onAppendSuggestedDsl: (op: string) => void;
  onAcknowledgeAlert: (id: string) => void;
  onResolveAlert: (id: string) => void;
  onInjectTestAlert: () => void;
}

const PRESET_PROMPTS = [
  'Diagnose YouthYard-Cell-04 twin drift and suggest a DSL mitigation.',
  'Optimize Session-4 RTOS task jitter and rail yield efficiency.',
  'Analyze Far-End coverage SNR margin and Carbon Wallet offset yield.',
];

export const DiagnosticsAiWorkspace: React.FC<DiagnosticsAiWorkspaceProps> = ({
  focusedSubsystem,
  compositeHealthScore,
  healthBreakdown,
  alerts,
  aiReport,
  aiAudit,
  cognitiveMessages,
  aiLoading,
  auditLoading,
  cognitiveLoading,
  aiError,
  onAskAiAgent,
  onSendCognitiveMessage,
  onResetCognitiveSession,
  onRunHealthAudit,
  onAppendSuggestedDsl,
  onAcknowledgeAlert,
  onResolveAlert,
  onInjectTestAlert,
}) => {
  const [prompt, setPrompt] = useState(PRESET_PROMPTS[0]);
  const [cogInput, setCogInput] = useState('');
  const [alertFilter, setAlertFilter] = useState<'ALL' | 'OPEN' | 'CRITICAL'>('ALL');

  const highlightClass = (id: SubsystemId) =>
    focusedSubsystem === id
      ? 'border-cyan-500/70 bg-[#121926]'
      : 'border-slate-800/90 bg-[#101520]';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || aiLoading) return;
    onAskAiAgent(prompt.trim());
  };

  const handleCogSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cogInput.trim() || cognitiveLoading) return;
    onSendCognitiveMessage(cogInput.trim());
    setCogInput('');
  };

  const filteredAlerts = alerts.filter((a) => {
    if (alertFilter === 'OPEN') return !a.acknowledged;
    if (alertFilter === 'CRITICAL') return a.severity === 'CRITICAL';
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Row 1: Agent Runtime + Health Analysis */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        <section className={`xl:col-span-7 rounded-lg border p-5 flex flex-col justify-between ${highlightClass('agent_runtime')}`}>
          <div>
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-800/80">
              <div className="flex items-center gap-2.5">
                <Bot className="w-4 h-4 text-cyan-400 shrink-0" />
                <h2 className="text-base font-semibold text-slate-100">
                  AI Agent Runtime
                </h2>
              </div>
              <span className="text-xs text-slate-400">Structured Telemetry Diagnostics</span>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {PRESET_PROMPTS.map((p, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setPrompt(p)}
                  className="px-2.5 py-1 rounded border border-slate-800 bg-[#0B0E14] hover:border-slate-600 text-[11px] text-slate-300 text-left transition-colors"
                >
                  {p}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="mt-3 flex gap-2">
              <input
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Query Agent Runtime with live STM32, RTOS, Carbon, and DSL context..."
                className="flex-1 min-w-0 bg-[#0B0E14] border border-slate-700 rounded px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
              />
              <button
                type="submit"
                disabled={aiLoading}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-cyan-500 text-slate-950 text-xs font-medium hover:bg-cyan-400 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                {aiLoading ? 'Analyzing...' : 'Analyze'}
              </button>
            </form>

            {aiError && (
              <div className="mt-4 rounded border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
                {aiError}
              </div>
            )}

            {aiReport ? (
              <div className="mt-4 rounded border border-slate-800 bg-[#080B10] p-4 space-y-3 text-xs">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800">
                  <span className="font-mono font-semibold text-cyan-300">
                    RISK LEVEL: {aiReport.riskLevel}
                  </span>
                  <span className="font-mono text-slate-400">{aiReport.generatedAt}</span>
                </div>
                <p className="text-slate-100 leading-relaxed">{aiReport.summary}</p>
                <div className="text-slate-300">
                  <span className="text-slate-400 font-medium">Root Cause: </span>
                  {aiReport.rootCause}
                </div>
                <ul className="space-y-1 text-slate-300 list-disc pl-4">
                  {aiReport.recommendations.map((rec, i) => (
                    <li key={i}>{rec}</li>
                  ))}
                </ul>
                {aiReport.suggestedDslOp && (
                  <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
                    <code className="font-mono text-[11px] text-emerald-300">
                      {aiReport.suggestedDslOp}
                    </code>
                    <button
                      type="button"
                      onClick={() => onAppendSuggestedDsl(aiReport.suggestedDslOp)}
                      className="px-2.5 py-1 rounded border border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25 text-[11px] font-medium whitespace-nowrap"
                    >
                      Append to DSL Runtime
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="mt-4 rounded border border-slate-800/80 bg-[#080B10] p-6 text-center text-xs text-slate-400">
                Submit a diagnostic query to inspect live STM32 registers, RTOS jitter, twin drift, and DSL operators.
              </div>
            )}
          </div>
        </section>

        {/* Health Analysis (5 cols) */}
        <section className={`xl:col-span-5 rounded-lg border p-5 flex flex-col justify-between ${highlightClass('health_analysis')}`}>
          <div>
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-800/80">
              <div className="flex items-center gap-2.5">
                <HeartPulse className="w-4 h-4 text-cyan-400 shrink-0" />
                <h2 className="text-base font-semibold text-slate-100">
                  Health Analysis
                </h2>
              </div>
              <button
                type="button"
                onClick={onRunHealthAudit}
                disabled={auditLoading}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-slate-700 text-slate-200 hover:border-cyan-500 text-xs font-medium disabled:opacity-50 transition-colors whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                {auditLoading ? 'Auditing...' : 'Run AI Audit'}
              </button>
            </div>

            <div className="py-4 border-b border-slate-800/80 flex items-baseline justify-between">
              <div>
                <div className="text-[11px] text-slate-400">Composite Fleet Health</div>
                <div className="text-3xl font-mono font-bold text-slate-100 tabular-nums mt-0.5">
                  {compositeHealthScore.toFixed(1)}
                  <span className="text-sm font-normal text-slate-400 ml-1">/ 100</span>
                </div>
              </div>
              <div
                className={`font-mono text-xs font-semibold ${
                  compositeHealthScore >= 90
                    ? 'text-emerald-400'
                    : compositeHealthScore >= 78
                    ? 'text-amber-300'
                    : 'text-rose-400'
                }`}
              >
                {compositeHealthScore >= 90
                  ? '● NOMINAL'
                  : compositeHealthScore >= 78
                  ? '▲ ADVISORY'
                  : '✖ DEGRADED'}
              </div>
            </div>

            <div className="mt-3 space-y-2.5">
              {healthBreakdown.map((item) => (
                <div key={item.label} className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-300">{item.label}</span>
                    <span className="font-mono text-slate-200 tabular-nums">
                      {item.score.toFixed(0)}% · <span className="text-slate-400">{item.detail}</span>
                    </span>
                  </div>
                  <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        item.score >= 88
                          ? 'bg-emerald-500'
                          : item.score >= 75
                          ? 'bg-cyan-500'
                          : 'bg-amber-500'
                      }`}
                      style={{ width: `${Math.min(100, Math.max(0, item.score))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {aiError && !aiAudit && (
            <div className="mt-4 rounded border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
              {aiError}
            </div>
          )}

          {aiAudit && (
            <div className="mt-4 pt-3 border-t border-slate-800/80 text-xs space-y-1">
              <div className="font-mono text-[11px] text-cyan-300">
                AI AUDIT ({aiAudit.generatedAt}) · Weakest: {aiAudit.weakestSubsystem} · Drift ETA {aiAudit.projectedDriftMinutes}m
              </div>
              <p className="text-slate-300">{aiAudit.overallAssessment}</p>
              <p className="text-slate-400">Mitigation: {aiAudit.mitigationPlan}</p>
            </div>
          )}
        </section>
      </div>

      {/* Row 2: Cognitive Session + Alert Center */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Cognitive Session (6 cols) */}
        <section className={`xl:col-span-6 rounded-lg border p-5 flex flex-col justify-between ${highlightClass('cognitive_session')}`}>
          <div>
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-800/80">
              <div className="flex items-center gap-2.5">
                <BrainCircuit className="w-4 h-4 text-cyan-400 shrink-0" />
                <h2 className="text-base font-semibold text-slate-100">
                  Cognitive Session
                </h2>
              </div>
              <button
                type="button"
                onClick={onResetCognitiveSession}
                className="text-xs text-slate-400 hover:text-slate-200 underline"
              >
                New Session
              </button>
            </div>

            <div className="mt-3 h-60 overflow-y-auto space-y-2.5 rounded border border-slate-800 bg-[#080B10] p-3">
              {cognitiveMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`p-2.5 rounded text-xs leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-cyan-950/35 border border-cyan-500/30 text-slate-100 ml-6'
                      : 'bg-[#101520] border border-slate-800 text-slate-200 mr-6'
                  }`}
                >
                  <div className="flex justify-between font-mono text-[10px] text-slate-400 mb-1">
                    <span>{msg.role === 'user' ? 'OPERATOR' : 'COGNITIVE ENGINE'}</span>
                    <span>{msg.timestamp}</span>
                  </div>
                  <div>{msg.text}</div>
                </div>
              ))}
            </div>
          </div>

          <form onSubmit={handleCogSubmit} className="mt-3 flex gap-2">
            <input
              type="text"
              value={cogInput}
              onChange={(e) => setCogInput(e.target.value)}
              placeholder="Continue multi-turn reasoning session..."
              className="flex-1 min-w-0 bg-[#0B0E14] border border-slate-700 rounded px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
            />
            <button
              type="submit"
              disabled={cognitiveLoading}
              className="px-4 py-2 rounded bg-cyan-500 text-slate-950 text-xs font-medium hover:bg-cyan-400 disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              {cognitiveLoading ? 'Thinking...' : 'Send'}
            </button>
          </form>
        </section>

        {/* Alert Center (6 cols) */}
        <section className={`xl:col-span-6 rounded-lg border p-5 ${highlightClass('alert_center')}`}>
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800/80">
            <div className="flex items-center gap-2.5">
              <Bell className="w-4 h-4 text-cyan-400 shrink-0" />
              <h2 className="text-base font-semibold text-slate-100">
                Alert Center
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 p-1 bg-[#080B10] border border-slate-800 rounded-md">
                {(['ALL', 'OPEN', 'CRITICAL'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setAlertFilter(f)}
                    className={`px-2 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                      alertFilter === f
                        ? 'bg-slate-800 text-slate-100'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {f === 'ALL' ? 'All' : f === 'OPEN' ? 'Open' : 'Critical'}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={onInjectTestAlert}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-slate-700 text-slate-200 hover:border-slate-500 text-xs font-medium transition-colors whitespace-nowrap"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                Fault
              </button>
            </div>
          </div>

          <div className="mt-3 max-h-72 overflow-y-auto divide-y divide-slate-800/70">
            {filteredAlerts.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400">
                No active alerts in this filter view.
              </div>
            ) : (
              filteredAlerts.map((al) => {
                const sevColor =
                  al.severity === 'CRITICAL'
                    ? 'text-rose-400'
                    : al.severity === 'WARNING'
                    ? 'text-amber-300'
                    : 'text-cyan-300';
                return (
                  <div
                    key={al.id}
                    className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2">
                        <ShieldAlert className={`w-3.5 h-3.5 shrink-0 ${sevColor}`} />
                        <span className={`font-mono font-semibold ${sevColor}`}>
                          {al.severity}
                        </span>
                        <span className="text-slate-500">·</span>
                        <span className="text-slate-300 font-medium">{al.subsystem}</span>
                        <span className="text-slate-500">·</span>
                        <span className="font-mono text-slate-400 tabular-nums">{al.timestamp}</span>
                      </div>
                      <div className="font-medium text-slate-100">{al.title}</div>
                      <div className="text-slate-400">{al.detail}</div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {!al.acknowledged && (
                        <button
                          type="button"
                          onClick={() => onAcknowledgeAlert(al.id)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-700 text-slate-200 hover:border-cyan-500 transition-colors whitespace-nowrap"
                        >
                          <Check className="w-3 h-3" />
                          Ack
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onResolveAlert(al.id)}
                        className="px-2 py-1 rounded border border-slate-800 text-slate-400 hover:text-rose-300 hover:border-rose-500/40 transition-colors whitespace-nowrap"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
