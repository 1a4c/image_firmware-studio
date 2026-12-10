import React, { useEffect, useRef, useState } from 'react';
import {
  Globe,
  Camera,
  Image as ImageIcon,
  Layers,
  ScanEye,
  Server,
  Upload,
  RefreshCw,
  Send,
  Video,
  VideoOff,
  ArrowRight,
} from 'lucide-react';
import { AiVisionResult, SubsystemId } from '../types/workbench';

interface PortalVisionWorkspaceProps {
  focusedSubsystem: SubsystemId | null;
  vddaMv: number;
  coreTempC: number;
  hingeAngle: number;
  laplaceGain: number;
  healthScore: number;
  carbonTotalGrams: number;
  lastPropagationSummary: string[];
  onLogPortalEvent: (summary: string) => void;
  onImageInserted: (fileName: string, sizeBytes: number) => void;
  onVisionDetected: (result: AiVisionResult) => void;
}

export const PortalVisionWorkspace: React.FC<PortalVisionWorkspaceProps> = ({
  focusedSubsystem,
  vddaMv,
  coreTempC,
  hingeAngle,
  laplaceGain,
  healthScore,
  carbonTotalGrams,
  lastPropagationSummary,
  onLogPortalEvent,
  onImageInserted,
  onVisionDetected,
}) => {
  const [sourceMode, setSourceMode] = useState<'synthetic' | 'upload' | 'camera'>('synthetic');
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [showTwinOverlay, setShowTwinOverlay] = useState(true);
  const [showGridOverlay, setShowGridOverlay] = useState(true);
  const [autoDetectOnUpload, setAutoDetectOnUpload] = useState(true);
  const [detectLoading, setDetectLoading] = useState(false);
  const [detectError, setDetectError] = useState<string | null>(null);
  const [visionResult, setVisionResult] = useState<AiVisionResult | null>(null);

  // Dashboard API tester state
  const [apiResponseText, setApiResponseText] = useState<string>('');
  const [apiStatusCode, setApiStatusCode] = useState<string>('Ready');
  const [apiBusy, setApiBusy] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const highlightClass = (id: SubsystemId) =>
    focusedSubsystem === id
      ? 'border-cyan-500/70 bg-[#121926]'
      : 'border-slate-800/90 bg-[#101520]';

  // Stop webcam on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  // Synthetic industrial test-rig camera stream loop when in 'synthetic' mode
  useEffect(() => {
    if (sourceMode !== 'synthetic') return;
    let rafId = 0;
    let active = true;

    const drawSyntheticRig = () => {
      if (!active || !canvasRef.current) return;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const w = canvas.width;
      const h = canvas.height;
      const t = Date.now() / 1000;

      // Industrial sensor feed background
      ctx.fillStyle = '#070A10';
      ctx.fillRect(0, 0, w, h);

      // PCB / Actuator testbench geometry
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 1;
      for (let x = 40; x < w; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 40; y < h; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      // Simulated STM32 Carrier Board
      ctx.fillStyle = '#0F2922';
      ctx.strokeStyle = '#10B981';
      ctx.lineWidth = 2;
      ctx.fillRect(85, 70, 210, 175);
      ctx.strokeRect(85, 70, 210, 175);

      // STM32 IC Package
      ctx.fillStyle = '#111827';
      ctx.strokeStyle = '#64748B';
      ctx.fillRect(150, 118, 80, 80);
      ctx.strokeRect(150, 118, 80, 80);
      ctx.fillStyle = '#E2E8F0';
      ctx.font = '12px JetBrains Mono, monospace';
      ctx.fillText('STM32F407', 157, 162);

      // Moving Actuator Arm on right side
      const cx = 445;
      const cy = 165;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(((hingeAngle + Math.sin(t * 1.4) * 3) * Math.PI) / 180);
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(-70, 0);
      ctx.lineTo(70, 0);
      ctx.stroke();
      ctx.fillStyle = '#06B6D4';
      ctx.beginPath();
      ctx.arc(-70, 0, 10, 0, Math.PI * 2);
      ctx.arc(70, 0, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Thermal hotspot indicator
      const pulseR = 26 + Math.sin(t * 3) * 4;
      const grad = ctx.createRadialGradient(190, 158, 4, 190, 158, pulseR * 1.6);
      grad.addColorStop(0, 'rgba(245, 158, 11, 0.45)');
      grad.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(190, 158, pulseR * 1.6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#94A3B8';
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.fillText(`CAM_01 SYNTHETIC RIG · ${new Date().toTimeString().slice(0, 8)}`, 16, h - 14);

      rafId = requestAnimationFrame(drawSyntheticRig);
    };

    drawSyntheticRig();
    return () => {
      active = false;
      cancelAnimationFrame(rafId);
    };
  }, [sourceMode, hingeAngle]);

  const handleToggleCamera = async () => {
    if (cameraActive) {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      setCameraActive(false);
      setSourceMode('synthetic');
      return;
    }

    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Browser MediaDevices API unavailable; keeping Synthetic Rig Stream active.');
      setSourceMode('synthetic');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      streamRef.current = stream;
      setSourceMode('camera');
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 50);
      onLogPortalEvent('Connected live Camera Feed into public_web.port[insert{image_1.any()}]');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Camera permission declined';
      setCameraError(`Camera unavailable (${msg}); using Synthetic Rig Stream.`);
      setSourceMode('synthetic');
    }
  };

  const runDetectionForFrame = async (dataUrl: string) => {
    setDetectLoading(true);
    setDetectError(null);
    try {
      const mimeMatch = dataUrl.match(/^data:(image\/\w+);base64,/);
      const mimeType = mimeMatch ? mimeMatch[1] : 'image/png';
      const resp = await fetch('/api/ai-detect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: dataUrl,
          mimeType,
          twinContext: {
            vddaMv,
            coreTempC,
            hingeAngle,
            laplaceGain,
            healthScore,
          },
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data?.error || `HTTP ${resp.status}`);
      }
      setVisionResult(data);
      onVisionDetected(data);
    } catch (err: unknown) {
      setDetectError(err instanceof Error ? err.message : 'AI Detection request failed.');
    } finally {
      setDetectLoading(false);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const dataUrl = reader.result;
        setUploadedImageUrl(dataUrl);
        setSourceMode('upload');
        setVisionResult(null);
        onImageInserted(file.name, file.size);
        if (autoDetectOnUpload) {
          void runDetectionForFrame(dataUrl);
        }
      }
    };
    reader.readAsDataURL(file);
  };

  const captureFrameDataUrl = (): string | null => {
    if (sourceMode === 'upload' && uploadedImageUrl) {
      return uploadedImageUrl;
    }
    if (sourceMode === 'camera' && videoRef.current) {
      const tmp = document.createElement('canvas');
      tmp.width = videoRef.current.videoWidth || 640;
      tmp.height = videoRef.current.videoHeight || 360;
      const ctx = tmp.getContext('2d');
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0, tmp.width, tmp.height);
        return tmp.toDataURL('image/png');
      }
    }
    if (canvasRef.current) {
      return canvasRef.current.toDataURL('image/png');
    }
    return null;
  };

  const handleRunAiDetection = async () => {
    const dataUrl = captureFrameDataUrl();
    if (!dataUrl) return;
    await runDetectionForFrame(dataUrl);
  };

  const handleFetchPortalApi = async () => {
    setApiBusy(true);
    try {
      const res = await fetch('/api/portal/telemetry');
      const data = await res.json();
      setApiStatusCode(`GET /api/portal/telemetry -> ${res.status}`);
      setApiResponseText(JSON.stringify(data, null, 2));
    } catch (err: unknown) {
      setApiStatusCode('GET Error');
      setApiResponseText(err instanceof Error ? err.message : 'Request failed');
    } finally {
      setApiBusy(false);
    }
  };

  const handlePushPortalApi = async () => {
    setApiBusy(true);
    try {
      const res = await fetch('/api/portal/telemetry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          railVoltageV: Number((vddaMv / 1000).toFixed(3)),
          coreTempC,
          hingeAngle,
          laplaceGain,
          healthScore: Number(healthScore.toFixed(1)),
          carbonOffsetKg: Number((carbonTotalGrams / 1000).toFixed(3)),
          visionDetections: visionResult?.detections?.length ?? 0,
        }),
      });
      const data = await res.json();
      setApiStatusCode(`POST /api/portal/telemetry -> ${res.status}`);
      setApiResponseText(JSON.stringify(data, null, 2));
      onLogPortalEvent('Synchronized live studio snapshot to Dashboard API (/api/portal/telemetry)');
    } catch (err: unknown) {
      setApiStatusCode('POST Error');
      setApiResponseText(err instanceof Error ? err.message : 'Request failed');
    } finally {
      setApiBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Pipeline Mapping Header */}
      <section className={`rounded-lg border p-5 ${highlightClass('public_web_port')}`}>
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800/80">
          <div className="flex items-center gap-2.5">
            <Globe className="w-4 h-4 text-cyan-400 shrink-0" />
            <h2 className="text-base font-semibold text-slate-100">
              Public Web Port · <span className="font-mono text-cyan-300">public_web.port[insert{'{'}image_1.any(){'}'}]</span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-slate-700 text-slate-200 hover:border-cyan-500 text-xs font-medium transition-colors whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              Insert image_1.any()
            </button>
            <button
              type="button"
              onClick={handleToggleCamera}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded border text-xs font-medium transition-colors whitespace-nowrap ${
                cameraActive
                  ? 'border-rose-500/50 bg-rose-500/15 text-rose-300'
                  : 'border-slate-700 text-slate-200 hover:border-cyan-500'
              }`}
            >
              {cameraActive ? <VideoOff className="w-3.5 h-3.5" /> : <Video className="w-3.5 h-3.5" />}
              {cameraActive ? 'Stop Camera' : 'Camera Feed'}
            </button>
            <button
              type="button"
              onClick={handleRunAiDetection}
              disabled={detectLoading}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-cyan-500 text-slate-950 text-xs font-medium hover:bg-cyan-400 disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              <ScanEye className="w-3.5 h-3.5" />
              {detectLoading ? 'Running AI Detection...' : 'Run AI Detection'}
            </button>
          </div>
        </div>

        {/* 5-Stage Visual Pipeline Flow Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 py-3.5 border-b border-slate-800/80 text-xs">
          {[
            { label: 'Public Dashboard', sub: 'Port Active', icon: Globe },
            { label: 'Image Stream', sub: sourceMode === 'upload' ? 'Custom image_1' : '640x360 Stream', icon: ImageIcon },
            { label: 'Camera Feed', sub: cameraActive ? 'Webcam Live' : 'Sensor Rig', icon: Camera },
            { label: 'Digital Twin Overlay', sub: showTwinOverlay ? 'HUD Composited' : 'HUD Hidden', icon: Layers },
            { label: 'AI Detection', sub: visionResult ? `${visionResult.detections.length} Objects` : 'Ready', icon: ScanEye },
          ].map((stage, i) => {
            const Icon = stage.icon;
            return (
              <div
                key={stage.label}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded border border-slate-800 bg-[#0B0E14]"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 font-medium text-slate-100 truncate">
                    <Icon className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    <span className="truncate">{stage.label}</span>
                  </div>
                  <div className="font-mono text-[11px] text-slate-400 truncate mt-0.5">{stage.sub}</div>
                </div>
                {i < 4 && <ArrowRight className="w-3.5 h-3.5 text-slate-600 hidden sm:block shrink-0" />}
              </div>
            );
          })}
        </div>

        {cameraError && (
          <div className="mt-3 rounded border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
            {cameraError}
          </div>
        )}
        {detectError && (
          <div className="mt-3 rounded border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
            {detectError}
          </div>
        )}

        {/* Composited Stream + Digital Twin Overlay + AI Detection Boxes */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 mt-4 items-stretch">
          <div className="xl:col-span-8 rounded border border-slate-800 bg-[#070A10] relative overflow-hidden min-h-[340px] flex items-center justify-center">
            {sourceMode === 'upload' && uploadedImageUrl ? (
              <img
                src={uploadedImageUrl}
                alt="Uploaded image_1.any() stream"
                referrerPolicy="no-referrer"
                className="w-full h-[360px] object-contain"
              />
            ) : sourceMode === 'camera' && cameraActive ? (
              <video
                ref={videoRef}
                playsInline
                muted
                className="w-full h-[360px] object-cover"
              />
            ) : (
              <canvas
                ref={canvasRef}
                width={640}
                height={360}
                className="w-full h-[360px] object-contain"
              />
            )}

            {/* Digital Twin HUD Overlay */}
            {showTwinOverlay && (
              <div className="absolute inset-0 pointer-events-none">
                {showGridOverlay && (
                  <svg viewBox="0 0 640 360" className="w-full h-full opacity-65">
                    <line x1="320" y1="20" x2="320" y2="340" stroke="#06B6D4" strokeWidth="0.8" strokeDasharray="4 4" />
                    <line x1="40" y1="180" x2="600" y2="180" stroke="#06B6D4" strokeWidth="0.8" strokeDasharray="4 4" />
                    <circle cx="320" cy="180" r="64" fill="none" stroke="#06B6D4" strokeWidth="1" strokeOpacity="0.6" />
                  </svg>
                )}

                <div className="absolute top-3 left-3 bg-[#0B0E14]/85 border border-slate-700/80 rounded px-2.5 py-1.5 font-mono text-[11px] text-slate-200 space-y-0.5">
                  <div className="text-cyan-300">TWIN OVERLAY · VDDA {(vddaMv / 1000).toFixed(3)}V</div>
                  <div>TEMP {coreTempC.toFixed(1)}°C · θ {hingeAngle.toFixed(1)}° · GAIN {laplaceGain.toFixed(2)}x</div>
                </div>

                {/* AI Detection Bounding Boxes */}
                {visionResult?.detections?.map((det, idx) => {
                  const [ymin, xmin, ymax, xmax] = det.box;
                  const top = `${Math.max(0, Math.min(95, ymin / 10))}%`;
                  const left = `${Math.max(0, Math.min(95, xmin / 10))}%`;
                  const height = `${Math.max(5, Math.min(100 - ymin / 10, (ymax - ymin) / 10))}%`;
                  const width = `${Math.max(5, Math.min(100 - xmin / 10, (xmax - xmin) / 10))}%`;
                  const borderCol =
                    det.severity === 'ALERT'
                      ? 'border-rose-400 bg-rose-500/10'
                      : det.severity === 'INSPECT'
                      ? 'border-amber-400 bg-amber-500/10'
                      : 'border-emerald-400 bg-emerald-500/10';
                  return (
                    <div
                      key={idx}
                      style={{ top, left, width, height }}
                      className={`absolute border-2 rounded-sm ${borderCol}`}
                    >
                      <div className="bg-[#0B0E14]/90 px-1.5 py-0.5 font-mono text-[10px] text-slate-100 whitespace-nowrap inline-block">
                        {det.label} ({Math.round(det.confidence * 100)}%)
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Column: AI Detection Feed & Overlay Controls */}
          <div className={`xl:col-span-4 rounded-lg border p-4 flex flex-col justify-between ${highlightClass('visualization')}`}>
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <h3 className="text-sm font-semibold text-slate-100">
                  Visualization &amp; AI Detection
                </h3>
                <button
                  type="button"
                  onClick={() => setSourceMode('synthetic')}
                  className="text-xs text-cyan-400 hover:underline"
                >
                  Use Rig Feed
                </button>
              </div>

              <div className="py-3 space-y-2 border-b border-slate-800 text-xs">
                <label className="flex items-center justify-between text-slate-300 cursor-pointer">
                  <span>Digital Twin HUD Overlay</span>
                  <input
                    type="checkbox"
                    checked={showTwinOverlay}
                    onChange={(e) => setShowTwinOverlay(e.target.checked)}
                    className="accent-cyan-500"
                  />
                </label>
                <label className="flex items-center justify-between text-slate-300 cursor-pointer">
                  <span>Laplace Vector Reticle</span>
                  <input
                    type="checkbox"
                    checked={showGridOverlay}
                    onChange={(e) => setShowGridOverlay(e.target.checked)}
                    className="accent-cyan-500"
                  />
                </label>
                <label className="flex items-center justify-between text-slate-300 cursor-pointer">
                  <span>Auto-Detect &amp; Propagate on Upload</span>
                  <input
                    type="checkbox"
                    checked={autoDetectOnUpload}
                    onChange={(e) => setAutoDetectOnUpload(e.target.checked)}
                    className="accent-cyan-500"
                  />
                </label>
              </div>

              {visionResult ? (
                <div className="mt-3 space-y-2.5 text-xs">
                  <div className="font-mono text-[11px] text-cyan-300">
                    DETECTED AT {visionResult.analyzedAt}
                  </div>
                  <p className="text-slate-200 leading-relaxed">{visionResult.sceneSummary}</p>
                  <div className="space-y-1.5 max-h-40 overflow-y-auto">
                    {visionResult.detections.map((d, i) => (
                      <div key={i} className="p-2 rounded border border-slate-800 bg-[#0B0E14]">
                        <div className="flex justify-between font-mono text-[11px]">
                          <span className="text-slate-100 font-semibold">{d.label}</span>
                          <span className="text-emerald-400">{Math.round(d.confidence * 100)}% · {d.severity}</span>
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">{d.twinAction}</div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="mt-4 p-4 rounded border border-slate-800/80 bg-[#0B0E14] text-xs text-slate-400 text-center">
                  Upload an image or click <strong>Run AI Detection</strong> to inspect and propagate findings across all layers.
                </div>
              )}

              {lastPropagationSummary.length > 0 && (
                <div className="mt-3 pt-3 border-t border-slate-800 space-y-1 text-[11px]">
                  <div className="font-mono text-emerald-400">CROSS-LAYER PROPAGATION</div>
                  {lastPropagationSummary.map((line, i) => (
                    <div key={i} className="text-slate-300 leading-snug">
                      {line}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Row 2: Dashboard API */}
      <section className={`rounded-lg border p-5 ${highlightClass('dashboard_api')}`}>
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800/80">
          <div className="flex items-center gap-2.5">
            <Server className="w-4 h-4 text-cyan-400 shrink-0" />
            <h2 className="text-base font-semibold text-slate-100">
              Portal Dashboard API
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleFetchPortalApi}
              disabled={apiBusy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-slate-700 text-slate-200 hover:border-cyan-500 text-xs font-medium transition-colors whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              GET /api/portal/telemetry
            </button>
            <button
              type="button"
              onClick={handlePushPortalApi}
              disabled={apiBusy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-cyan-500 text-slate-950 text-xs font-medium hover:bg-cyan-400 transition-colors whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5" />
              Push Live Snapshot
            </button>
          </div>
        </div>

        <div className="mt-3 space-y-2">
          <div className="flex items-center justify-between font-mono text-xs text-slate-400">
            <span>Status: <span className="text-emerald-400">{apiStatusCode}</span></span>
            <span>Content-Type: application/json</span>
          </div>
          <pre className="rounded border border-slate-800 bg-[#080B10] p-3 font-mono text-xs text-cyan-200 overflow-x-auto max-h-48">
            {apiResponseText || 'Click GET /api/portal/telemetry or Push Live Snapshot to test the Portal Dashboard API.'}
          </pre>
        </div>
      </section>
    </div>
  );
};
