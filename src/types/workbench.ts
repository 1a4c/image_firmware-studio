export type LayerId =
  | 'firmware'
  | 'digital_twin'
  | 'ai'
  | 'knowledge'
  | 'operations'
  | 'business'
  | 'federation'
  | 'portal';

export type SubsystemId =
  | 'webserial'
  | 'device_discovery'
  | 'protocol_manager'
  | 'virtual_stm32'
  | 'rtos_monitor'
  | 'telemetry'
  | 'twin_3d'
  | 'twin_federation'
  | 'agent_runtime'
  | 'cognitive_session'
  | 'health_analysis'
  | 'knowledge_graph'
  | 'knowledge_fabric'
  | 'dependency_graph'
  | 'dsl_runtime'
  | 'ota'
  | 'event_recorder'
  | 'alert_center'
  | 'energy_wallet'
  | 'carbon_wallet'
  | 'yield_analytics'
  | 'coverage_analytics'
  | 'distributed_devices'
  | 'edge_mesh'
  | 'route_intelligence'
  | 'mqtt_bus'
  | 'public_web_port'
  | 'dashboard_api'
  | 'visualization';

export interface Stm32Pin {
  pin: string;
  port: 'GPIOA' | 'GPIOB' | 'GPIOC';
  mode: 'INPUT' | 'OUTPUT' | 'AF_PWM' | 'ANALOG';
  label: string;
  state: boolean;
  analogMv: number;
  dutyCycle: number;
}

export interface Stm32Registers {
  pc: string;
  sp: string;
  lr: string;
  psr: string;
  clockMhz: number;
  coreTempC: number;
  vddaMv: number;
  vbatMv: number;
  sramUsedKb: number;
  sramTotalKb: number;
  flashUsedKb: number;
  flashTotalKb: number;
  adcRaw: number[];
  pwmFreqHz: number;
}

export interface RtosTask {
  id: string;
  name: string;
  priority: number;
  state: 'RUNNING' | 'READY' | 'BLOCKED' | 'SUSPENDED';
  cpuPct: number;
  stackUsedBytes: number;
  stackMaxBytes: number;
  periodMs: number;
  jitterUs: number;
  execCount: number;
}

export interface ProtocolChannel {
  id: string;
  name: 'UART' | 'SPI' | 'I2C' | 'CAN-FD' | 'MQTT-TLS' | 'CoAP';
  enabled: boolean;
  baudOrFreq: string;
  txFrames: number;
  rxFrames: number;
  crcErrors: number;
  utilizationPct: number;
}

export interface DiscoveredDevice {
  id: string;
  name: string;
  mcu: string;
  mac: string;
  rssiDbm: number;
  protocol: string;
  federationRole: 'COORDINATOR' | 'EDGE_NODE' | 'RELAY' | 'STANDBY';
  twinSynced: boolean;
  twinDriftMs: number;
  firmwareVersion: string;
  healthScore: number;
  lastSeenSec: number;
  energyCredits: number;
}

export interface MqttMessage {
  id: string;
  timestamp: string;
  topic: string;
  qos: 0 | 1 | 2;
  payload: string;
  retained: boolean;
  bytes: number;
}

export interface OtaRelease {
  id: string;
  version: string;
  targetMcu: string;
  sha256: string;
  sizeKb: number;
  channel: 'STABLE' | 'CANARY' | 'HEALING_PATCH';
  rolloutPct: number;
  status: 'DEPLOYED' | 'ROLLING_OUT' | 'READY' | 'VERIFIED';
  notes: string;
}

export interface EnergyTransaction {
  id: string;
  timestamp: string;
  type: 'RAISED_YIELD' | 'HEALING_ALLOC' | 'COOP_FUND' | 'GLIDE_SETTLE';
  source: string;
  target: string;
  amountWh: number;
  credits: number;
  status: 'SETTLED' | 'PENDING';
}

export interface CarbonCreditEntry {
  id: string;
  timestamp: string;
  source: string;
  action: 'MINT_OFFSET' | 'RETIRE_AUDIT' | 'FED_REBALANCE';
  gramsCo2e: number;
  verifiedBy: string;
}

export interface CoverageZone {
  id: string;
  name: string;
  coveragePct: number;
  noiChargeIdx: number;
  snrDb: number;
  packetLossPct: number;
  activeNodes: number;
}

export interface AlertItem {
  id: string;
  timestamp: string;
  severity: 'CRITICAL' | 'WARNING' | 'INFO';
  subsystem: string;
  title: string;
  detail: string;
  acknowledged: boolean;
}

export interface RecordedEvent {
  seq: number;
  timestamp: string;
  subsystem: string;
  eventType: string;
  summary: string;
  payload: Record<string, unknown>;
}

export interface SerialLogEntry {
  id: string;
  timestamp: string;
  dir: 'TX' | 'RX' | 'SYS';
  text: string;
}

export interface TelemetryPoint {
  label: string;
  voltageV: number;
  currentMa: number;
  yieldMw: number;
  laplaceField: number;
  rtosLoadPct: number;
  healthScore: number;
  coveragePct: number;
  noiIndex: number;
}

export interface DslTokenNode {
  index: number;
  line: number;
  raw: string;
  identifier: string;
  hasCall: boolean;
  bracketDepth: number;
  subsystem: SubsystemId;
  subsystemLabel: string;
  operationSummary: string;
}

export interface DslParseResult {
  tokens: DslTokenNode[];
  lineCount: number;
  unclosedBrackets: number;
  warnings: string[];
}

export interface KnowledgeNode {
  id: string;
  label: string;
  layer: 'HARDWARE' | 'PROTOCOL' | 'TWIN' | 'ENERGY' | 'COGNITION';
  x: number;
  y: number;
  health: number;
  fabricBinding: string;
}

export interface KnowledgeEdge {
  from: string;
  to: string;
  relation: string;
  weight: number;
}

export interface DependencyNode {
  id: string;
  name: string;
  layer: LayerId;
  version: string;
  dependsOn: string[];
  criticality: 'HIGH' | 'MEDIUM' | 'LOW';
  status: 'VERIFIED' | 'DEGRADED';
}

export interface MeshLink {
  id: string;
  sourceId: string;
  targetId: string;
  rssiDbm: number;
  latencyMs: number;
  lossPct: number;
  protocol: string;
  active: boolean;
}

export interface RouteCandidate {
  id: string;
  name: string;
  hops: string[];
  latencyMs: number;
  reliabilityPct: number;
  energyCostMw: number;
  score: number;
  active: boolean;
}

export interface CognitiveMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
}

export interface AiDiagnosticReport {
  summary: string;
  rootCause: string;
  riskLevel: string;
  recommendations: string[];
  suggestedDslOp: string;
  generatedAt: string;
}

export interface AiHealthAudit {
  overallAssessment: string;
  weakestSubsystem: string;
  projectedDriftMinutes: number;
  mitigationPlan: string;
  generatedAt: string;
}

export interface AiDetectionBox {
  label: string;
  confidence: number;
  severity: 'NOMINAL' | 'INSPECT' | 'ALERT';
  box: [number, number, number, number]; // [ymin, xmin, ymax, xmax] 0..1000
  twinAction: string;
}

export interface AiVisionResult {
  sceneSummary: string;
  overlayTelemetryNote: string;
  detections: AiDetectionBox[];
  analyzedAt: string;
}
