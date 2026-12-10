import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RotateCcw, Eye, Orbit } from 'lucide-react';

interface ThreeDigitalTwinProps {
  laplaceGain: number;
  jetDamping: number;
  hingeAngle: number;
  vddaMv: number;
  pwmDuty: number;
}

export const ThreeDigitalTwin: React.FC<ThreeDigitalTwinProps> = ({
  laplaceGain,
  jetDamping,
  hingeAngle,
  vddaMv,
  pwmDuty,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [showFieldMesh, setShowFieldMesh] = useState(true);
  const [autoOrbit, setAutoOrbit] = useState(true);
  const [webglError, setWebglError] = useState<string | null>(null);

  const liveParamsRef = useRef({
    laplaceGain,
    jetDamping,
    hingeAngle,
    vddaMv,
    pwmDuty,
    showFieldMesh,
    autoOrbit,
  });

  const resetCamFnRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    liveParamsRef.current = {
      laplaceGain,
      jetDamping,
      hingeAngle,
      vddaMv,
      pwmDuty,
      showFieldMesh,
      autoOrbit,
    };
  }, [laplaceGain, jetDamping, hingeAngle, vddaMv, pwmDuty, showFieldMesh, autoOrbit]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError('WebGL2 hardware context unavailable in this browser.');
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = container.clientWidth || 560;
    const height = container.clientHeight || 300;
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x080b10);
    scene.fog = new THREE.FogExp2(0x080b10, 0.045);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(3.4, 2.35, 3.8);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 2.2;
    controls.maxDistance = 8.5;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.target.set(0, 0.85, 0);

    resetCamFnRef.current = () => {
      camera.position.set(3.4, 2.35, 3.8);
      controls.target.set(0, 0.85, 0);
      controls.update();
    };

    // 3-Point Studio Lighting Rig
    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1e0, 2.1);
    keyLight.position.set(4, 6, 3);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x06b6d4, 1.4);
    rimLight.position.set(-4, 3, -3);
    scene.add(rimLight);

    // Floor Grid (offset below base to avoid Z-fighting)
    const grid = new THREE.GridHelper(10, 20, 0x1e293b, 0x111827);
    grid.position.y = 0;
    scene.add(grid);

    const floorGeo = new THREE.CircleGeometry(4.8, 48);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x0a0f18,
      roughness: 0.88,
      metalness: 0.12,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = -0.01;
    floorMesh.receiveShadow = !isSoftwareGl;
    scene.add(floorMesh);

    // Composite 7-Part Procedural Digital Twin Assembly
    const twinGroup = new THREE.Group();
    scene.add(twinGroup);

    // Part 1: Anodized Base Pedestal (grounded flush at Y=0)
    const baseMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85, roughness: 0.28 });
    const collarMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.9, roughness: 0.2 });
    const basePedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.08, 0.22, 36), baseMat);
    basePedestal.position.y = 0.11;
    basePedestal.castShadow = !isSoftwareGl;
    basePedestal.receiveShadow = !isSoftwareGl;
    twinGroup.add(basePedestal);

    // Part 2: Precision Gimbal Pillar & Collar
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.68, 24), collarMat);
    pillar.position.y = 0.56;
    pillar.castShadow = !isSoftwareGl;
    twinGroup.add(pillar);

    // Part 3: STM32 Core Module Block + Heat-Sink Accent
    const mcuMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.55, roughness: 0.48 });
    const mcuCore = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.26, 0.62), mcuMat);
    mcuCore.position.y = 0.98;
    mcuCore.castShadow = !isSoftwareGl;
    twinGroup.add(mcuCore);

    const siliconMat = new THREE.MeshStandardMaterial({
      color: 0x06b6d4,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.45,
      metalness: 0.3,
      roughness: 0.2,
    });
    const siliconDie = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.32), siliconMat);
    siliconDie.position.y = 1.13;
    twinGroup.add(siliconDie);

    // Part 4: Articulated Hinge Rotor Arm + Twin Jet Nodes
    const hingeGroup = new THREE.Group();
    hingeGroup.position.set(0, 0.98, 0);
    twinGroup.add(hingeGroup);

    const armMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.16 });
    const armBeam = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.08, 0.14), armMat);
    armBeam.castShadow = !isSoftwareGl;
    hingeGroup.add(armBeam);

    const emitterMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x10b981,
      emissiveIntensity: 0.6,
      metalness: 0.6,
      roughness: 0.25,
    });
    const leftNode = new THREE.Mesh(new THREE.SphereGeometry(0.14, 20, 20), emitterMat);
    leftNode.position.set(-1.15, 0, 0);
    hingeGroup.add(leftNode);

    const rightNode = new THREE.Mesh(new THREE.SphereGeometry(0.14, 20, 20), emitterMat);
    rightNode.position.set(1.15, 0, 0);
    hingeGroup.add(rightNode);

    // Part 5: Jet-Rejection Vector Plume Cones
    const jetMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.85,
      transparent: true,
      opacity: 0.82,
      roughness: 0.3,
    });
    const jetConeLeft = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.42, 16), jetMat);
    jetConeLeft.position.set(-1.15, -0.32, 0);
    jetConeLeft.rotation.x = Math.PI;
    hingeGroup.add(jetConeLeft);

    const jetConeRight = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.42, 16), jetMat);
    jetConeRight.position.set(1.15, 0.32, 0);
    hingeGroup.add(jetConeRight);

    // Part 6: Harmonic Resonance Ring (Torus)
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.55,
      metalness: 0.75,
      roughness: 0.22,
    });
    const resonanceRing = new THREE.Mesh(new THREE.TorusGeometry(1.28, 0.028, 14, 64), ringMat);
    resonanceRing.position.y = 0.98;
    resonanceRing.rotation.x = Math.PI / 2;
    twinGroup.add(resonanceRing);

    // Part 7: Translucent Laplace Field Sphere Wireframe
    const fieldMat = new THREE.MeshBasicMaterial({
      color: 0x06b6d4,
      wireframe: true,
      transparent: true,
      opacity: 0.26,
    });
    const fieldSphere = new THREE.Mesh(new THREE.IcosahedronGeometry(1.55, 2), fieldMat);
    fieldSphere.position.y = 0.98;
    twinGroup.add(fieldSphere);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 560;
      const h = container.clientHeight || 300;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('WebGL context lost; waiting for restoration.');
    };
    const handleContextRestored = () => {
      setWebglError(null);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();
    let smoothedAngle = 0;
    let smoothedGain = 1;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const dt = Math.min(0.1, clock.getDelta());
      const p = liveParamsRef.current;

      smoothedAngle = THREE.MathUtils.damp(
        smoothedAngle,
        THREE.MathUtils.degToRad(p.hingeAngle),
        6,
        dt
      );
      smoothedGain = THREE.MathUtils.damp(smoothedGain, p.laplaceGain, 5, dt);

      hingeGroup.rotation.z = smoothedAngle;
      if (p.autoOrbit) {
        twinGroup.rotation.y += dt * 0.28;
      }

      const fieldScale = 0.72 + smoothedGain * 0.28;
      fieldSphere.scale.setScalar(fieldScale);
      fieldSphere.visible = p.showFieldMesh;
      fieldSphere.rotation.y -= dt * 0.18;

      const jetScale = Math.max(0.2, (p.pwmDuty / 100) * p.jetDamping * 1.3);
      jetConeLeft.scale.set(1, jetScale, 1);
      jetConeRight.scale.set(1, jetScale, 1);

      resonanceRing.rotation.z += dt * 0.45 * p.laplaceGain;
      siliconMat.emissiveIntensity = 0.25 + (p.vddaMv / 3300) * 0.45;

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      controls.dispose();
      envRT.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry.dispose();
          if (Array.isArray(m.material)) {
            m.material.forEach((mat) => mat.dispose());
          } else {
            m.material.dispose();
          }
        }
      });
      renderer.dispose();
    };
  }, []);

  return (
    <div className="relative rounded-md border border-slate-800 bg-[#080B10] overflow-hidden">
      <div className="flex items-center justify-between px-3 py-2 border-b border-slate-800/80 text-[11px] font-mono text-slate-400">
        <span>THREE.JS WEBGL2 3D DIGITAL TWIN</span>
        <span className="text-cyan-300 tabular-nums">
          θ={hingeAngle.toFixed(1)}° · GAIN={laplaceGain.toFixed(2)}x · DAMP={jetDamping.toFixed(2)}
        </span>
      </div>

      {webglError ? (
        <div className="h-64 flex items-center justify-center p-6 text-xs text-slate-300 text-center">
          {webglError}
        </div>
      ) : (
        <div ref={mountRef} className="w-full h-64 cursor-grab active:cursor-grabbing" />
      )}

      {/* Clean non-occluding bottom control strip (no backdrop-blur over WebGL) */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-t border-slate-800/80 bg-[#0B0E14] text-xs">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowFieldMesh((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded border transition-colors ${
              showFieldMesh
                ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-300'
                : 'border-slate-700 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Eye className="w-3 h-3" />
            Field Sphere
          </button>
          <button
            type="button"
            onClick={() => setAutoOrbit((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded border transition-colors ${
              autoOrbit
                ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                : 'border-slate-700 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Orbit className="w-3 h-3" />
            Auto Orbit
          </button>
        </div>
        <button
          type="button"
          onClick={() => resetCamFnRef.current?.()}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-700 text-slate-300 hover:text-white transition-colors"
        >
          <RotateCcw className="w-3 h-3" />
          Reset Camera
        </button>
      </div>
    </div>
  );
};
