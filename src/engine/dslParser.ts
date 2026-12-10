import { DslParseResult, DslTokenNode, SubsystemId } from '../types/workbench';

export const DEFAULT_PSEUDO_DSL = `viral_laplace().jet_rejet().adopting_route.assessing_message-info().railed-yield()
ridge_calc().addressing_mount.hindge_integral().insert().aligned_voltage-ball_converting_rinsed().hosting().distributing_cell()
port_defined_algo().HI-coverage_noi-charged().display().far-end_searched[v-wallet_healing-youth_yard().allocate_healing-faith_ball-sphere.projected_message().coorperated_fund().indicating_route_published-session_4-aligned_core-youth-section.alert().leased_chord_attempting[p-grounding_role.type().suffice_patent-oi_curve.gel_session().eye-oriented_mind().aserting-taste[k-glide_order.amount-integrated().healing_sealed-prompted().aligned_message
public_web.port[insert{image_1.any()}]`;

interface MappingRule {
  pattern: RegExp;
  subsystem: SubsystemId;
  subsystemLabel: string;
  operationSummary: string;
}

const TOKEN_RULES: MappingRule[] = [
  {
    pattern: /public_web|image_1/i,
    subsystem: 'public_web_port',
    subsystemLabel: 'Public Web Port',
    operationSummary: 'Stream image_1.any() into Camera/Overlay & AI Vision Detection',
  },
  {
    pattern: /laplace|sphere|faith_ball/i,
    subsystem: 'twin_3d',
    subsystemLabel: '3D Twin',
    operationSummary: 'Compute 3D Laplace potential field & spherical twin mesh',
  },
  {
    pattern: /jet_rejet|voltage|mount|addressing/i,
    subsystem: 'virtual_stm32',
    subsystemLabel: 'Virtual STM32',
    operationSummary: 'Update STM32F4 voltage rail, ADC conversion & PWM rejection',
  },
  {
    pattern: /port_defined|webserial/i,
    subsystem: 'webserial',
    subsystemLabel: 'WebSerial',
    operationSummary: 'Bind UART/WebSerial frame framing & baud algorithm',
  },
  {
    pattern: /hindge_integral|aligned_core|session_4/i,
    subsystem: 'rtos_monitor',
    subsystemLabel: 'RTOS Monitor',
    operationSummary: 'Integrate RTOS tick accumulator & align Session-4 core tasks',
  },
  {
    pattern: /adopting_route|leased_chord|route_published/i,
    subsystem: 'route_intelligence',
    subsystemLabel: 'Route Intelligence',
    operationSummary: 'Evaluate dynamic route scoring & adopt leased protocol chord',
  },
  {
    pattern: /coverage|noi-charged/i,
    subsystem: 'coverage_analytics',
    subsystemLabel: 'Coverage Analytics',
    operationSummary: 'Evaluate HI spatial coverage & NOI charge density',
  },
  {
    pattern: /far-end_searched/i,
    subsystem: 'device_discovery',
    subsystemLabel: 'Device Discovery',
    operationSummary: 'Sweep far-end BLE/Sub-GHz mesh for unprovisioned nodes',
  },
  {
    pattern: /distributing_cell/i,
    subsystem: 'distributed_devices',
    subsystemLabel: 'Distributed Devices',
    operationSummary: 'Balance federated edge compute cells across peers',
  },
  {
    pattern: /hosting|projected_message/i,
    subsystem: 'twin_federation',
    subsystemLabel: 'Twin Federation',
    operationSummary: 'Project synchronized shadow state across twin cluster',
  },
  {
    pattern: /eye-oriented_mind|healing_sealed/i,
    subsystem: 'agent_runtime',
    subsystemLabel: 'Agent Runtime',
    operationSummary: 'Focus diagnostic agent attention & synthesize healing prompt',
  },
  {
    pattern: /ridge_calc|aserting-taste/i,
    subsystem: 'health_analysis',
    subsystemLabel: 'Health Analysis',
    operationSummary: 'Run ridge stability scoring & heuristic health assertion',
  },
  {
    pattern: /alert/i,
    subsystem: 'alert_center',
    subsystemLabel: 'Alert Center',
    operationSummary: 'Evaluate threshold rules & dispatch active alert state',
  },
  {
    pattern: /ota|sealed-prompted/i,
    subsystem: 'ota',
    subsystemLabel: 'OTA',
    operationSummary: 'Verify signed firmware delta & queue OTA healing patch',
  },
  {
    pattern: /wallet|fund|glide_order/i,
    subsystem: 'energy_wallet',
    subsystemLabel: 'Energy Wallet',
    operationSummary: 'Allocate healing energy reserve & settle cooperative credits',
  },
  {
    pattern: /railed-yield|oi_curve|amount-integrated/i,
    subsystem: 'yield_analytics',
    subsystemLabel: 'Yield Analytics',
    operationSummary: 'Integrate rail-clamped power yield & OI efficiency curve',
  },
  {
    pattern: /assessing_message|insert|aligned_message/i,
    subsystem: 'mqtt_bus',
    subsystemLabel: 'MQTT Message Bus',
    operationSummary: 'Publish/assess structured MQTT telemetry frame on broker',
  },
  {
    pattern: /grounding_role/i,
    subsystem: 'knowledge_fabric',
    subsystemLabel: 'Knowledge Fabric',
    operationSummary: 'Bind semantic grounding role to live twin ontology',
  },
  {
    pattern: /type\(\)|suffice_patent/i,
    subsystem: 'dependency_graph',
    subsystemLabel: 'Dependency Graph',
    operationSummary: 'Traverse causal dependency edge in DAG graph',
  },
  {
    pattern: /gel_session/i,
    subsystem: 'cognitive_session',
    subsystemLabel: 'Cognitive Session',
    operationSummary: 'Commit session reasoning checkpoint to cognitive memory',
  },
  {
    pattern: /display/i,
    subsystem: 'telemetry',
    subsystemLabel: 'Telemetry',
    operationSummary: 'Flush ring-buffer samples to real-time Chart.js canvases',
  },
];

export function parseDslScript(source: string): DslParseResult {
  const lines = source.split('\n');
  const tokens: DslTokenNode[] = [];
  const warnings: string[] = [];

  let bracketDepth = 0;
  let idx = 0;

  lines.forEach((rawLine, lineIdx) => {
    const trimmed = rawLine.trim();
    if (!trimmed) return;

    const segments: string[] = [];
    let current = '';
    let parenDepth = 0;
    let braceDepth = 0;

    for (let i = 0; i < trimmed.length; i++) {
      const ch = trimmed[i];
      if (ch === '(') parenDepth++;
      if (ch === ')' && parenDepth > 0) parenDepth--;
      if (ch === '{') braceDepth++;
      if (ch === '}' && braceDepth > 0) braceDepth--;

      if (ch === '.' && parenDepth === 0 && braceDepth === 0) {
        if (current.trim()) segments.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    if (current.trim()) segments.push(current.trim());

    for (const seg of segments) {
      const subParts = seg.split('[');
      subParts.forEach((part, partPos) => {
        if (partPos > 0) {
          bracketDepth++;
        }
        const clean = part.replace(/\]/g, '').trim();
        const closeCount = (part.match(/\]/g) || []).length;
        if (clean) {
          const hasCall = /\(\s*\)$/.test(clean) || /\{.*\}$/.test(clean);
          const identifier = clean.replace(/\(\s*\)$/, '');
          const matchedRule =
            TOKEN_RULES.find((r) => r.pattern.test(identifier)) ?? {
              subsystem: 'dsl_runtime' as SubsystemId,
              subsystemLabel: 'DSL Runtime',
              operationSummary: `Execute custom pipeline operator "${identifier}"`,
            };

          tokens.push({
            index: idx++,
            line: lineIdx + 1,
            raw: partPos > 0 ? `[${clean}` : clean,
            identifier,
            hasCall,
            bracketDepth,
            subsystem: matchedRule.subsystem,
            subsystemLabel: matchedRule.subsystemLabel,
            operationSummary: matchedRule.operationSummary,
          });
        }
        bracketDepth = Math.max(0, bracketDepth - closeCount);
      });
    }
  });

  if (bracketDepth > 0) {
    warnings.push(
      `Detected ${bracketDepth} unclosed scope bracket(s) '[' — DSL Runtime will auto-close scope at EOF.`
    );
  }

  return {
    tokens,
    lineCount: lines.length,
    unclosedBrackets: bracketDepth,
    warnings,
  };
}
