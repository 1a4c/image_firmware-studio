import React, { useState } from 'react';
import {
  Cpu,
  Cable,
  Activity,
  Sliders,
  Radio,
  Send,
  Plug,
  Unplug,
  RotateCcw,
  ArrowUpDown,
} from 'lucide-react';
import {
  ProtocolChannel,
  RtosTask,
  SerialLogEntry,
  Stm32Pin,
  Stm32Registers,
  SubsystemId,
} from '../types/workbench';
import { ThreeDigitalTwin } from './ThreeDigitalTwin';

interface HardwareTwinWorkspaceProps {
  focusedSubsystem: SubsystemId | null;
  registers: Stm32Registers;
  pins: Stm32Pin[];
  rtosTasks: RtosTask[];
  protocols: ProtocolChannel[];
  serialLogs: SerialLogEntry[];
  webSerialConnected: boolean;
  webSerialSupported: boolean;
  baudRate: number;
  twinLaplaceGain: number;
  twinJetDamping: number;
  twinHingeAngle: number;
  onBaudRateChange: (baud: number) => void;
  onConnectWebSerial: () => void;
  onDisconnectWebSerial: () => void;
  onSendSerial: (cmd: string) => void;
  onClearSerialLogs: () => void;
  onTogglePin: (pinName: string) => void;
  onUpdatePwmDuty: (pinName: string, duty: number) => void;
  onUpdateClockMhz: (mhz: number) => void;
  onResetMcu: () => void;
  onToggleRtosTask: (taskId: string) => void;
  onBoostRtosPriority: (taskId: string) => void;
  onToggleProtocol: (protoId: string) => void;
  onResetCrcErrors: (protoId: string) => void;
  onTwinParamChange: (param: 'gain' | 'damping', val: number) => void;
}

export const HardwareTwinWorkspace: React.FC<HardwareTwinWorkspaceProps> = ({
  focusedSubsystem,
  registers,
  pins,
  rtosTasks,
  protocols,
  serialLogs,
  webSerialConnected,
  webSerialSupported,
  baudRate,
  twinLaplaceGain,
  twinJetDamping,
  twinHingeAngle,
  onBaudRateChange,
  onConnectWebSerial,
  onDisconnectWebSerial,
  onSendSerial,
  onClearSerialLogs,
  onTogglePin,
  onUpdatePwmDuty,
  onUpdateClockMhz,
  onResetMcu,
  onToggleRtosTask,
  onBoostRtosPriority,
  onToggleProtocol,
  onResetCrcErrors,
  onTwinParamChange,
}) => {
  const [serialInput, setSerialInput] = useState('AT+LAPLACE=SOLVE,RAIL=3300');
  const [selectedPin, setSelectedPin] = useState<string>('PA8');

  const activePinObj = pins.find((p) => p.pin === selectedPin) ?? pins[0];
  const totalCpu = rtosTasks
    .filter((t) => t.state !== 'SUSPENDED')
    .reduce((acc, t) => acc + t.cpuPct, 0);

  const highlightClass = (id: SubsystemId) =>
    focusedSubsystem === id
      ? 'border-cyan-500/70 bg-[#121926]'
      : 'border-slate-800/90 bg-[#101520]';

  const handleSerialSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!serialInput.trim()) return;
    onSendSerial(serialInput.trim());
    setSerialInput('');
  };

  const vRailRatio = registers.vddaMv / 3300;
  const jetThrottle = activePinObj?.mode === 'AF_PWM' ? activePinObj.dutyCycle : 64;

  return (
    <div className="space-y-6">
      {/* Row 1: Virtual STM32 + 3D Twin + WebSerial */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Virtual STM32 (5 cols) */}
        <section className={`xl:col-span-5 rounded-lg border p-5 flex flex-col justify-between ${highlightClass('virtual_stm32')}`}>
          <div>
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
              <div className="flex items-center gap-2.5 min-w-0">
                <Cpu className="w-4 h-4 text-cyan-400 shrink-0" />
                <h2 className="text-base font-semibold text-slate-100 truncate">
                  Virtual STM32F407VG Core
                </h2>
              </div>
              <button
                type="button"
                onClick={onResetMcu}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-700 text-slate-300 hover:text-white hover:border-slate-500 transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset MCU
              </button>
            </div>

            {/* Register Matrix */}
            <div className="grid grid-cols-4 gap-3 py-4 border-b border-slate-800/80">
              <div>
                <div className="text-[11px] text-slate-400">Program Counter</div>
                <div className="font-mono text-xs text-cyan-300 mt-0.5 tabular-nums">{registers.pc}</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Stack Pointer</div>
                <div className="font-mono text-xs text-slate-200 mt-0.5 tabular-nums">{registers.sp}</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">VDDA Rail</div>
                <div className="font-mono text-xs text-emerald-400 mt-0.5 tabular-nums">{registers.vddaMv} mV</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Core Temp</div>
                <div className="font-mono text-xs text-amber-300 mt-0.5 tabular-nums">{registers.coreTempC.toFixed(1)} °C</div>
              </div>
            </div>

            {/* Clock + Memory */}
            <div className="py-3.5 space-y-3 border-b border-slate-800/80">
              <div className="flex items-center justify-between gap-4">
                <label htmlFor="stm32-clock" className="text-xs text-slate-300">
                  SYSCLK Frequency
                </label>
                <div className="flex items-center gap-3">
                  <input
                    id="stm32-clock"
                    type="range"
                    min={48}
                    max={216}
                    step={12}
                    value={registers.clockMhz}
                    onChange={(e) => onUpdateClockMhz(Number(e.target.value))}
                    className="w-28 accent-cyan-400"
                  />
                  <span className="font-mono text-xs text-slate-100 w-16 text-right tabular-nums">
                    {registers.clockMhz} MHz
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <div className="flex justify-between text-slate-400 mb-1">
                    <span>SRAM</span>
                    <span className="font-mono tabular-nums text-slate-200">
                      {registers.sramUsedKb.toFixed(1)} / {registers.sramTotalKb} KB
                    </span>
                  </div>
                  <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-cyan-500 transition-all duration-200"
                      style={{ width: `${(registers.sramUsedKb / registers.sramTotalKb) * 100}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-slate-400 mb-1">
                    <span>Flash</span>
                    <span className="font-mono tabular-nums text-slate-200">
                      {registers.flashUsedKb.toFixed(1)} / {registers.flashTotalKb} KB
                    </span>
                  </div>
                  <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 transition-all duration-200"
                      style={{ width: `${(registers.flashUsedKb / registers.flashTotalKb) * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Interactive GPIO / ADC / PWM Matrix */}
            <div className="pt-3.5">
              <div className="flex items-center justify-between text-xs text-slate-400 mb-2.5">
                <span>GPIO &amp; Peripheral Pin Matrix (Click to inspect or toggle)</span>
                <span className="font-mono text-slate-300 tabular-nums">
                  PWM {registers.pwmFreqHz / 1000} kHz
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {pins.map((pin) => {
                  const isSelected = pin.pin === selectedPin;
                  return (
                    <div
                      key={pin.pin}
                      className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded border text-xs transition-colors ${
                        isSelected
                          ? 'border-cyan-500/60 bg-cyan-950/20'
                          : 'border-slate-800 bg-[#0B0E14] hover:border-slate-700'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedPin(pin.pin)}
                        className="text-left min-w-0 flex-1"
                      >
                        <div className="font-mono font-medium text-slate-100 truncate">
                          {pin.pin} <span className="text-slate-500">· {pin.mode}</span>
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">{pin.label}</div>
                      </button>
                      <button
                        type="button"
                        onClick={() => onTogglePin(pin.pin)}
                        className={`px-2 py-1 rounded font-mono text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                          pin.state
                            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/40'
                            : 'bg-slate-800 text-slate-400 border border-slate-700'
                        }`}
                      >
                        {pin.state ? 'HIGH' : 'LOW'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {activePinObj && (
            <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between gap-4 text-xs">
              <div className="font-mono text-slate-300 truncate">
                {activePinObj.pin}: {activePinObj.analogMv} mV
                {activePinObj.mode === 'AF_PWM' ? ` · Duty ${activePinObj.dutyCycle}%` : ''}
              </div>
              {activePinObj.mode === 'AF_PWM' && (
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-slate-400">Duty</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={activePinObj.dutyCycle}
                    onChange={(e) => onUpdatePwmDuty(activePinObj.pin, Number(e.target.value))}
                    className="w-24 accent-cyan-400"
                  />
                </div>
              )}
            </div>
          )}
        </section>

        {/* 3D Digital Twin Stage (4 cols) */}
        <section className={`xl:col-span-4 rounded-lg border p-5 flex flex-col justify-between ${highlightClass('twin_3d')}`}>
          <div>
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-800/80">
              <div className="flex items-center gap-2.5">
                <Activity className="w-4 h-4 text-cyan-400 shrink-0" />
                <h2 className="text-base font-semibold text-slate-100">
                  3D Laplace Digital Twin
                </h2>
              </div>
              <span className="text-xs font-mono text-emerald-400 tabular-nums">
                ● Synced · ±{Math.round(8 + Math.abs(twinHingeAngle) * 0.4)}ms
              </span>
            </div>

            <div className="my-4">
              <ThreeDigitalTwin
                laplaceGain={twinLaplaceGain}
                jetDamping={twinJetDamping}
                hingeAngle={twinHingeAngle}
                vddaMv={registers.vddaMv}
                pwmDuty={jetThrottle}
              />
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-slate-800/80 text-xs">
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-300">Laplace Field Gain</span>
              <div className="flex items-center gap-2.5">
                <input
                  type="range"
                  min={0.4}
                  max={1.8}
                  step={0.05}
                  value={twinLaplaceGain}
                  onChange={(e) => onTwinParamChange('gain', Number(e.target.value))}
                  className="w-28 accent-cyan-400"
                />
                <span className="font-mono w-12 text-right tabular-nums text-slate-100">
                  {twinLaplaceGain.toFixed(2)}
                </span>
              </div>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-300">Jet-Rejet Damping</span>
              <div className="flex items-center gap-2.5">
                <input
                  type="range"
                  min={0.2}
                  max={1.5}
                  step={0.05}
                  value={twinJetDamping}
                  onChange={(e) => onTwinParamChange('damping', Number(e.target.value))}
                  className="w-28 accent-amber-400"
                />
                <span className="font-mono w-12 text-right tabular-nums text-slate-100">
                  {twinJetDamping.toFixed(2)}
                </span>
              </div>
            </div>
            <div className="flex justify-between text-slate-400 font-mono text-[11px] pt-1">
              <span>Rail Balance: {(vRailRatio * 100).toFixed(1)}%</span>
              <span>Jet Valve PWM: {jetThrottle}%</span>
            </div>
          </div>
        </section>

        {/* WebSerial Bridge (3 cols) */}
        <section className={`xl:col-span-3 rounded-lg border p-5 flex flex-col justify-between ${highlightClass('webserial')}`}>
          <div>
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-800/80">
              <div className="flex items-center gap-2 min-w-0">
                <Cable className="w-4 h-4 text-cyan-400 shrink-0" />
                <h2 className="text-base font-semibold text-slate-100 truncate">
                  WebSerial UART
                </h2>
              </div>
              {webSerialConnected ? (
                <button
                  type="button"
                  onClick={onDisconnectWebSerial}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md bg-rose-500/15 text-rose-300 border border-rose-500/40 hover:bg-rose-500/25 transition-colors whitespace-nowrap shrink-0"
                >
                  <Unplug className="w-3.5 h-3.5" />
                  Disconnect
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onConnectWebSerial}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md bg-cyan-500 text-slate-950 hover:bg-cyan-400 transition-colors whitespace-nowrap shrink-0"
                >
                  <Plug className="w-3.5 h-3.5" />
                  {webSerialSupported ? 'Connect Port' : 'Virtual Loop'}
                </button>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 py-3 border-b border-slate-800/80 text-xs">
              <label htmlFor="baud-select" className="text-slate-400">
                Baud Rate
              </label>
              <select
                id="baud-select"
                value={baudRate}
                onChange={(e) => onBaudRateChange(Number(e.target.value))}
                className="bg-[#0B0E14] border border-slate-700 rounded px-2 py-1 font-mono text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
              >
                <option value={9600}>9600 bps</option>
                <option value={57600}>57600 bps</option>
                <option value={115200}>115200 bps</option>
                <option value={921600}>921600 bps</option>
              </select>
            </div>

            <div className="mt-3 h-52 overflow-y-auto rounded border border-slate-800 bg-[#080B10] p-2.5 font-mono text-[11px] space-y-1.5">
              {serialLogs.map((entry) => (
                <div key={entry.id} className="leading-relaxed break-all">
                  <span className="text-slate-500">{entry.timestamp} </span>
                  <span
                    className={
                      entry.dir === 'TX'
                        ? 'text-cyan-400 font-semibold'
                        : entry.dir === 'RX'
                        ? 'text-emerald-400 font-semibold'
                        : 'text-amber-300'
                    }
                  >
                    [{entry.dir}]
                  </span>{' '}
                  <span className="text-slate-200">{entry.text}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 space-y-2">
            <form onSubmit={handleSerialSubmit} className="flex gap-2">
              <input
                type="text"
                value={serialInput}
                onChange={(e) => setSerialInput(e.target.value)}
                placeholder="AT+COMMAND..."
                className="flex-1 min-w-0 bg-[#0B0E14] border border-slate-700 rounded px-2.5 py-1.5 font-mono text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
              />
              <button
                type="submit"
                aria-label="Send UART command"
                className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 transition-colors shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>{webSerialConnected ? '● Port Open (8N1)' : 'Virtual UART Loopback'}</span>
              <button
                type="button"
                onClick={onClearSerialLogs}
                className="text-slate-400 hover:text-slate-200 underline"
              >
                Clear Log
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Row 2: RTOS Monitor + Protocol Manager */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* RTOS Monitor (7 cols) */}
        <section className={`xl:col-span-7 rounded-lg border p-5 ${highlightClass('rtos_monitor')}`}>
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
            <div className="flex items-center gap-2.5">
              <Sliders className="w-4 h-4 text-cyan-400 shrink-0" />
              <h2 className="text-base font-semibold text-slate-100">
                RTOS Task Scheduler Monitor
              </h2>
            </div>
            <div className="text-xs font-mono text-slate-300 tabular-nums">
              Total Core Load: <span className="text-cyan-300 font-semibold">{totalCpu.toFixed(1)}%</span> · FreeRTOS 1000 Hz Tick
            </div>
          </div>

          <div className="overflow-x-auto mt-3">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2 pr-3 font-medium">Task Name</th>
                  <th className="py-2 px-2 font-medium">State</th>
                  <th className="py-2 px-2 font-medium text-right">Pri</th>
                  <th className="py-2 px-2 font-medium text-right">CPU %</th>
                  <th className="py-2 px-2 font-medium text-right">Stack</th>
                  <th className="py-2 px-2 font-medium text-right">Jitter</th>
                  <th className="py-2 pl-2 font-medium text-right">Controls</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {rtosTasks.map((task) => {
                  const stackPct = Math.round((task.stackUsedBytes / task.stackMaxBytes) * 100);
                  const stateColor =
                    task.state === 'RUNNING'
                      ? 'text-emerald-400'
                      : task.state === 'READY'
                      ? 'text-cyan-300'
                      : task.state === 'BLOCKED'
                      ? 'text-amber-300'
                      : 'text-slate-500';
                  return (
                    <tr key={task.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-2.5 pr-3 font-mono text-slate-100">{task.name}</td>
                      <td className={`py-2.5 px-2 font-mono font-medium ${stateColor}`}>
                        {task.state}
                      </td>
                      <td className="py-2.5 px-2 font-mono text-right tabular-nums text-slate-200">
                        P{task.priority}
                      </td>
                      <td className="py-2.5 px-2 font-mono text-right tabular-nums text-slate-200">
                        {task.state === 'SUSPENDED' ? '0.0%' : `${task.cpuPct.toFixed(1)}%`}
                      </td>
                      <td className="py-2.5 px-2 font-mono text-right tabular-nums text-slate-300">
                        {stackPct}% ({task.stackUsedBytes}B)
                      </td>
                      <td className="py-2.5 px-2 font-mono text-right tabular-nums text-slate-300">
                        {task.jitterUs} µs
                      </td>
                      <td className="py-2.5 pl-2 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onBoostRtosPriority(task.id)}
                          title="Cycle Priority"
                          className="inline-flex items-center gap-1 px-2 py-1 mr-1.5 rounded border border-slate-700 text-slate-300 hover:text-white hover:border-slate-500 transition-colors"
                        >
                          <ArrowUpDown className="w-3 h-3" />
                          Pri
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleRtosTask(task.id)}
                          className="px-2 py-1 rounded border border-slate-700 text-slate-300 hover:text-white hover:border-slate-500 transition-colors"
                        >
                          {task.state === 'SUSPENDED' ? 'Resume' : 'Suspend'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Protocol Manager (5 cols) */}
        <section className={`xl:col-span-5 rounded-lg border p-5 ${highlightClass('protocol_manager')}`}>
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-800/80">
            <div className="flex items-center gap-2.5">
              <Radio className="w-4 h-4 text-cyan-400 shrink-0" />
              <h2 className="text-base font-semibold text-slate-100">
                Protocol Manager
              </h2>
            </div>
            <span className="text-xs text-slate-400">
              {protocols.filter((p) => p.enabled).length} / {protocols.length} buses active
            </span>
          </div>

          <div className="divide-y divide-slate-800/70 mt-2">
            {protocols.map((proto) => (
              <div key={proto.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-semibold text-slate-100">{proto.name}</span>
                    <span className="text-slate-500">·</span>
                    <span className="font-mono text-slate-400">{proto.baudOrFreq}</span>
                  </div>
                  <div className="font-mono text-[11px] text-slate-400 mt-0.5 tabular-nums">
                    TX {proto.txFrames} · RX {proto.rxFrames} · CRC Err{' '}
                    <span className={proto.crcErrors > 0 ? 'text-amber-300' : 'text-slate-400'}>
                      {proto.crcErrors}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {proto.crcErrors > 0 && (
                    <button
                      type="button"
                      onClick={() => onResetCrcErrors(proto.id)}
                      className="px-2 py-1 rounded border border-amber-500/40 text-amber-300 hover:bg-amber-500/10 transition-colors"
                    >
                      Clear CRC
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onToggleProtocol(proto.id)}
                    className={`px-2.5 py-1 rounded font-medium border transition-colors whitespace-nowrap ${
                      proto.enabled
                        ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40'
                        : 'bg-slate-800 text-slate-400 border-slate-700'
                    }`}
                  >
                    {proto.enabled ? 'Enabled' : 'Disabled'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
