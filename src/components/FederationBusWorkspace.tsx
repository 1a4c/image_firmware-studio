import React, { useState } from 'react';
import {
  Radar,
  Network,
  Share2,
  MessageSquareCode,
  DownloadCloud,
  RefreshCw,
  Send,
  Plus,
  Route,
  GitFork,
} from 'lucide-react';
import {
  DiscoveredDevice,
  MeshLink,
  MqttMessage,
  OtaRelease,
  RouteCandidate,
  SubsystemId,
} from '../types/workbench';

interface FederationBusWorkspaceProps {
  focusedSubsystem: SubsystemId | null;
  devices: DiscoveredDevice[];
  meshLinks: MeshLink[];
  routes: RouteCandidate[];
  mqttMessages: MqttMessage[];
  otaReleases: OtaRelease[];
  onDiscoverScan: () => void;
  onCycleDeviceRole: (deviceId: string) => void;
  onSyncTwin: (deviceId: string) => void;
  onToggleMeshLink: (linkId: string) => void;
  onActivateRoute: (routeId: string) => void;
  onOptimizeRoutes: () => void;
  onPublishMqtt: (topic: string, payload: string, qos: 0 | 1 | 2, retained: boolean) => void;
  onDeployOta: (releaseId: string) => void;
}

export const FederationBusWorkspace: React.FC<FederationBusWorkspaceProps> = ({
  focusedSubsystem,
  devices,
  meshLinks,
  routes,
  mqttMessages,
  otaReleases,
  onDiscoverScan,
  onCycleDeviceRole,
  onSyncTwin,
  onToggleMeshLink,
  onActivateRoute,
  onOptimizeRoutes,
  onPublishMqtt,
  onDeployOta,
}) => {
  const [topicFilter, setTopicFilter] = useState('');
  const [pubTopic, setPubTopic] = useState('laplace/twin/ridge-alpha/command');
  const [pubPayload, setPubPayload] = useState('{"action":"align_voltage_rinse","target_mv":3300}');
  const [pubQos, setPubQos] = useState<0 | 1 | 2>(1);
  const [pubRetained, setPubRetained] = useState(false);
  const [scanning, setScanning] = useState(false);

  const highlightClass = (id: SubsystemId) =>
    focusedSubsystem === id
      ? 'border-cyan-500/70 bg-[#121926]'
      : 'border-slate-800/90 bg-[#101520]';

  const handleScanClick = () => {
    setScanning(true);
    onDiscoverScan();
    setTimeout(() => setScanning(false), 600);
  };

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pubTopic.trim() || !pubPayload.trim()) return;
    onPublishMqtt(pubTopic.trim(), pubPayload.trim(), pubQos, pubRetained);
  };

  const filteredMessages = mqttMessages.filter(
    (m) =>
      !topicFilter.trim() ||
      m.topic.toLowerCase().includes(topicFilter.toLowerCase()) ||
      m.payload.toLowerCase().includes(topicFilter.toLowerCase())
  );

  const syncedCount = devices.filter((d) => d.twinSynced).length;

  // Deterministic coordinates for Edge Mesh SVG nodes
  const nodePositions: Record<string, { x: number; y: number }> = {
    'dev-stm32-01': { x: 80, y: 110 },
    'dev-stm32-02': { x: 210, y: 55 },
    'dev-stm32-03': { x: 230, y: 165 },
    'dev-stm32-04': { x: 360, y: 110 },
  };

  return (
    <div className="space-y-6">
      {/* Row 1: Distributed Devices & Discovery + Twin Federation */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        <section
          className={`xl:col-span-8 rounded-lg border p-5 ${
            focusedSubsystem === 'device_discovery'
              ? highlightClass('device_discovery')
              : highlightClass('distributed_devices')
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800/80">
            <div className="flex items-center gap-2.5">
              <Radar className="w-4 h-4 text-cyan-400 shrink-0" />
              <h2 className="text-base font-semibold text-slate-100">
                Distributed Devices &amp; Discovery
              </h2>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs text-slate-400 tabular-nums">
                {devices.length} Nodes Registered
              </span>
              <button
                type="button"
                onClick={handleScanClick}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-cyan-500 text-slate-950 text-xs font-medium hover:bg-cyan-400 transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className={`w-3.5 h-3.5 ${scanning ? 'animate-spin' : ''}`} />
                {scanning ? 'Sweeping Mesh...' : 'Far-End Scan'}
              </button>
            </div>
          </div>

          <div className="overflow-x-auto mt-3">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2 pr-3 font-medium">Node / MCU</th>
                  <th className="py-2 px-2 font-medium">Protocol</th>
                  <th className="py-2 px-2 font-medium">Federation Role</th>
                  <th className="py-2 px-2 font-medium text-right">RSSI</th>
                  <th className="py-2 px-2 font-medium text-right">Firmware</th>
                  <th className="py-2 px-2 font-medium text-right">Health</th>
                  <th className="py-2 pl-2 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {devices.map((dev) => (
                  <tr key={dev.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-2.5 pr-3">
                      <div className="font-medium text-slate-100">{dev.name}</div>
                      <div className="font-mono text-[11px] text-slate-400">
                        {dev.mcu} · {dev.mac}
                      </div>
                    </td>
                    <td className="py-2.5 px-2 text-slate-300">{dev.protocol}</td>
                    <td className="py-2.5 px-2 font-mono text-cyan-300">{dev.federationRole}</td>
                    <td className="py-2.5 px-2 font-mono text-right tabular-nums text-slate-300">
                      {dev.rssiDbm} dBm
                    </td>
                    <td className="py-2.5 px-2 font-mono text-right text-slate-300">
                      {dev.firmwareVersion}
                    </td>
                    <td
                      className={`py-2.5 px-2 font-mono text-right tabular-nums font-medium ${
                        dev.healthScore >= 90
                          ? 'text-emerald-400'
                          : dev.healthScore >= 80
                          ? 'text-amber-300'
                          : 'text-rose-400'
                      }`}
                    >
                      {dev.healthScore}%
                    </td>
                    <td className="py-2.5 pl-2 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onCycleDeviceRole(dev.id)}
                        className="px-2.5 py-1 rounded border border-slate-700 text-slate-300 hover:text-white hover:border-slate-500 transition-colors"
                      >
                        Cycle Role
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Twin Federation (4 cols) */}
        <section className={`xl:col-span-4 rounded-lg border p-5 flex flex-col justify-between ${highlightClass('twin_federation')}`}>
          <div>
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-800/80">
              <div className="flex items-center gap-2">
                <Share2 className="w-4 h-4 text-cyan-400 shrink-0" />
                <h2 className="text-base font-semibold text-slate-100">
                  Twin Federation
                </h2>
              </div>
              <span className="font-mono text-xs text-slate-300 tabular-nums">
                {syncedCount}/{devices.length} Synchronized
              </span>
            </div>

            <div className="mt-3 space-y-2.5">
              {devices.map((dev) => (
                <div
                  key={dev.id}
                  className="p-3 rounded border border-slate-800 bg-[#0B0E14] flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-slate-100 truncate">{dev.name}</div>
                    <div className="font-mono text-[11px] mt-0.5 tabular-nums">
                      <span className={dev.twinSynced ? 'text-emerald-400' : 'text-amber-300'}>
                        {dev.twinSynced ? '● Shadow Locked' : '▲ Drift Detected'}
                      </span>
                      <span className="text-slate-500"> · </span>
                      <span className="text-slate-300">{dev.twinDriftMs} ms</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSyncTwin(dev.id)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded border transition-colors whitespace-nowrap shrink-0 ${
                      dev.twinSynced
                        ? 'border-slate-700 text-slate-300 hover:text-white'
                        : 'border-amber-500/50 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25'
                    }`}
                  >
                    <RefreshCw className="w-3 h-3" />
                    Sync Twin
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Network className="w-3.5 h-3.5 text-cyan-400" />
              Projected shadow state over Session-4 route
            </span>
          </div>
        </section>
      </div>

      {/* Row 2: Edge Mesh + Route Intelligence */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Edge Mesh (6 cols) */}
        <section className={`xl:col-span-6 rounded-lg border p-5 ${highlightClass('edge_mesh')}`}>
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-800/80">
            <div className="flex items-center gap-2.5">
              <GitFork className="w-4 h-4 text-cyan-400 shrink-0" />
              <h2 className="text-base font-semibold text-slate-100">
                Edge Mesh Topology
              </h2>
            </div>
            <span className="text-xs font-mono text-slate-400 tabular-nums">
              {meshLinks.filter((l) => l.active).length}/{meshLinks.length} Links Active
            </span>
          </div>

          <div className="mt-3 rounded border border-slate-800 bg-[#080B10] p-2">
            <svg viewBox="0 0 440 210" className="w-full h-44 select-none">
              {meshLinks.map((link) => {
                const src = nodePositions[link.sourceId] ?? { x: 80, y: 100 };
                const dst = nodePositions[link.targetId] ?? { x: 350, y: 100 };
                const mx = (src.x + dst.x) / 2;
                const my = (src.y + dst.y) / 2;
                return (
                  <g
                    key={link.id}
                    onClick={() => onToggleMeshLink(link.id)}
                    className="cursor-pointer"
                  >
                    <line
                      x1={src.x}
                      y1={src.y}
                      x2={dst.x}
                      y2={dst.y}
                      stroke={link.active ? '#06B6D4' : '#334155'}
                      strokeWidth={link.active ? 2 : 1.2}
                      strokeDasharray={link.active ? undefined : '4 3'}
                    />
                    <rect x={mx - 28} y={my - 9} width="56" height="18" rx="3" fill="#0B0E14" stroke="#1E293B" />
                    <text
                      x={mx}
                      y={my + 3}
                      textAnchor="middle"
                      fill={link.active ? '#67E8F9' : '#64748B'}
                      fontSize="9"
                      fontFamily="JetBrains Mono"
                    >
                      {link.latencyMs}ms
                    </text>
                  </g>
                );
              })}

              {devices.slice(0, 4).map((dev) => {
                const pos = nodePositions[dev.id] ?? { x: 360, y: 180 };
                return (
                  <g key={dev.id}>
                    <circle
                      cx={pos.x}
                      cy={pos.y}
                      r="18"
                      fill="#0F172A"
                      stroke={dev.twinSynced ? '#10B981' : '#F59E0B'}
                      strokeWidth="2"
                    />
                    <text
                      x={pos.x}
                      y={pos.y + 3}
                      textAnchor="middle"
                      fill="#F1F5F9"
                      fontSize="9"
                      fontFamily="JetBrains Mono"
                    >
                      {dev.id.slice(-2).toUpperCase()}
                    </text>
                    <text
                      x={pos.x}
                      y={pos.y + 30}
                      textAnchor="middle"
                      fill="#94A3B8"
                      fontSize="9"
                      fontFamily="DM Sans"
                    >
                      {dev.name}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="mt-3 space-y-1.5 text-xs">
            {meshLinks.map((link) => (
              <div
                key={link.id}
                className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded bg-[#0B0E14] border border-slate-800/80"
              >
                <span className="font-mono text-slate-300 truncate">
                  {link.protocol} · {link.rssiDbm} dBm · Loss {link.lossPct}%
                </span>
                <button
                  type="button"
                  onClick={() => onToggleMeshLink(link.id)}
                  className={`px-2 py-0.5 rounded font-mono text-[11px] border whitespace-nowrap ${
                    link.active
                      ? 'border-cyan-500/40 text-cyan-300 bg-cyan-500/10'
                      : 'border-slate-700 text-slate-400'
                  }`}
                >
                  {link.active ? 'Link Up' : 'Disabled'}
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Route Intelligence (6 cols) */}
        <section className={`xl:col-span-6 rounded-lg border p-5 flex flex-col justify-between ${highlightClass('route_intelligence')}`}>
          <div>
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-800/80">
              <div className="flex items-center gap-2.5">
                <Route className="w-4 h-4 text-cyan-400 shrink-0" />
                <h2 className="text-base font-semibold text-slate-100">
                  Route Intelligence &amp; Chord Solver
                </h2>
              </div>
              <button
                type="button"
                onClick={onOptimizeRoutes}
                className="px-3 py-1.5 rounded bg-cyan-500 text-slate-950 text-xs font-medium hover:bg-cyan-400 transition-colors whitespace-nowrap"
              >
                Adopt Optimal Route
              </button>
            </div>

            <div className="mt-3 space-y-3">
              {routes.map((rt) => (
                <div
                  key={rt.id}
                  className={`p-3.5 rounded border text-xs space-y-2 transition-colors ${
                    rt.active
                      ? 'border-cyan-500/60 bg-cyan-950/20'
                      : 'border-slate-800 bg-[#0B0E14]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="font-medium text-slate-100">{rt.name}</div>
                      <div className="font-mono text-[11px] text-slate-400 mt-0.5">
                        {rt.hops.join(' → ')}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onActivateRoute(rt.id)}
                      className={`px-2.5 py-1 rounded font-medium border whitespace-nowrap shrink-0 ${
                        rt.active
                          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                          : 'border-slate-700 text-slate-300 hover:border-cyan-500'
                      }`}
                    >
                      {rt.active ? 'Active Chord' : 'Select Route'}
                    </button>
                  </div>
                  <div className="flex flex-wrap justify-between gap-2 font-mono text-[11px] text-slate-300 tabular-nums pt-1 border-t border-slate-800/60">
                    <span>Latency {rt.latencyMs.toFixed(1)} ms</span>
                    <span>Reliability {rt.reliabilityPct.toFixed(1)}%</span>
                    <span>Energy {rt.energyCostMw.toFixed(1)} mW</span>
                    <span className="text-cyan-300 font-semibold">Score {rt.score.toFixed(1)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800/80 text-xs text-slate-400">
            Route scores balance Session-4 chord latency, packet loss, and edge node energy budget.
          </div>
        </section>
      </div>

      {/* Row 3: MQTT Message Bus + OTA */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        <section className={`xl:col-span-7 rounded-lg border p-5 flex flex-col justify-between ${highlightClass('mqtt_bus')}`}>
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800/80">
              <div className="flex items-center gap-2.5">
                <MessageSquareCode className="w-4 h-4 text-cyan-400 shrink-0" />
                <h2 className="text-base font-semibold text-slate-100">
                  MQTT Message Bus
                </h2>
              </div>
              <input
                type="text"
                value={topicFilter}
                onChange={(e) => setTopicFilter(e.target.value)}
                placeholder="Filter topic or payload..."
                className="w-56 bg-[#0B0E14] border border-slate-700 rounded px-2.5 py-1 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div className="mt-3 max-h-56 overflow-y-auto divide-y divide-slate-800/60 border border-slate-800 rounded bg-[#080B10]">
              {filteredMessages.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400">
                  No MQTT frames match "{topicFilter}". Publish a message or clear the filter.
                </div>
              ) : (
                filteredMessages.map((msg) => (
                  <div key={msg.id} className="px-3 py-2 text-xs">
                    <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                      <span className="text-cyan-300 truncate">{msg.topic}</span>
                      <span className="text-slate-400 whitespace-nowrap shrink-0 tabular-nums">
                        QoS {msg.qos} · {msg.bytes}B · {msg.timestamp}
                      </span>
                    </div>
                    <div className="font-mono text-[11px] text-slate-300 mt-1 break-all">
                      {msg.payload}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <form onSubmit={handlePublish} className="mt-4 pt-3 border-t border-slate-800/80 space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <input
                type="text"
                value={pubTopic}
                onChange={(e) => setPubTopic(e.target.value)}
                placeholder="Topic"
                className="sm:col-span-6 bg-[#0B0E14] border border-slate-700 rounded px-2.5 py-1.5 font-mono text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
              />
              <select
                value={pubQos}
                onChange={(e) => setPubQos(Number(e.target.value) as 0 | 1 | 2)}
                className="sm:col-span-2 bg-[#0B0E14] border border-slate-700 rounded px-2 py-1.5 font-mono text-xs text-slate-200"
              >
                <option value={0}>QoS 0</option>
                <option value={1}>QoS 1</option>
                <option value={2}>QoS 2</option>
              </select>
              <label className="sm:col-span-2 flex items-center gap-1.5 text-xs text-slate-300 px-2">
                <input
                  type="checkbox"
                  checked={pubRetained}
                  onChange={(e) => setPubRetained(e.target.checked)}
                  className="accent-cyan-500"
                />
                Retain
              </label>
              <button
                type="submit"
                className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded bg-cyan-500 text-slate-950 text-xs font-medium hover:bg-cyan-400 transition-colors whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5" />
                Publish
              </button>
            </div>
            <input
              type="text"
              value={pubPayload}
              onChange={(e) => setPubPayload(e.target.value)}
              placeholder="JSON payload"
              className="w-full bg-[#0B0E14] border border-slate-700 rounded px-2.5 py-1.5 font-mono text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
            />
          </form>
        </section>

        {/* OTA Manager (5 cols) */}
        <section className={`xl:col-span-5 rounded-lg border p-5 ${highlightClass('ota')}`}>
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-800/80">
            <div className="flex items-center gap-2.5">
              <DownloadCloud className="w-4 h-4 text-cyan-400 shrink-0" />
              <h2 className="text-base font-semibold text-slate-100">
                OTA Firmware Manager
              </h2>
            </div>
            <span className="text-xs text-slate-400">SHA-256 Verified</span>
          </div>

          <div className="mt-3 space-y-3">
            {otaReleases.map((rel) => (
              <div
                key={rel.id}
                className="p-3.5 rounded border border-slate-800 bg-[#0B0E14] space-y-2 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="font-mono font-semibold text-slate-100">{rel.version}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      {rel.targetMcu} · {rel.sizeKb} KB · {rel.channel}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeployOta(rel.id)}
                    disabled={rel.rolloutPct === 100}
                    className={`px-3 py-1.5 rounded font-medium whitespace-nowrap shrink-0 transition-colors ${
                      rel.rolloutPct === 100
                        ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 cursor-default'
                        : 'bg-cyan-500 text-slate-950 hover:bg-cyan-400'
                    }`}
                  >
                    {rel.rolloutPct === 100 ? 'Verified 100%' : 'Push Rollout'}
                  </button>
                </div>

                <p className="text-slate-300 leading-relaxed">{rel.notes}</p>

                <div className="space-y-1">
                  <div className="flex justify-between font-mono text-[11px] text-slate-400">
                    <span>SHA {rel.sha256}</span>
                    <span className="tabular-nums text-slate-200">{rel.rolloutPct}%</span>
                  </div>
                  <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        rel.rolloutPct === 100 ? 'bg-emerald-500' : 'bg-cyan-500'
                      }`}
                      style={{ width: `${rel.rolloutPct}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
