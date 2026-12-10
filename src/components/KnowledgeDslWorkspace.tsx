import React, { useState } from 'react';
import {
  Terminal,
  GitGraph,
  Layers,
  GitBranch,
  Play,
  SkipForward,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import {
  DependencyNode,
  DslParseResult,
  KnowledgeEdge,
  KnowledgeNode,
  SubsystemId,
} from '../types/workbench';

interface KnowledgeDslWorkspaceProps {
  focusedSubsystem: SubsystemId | null;
  dslSource: string;
  dslParsed: DslParseResult;
  dslCursor: number;
  dslAutoRunning: boolean;
  dslTraceLog: string[];
  knowledgeNodes: KnowledgeNode[];
  knowledgeEdges: KnowledgeEdge[];
  dependencyNodes: DependencyNode[];
  onChangeDslSource: (val: string) => void;
  onResetDslDefault: () => void;
  onStepDsl: () => void;
  onToggleRunDsl: () => void;
  onResetCursor: () => void;
  onJumpToSubsystem: (sub: SubsystemId) => void;
  onToggleDepStatus: (depId: string) => void;
}

export const KnowledgeDslWorkspace: React.FC<KnowledgeDslWorkspaceProps> = ({
  focusedSubsystem,
  dslSource,
  dslParsed,
  dslCursor,
  dslAutoRunning,
  dslTraceLog,
  knowledgeNodes,
  knowledgeEdges,
  dependencyNodes,
  onChangeDslSource,
  onResetDslDefault,
  onStepDsl,
  onToggleRunDsl,
  onResetCursor,
  onJumpToSubsystem,
  onToggleDepStatus,
}) => {
  const [selectedNodeId, setSelectedNodeId] = useState<string>('kn-twin');
  const [selectedDepId, setSelectedDepId] = useState<string>('dep-3d-twin');
  const [fabricFilter, setFabricFilter] = useState<string>('ALL');

  const highlightClass = (id: SubsystemId) =>
    focusedSubsystem === id
      ? 'border-cyan-500/70 bg-[#121926]'
      : 'border-slate-800/90 bg-[#101520]';

  const activeToken = dslParsed.tokens[dslCursor] ?? dslParsed.tokens[0];
  const selectedNode = knowledgeNodes.find((n) => n.id === selectedNodeId) ?? knowledgeNodes[0];
  const selectedDep = dependencyNodes.find((d) => d.id === selectedDepId) ?? dependencyNodes[0];

  const layerColors: Record<KnowledgeNode['layer'], string> = {
    HARDWARE: '#38BDF8',
    PROTOCOL: '#A78BFA',
    TWIN: '#06B6D4',
    ENERGY: '#10B981',
    COGNITION: '#F59E0B',
  };

  const filteredFabricNodes = knowledgeNodes.filter(
    (n) => fabricFilter === 'ALL' || n.layer === fabricFilter
  );

  // Downstream dependents for impact analysis
  const downstreamIds = dependencyNodes
    .filter((d) => d.dependsOn.includes(selectedDep.id))
    .map((d) => d.id);

  return (
    <div className="space-y-6">
      {/* Row 1: DSL Runtime */}
      <section className={`rounded-lg border p-5 ${highlightClass('dsl_runtime')}`}>
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800/80">
          <div className="flex items-center gap-2.5">
            <Terminal className="w-4 h-4 text-cyan-400 shrink-0" />
            <h2 className="text-base font-semibold text-slate-100">
              DSL Runtime &amp; Pseudo-Code Pipeline Interpreter
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onStepDsl}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-slate-700 text-slate-200 hover:border-cyan-500 text-xs font-medium transition-colors whitespace-nowrap"
            >
              <SkipForward className="w-3.5 h-3.5" />
              Step Token
            </button>
            <button
              type="button"
              onClick={onToggleRunDsl}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                dslAutoRunning
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/50'
                  : 'bg-cyan-500 text-slate-950 hover:bg-cyan-400'
              }`}
            >
              <Play className="w-3.5 h-3.5" />
              {dslAutoRunning ? 'Pause Pipeline' : 'Execute Pipeline'}
            </button>
            <button
              type="button"
              onClick={onResetCursor}
              className="px-2.5 py-1.5 rounded border border-slate-700 text-slate-300 hover:text-white text-xs transition-colors"
            >
              Reset PC
            </button>
            <button
              type="button"
              onClick={onResetDslDefault}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-slate-700 text-slate-300 hover:text-white text-xs transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Restore Source
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 mt-4">
          <div className="xl:col-span-6 space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Pipeline Source ({dslParsed.tokens.length} operators · {dslParsed.lineCount} lines)</span>
              <span className="font-mono text-cyan-300 tabular-nums">
                PC: {dslCursor + 1}/{Math.max(1, dslParsed.tokens.length)}
              </span>
            </div>
            <textarea
              value={dslSource}
              onChange={(e) => onChangeDslSource(e.target.value)}
              rows={6}
              spellCheck={false}
              className="w-full rounded border border-slate-800 bg-[#080B10] p-3 font-mono text-xs leading-relaxed text-slate-100 focus:outline-none focus:border-cyan-500"
            />
            {dslParsed.warnings.length > 0 && (
              <div className="flex items-start gap-2 rounded border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
                <div>{dslParsed.warnings[0]}</div>
              </div>
            )}

            <div className="rounded border border-slate-800 bg-[#080B10] p-3">
              <div className="text-[11px] font-mono text-slate-400 mb-2">
                EXECUTION TRACE STREAM
              </div>
              <div className="max-h-32 overflow-y-auto space-y-1 font-mono text-[11px]">
                {dslTraceLog.map((line, i) => (
                  <div key={i} className="text-slate-300 leading-relaxed">
                    {line}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="xl:col-span-6 space-y-3">
            <div className="text-xs text-slate-400">
              Resolved Operator AST Chain (Click any token to jump to target layer)
            </div>

            <div className="max-h-52 overflow-y-auto rounded border border-slate-800 bg-[#080B10] p-3 flex flex-wrap gap-1.5 content-start">
              {dslParsed.tokens.map((tok) => {
                const isActive = tok.index === dslCursor;
                return (
                  <button
                    key={tok.index}
                    type="button"
                    onClick={() => onJumpToSubsystem(tok.subsystem)}
                    className={`px-2 py-1 rounded font-mono text-[11px] border transition-colors text-left ${
                      isActive
                        ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200 font-semibold'
                        : 'bg-[#101520] border-slate-800 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <span className="text-slate-500 mr-1">{tok.index + 1}.</span>
                    {tok.raw}
                  </button>
                );
              })}
            </div>

            {activeToken && (
              <div className="rounded border border-slate-800 bg-[#0B0E14] p-3.5 text-xs space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-semibold text-cyan-300">
                    Active Operator: {activeToken.raw}
                  </span>
                  <button
                    type="button"
                    onClick={() => onJumpToSubsystem(activeToken.subsystem)}
                    className="text-xs text-cyan-400 hover:underline whitespace-nowrap"
                  >
                    Inspect {activeToken.subsystemLabel} →
                  </button>
                </div>
                <div className="text-slate-300">{activeToken.operationSummary}</div>
                <div className="font-mono text-[11px] text-slate-400">
                  Line {activeToken.line} · Scope Depth {activeToken.bracketDepth} · Target {activeToken.subsystemLabel}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Row 2: Knowledge Graph + Knowledge Fabric */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        <section className={`xl:col-span-7 rounded-lg border p-5 ${highlightClass('knowledge_graph')}`}>
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-800/80">
            <div className="flex items-center gap-2.5">
              <GitGraph className="w-4 h-4 text-cyan-400 shrink-0" />
              <h2 className="text-base font-semibold text-slate-100">
                Knowledge Graph
              </h2>
            </div>
            <span className="text-xs text-slate-400">
              {knowledgeNodes.length} Entities · {knowledgeEdges.length} Causal Edges
            </span>
          </div>

          <div className="mt-4 rounded border border-slate-800 bg-[#080B10] p-2 overflow-x-auto">
            <svg viewBox="0 0 960 410" className="w-full min-w-[640px] h-72 select-none">
              <defs>
                <marker id="kg-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#475569" />
                </marker>
                <marker id="kg-arrow-active" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#06B6D4" />
                </marker>
              </defs>

              {knowledgeEdges.map((edge, idx) => {
                const src = knowledgeNodes.find((n) => n.id === edge.from);
                const dst = knowledgeNodes.find((n) => n.id === edge.to);
                if (!src || !dst) return null;
                const isConnected = selectedNodeId === edge.from || selectedNodeId === edge.to;
                const mx = (src.x + dst.x) / 2;
                const my = (src.y + dst.y) / 2 - 8;
                return (
                  <g key={idx}>
                    <line
                      x1={src.x}
                      y1={src.y}
                      x2={dst.x}
                      y2={dst.y}
                      stroke={isConnected ? '#06B6D4' : '#334155'}
                      strokeWidth={isConnected ? 2 : 1.2}
                      strokeOpacity={isConnected ? 0.95 : 0.6}
                      markerEnd={isConnected ? 'url(#kg-arrow-active)' : 'url(#kg-arrow)'}
                    />
                    {isConnected && (
                      <text x={mx} y={my} textAnchor="middle" fill="#67E8F9" fontSize="10" fontFamily="JetBrains Mono">
                        {edge.relation}
                      </text>
                    )}
                  </g>
                );
              })}

              {knowledgeNodes.map((node) => {
                const isSelected = node.id === selectedNodeId;
                const color = layerColors[node.layer];
                return (
                  <g key={node.id} onClick={() => setSelectedNodeId(node.id)} className="cursor-pointer">
                    <rect
                      x={node.x - 66}
                      y={node.y - 22}
                      width="132"
                      height="44"
                      rx="6"
                      fill={isSelected ? '#162235' : '#0F172A'}
                      stroke={isSelected ? '#22D3EE' : color}
                      strokeWidth={isSelected ? 2 : 1.2}
                    />
                    <text x={node.x} y={node.y - 3} textAnchor="middle" fill="#F1F5F9" fontSize="11.5" fontWeight="600" fontFamily="DM Sans">
                      {node.label}
                    </text>
                    <text x={node.x} y={node.y + 13} textAnchor="middle" fill="#94A3B8" fontSize="9.5" fontFamily="JetBrains Mono">
                      {node.layer} · {node.health}%
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {selectedNode && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
              <span>
                Selected Entity: <strong className="text-slate-100">{selectedNode.label}</strong> ({selectedNode.layer})
              </span>
              <span className="font-mono text-cyan-300">{selectedNode.fabricBinding}</span>
            </div>
          )}
        </section>

        <section className={`xl:col-span-5 rounded-lg border p-5 ${highlightClass('knowledge_fabric')}`}>
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-800/80">
            <div className="flex items-center gap-2.5">
              <Layers className="w-4 h-4 text-cyan-400 shrink-0" />
              <h2 className="text-base font-semibold text-slate-100">
                Knowledge Fabric Bindings
              </h2>
            </div>
            <select
              value={fabricFilter}
              onChange={(e) => setFabricFilter(e.target.value)}
              className="bg-[#0B0E14] border border-slate-700 rounded px-2 py-1 text-xs text-slate-200"
            >
              <option value="ALL">All Layers</option>
              <option value="HARDWARE">Hardware</option>
              <option value="PROTOCOL">Protocol</option>
              <option value="TWIN">Twin</option>
              <option value="ENERGY">Energy</option>
              <option value="COGNITION">Cognition</option>
            </select>
          </div>

          <div className="mt-3 max-h-80 overflow-y-auto divide-y divide-slate-800/60">
            {filteredFabricNodes.map((node) => (
              <div
                key={node.id}
                onClick={() => setSelectedNodeId(node.id)}
                className={`py-2.5 px-2 rounded cursor-pointer transition-colors flex items-center justify-between gap-3 text-xs ${
                  selectedNodeId === node.id ? 'bg-cyan-950/25' : 'hover:bg-slate-800/30'
                }`}
              >
                <div className="min-w-0">
                  <div className="font-medium text-slate-100 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span className="truncate">{node.label}</span>
                  </div>
                  <div className="font-mono text-[11px] text-cyan-300 mt-0.5 truncate">
                    {node.fabricBinding}
                  </div>
                </div>
                <div className="text-right font-mono text-[11px] text-slate-400 shrink-0">
                  <div>{node.layer}</div>
                  <div className="text-slate-200 tabular-nums">{node.health}%</div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Row 3: Dependency Graph DAG */}
      <section className={`rounded-lg border p-5 ${highlightClass('dependency_graph')}`}>
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800/80">
          <div className="flex items-center gap-2.5">
            <GitBranch className="w-4 h-4 text-cyan-400 shrink-0" />
            <h2 className="text-base font-semibold text-slate-100">
              Cross-Layer Dependency Graph
            </h2>
          </div>
          <span className="text-xs text-slate-400">
            Click any module to trace upstream prerequisites &amp; downstream blast radius
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 mt-4">
          {dependencyNodes.map((dep) => {
            const isSelected = dep.id === selectedDep.id;
            const isUpstream = selectedDep.dependsOn.includes(dep.id);
            const isDownstream = downstreamIds.includes(dep.id);
            return (
              <div
                key={dep.id}
                onClick={() => setSelectedDepId(dep.id)}
                className={`p-3 rounded border cursor-pointer transition-colors text-xs space-y-2 ${
                  isSelected
                    ? 'border-cyan-400 bg-cyan-950/25'
                    : isUpstream
                    ? 'border-amber-500/50 bg-amber-950/15'
                    : isDownstream
                    ? 'border-emerald-500/50 bg-emerald-950/15'
                    : 'border-slate-800 bg-[#0B0E14] hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-slate-100 truncate">{dep.name}</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleDepStatus(dep.id);
                    }}
                    className={`font-mono text-[10px] px-1.5 py-0.5 rounded border ${
                      dep.status === 'VERIFIED'
                        ? 'border-emerald-500/40 text-emerald-300'
                        : 'border-rose-500/40 text-rose-300'
                    }`}
                  >
                    {dep.status}
                  </button>
                </div>
                <div className="font-mono text-[11px] text-slate-400">
                  {dep.layer.toUpperCase()} · {dep.version}
                </div>
                <div className="text-[11px] text-slate-300">
                  {isSelected
                    ? 'Selected Target'
                    : isUpstream
                    ? 'Upstream Requirement'
                    : isDownstream
                    ? 'Downstream Dependent'
                    : `Requires: ${dep.dependsOn.length === 0 ? 'Root HAL' : dep.dependsOn.join(', ')}`}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
