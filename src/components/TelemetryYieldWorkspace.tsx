import React, { useEffect, useRef, useState } from 'react';
import {
  Chart,
  LineController,
  LineElement,
  PointElement,
  LinearScale,
  CategoryScale,
  Filler,
  Tooltip,
  Legend,
} from 'chart.js';
import {
  LineChart,
  Wallet,
  Leaf,
  TrendingUp,
  Compass,
  History,
  Download,
  Zap,
  BookmarkPlus,
} from 'lucide-react';
import {
  CarbonCreditEntry,
  CoverageZone,
  EnergyTransaction,
  RecordedEvent,
  SubsystemId,
  TelemetryPoint,
} from '../types/workbench';

Chart.register(
  LineController,
  LineElement,
  PointElement,
  LinearScale,
  CategoryScale,
  Filler,
  Tooltip,
  Legend
);

interface TelemetryYieldWorkspaceProps {
  focusedSubsystem: SubsystemId | null;
  telemetrySeries: TelemetryPoint[];
  energyTxs: EnergyTransaction[];
  walletBalanceWh: number;
  walletCredits: number;
  carbonLedger: CarbonCreditEntry[];
  carbonTotalGrams: number;
  coverageZones: CoverageZone[];
  events: RecordedEvent[];
  onAllocateHealing: () => void;
  onSettleCoopFund: () => void;
  onMintCarbonOffset: () => void;
  onRetireCarbonOffset: () => void;
  onBoostNoiCharge: (zoneId: string) => void;
  onRecordCheckpoint: () => void;
  onInjectLoadSpike: () => void;
}

export const TelemetryYieldWorkspace: React.FC<TelemetryYieldWorkspaceProps> = ({
  focusedSubsystem,
  telemetrySeries,
  energyTxs,
  walletBalanceWh,
  walletCredits,
  carbonLedger,
  carbonTotalGrams,
  coverageZones,
  events,
  onAllocateHealing,
  onSettleCoopFund,
  onMintCarbonOffset,
  onRetireCarbonOffset,
  onBoostNoiCharge,
  onRecordCheckpoint,
  onInjectLoadSpike,
}) => {
  const powerCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const healthCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const powerChartRef = useRef<Chart | null>(null);
  const healthChartRef = useRef<Chart | null>(null);
  const [freezeCharts, setFreezeCharts] = useState(false);
  const [eventFilter, setEventFilter] = useState('');

  const highlightClass = (id: SubsystemId) =>
    focusedSubsystem === id
      ? 'border-cyan-500/70 bg-[#121926]'
      : 'border-slate-800/90 bg-[#101520]';

  useEffect(() => {
    if (!powerCanvasRef.current || !healthCanvasRef.current) return;

    powerChartRef.current = new Chart(powerCanvasRef.current, {
      type: 'line',
      data: {
        labels: [],
        datasets: [
          {
            label: 'Railed Yield (mW)',
            data: [],
            borderColor: '#06B6D4',
            backgroundColor: 'rgba(6, 182, 212, 0.12)',
            borderWidth: 2,
            tension: 0.3,
            pointRadius: 1.5,
            fill: true,
            yAxisID: 'y',
          },
          {
            label: 'Rail Voltage (V)',
            data: [],
            borderColor: '#10B981',
            borderWidth: 2,
            tension: 0.25,
            pointRadius: 1.5,
            fill: false,
            yAxisID: 'y1',
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: {
            labels: { color: '#94A3B8', font: { family: 'JetBrains Mono', size: 11 } },
          },
        },
        scales: {
          x: {
            ticks: { color: '#64748B', font: { family: 'JetBrains Mono', size: 10 }, maxTicksLimit: 8 },
            grid: { color: 'rgba(148, 163, 184, 0.08)' },
          },
          y: {
            type: 'linear',
            position: 'left',
            ticks: { color: '#38BDF8', font: { family: 'JetBrains Mono', size: 10 } },
            grid: { color: 'rgba(148, 163, 184, 0.08)' },
          },
          y1: {
            type: 'linear',
            position: 'right',
            min: 3.0,
            max: 3.6,
            ticks: { color: '#34D399', font: { family: 'JetBrains Mono', size: 10 } },
            grid: { drawOnChartArea: false },
          },
        },
      },
    });

    healthChartRef.current = new Chart(healthCanvasRef.current, {
      type: 'line',
      data: {
        labels: [],
        datasets: [
          {
            label: 'AI Health Score (%)',
            data: [],
            borderColor: '#10B981',
            borderWidth: 2,
            tension: 0.3,
            pointRadius: 1.5,
          },
          {
            label: 'HI Coverage (%)',
            data: [],
            borderColor: '#F59E0B',
            borderWidth: 2,
            borderDash: [4, 3],
            tension: 0.3,
            pointRadius: 1.5,
          },
          {
            label: 'RTOS Load (%)',
            data: [],
            borderColor: '#818CF8',
            borderWidth: 1.8,
            tension: 0.3,
            pointRadius: 1.5,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: {
            labels: { color: '#94A3B8', font: { family: 'JetBrains Mono', size: 11 } },
          },
        },
        scales: {
          x: {
            ticks: { color: '#64748B', font: { family: 'JetBrains Mono', size: 10 }, maxTicksLimit: 8 },
            grid: { color: 'rgba(148, 163, 184, 0.08)' },
          },
          y: {
            min: 30,
            max: 100,
            ticks: { color: '#94A3B8', font: { family: 'JetBrains Mono', size: 10 } },
            grid: { color: 'rgba(148, 163, 184, 0.08)' },
          },
        },
      },
    });

    return () => {
      powerChartRef.current?.destroy();
      healthChartRef.current?.destroy();
    };
  }, []);

  useEffect(() => {
    if (freezeCharts) return;
    const pChart = powerChartRef.current;
    const hChart = healthChartRef.current;
    if (!pChart || !hChart) return;

    const labels = telemetrySeries.map((pt) => pt.label);
    pChart.data.labels = labels;
    pChart.data.datasets[0].data = telemetrySeries.map((pt) => pt.yieldMw);
    pChart.data.datasets[1].data = telemetrySeries.map((pt) => pt.voltageV);
    pChart.update('none');

    hChart.data.labels = labels;
    hChart.data.datasets[0].data = telemetrySeries.map((pt) => pt.healthScore);
    hChart.data.datasets[1].data = telemetrySeries.map((pt) => pt.coveragePct);
    hChart.data.datasets[2].data = telemetrySeries.map((pt) => pt.rtosLoadPct);
    hChart.update('none');
  }, [telemetrySeries, freezeCharts]);

  const latest = telemetrySeries[telemetrySeries.length - 1];
  const avgYield =
    telemetrySeries.reduce((acc, p) => acc + p.yieldMw, 0) / Math.max(1, telemetrySeries.length);
  const avgCoverage =
    coverageZones.reduce((acc, z) => acc + z.coveragePct, 0) / Math.max(1, coverageZones.length);

  const exportEventsJson = () => {
    const blob = new Blob([JSON.stringify(events, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ceos-events-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredEvents = events.filter(
    (ev) =>
      !eventFilter.trim() ||
      ev.summary.toLowerCase().includes(eventFilter.toLowerCase()) ||
      ev.subsystem.toLowerCase().includes(eventFilter.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Row 1: Chart.js Telemetry */}
      <section className={`rounded-lg border p-5 ${highlightClass('telemetry')}`}>
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800/80">
          <div className="flex items-center gap-2.5">
            <LineChart className="w-4 h-4 text-cyan-400 shrink-0" />
            <h2 className="text-base font-semibold text-slate-100">
              Digital Twin Telemetry Streams
            </h2>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onInjectLoadSpike}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-amber-500/40 text-amber-300 hover:bg-amber-500/10 text-xs font-medium transition-colors whitespace-nowrap"
            >
              <Zap className="w-3.5 h-3.5" />
              Inject Load Spike
            </button>
            <button
              type="button"
              onClick={() => setFreezeCharts((v) => !v)}
              className={`px-3 py-1.5 rounded-md border text-xs font-medium transition-colors whitespace-nowrap ${
                freezeCharts
                  ? 'border-cyan-500 bg-cyan-500/15 text-cyan-300'
                  : 'border-slate-700 text-slate-300 hover:text-white'
              }`}
            >
              {freezeCharts ? 'Resume Stream' : 'Freeze Viewport'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mt-4">
          <div className="rounded border border-slate-800 bg-[#080B10] p-3">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
              <span>Railed Yield &amp; Rail Voltage</span>
              <span className="font-mono text-cyan-300 tabular-nums">
                {latest?.yieldMw.toFixed(1)} mW · {latest?.voltageV.toFixed(3)} V
              </span>
            </div>
            <div className="h-56">
              <canvas ref={powerCanvasRef} />
            </div>
          </div>

          <div className="rounded border border-slate-800 bg-[#080B10] p-3">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
              <span>Health, Coverage &amp; RTOS Load</span>
              <span className="font-mono text-emerald-400 tabular-nums">
                Health {latest?.healthScore.toFixed(1)}% · Load {latest?.rtosLoadPct.toFixed(1)}%
              </span>
            </div>
            <div className="h-56">
              <canvas ref={healthCanvasRef} />
            </div>
          </div>
        </div>
      </section>

      {/* Row 2: Business Layer (Energy Wallet + Carbon Wallet + Yield Analytics) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Energy Wallet (4 cols) */}
        <section className={`xl:col-span-4 rounded-lg border p-5 flex flex-col justify-between ${highlightClass('energy_wallet')}`}>
          <div>
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-800/80">
              <div className="flex items-center gap-2.5">
                <Wallet className="w-4 h-4 text-cyan-400 shrink-0" />
                <h2 className="text-base font-semibold text-slate-100">
                  Energy Wallet
                </h2>
              </div>
              <span className="font-mono text-xs text-emerald-400 tabular-nums">
                {walletCredits.toFixed(2)} CR
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4 py-4 border-b border-slate-800/80">
              <div>
                <div className="text-[11px] text-slate-400">Available Reserve</div>
                <div className="text-xl font-mono font-semibold text-slate-100 mt-0.5 tabular-nums">
                  {walletBalanceWh.toFixed(1)} <span className="text-xs text-slate-400">Wh</span>
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Cooperative Credits</div>
                <div className="text-xl font-mono font-semibold text-cyan-300 mt-0.5 tabular-nums">
                  {walletCredits.toFixed(2)} <span className="text-xs text-slate-400">CR</span>
                </div>
              </div>
            </div>

            <div className="mt-3 max-h-40 overflow-y-auto divide-y divide-slate-800/60">
              {energyTxs.map((tx) => (
                <div key={tx.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <div className="font-mono text-slate-200 truncate">{tx.type}</div>
                    <div className="text-[11px] text-slate-400 truncate">
                      {tx.target} · {tx.timestamp}
                    </div>
                  </div>
                  <div className="text-right font-mono shrink-0 tabular-nums">
                    <div className="text-emerald-400">+{tx.amountWh.toFixed(1)} Wh</div>
                    <div className="text-[11px] text-slate-400">{tx.status}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-800/80 flex gap-2">
            <button
              type="button"
              onClick={onAllocateHealing}
              className="flex-1 px-3 py-1.5 rounded bg-cyan-500 text-slate-950 text-xs font-medium hover:bg-cyan-400 transition-colors whitespace-nowrap"
            >
              Allocate Healing
            </button>
            <button
              type="button"
              onClick={onSettleCoopFund}
              className="flex-1 px-3 py-1.5 rounded border border-slate-700 text-slate-200 hover:border-slate-500 text-xs font-medium transition-colors whitespace-nowrap"
            >
              Settle Coop
            </button>
          </div>
        </section>

        {/* Carbon Wallet (5 cols) */}
        <section className={`xl:col-span-5 rounded-lg border p-5 flex flex-col justify-between ${highlightClass('carbon_wallet')}`}>
          <div>
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-800/80">
              <div className="flex items-center gap-2.5">
                <Leaf className="w-4 h-4 text-emerald-400 shrink-0" />
                <h2 className="text-base font-semibold text-slate-100">
                  Carbon Wallet &amp; Offset Ledger
                </h2>
              </div>
              <span className="font-mono text-xs text-emerald-400 tabular-nums">
                {(carbonTotalGrams / 1000).toFixed(3)} kgCO₂e
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4 py-4 border-b border-slate-800/80">
              <div>
                <div className="text-[11px] text-slate-400">Verified Carbon Avoided</div>
                <div className="text-xl font-mono font-semibold text-emerald-400 mt-0.5 tabular-nums">
                  {carbonTotalGrams.toFixed(1)} <span className="text-xs text-slate-400">gCO₂e</span>
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Intensity Ratio</div>
                <div className="text-xl font-mono font-semibold text-slate-100 mt-0.5 tabular-nums">
                  0.14 <span className="text-xs text-slate-400">g/Wh</span>
                </div>
              </div>
            </div>

            <div className="mt-3 max-h-40 overflow-y-auto divide-y divide-slate-800/60">
              {carbonLedger.map((entry) => (
                <div key={entry.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <div className="text-slate-200 truncate">{entry.source}</div>
                    <div className="font-mono text-[11px] text-slate-400 truncate">
                      {entry.action} · {entry.verifiedBy}
                    </div>
                  </div>
                  <div className="text-right font-mono shrink-0 tabular-nums">
                    <div className={entry.gramsCo2e >= 0 ? 'text-emerald-400' : 'text-amber-300'}>
                      {entry.gramsCo2e >= 0 ? '+' : ''}{entry.gramsCo2e.toFixed(1)} g
                    </div>
                    <div className="text-[11px] text-slate-400">{entry.timestamp}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-800/80 flex gap-2">
            <button
              type="button"
              onClick={onMintCarbonOffset}
              className="flex-1 px-3 py-1.5 rounded bg-emerald-500 text-slate-950 text-xs font-medium hover:bg-emerald-400 transition-colors whitespace-nowrap"
            >
              Mint Offset Credit
            </button>
            <button
              type="button"
              onClick={onRetireCarbonOffset}
              className="flex-1 px-3 py-1.5 rounded border border-slate-700 text-slate-200 hover:border-slate-500 text-xs font-medium transition-colors whitespace-nowrap"
            >
              Retire 100g Audit
            </button>
          </div>
        </section>

        {/* Yield Analytics (3 cols) */}
        <section className={`xl:col-span-3 rounded-lg border p-5 flex flex-col justify-between ${highlightClass('yield_analytics')}`}>
          <div>
            <div className="flex items-center gap-2.5 pb-4 border-b border-slate-800/80">
              <TrendingUp className="w-4 h-4 text-cyan-400 shrink-0" />
              <h2 className="text-base font-semibold text-slate-100">
                Yield Analytics
              </h2>
            </div>

            <div className="space-y-4 py-4">
              <div>
                <div className="text-[11px] text-slate-400">Mean Railed Yield</div>
                <div className="text-2xl font-mono font-semibold text-slate-100 tabular-nums mt-0.5">
                  {avgYield.toFixed(1)} <span className="text-xs text-slate-400">mW</span>
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">OI Curve Sufficiency</div>
                <div className="text-xl font-mono font-semibold text-emerald-400 tabular-nums mt-0.5">
                  {((avgYield / 650) * 100).toFixed(1)} %
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Laplace Field Efficiency</div>
                <div className="text-xl font-mono font-semibold text-cyan-300 tabular-nums mt-0.5">
                  {((latest?.laplaceField ?? 0.86) * 100).toFixed(1)} %
                </div>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-800/80 text-xs text-slate-400">
            Railed-yield integration clamped within 3.30 V ± 1.5% tolerance band.
          </div>
        </section>
      </div>

      {/* Row 3: Coverage Analytics + Event Recorder */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        <section className={`xl:col-span-5 rounded-lg border p-5 ${highlightClass('coverage_analytics')}`}>
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-800/80">
            <div className="flex items-center gap-2.5">
              <Compass className="w-4 h-4 text-cyan-400 shrink-0" />
              <h2 className="text-base font-semibold text-slate-100">
                Coverage &amp; NOI Analytics
              </h2>
            </div>
            <span className="font-mono text-xs text-cyan-300 tabular-nums">
              Mean {avgCoverage.toFixed(1)}%
            </span>
          </div>

          <div className="mt-3 space-y-2.5">
            {coverageZones.map((zone) => (
              <div key={zone.id} className="p-3 rounded border border-slate-800 bg-[#0B0E14] text-xs space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-slate-100 truncate">{zone.name}</span>
                  <button
                    type="button"
                    onClick={() => onBoostNoiCharge(zone.id)}
                    className="px-2 py-0.5 rounded border border-slate-700 text-cyan-300 hover:border-cyan-500 text-[11px] whitespace-nowrap shrink-0"
                  >
                    Boost NOI
                  </button>
                </div>
                <div className="flex justify-between font-mono text-[11px] text-slate-400 tabular-nums">
                  <span>Cov {zone.coveragePct.toFixed(1)}%</span>
                  <span>NOI {zone.noiChargeIdx.toFixed(2)}</span>
                  <span>SNR {zone.snrDb.toFixed(1)} dB</span>
                  <span>Loss {zone.packetLossPct.toFixed(2)}%</span>
                </div>
                <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      zone.coveragePct >= 90
                        ? 'bg-emerald-500'
                        : zone.coveragePct >= 82
                        ? 'bg-cyan-500'
                        : 'bg-amber-500'
                    }`}
                    style={{ width: `${zone.coveragePct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className={`xl:col-span-7 rounded-lg border p-5 ${highlightClass('event_recorder')}`}>
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800/80">
            <div className="flex items-center gap-2.5">
              <History className="w-4 h-4 text-cyan-400 shrink-0" />
              <h2 className="text-base font-semibold text-slate-100">
                Event Recorder Timeline
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={eventFilter}
                onChange={(e) => setEventFilter(e.target.value)}
                placeholder="Search event log..."
                className="w-40 bg-[#0B0E14] border border-slate-700 rounded px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
              />
              <button
                type="button"
                onClick={onRecordCheckpoint}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-slate-700 text-slate-200 hover:border-slate-500 text-xs font-medium transition-colors whitespace-nowrap"
              >
                <BookmarkPlus className="w-3.5 h-3.5" />
                Checkpoint
              </button>
              <button
                type="button"
                onClick={exportEventsJson}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 text-xs font-medium transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Export
              </button>
            </div>
          </div>

          <div className="overflow-x-auto mt-3 max-h-64 overflow-y-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2 pr-2 font-medium">Seq</th>
                  <th className="py-2 px-2 font-medium">Time</th>
                  <th className="py-2 px-2 font-medium">Subsystem</th>
                  <th className="py-2 pl-2 font-medium">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredEvents.map((ev) => (
                  <tr key={ev.seq} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-2 pr-2 font-mono text-slate-400 tabular-nums">#{ev.seq}</td>
                    <td className="py-2 px-2 font-mono text-slate-400 tabular-nums whitespace-nowrap">
                      {ev.timestamp}
                    </td>
                    <td className="py-2 px-2 text-cyan-300 whitespace-nowrap">{ev.subsystem}</td>
                    <td className="py-2 pl-2 text-slate-200">{ev.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
};
