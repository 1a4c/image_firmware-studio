import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Bot,
  Box,
  BrainCircuit,
  Cable,
  Cpu,
  DownloadCloud,
  GitBranch,
  GitFork,
  GitGraph,
  Globe,
  HeartPulse,
  History,
  Layers,
  Leaf,
  LineChart,
  Network,
  Pause,
  Play,
  Radar,
  Radio,
  Route,
  ScanEye,
  Server,
  Share2,
  ShieldAlert,
  Terminal,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  AiDiagnosticReport,
  AiHealthAudit,
  AiVisionResult,
  AlertItem,
  CarbonCreditEntry,
  CognitiveMessage,
  CoverageZone,
  DependencyNode,
  DiscoveredDevice,
  EnergyTransaction,
  LayerId,
  MeshLink,
  MqttMessage,
  OtaRelease,
  ProtocolChannel,
  RecordedEvent,
  RouteCandidate,
  RtosTask,
  SerialLogEntry,
  Stm32Pin,
  Stm32Registers,
  SubsystemId,
  TelemetryPoint,
} from './types/workbench';
import { DEFAULT_PSEUDO_DSL, parseDslScript } from './engine/dslParser';
import {
  INITIAL_ALERTS,
  INITIAL_CARBON_LEDGER,
  INITIAL_COGNITIVE_MESSAGES,
  INITIAL_COVERAGE_ZONES,
  INITIAL_DEPENDENCY_NODES,
  INITIAL_DEVICES,
  INITIAL_ENERGY_TXS,
  INITIAL_EVENTS,
  INITIAL_KNOWLEDGE_EDGES,
  INITIAL_KNOWLEDGE_NODES,
  INITIAL_MESH_LINKS,
  INITIAL_MQTT_MESSAGES,
  INITIAL_OTA_RELEASES,
  INITIAL_PINS,
  INITIAL_PROTOCOLS,
  INITIAL_REGISTERS,
  INITIAL_ROUTE_CANDIDATES,
  INITIAL_RTOS_TASKS,
  INITIAL_SERIAL_LOGS,
  INITIAL_TELEMETRY_SERIES,
} from './engine/initialState';
import { HardwareTwinWorkspace } from './components/HardwareTwinWorkspace';
import { FederationBusWorkspace } from './components/FederationBusWorkspace';
import { TelemetryYieldWorkspace } from './components/TelemetryYieldWorkspace';
import { KnowledgeDslWorkspace } from './components/KnowledgeDslWorkspace';
import { DiagnosticsAiWorkspace } from './components/DiagnosticsAiWorkspace';
import { PortalVisionWorkspace } from './components/PortalVisionWorkspace';

const DSL_STORAGE_KEY = 'ceos_studio_dsl_source_v2';

type StudioView = 'firmware' | 'telemetry' | 'federation' | 'knowledge' | 'ai' | 'portal';

interface LayerGroup {
  layerId: LayerId;
  title: string;
  items: {
    id: SubsystemId;
    label: string;
    view: StudioView;
    icon: typeof Cpu;
  }[];
}

const LAYER_TREE: LayerGroup[] = [
  {
    layerId: 'firmware',
    title: 'Firmware Layer',
    items: [
      { id: 'webserial', label: 'WebSerial', view: 'firmware', icon: Cable },
      { id: 'device_discovery', label: 'Device Discovery', view: 'federation', icon: Radar },
      { id: 'protocol_manager', label: 'Protocol Manager', view: 'firmware', icon: Radio },
      { id: 'virtual_stm32', label: 'Virtual STM32', view: 'firmware', icon: Cpu },
    ],
  },
  {
    layerId: 'digital_twin',
    title: 'Digital Twin Layer',
    items: [
      { id: 'telemetry', label: 'Telemetry', view: 'telemetry', icon: LineChart },
      { id: 'twin_3d', label: '3D Twin', view: 'firmware', icon: Box },
      { id: 'twin_federation', label: 'Twin Federation', view: 'federation', icon: Share2 },
    ],
  },
  {
    layerId: 'ai',
    title: 'AI Layer',
    items: [
      { id: 'agent_runtime', label: 'Agent Runtime', view: 'ai', icon: Bot },
      { id: 'cognitive_session', label: 'Cognitive Session', view: 'ai', icon: BrainCircuit },
      { id: 'health_analysis', label: 'Health Analysis', view: 'ai', icon: HeartPulse },
    ],
  },
  {
    layerId: 'knowledge',
    title: 'Knowledge Layer',
    items: [
      { id: 'knowledge_graph', label: 'Knowledge Graph', view: 'knowledge', icon: GitGraph },
      { id: 'knowledge_fabric', label: 'Knowledge Fabric', view: 'knowledge', icon: Layers },
      { id: 'dependency_graph', label: 'Dependency Graph', view: 'knowledge', icon: GitBranch },
      { id: 'dsl_runtime', label: 'DSL Runtime', view: 'knowledge', icon: Terminal },
    ],
  },
  {
    layerId: 'operations',
    title: 'Operations Layer',
    items: [
      { id: 'ota', label: 'OTA', view: 'federation', icon: DownloadCloud },
      { id: 'event_recorder', label: 'Event Recorder', view: 'telemetry', icon: History },
      { id: 'alert_center', label: 'Alert Center', view: 'ai', icon: ShieldAlert },
    ],
  },
  {
    layerId: 'business',
    title: 'Business Layer',
    items: [
      { id: 'energy_wallet', label: 'Energy Wallet', view: 'telemetry', icon: Wallet },
      { id: 'carbon_wallet', label: 'Carbon Wallet', view: 'telemetry', icon: Leaf },
      { id: 'yield_analytics', label: 'Yield Analytics', view: 'telemetry', icon: TrendingUp },
    ],
  },
  {
    layerId: 'federation',
    title: 'Federation Layer',
    items: [
      { id: 'distributed_devices', label: 'Distributed Devices', view: 'federation', icon: Network },
      { id: 'edge_mesh', label: 'Edge Mesh', view: 'federation', icon: GitFork },
      { id: 'route_intelligence', label: 'Route Intelligence', view: 'federation', icon: Route },
    ],
  },
  {
    layerId: 'portal',
    title: 'Portal Layer',
    items: [
      { id: 'public_web_port', label: 'Public Web Port', view: 'portal', icon: Globe },
      { id: 'dashboard_api', label: 'Dashboard API', view: 'portal', icon: Server },
      { id: 'visualization', label: 'Visualization', view: 'portal', icon: ScanEye },
    ],
  },
];

const TOP_NAV_VIEWS: { id: StudioView; label: string }[] = [
  { id: 'firmware', label: 'Firmware & 3D' },
  { id: 'telemetry', label: 'Telemetry & Wallets' },
  { id: 'federation', label: 'Federation & Ops' },
  { id: 'knowledge', label: 'Knowledge & DSL' },
  { id: 'portal', label: 'Portal & AI' },
];

function nowTimeStr(): string {
  return new Date().toTimeString().slice(0, 8);
}

function nowMsStr(): string {
  const d = new Date();
  return `${d.toTimeString().slice(0, 8)}.${String(d.getMilliseconds()).padStart(3, '0')}`;
}

export default function App() {
  const [activeView, setActiveView] = useState<StudioView>('firmware');
  const [focusedSubsystem, setFocusedSubsystem] = useState<SubsystemId | null>(null);
  const [engineRunning, setEngineRunning] = useState<boolean>(true);

  // Firmware & 3D Twin State
  const [registers, setRegisters] = useState<Stm32Registers>(INITIAL_REGISTERS);
  const [pins, setPins] = useState<Stm32Pin[]>(INITIAL_PINS);
  const [rtosTasks, setRtosTasks] = useState<RtosTask[]>(INITIAL_RTOS_TASKS);
  const [protocols, setProtocols] = useState<ProtocolChannel[]>(INITIAL_PROTOCOLS);
  const [twinLaplaceGain, setTwinLaplaceGain] = useState<number>(1.05);
  const [twinJetDamping, setTwinJetDamping] = useState<number>(0.85);
  const [twinHingeAngle, setTwinHingeAngle] = useState<number>(4.2);

  // WebSerial State
  const [serialLogs, setSerialLogs] = useState<SerialLogEntry[]>(INITIAL_SERIAL_LOGS);
  const [webSerialConnected, setWebSerialConnected] = useState<boolean>(false);
  const [baudRate, setBaudRate] = useState<number>(115200);
  const serialPortRef = useRef<unknown>(null);
  const serialWriterRef = useRef<WritableStreamDefaultWriter<Uint8Array> | null>(null);
  const webSerialSupported = typeof navigator !== 'undefined' && 'serial' in navigator;

  // Federation & Operations State
  const [devices, setDevices] = useState<DiscoveredDevice[]>(INITIAL_DEVICES);
  const [meshLinks, setMeshLinks] = useState<MeshLink[]>(INITIAL_MESH_LINKS);
  const [routes, setRoutes] = useState<RouteCandidate[]>(INITIAL_ROUTE_CANDIDATES);
  const [mqttMessages, setMqttMessages] = useState<MqttMessage[]>(INITIAL_MQTT_MESSAGES);
  const [otaReleases, setOtaReleases] = useState<OtaRelease[]>(INITIAL_OTA_RELEASES);

  // Telemetry & Business State
  const [telemetrySeries, setTelemetrySeries] = useState<TelemetryPoint[]>(INITIAL_TELEMETRY_SERIES);
  const [energyTxs, setEnergyTxs] = useState<EnergyTransaction[]>(INITIAL_ENERGY_TXS);
  const [walletBalanceWh, setWalletBalanceWh] = useState<number>(482.6);
  const [walletCredits, setWalletCredits] = useState<number>(321.75);
  const [carbonLedger, setCarbonLedger] = useState<CarbonCreditEntry[]>(INITIAL_CARBON_LEDGER);
  const [carbonTotalGrams, setCarbonTotalGrams] = useState<number>(923.7);
  const [coverageZones, setCoverageZones] = useState<CoverageZone[]>(INITIAL_COVERAGE_ZONES);
  const [events, setEvents] = useState<RecordedEvent[]>(INITIAL_EVENTS);
  const nextEventSeqRef = useRef<number>(1045);

  // Knowledge & DSL State
  const [dslSource, setDslSource] = useState<string>(() => {
    try {
      return localStorage.getItem(DSL_STORAGE_KEY) || DEFAULT_PSEUDO_DSL;
    } catch {
      return DEFAULT_PSEUDO_DSL;
    }
  });
  const [dslCursor, setDslCursor] = useState<number>(0);
  const [dslAutoRunning, setDslAutoRunning] = useState<boolean>(false);
  const [dslTraceLog, setDslTraceLog] = useState<string[]>([
    'CEOS DSL Runtime initialized across 8 architectural layers.',
  ]);
  const [dependencyNodes, setDependencyNodes] = useState<DependencyNode[]>(INITIAL_DEPENDENCY_NODES);

  // AI & Alerts State
  const [alerts, setAlerts] = useState<AlertItem[]>(INITIAL_ALERTS);
  const [aiReport, setAiReport] = useState<AiDiagnosticReport | null>(null);
  const [aiAudit, setAiAudit] = useState<AiHealthAudit | null>(null);
  const [cognitiveMessages, setCognitiveMessages] = useState<CognitiveMessage[]>(
    INITIAL_COGNITIVE_MESSAGES
  );
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [auditLoading, setAuditLoading] = useState<boolean>(false);
  const [cognitiveLoading, setCognitiveLoading] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [visionIntegrityScore, setVisionIntegrityScore] = useState<number>(100);
  const [lastPropagationSummary, setLastPropagationSummary] = useState<string[]>([]);

  const dslParsed = useMemo(() => parseDslScript(dslSource), [dslSource]);

  useEffect(() => {
    try {
      localStorage.setItem(DSL_STORAGE_KEY, dslSource);
    } catch {
      // Ignore storage quota errors
    }
  }, [dslSource]);

  const appendEvent = useCallback(
    (subsystem: string, eventType: string, summary: string, payload: Record<string, unknown> = {}) => {
      const seq = nextEventSeqRef.current++;
      setEvents((prev) => [
        { seq, timestamp: nowMsStr(), subsystem, eventType, summary, payload },
        ...prev.slice(0, 79),
      ]);
    },
    []
  );

  const appendSerialLog = useCallback((dir: 'TX' | 'RX' | 'SYS', text: string) => {
    setSerialLogs((prev) => [
      ...prev.slice(-60),
      { id: `${Date.now()}-${Math.random()}`, timestamp: nowMsStr(), dir, text },
    ]);
  }, []);

  const healthBreakdown = useMemo(() => {
    const voltageHeadroom = Math.max(0, 100 - Math.abs(registers.vddaMv - 3300) * 0.15);
    const activeTasks = rtosTasks.filter((t) => t.state !== 'SUSPENDED');
    const avgJitter =
      activeTasks.reduce((a, t) => a + t.jitterUs, 0) / Math.max(1, activeTasks.length);
    const rtosScore = Math.max(55, 100 - avgJitter * 0.25);
    const syncedRatio =
      (devices.filter((d) => d.twinSynced).length / Math.max(1, devices.length)) * 100;
    const covAvg =
      coverageZones.reduce((a, z) => a + z.coveragePct, 0) / Math.max(1, coverageZones.length);
    const unackCrit = alerts.filter((a) => !a.acknowledged && a.severity === 'CRITICAL').length;
    const alertPenalty = Math.max(60, 100 - unackCrit * 18);

    return [
      { label: 'STM32 Rail & Thermal', score: voltageHeadroom, detail: `${registers.vddaMv} mV` },
      { label: 'RTOS Jitter Margin', score: rtosScore, detail: `${avgJitter.toFixed(0)} µs avg` },
      { label: 'Twin Federation Sync', score: syncedRatio, detail: `${devices.filter((d) => d.twinSynced).length}/${devices.length} locked` },
      { label: 'HI Spatial Coverage', score: covAvg, detail: `${covAvg.toFixed(1)}% mean` },
      { label: 'Alert Stability', score: alertPenalty, detail: `${unackCrit} critical open` },
      { label: 'Portal Vision Integrity', score: visionIntegrityScore, detail: `${visionIntegrityScore.toFixed(0)}% nominal` },
    ];
  }, [registers.vddaMv, rtosTasks, devices, coverageZones, alerts, visionIntegrityScore]);

  const compositeHealthScore = useMemo(() => {
    const sum = healthBreakdown.reduce((a, b) => a + b.score, 0);
    return sum / healthBreakdown.length;
  }, [healthBreakdown]);

  const executeDslToken = useCallback(
    (tokenIndex: number) => {
      const tokens = dslParsed.tokens;
      if (tokens.length === 0) return;
      const safeIdx = tokenIndex % tokens.length;
      const tok = tokens[safeIdx];

      setDslTraceLog((prev) => [
        `[${nowTimeStr()}] #${tok.index + 1} ${tok.raw} -> [${tok.subsystemLabel}] ${tok.operationSummary}`,
        ...prev.slice(0, 39),
      ]);

      switch (tok.subsystem) {
        case 'twin_3d':
          setTwinHingeAngle((a) => Number(((a * 0.7) + Math.sin(safeIdx) * 8.5).toFixed(2)));
          break;
        case 'virtual_stm32':
          setRegisters((r) => ({
            ...r,
            vddaMv: 3296 + ((safeIdx * 7) % 18),
            adcRaw: r.adcRaw.map((v, i) => Math.min(4095, Math.max(512, v + ((safeIdx + i) % 2 === 0 ? 14 : -11)))),
          }));
          break;
        case 'mqtt_bus':
          setMqttMessages((prev) => [
            {
              id: `dsl-m-${Date.now()}`,
              timestamp: nowMsStr(),
              topic: `dsl/pipeline/${tok.identifier}`,
              qos: 1,
              payload: JSON.stringify({ op: tok.raw, rail_mv: registers.vddaMv, health: Number(compositeHealthScore.toFixed(1)) }),
              retained: false,
              bytes: 58,
            },
            ...prev.slice(0, 35),
          ]);
          break;
        case 'energy_wallet':
          setWalletBalanceWh((w) => Number((w + 1.4).toFixed(1)));
          setWalletCredits((c) => Number((c + 0.95).toFixed(2)));
          break;
        case 'coverage_analytics':
          setCoverageZones((zs) =>
            zs.map((z) => ({
              ...z,
              noiChargeIdx: Number(Math.min(0.99, z.noiChargeIdx + 0.01).toFixed(2)),
              coveragePct: Number(Math.min(99.8, z.coveragePct + 0.2).toFixed(1)),
            }))
          );
          break;
        case 'twin_federation':
          setDevices((ds) =>
            ds.map((d) => ({ ...d, twinSynced: true, twinDriftMs: Math.min(d.twinDriftMs, 16) }))
          );
          break;
        default:
          break;
      }

      appendEvent('DSL Runtime', 'TOKEN_EXEC', `Executed ${tok.raw} on ${tok.subsystemLabel}`, {
        token: tok.raw,
        line: tok.line,
      });

      setDslCursor((safeIdx + 1) % tokens.length);
    },
    [dslParsed.tokens, registers.vddaMv, compositeHealthScore, appendEvent]
  );

  // Main Real-Time Telemetry Simulation Loop
  useEffect(() => {
    if (!engineRunning) return;
    const timer = setInterval(() => {
      const now = Date.now() / 1000;
      const voltageV = Number((3.3 + Math.sin(now * 0.9) * 0.025).toFixed(3));
      const vddaMv = Math.round(voltageV * 1000);
      const currentMa = Number((182 + Math.cos(now * 1.1) * 12).toFixed(1));
      const yieldMw = Number((voltageV * currentMa * twinLaplaceGain).toFixed(1));
      const laplaceField = Number((0.84 + Math.sin(now * 0.5) * 0.06 * twinJetDamping).toFixed(3));

      setRegisters((prev) => ({
        ...prev,
        pc: `0x0800${((Math.floor(now * 16) % 0xfff) + 0x1000).toString(16).toUpperCase()}`,
        vddaMv,
        coreTempC: Number((43.2 + Math.sin(now * 0.3) * 1.1).toFixed(1)),
        adcRaw: [
          Math.round(2040 + Math.sin(now) * 45),
          Math.round(2810 + Math.cos(now * 1.2) * 38),
          Math.round(1590 + Math.sin(now * 0.7) * 32),
          Math.round(3415 + Math.cos(now * 0.5) * 26),
        ],
      }));

      setTwinHingeAngle((prev) =>
        Number((prev * 0.85 + Math.sin(now * 0.8) * (10 / Math.max(0.3, twinJetDamping)) * 0.15).toFixed(2))
      );

      setRtosTasks((prev) =>
        prev.map((task) => {
          if (task.state === 'SUSPENDED') return task;
          const jitterDelta = Math.round(Math.sin(now * 2 + task.priority) * 3);
          return {
            ...task,
            jitterUs: Math.max(4, task.jitterUs + jitterDelta),
            execCount: task.execCount + Math.max(1, Math.round(1000 / Math.max(10, task.periodMs))),
          };
        })
      );

      setProtocols((prev) =>
        prev.map((p) =>
          p.enabled
            ? {
                ...p,
                txFrames: p.txFrames + Math.floor(Math.random() * 4 + 1),
                rxFrames: p.rxFrames + Math.floor(Math.random() * 4 + 1),
              }
            : p
        )
      );

      const activeCov =
        coverageZones.reduce((a, z) => a + z.coveragePct, 0) / Math.max(1, coverageZones.length);
      const rtosLoad = rtosTasks
        .filter((t) => t.state !== 'SUSPENDED')
        .reduce((a, t) => a + t.cpuPct, 0);

      setTelemetrySeries((prev) => [
        ...prev.slice(-24),
        {
          label: nowTimeStr(),
          voltageV,
          currentMa,
          yieldMw,
          laplaceField,
          rtosLoadPct: Number(rtosLoad.toFixed(1)),
          healthScore: Number(compositeHealthScore.toFixed(1)),
          coveragePct: Number(activeCov.toFixed(1)),
          noiIndex: Number((0.85 + Math.sin(now * 0.4) * 0.04).toFixed(3)),
        },
      ]);
    }, 1200);

    return () => clearInterval(timer);
  }, [engineRunning, twinLaplaceGain, twinJetDamping, coverageZones, rtosTasks, compositeHealthScore]);

  useEffect(() => {
    if (!dslAutoRunning) return;
    const timer = setInterval(() => {
      executeDslToken(dslCursor);
    }, 900);
    return () => clearInterval(timer);
  }, [dslAutoRunning, dslCursor, executeDslToken]);

  const handleConnectWebSerial = async () => {
    if (webSerialSupported && 'serial' in navigator) {
      try {
        const serialNav = navigator as unknown as {
          serial: {
            requestPort: () => Promise<{
              open: (opts: { baudRate: number }) => Promise<void>;
              writable: WritableStream<Uint8Array> | null;
              close: () => Promise<void>;
            }>;
          };
        };
        const port = await serialNav.serial.requestPort();
        await port.open({ baudRate });
        serialPortRef.current = port;
        if (port.writable) {
          serialWriterRef.current = port.writable.getWriter();
        }
        setWebSerialConnected(true);
        appendSerialLog('SYS', `Physical WebSerial port opened at ${baudRate} bps.`);
        appendEvent('WebSerial', 'PORT_OPEN', `Opened physical serial port at ${baudRate} bps`);
        return;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'User canceled port picker';
        appendSerialLog('SYS', `Hardware picker closed (${msg}); using Virtual UART Loopback.`);
      }
    }
    setWebSerialConnected(true);
    appendSerialLog('SYS', `Virtual STM32 UART1 Loopback connected at ${baudRate} bps.`);
    appendEvent('WebSerial', 'LOOPBACK_OPEN', `Connected Virtual UART1 loopback at ${baudRate} bps`);
  };

  const handleDisconnectWebSerial = async () => {
    try {
      if (serialWriterRef.current) {
        serialWriterRef.current.releaseLock();
        serialWriterRef.current = null;
      }
      const port = serialPortRef.current as { close?: () => Promise<void> } | null;
      if (port?.close) {
        await port.close();
      }
    } catch {
      // Ignore disconnect errors
    }
    serialPortRef.current = null;
    setWebSerialConnected(false);
    appendSerialLog('SYS', 'UART link closed.');
  };

  const handleSendSerial = async (cmd: string) => {
    appendSerialLog('TX', cmd);
    if (serialWriterRef.current) {
      try {
        const encoded = new TextEncoder().encode(cmd + '\r\n');
        await serialWriterRef.current.write(encoded);
      } catch {
        appendSerialLog('SYS', 'Write failed on physical port; echoed via virtual loopback.');
      }
    }
    setTimeout(() => {
      if (cmd.toUpperCase().includes('LAPLACE')) {
        appendSerialLog('RX', `OK+LAPLACE grad=${(0.038 * twinLaplaceGain).toFixed(3)} vdda=${registers.vddaMv}mV`);
      } else {
        appendSerialLog('RX', `ACK+${cmd.split('=')[0]} status=0x00`);
      }
    }, 120);
    appendEvent('WebSerial', 'UART_TX', `Transmitted "${cmd}" over UART1`);
  };

  const handleAskAiAgent = async (prompt: string) => {
    setAiLoading(true);
    setAiError(null);
    try {
      const resp = await fetch('/api/ai-agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          telemetrySnapshot: {
            registers,
            twinLaplaceGain,
            twinJetDamping,
            twinHingeAngle,
            walletBalanceWh,
            carbonTotalGrams,
            devices: devices.map((d) => ({ name: d.name, driftMs: d.twinDriftMs, synced: d.twinSynced, health: d.healthScore })),
          },
          healthMetrics: { compositeHealthScore: Number(compositeHealthScore.toFixed(1)), breakdown: healthBreakdown },
          activeAlerts: alerts.filter((a) => !a.acknowledged),
          dslCode: dslSource,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data?.error || `HTTP ${resp.status}`);
      setAiReport({ ...data, generatedAt: nowTimeStr() });
      appendEvent('Agent Runtime', 'DIAGNOSIS', `Completed Gemini AI diagnostic (${data.riskLevel})`);
    } catch (err: unknown) {
      setAiError(err instanceof Error ? err.message : 'Failed to contact AI Agent endpoint.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleSendCognitiveMessage = async (message: string) => {
    const userMsg: CognitiveMessage = {
      id: `cog-u-${Date.now()}`,
      role: 'user',
      text: message,
      timestamp: nowTimeStr(),
    };
    const nextHistory = [...cognitiveMessages, userMsg];
    setCognitiveMessages(nextHistory);
    setCognitiveLoading(true);
    setAiError(null);

    try {
      const resp = await fetch('/api/ai-cognitive', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          history: cognitiveMessages.map((m) => ({ role: m.role, text: m.text })),
          message,
          contextSnapshot: {
            vddaMv: registers.vddaMv,
            coreTempC: registers.coreTempC,
            hingeAngle: twinHingeAngle,
            healthScore: Number(compositeHealthScore.toFixed(1)),
            carbonTotalGrams,
            activeRoute: routes.find((r) => r.active)?.name,
          },
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data?.error || `HTTP ${resp.status}`);
      setCognitiveMessages((prev) => [
        ...prev,
        { id: `cog-m-${Date.now()}`, role: 'model', text: data.reply, timestamp: data.timestamp || nowTimeStr() },
      ]);
      appendEvent('Cognitive Session', 'TURN', `Processed cognitive session turn`);
    } catch (err: unknown) {
      setAiError(err instanceof Error ? err.message : 'Cognitive session request failed.');
    } finally {
      setCognitiveLoading(false);
    }
  };

  const handleRunHealthAudit = async () => {
    setAuditLoading(true);
    setAiError(null);
    try {
      const resp = await fetch('/api/ai-health-audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          snapshot: { compositeHealthScore, healthBreakdown, registers, coverageZones, devices, carbonTotalGrams },
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data?.error || `HTTP ${resp.status}`);
      setAiAudit({ ...data, generatedAt: nowTimeStr() });
      appendEvent('Health Analysis', 'HEALTH_AUDIT', `Health Analysis completed (weakest: ${data.weakestSubsystem})`);
    } catch (err: unknown) {
      setAiError(err instanceof Error ? err.message : 'Failed to execute AI Health Audit.');
    } finally {
      setAuditLoading(false);
    }
  };

  const handlePortalImageInserted = useCallback(
    (fileName: string, sizeBytes: number) => {
      const sizeKb = (sizeBytes / 1024).toFixed(1);
      appendEvent('Portal Layer', 'IMAGE_STREAM_INSERT', `Inserted ${fileName} (${sizeKb} KB) into image_1.any()`);
      setMqttMessages((prev) => [
        {
          id: `img-m-${Date.now()}`,
          timestamp: nowMsStr(),
          topic: 'portal/public_web/image_1/ingested',
          qos: 1,
          payload: JSON.stringify({ fileName, sizeKb: Number(sizeKb), stream: 'image_1.any()' }),
          retained: false,
          bytes: fileName.length + 48,
        },
        ...prev.slice(0, 40),
      ]);
      setLastPropagationSummary([
        `Event Recorder: logged ${fileName} (${sizeKb} KB)`,
        'MQTT Bus: published portal/public_web/image_1/ingested',
        'Dashboard API: synced active image stream metadata',
      ]);
      fetch('/api/portal/telemetry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lastImageInserted: fileName,
          imageSizeKb: Number(sizeKb),
          imageStreamActive: true,
        }),
      }).catch(() => {});
    },
    [appendEvent]
  );

  const handlePortalVisionDetected = useCallback(
    (result: AiVisionResult) => {
      const detections = result.detections ?? [];
      const alertDets = detections.filter((d) => d.severity === 'ALERT');
      const inspectDets = detections.filter((d) => d.severity === 'INSPECT');

      // 1. Operations Layer -> Alert Center
      if (alertDets.length > 0 || inspectDets.length > 0) {
        const newAlerts: AlertItem[] = [...alertDets, ...inspectDets].map((d, idx) => ({
          id: `al-vis-${Date.now()}-${idx}`,
          timestamp: nowTimeStr(),
          severity: d.severity === 'ALERT' ? 'CRITICAL' : 'WARNING',
          subsystem: 'Portal AI Detection',
          title: `Vision ${d.severity}: ${d.label} (${Math.round(d.confidence * 100)}%)`,
          detail: d.twinAction,
          acknowledged: false,
        }));
        setAlerts((prev) => [...newAlerts, ...prev.slice(0, 30)]);
      }

      // 2. Federation Layer -> MQTT Message Bus
      setMqttMessages((prev) => [
        {
          id: `vis-m-${Date.now()}`,
          timestamp: nowMsStr(),
          topic: 'portal/public_web/ai_detection',
          qos: 1,
          payload: JSON.stringify({
            total: detections.length,
            alerts: alertDets.length,
            inspects: inspectDets.length,
            summary: result.sceneSummary.slice(0, 90),
          }),
          retained: false,
          bytes: 112,
        },
        ...prev.slice(0, 40),
      ]);

      // 3. Digital Twin Layer -> 3D Twin & Firmware Layer -> Virtual STM32 Fault Interlock
      if (alertDets.length > 0) {
        setTwinJetDamping((d) => Number(Math.min(1.5, d + 0.15).toFixed(2)));
        setTwinLaplaceGain((g) => Number(Math.max(0.65, g - 0.1).toFixed(2)));
        setTwinHingeAngle((a) => Number((a + 6.5).toFixed(2)));
        setPins((prev) => prev.map((p) => (p.pin === 'PC13' ? { ...p, state: true } : p)));
      } else if (inspectDets.length > 0) {
        setTwinJetDamping((d) => Number(Math.min(1.5, d + 0.05).toFixed(2)));
      } else {
        setPins((prev) => prev.map((p) => (p.pin === 'PC13' ? { ...p, state: false } : p)));
      }

      // 4. AI Layer -> Health Analysis & Cognitive Session
      const nextVisionScore = Math.max(45, 100 - alertDets.length * 16 - inspectDets.length * 6);
      setVisionIntegrityScore(nextVisionScore);

      setCognitiveMessages((prev) => [
        ...prev,
        {
          id: `cog-vis-${Date.now()}`,
          role: 'model',
          text: `[Portal Vision Observation] ${result.sceneSummary} Detections: ${detections.length} (${alertDets.length} ALERT, ${inspectDets.length} INSPECT). ${
            alertDets.length > 0
              ? 'Engaged 3D Twin protective damping and raised PC13 FAULT_INTERLOCK.'
              : 'Hardware and 3D Twin nominal.'
          }`,
          timestamp: nowTimeStr(),
        },
      ]);

      // 5. Operations Layer -> Event Recorder & Portal Layer -> Dashboard API
      appendEvent(
        'Portal AI Detection',
        'VISION_PROPAGATED',
        `Detected ${detections.length} regions (${alertDets.length} ALERT, ${inspectDets.length} INSPECT); propagated to Twin/MQTT/Alerts`,
        { alerts: alertDets.length, inspects: inspectDets.length, visionIntegrityScore: nextVisionScore }
      );

      fetch('/api/portal/telemetry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          visionDetections: detections.length,
          visionAlerts: alertDets.length,
          visionIntegrityScore: nextVisionScore,
          lastVisionSummary: result.sceneSummary,
        }),
      }).catch(() => {});

      setLastPropagationSummary([
        `Alert Center: ${alertDets.length} CRITICAL + ${inspectDets.length} WARNING alerts dispatched`,
        'MQTT Bus: published portal/public_web/ai_detection',
        alertDets.length > 0
          ? '3D Twin & STM32: increased Jet Damping (+0.15) and set PC13 FAULT_INTERLOCK HIGH'
          : '3D Twin & STM32: verified nominal damping & cleared PC13 interlock',
        `Health Analysis: Portal Vision Integrity updated to ${nextVisionScore}%`,
        'Cognitive Session & Dashboard API: vision observation indexed',
      ]);
    },
    [appendEvent]
  );

  const handleJumpToSubsystem = (subId: SubsystemId) => {
    for (const grp of LAYER_TREE) {
      const match = grp.items.find((i) => i.id === subId);
      if (match) {
        setActiveView(match.view);
        setFocusedSubsystem(subId);
        return;
      }
    }
    if (subId === 'rtos_monitor') {
      setActiveView('firmware');
      setFocusedSubsystem('rtos_monitor');
    } else if (subId === 'coverage_analytics') {
      setActiveView('telemetry');
      setFocusedSubsystem('coverage_analytics');
    } else if (subId === 'mqtt_bus') {
      setActiveView('federation');
      setFocusedSubsystem('mqtt_bus');
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0E14] text-slate-100 flex flex-col">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="h-14 border-b border-slate-800/90 bg-[#0D1119] px-6 flex items-center justify-between gap-8 shrink-0">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setActiveView('firmware');
            setFocusedSubsystem(null);
          }}
          className="text-base font-display font-bold tracking-tight text-slate-100 whitespace-nowrap shrink-0"
        >
          CEOS Firmware Studio X Ultra
        </a>

        <nav className="hidden md:flex items-center gap-6 overflow-x-auto">
          {TOP_NAV_VIEWS.map((tab) => {
            const active = activeView === tab.id || (tab.id === 'portal' && activeView === 'ai');
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveView(tab.id);
                  setFocusedSubsystem(null);
                }}
                className={`text-sm font-medium whitespace-nowrap shrink-0 pb-0.5 border-b-2 transition-colors ${
                  active
                    ? 'text-cyan-300 border-cyan-400'
                    : 'text-slate-400 border-transparent hover:text-slate-100'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={() => setEngineRunning((r) => !r)}
            className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              engineRunning
                ? 'bg-slate-800 text-slate-100 border border-slate-700 hover:border-slate-500'
                : 'bg-cyan-500 text-slate-950 hover:bg-cyan-400'
            }`}
          >
            {engineRunning ? (
              <>
                <Pause className="w-3.5 h-3.5" />
                Pause Simulation
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                Start Simulation
              </>
            )}
          </button>
        </div>
      </header>

      {/* Mobile workspace switcher */}
      <div className="flex md:hidden items-center gap-2 px-4 py-2 border-b border-slate-800 bg-[#0D1119] overflow-x-auto">
        {TOP_NAV_VIEWS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveView(tab.id)}
            className={`px-3 py-1.5 rounded text-xs font-medium whitespace-nowrap shrink-0 ${
              activeView === tab.id
                ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/40'
                : 'text-slate-400 border border-slate-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Main 8-Layer Workbench */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        {/* Left 8-Layer Tree Sidebar (240px) */}
        <aside className="lg:w-60 border-b lg:border-b-0 lg:border-r border-slate-800/90 bg-[#0D1119] p-4 shrink-0 overflow-y-auto">
          <div className="space-y-4">
            {LAYER_TREE.map((grp) => (
              <div key={grp.layerId}>
                <div className="text-[11px] font-semibold text-slate-400 mb-1.5 px-2">
                  {grp.title}
                </div>
                <div className="flex lg:flex-col gap-0.5 overflow-x-auto lg:overflow-x-visible">
                  {grp.items.map((item) => {
                    const Icon = item.icon;
                    const isFocused = focusedSubsystem === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setActiveView(item.view);
                          setFocusedSubsystem(item.id);
                        }}
                        className={`flex items-center gap-2 px-2.5 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 text-left ${
                          isFocused
                            ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/40'
                            : 'text-slate-300 hover:bg-slate-800/50 border border-transparent'
                        }`}
                      >
                        <Icon className={`w-3.5 h-3.5 shrink-0 ${isFocused ? 'text-cyan-400' : 'text-slate-500'}`} />
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </aside>

        {/* Active Layer Viewport */}
        <main className="flex-1 p-5 lg:p-6 overflow-y-auto">
          {/* Live KPI Ribbon */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 pb-5 mb-6 border-b border-slate-800/90">
            <div>
              <div className="text-xs text-slate-400">STM32 Rail Voltage</div>
              <div className="text-lg font-mono font-semibold text-slate-100 tabular-nums mt-0.5">
                {(registers.vddaMv / 1000).toFixed(3)} V
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">AI Health Analysis</div>
              <div className="text-lg font-mono font-semibold text-emerald-400 tabular-nums mt-0.5">
                {compositeHealthScore.toFixed(1)}%
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Energy Wallet</div>
              <div className="text-lg font-mono font-semibold text-cyan-300 tabular-nums mt-0.5">
                {walletBalanceWh.toFixed(1)} Wh
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Carbon Wallet</div>
              <div className="text-lg font-mono font-semibold text-emerald-400 tabular-nums mt-0.5">
                {(carbonTotalGrams / 1000).toFixed(2)} kgCO₂e
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Twin Federation</div>
              <div className="text-lg font-mono font-semibold text-slate-100 tabular-nums mt-0.5">
                {devices.filter((d) => d.twinSynced).length} / {devices.length} Locked
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Portal &amp; Alerts</div>
              <div className="text-lg font-mono font-semibold text-amber-300 tabular-nums mt-0.5">
                {alerts.filter((a) => !a.acknowledged).length} Open · Port On
              </div>
            </div>
          </div>

          {activeView === 'firmware' && (
            <HardwareTwinWorkspace
              focusedSubsystem={focusedSubsystem}
              registers={registers}
              pins={pins}
              rtosTasks={rtosTasks}
              protocols={protocols}
              serialLogs={serialLogs}
              webSerialConnected={webSerialConnected}
              webSerialSupported={webSerialSupported}
              baudRate={baudRate}
              twinLaplaceGain={twinLaplaceGain}
              twinJetDamping={twinJetDamping}
              twinHingeAngle={twinHingeAngle}
              onBaudRateChange={setBaudRate}
              onConnectWebSerial={handleConnectWebSerial}
              onDisconnectWebSerial={handleDisconnectWebSerial}
              onSendSerial={handleSendSerial}
              onClearSerialLogs={() => setSerialLogs([])}
              onTogglePin={(pinName) => {
                setPins((prev) => prev.map((p) => (p.pin === pinName ? { ...p, state: !p.state } : p)));
                appendEvent('Virtual STM32', 'GPIO_TOGGLE', `Toggled ${pinName} output state`);
              }}
              onUpdatePwmDuty={(pinName, duty) =>
                setPins((prev) => prev.map((p) => (p.pin === pinName ? { ...p, dutyCycle: duty } : p)))
              }
              onUpdateClockMhz={(mhz) => setRegisters((r) => ({ ...r, clockMhz: mhz }))}
              onResetMcu={() => {
                setRegisters(INITIAL_REGISTERS);
                setPins(INITIAL_PINS);
                appendSerialLog('SYS', 'STM32F407VG NVIC System Reset executed (PC=0x08004A2C).');
                appendEvent('Virtual STM32', 'MCU_RESET', 'Executed NVIC system reset on STM32F407VG');
              }}
              onToggleRtosTask={(taskId) =>
                setRtosTasks((prev) =>
                  prev.map((t) =>
                    t.id === taskId ? { ...t, state: t.state === 'SUSPENDED' ? 'READY' : 'SUSPENDED' } : t
                  )
                )
              }
              onBoostRtosPriority={(taskId) =>
                setRtosTasks((prev) =>
                  prev.map((t) => (t.id === taskId ? { ...t, priority: (t.priority % 6) + 1 } : t))
                )
              }
              onToggleProtocol={(protoId) =>
                setProtocols((prev) => prev.map((p) => (p.id === protoId ? { ...p, enabled: !p.enabled } : p)))
              }
              onResetCrcErrors={(protoId) =>
                setProtocols((prev) => prev.map((p) => (p.id === protoId ? { ...p, crcErrors: 0 } : p)))
              }
              onTwinParamChange={(param, val) =>
                param === 'gain' ? setTwinLaplaceGain(val) : setTwinJetDamping(val)
              }
            />
          )}

          {activeView === 'federation' && (
            <FederationBusWorkspace
              focusedSubsystem={focusedSubsystem}
              devices={devices}
              meshLinks={meshLinks}
              routes={routes}
              mqttMessages={mqttMessages}
              otaReleases={otaReleases}
              onDiscoverScan={() => {
                const newNode: DiscoveredDevice = {
                  id: `dev-stm32-0${devices.length + 1}`,
                  name: `FarEnd-Relay-0${devices.length + 1}`,
                  mcu: 'STM32WL55JC',
                  mac: `A4:C1:38:0C:${(20 + devices.length).toString(16).toUpperCase()}:9A`,
                  rssiDbm: -64 - Math.floor(Math.random() * 14),
                  protocol: 'Sub-GHz + MQTT-SN',
                  federationRole: 'RELAY',
                  twinSynced: false,
                  twinDriftMs: 42,
                  firmwareVersion: 'v4.2.1-laplace',
                  healthScore: 88,
                  lastSeenSec: 0,
                  energyCredits: 95.0,
                };
                setDevices((prev) => [...prev, newNode]);
                appendEvent('Device Discovery', 'NODE_DISCOVERED', `Discovered ${newNode.name} (${newNode.mcu})`);
              }}
              onCycleDeviceRole={(deviceId) => {
                const roles: DiscoveredDevice['federationRole'][] = ['COORDINATOR', 'EDGE_NODE', 'RELAY', 'STANDBY'];
                setDevices((prev) =>
                  prev.map((d) =>
                    d.id === deviceId
                      ? { ...d, federationRole: roles[(roles.indexOf(d.federationRole) + 1) % roles.length] }
                      : d
                  )
                );
              }}
              onSyncTwin={(deviceId) => {
                setDevices((prev) =>
                  prev.map((d) =>
                    d.id === deviceId ? { ...d, twinSynced: true, twinDriftMs: 6, healthScore: Math.min(99, d.healthScore + 5) } : d
                  )
                );
                appendEvent('Twin Federation', 'SHADOW_SYNC', `Synchronized shadow state for ${deviceId}`);
              }}
              onToggleMeshLink={(linkId) => {
                setMeshLinks((prev) => prev.map((l) => (l.id === linkId ? { ...l, active: !l.active } : l)));
                appendEvent('Edge Mesh', 'LINK_TOGGLE', `Toggled mesh link ${linkId}`);
              }}
              onActivateRoute={(routeId) => {
                setRoutes((prev) => prev.map((r) => ({ ...r, active: r.id === routeId })));
                appendEvent('Route Intelligence', 'ROUTE_ADOPTED', `Adopted route ${routeId}`);
              }}
              onOptimizeRoutes={() => {
                const best = [...routes].sort((a, b) => b.score - a.score)[0];
                if (best) {
                  setRoutes((prev) => prev.map((r) => ({ ...r, active: r.id === best.id })));
                  appendEvent('Route Intelligence', 'ROUTE_OPTIMIZED', `Auto-selected optimal chord ${best.name}`);
                }
              }}
              onPublishMqtt={(topic, payload, qos, retained) => {
                const msg: MqttMessage = {
                  id: `m-${Date.now()}`,
                  timestamp: nowMsStr(),
                  topic,
                  qos,
                  payload,
                  retained,
                  bytes: payload.length,
                };
                setMqttMessages((prev) => [msg, ...prev.slice(0, 40)]);
                appendEvent('MQTT Message Bus', 'MQTT_PUB', `Published ${msg.bytes}B to ${topic}`);
              }}
              onDeployOta={(releaseId) => {
                const target = otaReleases.find((r) => r.id === releaseId);
                if (!target) return;
                setOtaReleases((prev) =>
                  prev.map((r) => (r.id === releaseId ? { ...r, rolloutPct: 100, status: 'VERIFIED' } : r))
                );
                setDevices((prev) => prev.map((d) => ({ ...d, firmwareVersion: target.version })));
                appendEvent('OTA', 'OTA_DEPLOYED', `Rolled out ${target.version} to federated devices`);
              }}
            />
          )}

          {activeView === 'telemetry' && (
            <TelemetryYieldWorkspace
              focusedSubsystem={focusedSubsystem}
              telemetrySeries={telemetrySeries}
              energyTxs={energyTxs}
              walletBalanceWh={walletBalanceWh}
              walletCredits={walletCredits}
              carbonLedger={carbonLedger}
              carbonTotalGrams={carbonTotalGrams}
              coverageZones={coverageZones}
              events={events}
              onAllocateHealing={() => {
                setWalletBalanceWh((w) => Number(Math.max(0, w - 12.5).toFixed(1)));
                setEnergyTxs((prev) => [
                  {
                    id: `tx-${Date.now()}`,
                    timestamp: nowTimeStr(),
                    type: 'HEALING_ALLOC',
                    source: 'vWallet Healing Reserve',
                    target: 'YouthYard-Cell-04',
                    amountWh: 12.5,
                    credits: 8.3,
                    status: 'SETTLED',
                  },
                  ...prev.slice(0, 20),
                ]);
                appendEvent('Energy Wallet', 'HEALING_ALLOC', 'Allocated 12.5 Wh healing reserve to YouthYard-Cell-04');
              }}
              onSettleCoopFund={() => {
                setWalletBalanceWh((w) => Number((w + 22.0).toFixed(1)));
                setWalletCredits((c) => Number((c + 14.65).toFixed(2)));
                setEnergyTxs((prev) => [
                  {
                    id: `tx-${Date.now()}`,
                    timestamp: nowTimeStr(),
                    type: 'COOP_FUND',
                    source: 'Railed Yield Collector',
                    target: 'Cooperated Energy Fund',
                    amountWh: 22.0,
                    credits: 14.65,
                    status: 'SETTLED',
                  },
                  ...prev.slice(0, 20),
                ]);
                appendEvent('Energy Wallet', 'COOP_SETTLED', 'Settled +22.0 Wh (+14.65 CR) from railed yield');
              }}
              onMintCarbonOffset={() => {
                const grams = 145.0;
                setCarbonTotalGrams((c) => Number((c + grams).toFixed(1)));
                setCarbonLedger((prev) => [
                  {
                    id: `cb-${Date.now()}`,
                    timestamp: nowTimeStr(),
                    source: 'Railed Yield Harvest Mint',
                    action: 'MINT_OFFSET',
                    gramsCo2e: grams,
                    verifiedBy: 'CEOS-Yield-Oracle',
                  },
                  ...prev.slice(0, 20),
                ]);
                appendEvent('Carbon Wallet', 'CARBON_MINT', `Minted +${grams} gCO2e offset credit`);
              }}
              onRetireCarbonOffset={() => {
                const grams = -100.0;
                setCarbonTotalGrams((c) => Number(Math.max(0, c + grams).toFixed(1)));
                setCarbonLedger((prev) => [
                  {
                    id: `cb-${Date.now()}`,
                    timestamp: nowTimeStr(),
                    source: 'Federation Audit Retirement',
                    action: 'RETIRE_AUDIT',
                    gramsCo2e: grams,
                    verifiedBy: 'CEOS-Compliance',
                  },
                  ...prev.slice(0, 20),
                ]);
                appendEvent('Carbon Wallet', 'CARBON_RETIRE', 'Retired 100.0 gCO2e audit offset');
              }}
              onBoostNoiCharge={(zoneId) => {
                setCoverageZones((prev) =>
                  prev.map((z) =>
                    z.id === zoneId
                      ? {
                          ...z,
                          noiChargeIdx: Number(Math.min(0.99, z.noiChargeIdx + 0.04).toFixed(2)),
                          coveragePct: Number(Math.min(99.5, z.coveragePct + 2.4).toFixed(1)),
                          snrDb: Number((z.snrDb + 1.8).toFixed(1)),
                          packetLossPct: Number(Math.max(0.05, z.packetLossPct - 0.4).toFixed(2)),
                        }
                      : z
                  )
                );
                appendEvent('Coverage Analytics', 'NOI_BOOST', `Boosted NOI charge density in zone ${zoneId}`);
              }}
              onRecordCheckpoint={() =>
                appendEvent('Event Recorder', 'CHECKPOINT', 'Manual operator session checkpoint sealed (gel_session)')
              }
              onInjectLoadSpike={() => {
                setTelemetrySeries((prev) => [
                  ...prev.slice(-24),
                  {
                    label: nowTimeStr(),
                    voltageV: 3.185,
                    currentMa: 268.4,
                    yieldMw: 854.8,
                    laplaceField: 0.962,
                    rtosLoadPct: 86.4,
                    healthScore: Number(Math.max(72, compositeHealthScore - 9).toFixed(1)),
                    coveragePct: 87.2,
                    noiIndex: 0.91,
                  },
                ]);
                appendEvent('Telemetry', 'LOAD_SPIKE', 'Injected transient 268.4 mA load spike into live telemetry');
              }}
            />
          )}

          {activeView === 'knowledge' && (
            <KnowledgeDslWorkspace
              focusedSubsystem={focusedSubsystem}
              dslSource={dslSource}
              dslParsed={dslParsed}
              dslCursor={dslCursor}
              dslAutoRunning={dslAutoRunning}
              dslTraceLog={dslTraceLog}
              knowledgeNodes={INITIAL_KNOWLEDGE_NODES}
              knowledgeEdges={INITIAL_KNOWLEDGE_EDGES}
              dependencyNodes={dependencyNodes}
              onChangeDslSource={setDslSource}
              onResetDslDefault={() => {
                setDslSource(DEFAULT_PSEUDO_DSL);
                setDslCursor(0);
              }}
              onStepDsl={() => executeDslToken(dslCursor)}
              onToggleRunDsl={() => setDslAutoRunning((v) => !v)}
              onResetCursor={() => setDslCursor(0)}
              onJumpToSubsystem={handleJumpToSubsystem}
              onToggleDepStatus={(depId) => {
                setDependencyNodes((prev) =>
                  prev.map((d) =>
                    d.id === depId
                      ? { ...d, status: d.status === 'VERIFIED' ? 'DEGRADED' : 'VERIFIED' }
                      : d
                  )
                );
                appendEvent('Dependency Graph', 'DEP_TOGGLE', `Toggled verification status for ${depId}`);
              }}
            />
          )}

          {activeView === 'ai' && (
            <DiagnosticsAiWorkspace
              focusedSubsystem={focusedSubsystem}
              compositeHealthScore={compositeHealthScore}
              healthBreakdown={healthBreakdown}
              alerts={alerts}
              aiReport={aiReport}
              aiAudit={aiAudit}
              cognitiveMessages={cognitiveMessages}
              aiLoading={aiLoading}
              auditLoading={auditLoading}
              cognitiveLoading={cognitiveLoading}
              aiError={aiError}
              onAskAiAgent={handleAskAiAgent}
              onSendCognitiveMessage={handleSendCognitiveMessage}
              onResetCognitiveSession={() => setCognitiveMessages(INITIAL_COGNITIVE_MESSAGES)}
              onRunHealthAudit={handleRunHealthAudit}
              onAppendSuggestedDsl={(op) => {
                setDslSource((prev) => `${prev.trim()}.${op}`);
                setActiveView('knowledge');
                setFocusedSubsystem('dsl_runtime');
              }}
              onAcknowledgeAlert={(id) =>
                setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, acknowledged: true } : a)))
              }
              onResolveAlert={(id) => setAlerts((prev) => prev.filter((a) => a.id !== id))}
              onInjectTestAlert={() =>
                setAlerts((prev) => [
                  {
                    id: `al-${Date.now()}`,
                    timestamp: nowTimeStr(),
                    severity: 'CRITICAL',
                    subsystem: 'Virtual STM32',
                    title: 'ADC Rail Over-Current Threshold Crossed',
                    detail: 'Simulated transient spike on PA1 (Coil I) exceeded 245 mA limit.',
                    acknowledged: false,
                  },
                  ...prev,
                ])
              }
            />
          )}

          {activeView === 'portal' && (
            <div className="space-y-8">
              <PortalVisionWorkspace
                focusedSubsystem={focusedSubsystem}
                vddaMv={registers.vddaMv}
                coreTempC={registers.coreTempC}
                hingeAngle={twinHingeAngle}
                laplaceGain={twinLaplaceGain}
                healthScore={compositeHealthScore}
                carbonTotalGrams={carbonTotalGrams}
                lastPropagationSummary={lastPropagationSummary}
                onLogPortalEvent={(summary) =>
                  appendEvent('Portal Layer', 'PORTAL_VISION', summary)
                }
                onImageInserted={handlePortalImageInserted}
                onVisionDetected={handlePortalVisionDetected}
              />
              <div className="pt-4 border-t border-slate-800/80">
                <div className="flex items-center gap-2 mb-4 text-xs font-medium text-slate-400">
                  <Activity className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Linked AI Layer Diagnostics &amp; Alert Center</span>
                </div>
                <DiagnosticsAiWorkspace
                  focusedSubsystem={focusedSubsystem}
                  compositeHealthScore={compositeHealthScore}
                  healthBreakdown={healthBreakdown}
                  alerts={alerts}
                  aiReport={aiReport}
                  aiAudit={aiAudit}
                  cognitiveMessages={cognitiveMessages}
                  aiLoading={aiLoading}
                  auditLoading={auditLoading}
                  cognitiveLoading={cognitiveLoading}
                  aiError={aiError}
                  onAskAiAgent={handleAskAiAgent}
                  onSendCognitiveMessage={handleSendCognitiveMessage}
                  onResetCognitiveSession={() => setCognitiveMessages(INITIAL_COGNITIVE_MESSAGES)}
                  onRunHealthAudit={handleRunHealthAudit}
                  onAppendSuggestedDsl={(op) => {
                    setDslSource((prev) => `${prev.trim()}.${op}`);
                    setActiveView('knowledge');
                    setFocusedSubsystem('dsl_runtime');
                  }}
                  onAcknowledgeAlert={(id) =>
                    setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, acknowledged: true } : a)))
                  }
                  onResolveAlert={(id) => setAlerts((prev) => prev.filter((a) => a.id !== id))}
                  onInjectTestAlert={() =>
                    setAlerts((prev) => [
                      {
                        id: `al-${Date.now()}`,
                        timestamp: nowTimeStr(),
                        severity: 'CRITICAL',
                        subsystem: 'Virtual STM32',
                        title: 'ADC Rail Over-Current Threshold Crossed',
                        detail: 'Simulated transient spike on PA1 (Coil I) exceeded 245 mA limit.',
                        acknowledged: false,
                      },
                      ...prev,
                    ])
                  }
                />
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
