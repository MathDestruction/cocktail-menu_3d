import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Center, Environment, Lightformer, useGLTF } from '@react-three/drei';
import { ChevronLeft, ChevronRight, MoveHorizontal } from 'lucide-react';
import * as THREE from 'three';
import {
  EmeraldMojitoModel,
  EspressoMartiniModel,
  NegroniModel,
} from './ProceduralDrinks';

/**
 * Loads and normalizes any custom Blender .glb model so it fits the studio stage cleanly.
 */
function CustomGLBModel({ url }) {
  const { scene } = useGLTF(url);

  const normalizedScene = useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    box.getSize(size);
    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    const targetScale = 1.95 / maxDim;
    clone.scale.setScalar(targetScale);
    return clone;
  }, [scene]);

  return (
    <Center position={[0, -0.04, 0]}>
      <primitive object={normalizedScene} />
    </Center>
  );
}

/**
 * Full-Clip-Space Studio Cyclorama + Tabletop Shadow & Caustic Shader.
 * Covers 100% of the WebGL canvas in NDC space and smoothly cross-fades
 * between cocktail studio palettes without recreating the shader.
 */
function StudioCyclorama({ theme }) {
  const initializedRef = useRef(false);
  const targetColors = useMemo(
    () => ({
      wallDark: new THREE.Color(),
      wallWarm: new THREE.Color(),
      keyBloom: new THREE.Color(),
      tableLit: new THREE.Color(),
      tableShadow: new THREE.Color(),
      bodyUpper: new THREE.Color(),
      causticGlow: new THREE.Color(),
    }),
    []
  );

  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      toneMapped: false,
      depthWrite: false,
      depthTest: false,
      uniforms: {
        uWallDark: { value: new THREE.Color('#5e180f') },
        uWallWarm: { value: new THREE.Color('#963826') },
        uKeyBloom: { value: new THREE.Color('#cfa08e') },
        uTableLit: { value: new THREE.Color('#d4c2b6') },
        uTableShadow: { value: new THREE.Color('#5e3c31') },
        uBodyUpper: { value: new THREE.Color('#2b1510') },
        uCausticGlow: { value: new THREE.Color('#e0310e') },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = position.xy * 0.5 + 0.5;
          gl_Position = vec4(position.xy, 0.9999, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uWallDark;
        uniform vec3 uWallWarm;
        uniform vec3 uKeyBloom;
        uniform vec3 uTableLit;
        uniform vec3 uTableShadow;
        uniform vec3 uBodyUpper;
        uniform vec3 uCausticGlow;

        varying vec2 vUv;

        float dither(vec2 p) {
          return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
        }

        void main() {
          float y = vUv.y;

          // Rich warm studio wall falloff from top-right dark crimson/mocha/jade into warm sienna
          vec3 wall = mix(uWallDark, uWallWarm, smoothstep(0.96, 0.44, y));

          // Diagonal studio softbox keylight bloom entering from upper-left
          float leftKey = exp(-pow(length((vUv - vec2(0.16, 0.58)) * vec2(1.05, 1.35)), 2.0) * 2.1);
          wall = mix(wall, uKeyBloom, leftKey * 0.68);

          // Focused studio tabletop light pool centered beneath the crystal glass (vignetted horizontally)
          float coveBlend = smoothstep(0.45, 0.19, y);
          float tableSpot = exp(-pow(length((vUv - vec2(0.46, 0.25)) * vec2(1.35, 3.1)), 2.0) * 1.15);
          vec3 tableSurface = mix(uTableShadow * 0.85, uTableLit, clamp(tableSpot * 0.95 + 0.12, 0.0, 1.0));
          vec3 col = mix(wall, tableSurface, coveBlend);

          // Soft directional shadow cast down-right from glass base (center at y ≈ 0.22)
          vec2 shadowCenter = vec2(0.56, 0.21);
          float shadowDist = length((vUv - shadowCenter) * vec2(2.35, 6.2));
          float dirShadow = exp(-shadowDist * shadowDist * 1.55);

          // Tight dark contact shadow directly beneath the crystal base
          vec2 contactCenter = vec2(0.50, 0.228);
          float contactDist = length((vUv - contactCenter) * vec2(3.5, 11.5));
          float contactAo = exp(-contactDist * contactDist * 2.4);

          col = mix(col, uTableShadow * 0.64, dirShadow * 0.72);
          col = mix(col, uBodyUpper * 0.78, contactAo * 0.88);

          // Subtle colored liquid caustic light refracted through glass onto the right-front shadow
          vec2 causticPos = vec2(0.535, 0.205);
          float causticDist = length((vUv - causticPos) * vec2(4.2, 12.0));
          col += uCausticGlow * exp(-causticDist * causticDist * 2.6) * 0.16;

          // Foreground vignette smoothly meeting the rich dark editorial menu card
          float foregroundVignette = smoothstep(0.22, 0.01, y);
          col = mix(col, uBodyUpper, foregroundVignette);

          col += dither(gl_FragCoord.xy) / 255.0;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
  }, []);

  useFrame((_, delta) => {
    targetColors.wallDark.set(theme.cycloWallDark);
    targetColors.wallWarm.set(theme.cycloWallWarm);
    targetColors.keyBloom.set(theme.cycloKeyBloom);
    targetColors.tableLit.set(theme.cycloTableLit);
    targetColors.tableShadow.set(theme.cycloTableShadow);
    targetColors.bodyUpper.set(theme.cycloBodyUpper);
    targetColors.causticGlow.set(theme.causticGlow);

    const t = initializedRef.current ? Math.min(1, delta * 8) : 1;
    initializedRef.current = true;

    material.uniforms.uWallDark.value.lerp(targetColors.wallDark, t);
    material.uniforms.uWallWarm.value.lerp(targetColors.wallWarm, t);
    material.uniforms.uKeyBloom.value.lerp(targetColors.keyBloom, t);
    material.uniforms.uTableLit.value.lerp(targetColors.tableLit, t);
    material.uniforms.uTableShadow.value.lerp(targetColors.tableShadow, t);
    material.uniforms.uBodyUpper.value.lerp(targetColors.bodyUpper, t);
    material.uniforms.uCausticGlow.value.lerp(targetColors.causticGlow, t);
  });

  return (
    <mesh frustumCulled={false} renderOrder={-10} material={material}>
      <planeGeometry args={[2, 2]} />
    </mesh>
  );
}

/**
 * Interactive turntable controller: slow continuous idle rotation + tactile
 * tap-and-drag spin/tilt with momentum and smooth entrance settle on switch.
 */
function InteractiveCocktailRig({
  cocktail,
  customModelUrl,
  slideDirection,
  onFirstInteract,
}) {
  const groupRef = useRef(null);
  const scaleRef = useRef(0.62);
  const { gl } = useThree();
  const reducedMotionRef = useRef(false);

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    reducedMotionRef.current = !!mq?.matches;
    const onChange = (e) => {
      reducedMotionRef.current = e.matches;
    };
    mq?.addEventListener?.('change', onChange);
    return () => mq?.removeEventListener?.('change', onChange);
  }, []);

  const dragRef = useRef({
    isDragging: false,
    lastX: 0,
    lastY: 0,
    rotY: -0.45,
    rotX: 0,
    velY: 0.24,
  });

  useEffect(() => {
    scaleRef.current = reducedMotionRef.current ? 0.66 : 0.59;
    const spinImpulse = slideDirection === 'prev' ? -1.4 : 1.4;
    dragRef.current.rotY = -0.45 - spinImpulse * 0.16;
    dragRef.current.velY = reducedMotionRef.current ? 0 : spinImpulse;
  }, [cocktail.id, customModelUrl, slideDirection]);

  useEffect(() => {
    const dom = gl.domElement;

    const onDown = (e) => {
      dragRef.current.isDragging = true;
      dragRef.current.lastX = e.clientX;
      dragRef.current.lastY = e.clientY;
      dom.setPointerCapture?.(e.pointerId);
    };

    const onMove = (e) => {
      if (!dragRef.current.isDragging) return;
      const dx = e.clientX - dragRef.current.lastX;
      const dy = e.clientY - dragRef.current.lastY;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
        onFirstInteract?.();
      }
      dragRef.current.lastX = e.clientX;
      dragRef.current.lastY = e.clientY;

      dragRef.current.rotY += dx * 0.011;
      dragRef.current.velY = THREE.MathUtils.clamp(dx * 0.18, -5, 5);
      dragRef.current.rotX = THREE.MathUtils.clamp(
        dragRef.current.rotX + dy * 0.0045,
        -0.16,
        0.2
      );
    };

    const onUp = () => {
      dragRef.current.isDragging = false;
    };

    dom.addEventListener('pointerdown', onDown);
    dom.addEventListener('pointermove', onMove);
    dom.addEventListener('pointerup', onUp);
    dom.addEventListener('pointercancel', onUp);
    return () => {
      dom.removeEventListener('pointerdown', onDown);
      dom.removeEventListener('pointermove', onMove);
      dom.removeEventListener('pointerup', onUp);
      dom.removeEventListener('pointercancel', onUp);
    };
  }, [gl, onFirstInteract]);

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    const d = dragRef.current;
    const idleSpeed = reducedMotionRef.current ? 0 : 0.24;

    if (!d.isDragging) {
      d.velY = THREE.MathUtils.lerp(d.velY, idleSpeed, Math.min(1, delta * 3.6));
      d.rotY += d.velY * delta;
      d.rotX = THREE.MathUtils.lerp(d.rotX, 0, Math.min(1, delta * 5.5));
    }

    scaleRef.current = THREE.MathUtils.lerp(
      scaleRef.current,
      0.66,
      Math.min(1, delta * 9.0)
    );

    groupRef.current.scale.setScalar(scaleRef.current);
    groupRef.current.rotation.y = d.rotY;
    groupRef.current.rotation.x = d.rotX;
    groupRef.current.position.y = reducedMotionRef.current
      ? -0.08
      : Math.sin(state.clock.elapsedTime * 1.3) * 0.009 - 0.08;
  });

  const activeModelUrl = customModelUrl || cocktail.modelUrl;

  return (
    <group ref={groupRef}>
      {activeModelUrl ? (
        <Suspense fallback={null}>
          <CustomGLBModel url={activeModelUrl} />
        </Suspense>
      ) : cocktail.proceduralType === 'espresso' ? (
        <EspressoMartiniModel />
      ) : cocktail.proceduralType === 'mojito' ? (
        <EmeraldMojitoModel />
      ) : (
        <NegroniModel />
      )}
    </group>
  );
}

/**
 * Commercial beverage studio lighting rig — positioned off-axis from horizontal
 * glass bases so vertical crystal walls catch crisp highlights without white floor glare.
 */
function StudioBeverageLighting({ theme }) {
  return (
    <>
      <ambientLight intensity={0.68} color={theme.keyLight} />
      <directionalLight
        position={[-3.8, 4.2, 2.8]}
        intensity={2.4}
        color={theme.keyLight}
      />
      <directionalLight
        position={[2.6, 2.0, -3.5]}
        intensity={1.8}
        color={theme.rimLight}
      />

      <Environment resolution={256}>
        <Lightformer
          form="rect"
          intensity={3.8}
          color="#ffffff"
          position={[-4.4, 0.9, 2.1]}
          rotation={[0, Math.PI / 2.8, 0]}
          scale={[0.75, 5.8, 1]}
        />
        <Lightformer
          form="rect"
          intensity={2.1}
          color={theme.keyLight}
          position={[4.5, 0.7, 1.8]}
          rotation={[0, -Math.PI / 2.6, 0]}
          scale={[0.85, 5.2, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.6}
          color="#fff6ee"
          position={[-1.2, 4.6, -2.6]}
          rotation={[Math.PI / 3, 0, 0]}
          scale={[3.8, 2.2, 1]}
        />
        <Lightformer
          form="circle"
          intensity={2.4}
          color={theme.rimLight}
          position={[-0.3, 0.3, -4.4]}
          scale={[3.6, 3.6, 1]}
        />
      </Environment>
    </>
  );
}

export default function CocktailStage3D({
  cocktail,
  customModelUrl,
  slideDirection = 'next',
  paused = false,
  onPrevDrink,
  onNextDrink,
  prevDrinkName,
  nextDrinkName,
}) {
  const [hasSpun, setHasSpun] = useState(false);

  const handleFirstInteract = useMemo(
    () => () => {
      setHasSpun(true);
    },
    []
  );

  return (
    <section
      className="hero-stage-wrapper"
      aria-label={`Interactive 3D ${cocktail.name} showcase`}
    >
      <div id="cocktail-3d-canvas" className="hero-canvas-container">
        <Canvas
          frameloop={paused ? 'demand' : 'always'}
          dpr={[1, 1.75]}
          camera={{ position: [0, 1.48, 4.55], fov: 30 }}
          onCreated={({ camera }) => {
            camera.lookAt(0, -0.06, 0);
          }}
          gl={{
            antialias: true,
            alpha: true,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.04,
          }}
        >
          <StudioCyclorama theme={cocktail.theme} />
          <StudioBeverageLighting theme={cocktail.theme} />
          <InteractiveCocktailRig
            cocktail={cocktail}
            customModelUrl={customModelUrl}
            slideDirection={slideDirection}
            onFirstInteract={handleFirstInteract}
          />
        </Canvas>
      </div>

      {/* Flanking Prev / Next Cocktail Controls for Clear Discoverability */}
      <button
        id="prev-drink-stage-btn"
        type="button"
        className="stage-nav-chevron prev"
        onClick={onPrevDrink}
        aria-label={`Previous cocktail: ${prevDrinkName}`}
        title={`Previous: ${prevDrinkName}`}
      >
        <ChevronLeft size={18} strokeWidth={2.0} />
      </button>

      <button
        id="next-drink-stage-btn"
        type="button"
        className="stage-nav-chevron next"
        onClick={onNextDrink}
        aria-label={`Next cocktail: ${nextDrinkName}`}
        title={`Next: ${nextDrinkName}`}
      >
        <ChevronRight size={18} strokeWidth={2.0} />
      </button>

      {/* Subtle 360° Spin Cue — dismisses automatically on first touch/drag */}
      <div
        className={`stage-spin-hint ${hasSpun ? 'hidden' : ''}`}
        aria-hidden="true"
      >
        <MoveHorizontal size={11} strokeWidth={2.1} />
        <span>Drag to inspect</span>
      </div>
    </section>
  );
}
