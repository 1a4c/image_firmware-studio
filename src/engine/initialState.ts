import {
  AlertItem,
  CarbonCreditEntry,
  CognitiveMessage,
  CoverageZone,
  DependencyNode,
  DiscoveredDevice,
  EnergyTransaction,
  KnowledgeEdge,
  KnowledgeNode,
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
  TelemetryPoint,
} from '../types/workbench';

export const INITIAL_REGISTERS: Stm32Registers = {
  pc: '0x08004A2C',
  sp: '0x2001FFE0',
  lr: '0x08003109',
  psr: '0x61000000',
  clockMhz: 168,
  coreTempC: 43.6,
  vddaMv: 3304,
  vbatMv: 3092,
  sramUsedKb: 74.2,
  sramTotalKb: 192,
  flashUsedKb: 312.5,
  flashTotalKb: 1024,
  adcRaw: [2048, 2814, 1592, 3420],
  pwmFreqHz: 24000,
};

export const INITIAL_PINS: Stm32Pin[] = [
  { pin: 'PA0', port: 'GPIOA', mode: 'ANALOG', label: 'ADC1_IN0 (Rail V)', state: true, analogMv: 3298, dutyCycle: 0 },
  { pin: 'PA1', port: 'GPIOA', mode: 'ANALOG', label: 'ADC1_IN1 (Coil I)', state: true, analogMv: 1842, dutyCycle: 0 },
  { pin: 'PA5', port: 'GPIOA', mode: 'OUTPUT', label: 'LD2_HEARTBEAT', state: true, analogMv: 3300, dutyCycle: 100 },
  { pin: 'PA8', port: 'GPIOA', mode: 'AF_PWM', label: 'TIM1_CH1 (Jet Valve)', state: true, analogMv: 2110, dutyCycle: 64 },
  { pin: 'PA9', port: 'GPIOA', mode: 'AF_PWM', label: 'USART1_TX', state: true, analogMv: 3300, dutyCycle: 50 },
  { pin: 'PA10', port: 'GPIOA', mode: 'INPUT', label: 'USART1_RX', state: false, analogMv: 120, dutyCycle: 0 },
  { pin: 'PB6', port: 'GPIOB', mode: 'AF_PWM', label: 'I2C1_SCL (IMU)', state: true, analogMv: 3280, dutyCycle: 50 },
  { pin: 'PB7', port: 'GPIOB', mode: 'AF_PWM', label: 'I2C1_SDA (IMU)', state: true, analogMv: 3276, dutyCycle: 50 },
  { pin: 'PB12', port: 'GPIOB', mode: 'OUTPUT', label: 'SPI2_NSS (Radio)', state: false, analogMv: 45, dutyCycle: 0 },
  { pin: 'PC13', port: 'GPIOC', mode: 'INPUT', label: 'FAULT_INTERLOCK', state: false, analogMv: 12, dutyCycle: 0 },
];

export const INITIAL_RTOS_TASKS: RtosTask[] = [
  { id: 't1', name: 'LaplaceFieldSolver', priority: 5, state: 'RUNNING', cpuPct: 24.8, stackUsedBytes: 1420, stackMaxBytes: 2048, periodMs: 20, jitterUs: 18, execCount: 4120 },
  { id: 't2', name: 'UartWebSerialBridge', priority: 4, state: 'READY', cpuPct: 11.2, stackUsedBytes: 860, stackMaxBytes: 1536, periodMs: 10, jitterUs: 24, execCount: 8240 },
  { id: 't3', name: 'MqttFedSyncTask', priority: 3, state: 'READY', cpuPct: 14.6, stackUsedBytes: 1680, stackMaxBytes: 2560, periodMs: 50, jitterUs: 42, execCount: 1648 },
  { id: 't4', name: 'HingePidIntegrator', priority: 4, state: 'RUNNING', cpuPct: 9.4, stackUsedBytes: 740, stackMaxBytes: 1024, periodMs: 5, jitterUs: 11, execCount: 16480 },
  { id: 't5', name: 'EnergyWalletLedger', priority: 2, state: 'BLOCKED', cpuPct: 4.1, stackUsedBytes: 620, stackMaxBytes: 1024, periodMs: 250, jitterUs: 65, execCount: 329 },
  { id: 't6', name: 'OtaVerifyDaemon', priority: 1, state: 'SUSPENDED', cpuPct: 0.8, stackUsedBytes: 512, stackMaxBytes: 2048, periodMs: 1000, jitterUs: 110, execCount: 82 },
];

export const INITIAL_PROTOCOLS: ProtocolChannel[] = [
  { id: 'p1', name: 'UART', enabled: true, baudOrFreq: '115200 bps', txFrames: 1842, rxFrames: 1839, crcErrors: 0, utilizationPct: 38.4 },
  { id: 'p2', name: 'SPI', enabled: true, baudOrFreq: '18.0 MHz', txFrames: 9420, rxFrames: 9418, crcErrors: 1, utilizationPct: 52.1 },
  { id: 'p3', name: 'I2C', enabled: true, baudOrFreq: '400 kHz', txFrames: 3110, rxFrames: 3110, crcErrors: 0, utilizationPct: 21.7 },
  { id: 'p4', name: 'CAN-FD', enabled: true, baudOrFreq: '2.0 Mbps', txFrames: 5104, rxFrames: 5099, crcErrors: 2, utilizationPct: 44.0 },
  { id: 'p5', name: 'MQTT-TLS', enabled: true, baudOrFreq: 'QoS 1', txFrames: 1290, rxFrames: 1288, crcErrors: 0, utilizationPct: 29.5 },
  { id: 'p6', name: 'CoAP', enabled: false, baudOrFreq: 'UDP/5683', txFrames: 214, rxFrames: 210, crcErrors: 3, utilizationPct: 4.2 },
];

export const INITIAL_DEVICES: DiscoveredDevice[] = [
  { id: 'dev-stm32-01', name: 'Ridge-Core-Alpha', mcu: 'STM32F407VG', mac: 'A4:C1:38:09:11:E2', rssiDbm: -46, protocol: 'WebSerial + MQTT-TLS', federationRole: 'COORDINATOR', twinSynced: true, twinDriftMs: 8, firmwareVersion: 'v4.2.1-laplace', healthScore: 96, lastSeenSec: 0, energyCredits: 428.5 },
  { id: 'dev-stm32-02', name: 'Hinge-Mount-02', mcu: 'STM32H743ZI', mac: 'A4:C1:38:09:44:B8', rssiDbm: -58, protocol: 'CAN-FD + MQTT', federationRole: 'EDGE_NODE', twinSynced: true, twinDriftMs: 14, firmwareVersion: 'v4.2.1-laplace', healthScore: 92, lastSeenSec: 1, energyCredits: 312.0 },
  { id: 'dev-stm32-03', name: 'FarEnd-Sphere-03', mcu: 'STM32G474RE', mac: 'A4:C1:38:0A:72:09', rssiDbm: -71, protocol: 'Sub-GHz + CoAP', federationRole: 'RELAY', twinSynced: true, twinDriftMs: 31, firmwareVersion: 'v4.1.9-ridge', healthScore: 84, lastSeenSec: 3, energyCredits: 189.4 },
  { id: 'dev-stm32-04', name: 'YouthYard-Cell-04', mcu: 'STM32L476RG', mac: 'A4:C1:38:0B:18:F0', rssiDbm: -79, protocol: 'BLE Mesh', federationRole: 'EDGE_NODE', twinSynced: false, twinDriftMs: 84, firmwareVersion: 'v4.1.8-base', healthScore: 76, lastSeenSec: 7, energyCredits: 145.2 },
];

export const INITIAL_MQTT_MESSAGES: MqttMessage[] = [
  { id: 'm1', timestamp: '22:18:11.204', topic: 'laplace/twin/ridge-alpha/field', qos: 1, payload: '{"laplace_grad":0.042,"v_rail":3.304,"jet_damping":0.87}', retained: true, bytes: 61 },
  { id: 'm2', timestamp: '22:18:12.480', topic: 'federation/session4/route/adopted', qos: 1, payload: '{"chord":"leased_04","peers":4,"drift_ms":14}', retained: false, bytes: 47 },
  { id: 'm3', timestamp: '22:18:13.912', topic: 'wallet/healing/pool/allocate', qos: 2, payload: '{"pool":"youth_yard","wh":18.4,"credits":12.25}', retained: false, bytes: 48 },
  { id: 'm4', timestamp: '22:18:15.105', topic: 'portal/public_web/image_1/overlay', qos: 0, payload: '{"stream":"active","detections":3,"twin_lock":true}', retained: false, bytes: 50 },
];

export const INITIAL_OTA_RELEASES: OtaRelease[] = [
  { id: 'ota-1', version: 'v4.2.2-healing-sealed', targetMcu: 'STM32F407VG / H743ZI', sha256: '8f3c91a4...d02e7b11', sizeKb: 184, channel: 'HEALING_PATCH', rolloutPct: 0, status: 'READY', notes: 'Closes Session-4 hinge integral drift and tightens aligned voltage rinse filter.' },
  { id: 'ota-2', version: 'v4.2.1-laplace', targetMcu: 'STM32F407VG / H743ZI', sha256: '3a19e4b0...77c812fa', sizeKb: 312, channel: 'STABLE', rolloutPct: 100, status: 'VERIFIED', notes: 'Baseline Laplace potential field solver with WebSerial binary framing.' },
  { id: 'ota-3', version: 'v4.3.0-rc1-noi', targetMcu: 'STM32G474RE', sha256: 'c209f51e...9941aa02', sizeKb: 228, channel: 'CANARY', rolloutPct: 25, status: 'ROLLING_OUT', notes: 'Experimental HI-coverage NOI charge optimizer for far-end relay nodes.' },
];

export const INITIAL_ENERGY_TXS: EnergyTransaction[] = [
  { id: 'tx-101', timestamp: '22:15:42', type: 'RAISED_YIELD', source: 'Ridge-Core-Alpha', target: 'Railed Yield Pool', amountWh: 42.6, credits: 28.4, status: 'SETTLED' },
  { id: 'tx-102', timestamp: '22:16:15', type: 'HEALING_ALLOC', source: 'vWallet Healing Reserve', target: 'YouthYard-Cell-04', amountWh: 15.0, credits: 10.0, status: 'SETTLED' },
  { id: 'tx-103', timestamp: '22:17:49', type: 'COOP_FUND', source: 'Twin Federation Cluster', target: 'Cooperated Energy Fund', amountWh: 26.8, credits: 17.85, status: 'SETTLED' },
  { id: 'tx-104', timestamp: '22:18:10', type: 'GLIDE_SETTLE', source: 'Hinge-Mount-02', target: 'k-Glide Order Ledger', amountWh: 19.2, credits: 12.8, status: 'PENDING' },
];

export const INITIAL_CARBON_LEDGER: CarbonCreditEntry[] = [
  { id: 'cb-1', timestamp: '22:14:10', source: 'Ridge-Core-Alpha Rail Harvest', action: 'MINT_OFFSET', gramsCo2e: 420.5, verifiedBy: 'CEOS-Yield-Oracle' },
  { id: 'cb-2', timestamp: '22:16:35', source: 'Edge Mesh Sleep Optimization', action: 'MINT_OFFSET', gramsCo2e: 318.0, verifiedBy: 'Route-Intelligence-v4' },
  { id: 'cb-3', timestamp: '22:18:02', source: 'Federation Relay Rebalance', action: 'FED_REBALANCE', gramsCo2e: 185.2, verifiedBy: 'Twin-Federation-Sync' },
];

export const INITIAL_COVERAGE_ZONES: CoverageZone[] = [
  { id: 'z1', name: 'Core Sphere Sector A', coveragePct: 98.4, noiChargeIdx: 0.94, snrDb: 28.5, packetLossPct: 0.12, activeNodes: 4 },
  { id: 'z2', name: 'Ridge Mount Corridor', coveragePct: 93.1, noiChargeIdx: 0.88, snrDb: 22.1, packetLossPct: 0.48, activeNodes: 3 },
  { id: 'z3', name: 'Youth Yard Healing Perimeter', coveragePct: 86.7, noiChargeIdx: 0.81, snrDb: 16.8, packetLossPct: 1.35, activeNodes: 2 },
  { id: 'z4', name: 'Far-End Search Boundary', coveragePct: 79.2, noiChargeIdx: 0.72, snrDb: 11.4, packetLossPct: 2.84, activeNodes: 1 },
];

export const INITIAL_ALERTS: AlertItem[] = [
  { id: 'al-1', timestamp: '22:17:52', severity: 'WARNING', subsystem: 'Twin Federation', title: 'YouthYard-Cell-04 Twin Drift Above 60ms Threshold', detail: 'Measured shadow state divergence at 84 ms; recommended healing allocation or leased chord re-sync.', acknowledged: false },
  { id: 'al-2', timestamp: '22:16:14', severity: 'INFO', subsystem: 'Portal Layer', title: 'Public Web Port Vision Pipeline Ready', detail: 'Endpoint public_web.port[insert{image_1.any()}] bound to Digital Twin Overlay.', acknowledged: true },
  { id: 'al-3', timestamp: '22:15:03', severity: 'CRITICAL', subsystem: 'Coverage Analytics', title: 'Far-End Boundary SNR Approaching 11 dB Floor', detail: 'Far-end packet loss reached 2.84%. Boost NOI charge factor or switch relay chord.', acknowledged: false },
];

export const INITIAL_KNOWLEDGE_NODES: KnowledgeNode[] = [
  { id: 'kn-stm32', label: 'Virtual STM32', layer: 'HARDWARE', x: 120, y: 95, health: 96, fabricBinding: 'role:bus_address_mount' },
  { id: 'kn-serial', label: 'WebSerial UART', layer: 'HARDWARE', x: 120, y: 225, health: 98, fabricBinding: 'role:port_defined_algo' },
  { id: 'kn-rtos', label: 'RTOS Session-4', layer: 'HARDWARE', x: 120, y: 350, health: 94, fabricBinding: 'role:hinge_integral_tick' },
  { id: 'kn-mqtt', label: 'MQTT Message Bus', layer: 'PROTOCOL', x: 310, y: 140, health: 95, fabricBinding: 'role:projected_message_broker' },
  { id: 'kn-proto', label: 'Protocol Chord', layer: 'PROTOCOL', x: 310, y: 295, health: 89, fabricBinding: 'role:leased_chord_route' },
  { id: 'kn-twin', label: '3D Laplace Twin', layer: 'TWIN', x: 500, y: 120, health: 92, fabricBinding: 'role:spherical_faith_field' },
  { id: 'kn-fed', label: 'Twin Federation', layer: 'TWIN', x: 500, y: 270, health: 87, fabricBinding: 'role:far_end_host_mesh' },
  { id: 'kn-wallet', label: 'Energy & Carbon', layer: 'ENERGY', x: 690, y: 145, health: 93, fabricBinding: 'role:healing_coop_fund' },
  { id: 'kn-yield', label: 'Yield OI Curve', layer: 'ENERGY', x: 690, y: 295, health: 91, fabricBinding: 'role:railed_yield_integral' },
  { id: 'kn-ai', label: 'Portal AI Vision', layer: 'COGNITION', x: 860, y: 220, health: 94, fabricBinding: 'role:public_web_port_overlay' },
];

export const INITIAL_KNOWLEDGE_EDGES: KnowledgeEdge[] = [
  { from: 'kn-stm32', to: 'kn-mqtt', relation: 'streams_adc_rinsed', weight: 0.94 },
  { from: 'kn-serial', to: 'kn-proto', relation: 'port_defined_frame', weight: 0.89 },
  { from: 'kn-rtos', to: 'kn-proto', relation: 'session_4_schedule', weight: 0.91 },
  { from: 'kn-mqtt', to: 'kn-twin', relation: 'projects_laplace_state', weight: 0.96 },
  { from: 'kn-proto', to: 'kn-fed', relation: 'adopts_leased_route', weight: 0.85 },
  { from: 'kn-twin', to: 'kn-wallet', relation: 'allocates_healing_cell', weight: 0.90 },
  { from: 'kn-fed', to: 'kn-yield', relation: 'distributes_railed_yield', weight: 0.88 },
  { from: 'kn-wallet', to: 'kn-ai', relation: 'asserts_carbon_order', weight: 0.92 },
  { from: 'kn-yield', to: 'kn-ai', relation: 'evaluates_oi_curve', weight: 0.87 },
  { from: 'kn-twin', to: 'kn-ai', relation: 'overlay_image_1_any', weight: 0.95 },
];

export const INITIAL_DEPENDENCY_NODES: DependencyNode[] = [
  { id: 'dep-webserial', name: 'WebSerial HAL Driver', layer: 'firmware', version: 'v2.4.0', dependsOn: [], criticality: 'HIGH', status: 'VERIFIED' },
  { id: 'dep-proto', name: 'Protocol Framing Stack', layer: 'firmware', version: 'v3.1.2', dependsOn: ['dep-webserial'], criticality: 'HIGH', status: 'VERIFIED' },
  { id: 'dep-discovery', name: 'Mesh Device Discovery', layer: 'firmware', version: 'v1.9.0', dependsOn: ['dep-proto'], criticality: 'MEDIUM', status: 'VERIFIED' },
  { id: 'dep-3d-twin', name: '3D Laplace Twin Engine', layer: 'digital_twin', version: 'v4.2.1', dependsOn: ['dep-proto'], criticality: 'HIGH', status: 'VERIFIED' },
  { id: 'dep-twin-fed', name: 'Twin Federation Sync', layer: 'digital_twin', version: 'v2.8.4', dependsOn: ['dep-3d-twin', 'dep-discovery'], criticality: 'HIGH', status: 'DEGRADED' },
  { id: 'dep-route', name: 'Route Intelligence Chord', layer: 'federation', version: 'v3.0.1', dependsOn: ['dep-discovery', 'dep-twin-fed'], criticality: 'MEDIUM', status: 'VERIFIED' },
  { id: 'dep-agent', name: 'Cognitive AI Runtime', layer: 'ai', version: 'v4.0.0', dependsOn: ['dep-3d-twin', 'dep-route'], criticality: 'HIGH', status: 'VERIFIED' },
  { id: 'dep-portal', name: 'Public Web Port Overlay', layer: 'portal', version: 'v1.4.2', dependsOn: ['dep-3d-twin', 'dep-agent'], criticality: 'HIGH', status: 'VERIFIED' },
];

export const INITIAL_MESH_LINKS: MeshLink[] = [
  { id: 'ml-1', sourceId: 'dev-stm32-01', targetId: 'dev-stm32-02', rssiDbm: -51, latencyMs: 6.4, lossPct: 0.1, protocol: 'CAN-FD / MQTT', active: true },
  { id: 'ml-2', sourceId: 'dev-stm32-01', targetId: 'dev-stm32-03', rssiDbm: -68, latencyMs: 18.2, lossPct: 0.8, protocol: 'Sub-GHz CoAP', active: true },
  { id: 'ml-3', sourceId: 'dev-stm32-02', targetId: 'dev-stm32-03', rssiDbm: -64, latencyMs: 12.1, lossPct: 0.4, protocol: 'Mesh Relay', active: true },
  { id: 'ml-4', sourceId: 'dev-stm32-03', targetId: 'dev-stm32-04', rssiDbm: -76, latencyMs: 39.5, lossPct: 2.1, protocol: 'BLE Mesh', active: true },
  { id: 'ml-5', sourceId: 'dev-stm32-01', targetId: 'dev-stm32-04', rssiDbm: -84, latencyMs: 62.0, lossPct: 4.5, protocol: 'Direct Fallback', active: false },
];

export const INITIAL_ROUTE_CANDIDATES: RouteCandidate[] = [
  { id: 'rt-1', name: 'Session-4 Aligned Leased Chord', hops: ['Ridge-Core-Alpha', 'Hinge-Mount-02', 'FarEnd-Sphere-03', 'YouthYard-Cell-04'], latencyMs: 28.4, reliabilityPct: 98.6, energyCostMw: 14.2, score: 95.4, active: true },
  { id: 'rt-2', name: 'Far-End Relay Direct Path', hops: ['Ridge-Core-Alpha', 'FarEnd-Sphere-03', 'YouthYard-Cell-04'], latencyMs: 34.1, reliabilityPct: 95.2, energyCostMw: 16.8, score: 87.9, active: false },
  { id: 'rt-3', name: 'Low-Power Sub-GHz Broadcast', hops: ['Ridge-Core-Alpha', 'YouthYard-Cell-04'], latencyMs: 62.0, reliabilityPct: 88.4, energyCostMw: 9.4, score: 74.2, active: false },
];

export const INITIAL_COGNITIVE_MESSAGES: CognitiveMessage[] = [
  {
    id: 'cog-1',
    role: 'model',
    text: 'CEOS Cognitive Session initialized. I have indexed the 8-layer hardware, 3D Laplace Twin, Carbon/Energy ledger, and Public Web Port overlay state. Ask me to trace anomalies, plan firmware rollouts, or inspect route chords.',
    timestamp: '22:18:00',
  },
];

export const INITIAL_TELEMETRY_SERIES: TelemetryPoint[] = Array.from({ length: 20 }, (_, i) => {
  const t = i * 0.4;
  return {
    label: `T-${20 - i}s`,
    voltageV: Number((3.3 + Math.sin(t) * 0.04).toFixed(3)),
    currentMa: Number((184 + Math.cos(t * 1.3) * 14).toFixed(1)),
    yieldMw: Number((598 + Math.sin(t * 0.8) * 32).toFixed(1)),
    laplaceField: Number((0.86 + Math.cos(t * 0.6) * 0.07).toFixed(3)),
    rtosLoadPct: Number((62 + Math.sin(t * 1.1) * 6).toFixed(1)),
    healthScore: Number((91 + Math.cos(t * 0.5) * 2.5).toFixed(1)),
    coveragePct: Number((89.4 + Math.sin(t * 0.4) * 1.8).toFixed(1)),
    noiIndex: Number((0.84 + Math.cos(t * 0.7) * 0.05).toFixed(3)),
  };
});

export const INITIAL_EVENTS: RecordedEvent[] = [
  { seq: 1041, timestamp: '22:16:08.112', subsystem: 'DSL Runtime', eventType: 'PIPELINE_STEP', summary: 'Executed viral_laplace().jet_rejet() -> Laplace gradient stabilized at 0.042', payload: { gradient: 0.042, damping: 0.87 } },
  { seq: 1042, timestamp: '22:16:40.450', subsystem: 'Virtual STM32', eventType: 'ADC_RINSE_FLUSH', summary: 'Converted 4 ADC channels with aligned voltage rinse filter (VDDA 3304 mV)', payload: { vddaMv: 3304, ch0: 2048, ch1: 2814 } },
  { seq: 1043, timestamp: '22:17:12.904', subsystem: 'Carbon Wallet', eventType: 'CARBON_MINT', summary: 'Minted +420.5 gCO2e verified offset from Ridge-Core-Alpha rail harvest', payload: { gramsCo2e: 420.5 } },
  { seq: 1044, timestamp: '22:18:05.002', subsystem: 'Public Web Port', eventType: 'OVERLAY_READY', summary: 'Bound public_web.port[insert{image_1.any()}] to Digital Twin Overlay stream', payload: { portOnline: true } },
];

export const INITIAL_SERIAL_LOGS: SerialLogEntry[] = [
  { id: 's1', timestamp: '22:15:05.012', dir: 'SYS', text: 'Virtual UART1 loop ready (115200 8N1). Connect physical WebSerial or inject virtual frame.' },
  { id: 's2', timestamp: '22:16:09.180', dir: 'RX', text: 'LAPLACE_SOLVE grad=0.042 rail=3.304V pwm=64%' },
  { id: 's3', timestamp: '22:17:12.404', dir: 'TX', text: 'AT+ROUTE=ADOPT,SESSION=4,CHORD=LEASED' },
  { id: 's4', timestamp: '22:17:12.429', dir: 'RX', text: 'OK+ROUTE_PUBLISHED core=aligned_4' },
];
