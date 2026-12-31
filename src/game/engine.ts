import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { HorrorAudioEngine } from './audio';
import {
  buildBananaTree,
  buildCoconutPalm,
  buildMotorcycleMesh,
  buildObstacleMesh,
  buildPocongMesh,
  buildSafeHouse,
  buildStreetlightMesh,
  buildVillageHouse,
  createSharedMaterials,
  SharedMaterials,
} from './models';
import { ComputedUpgrades } from './progression';
import {
  checkVictory,
  createInitialPlayerState,
  createInitialPocongState,
  createRng,
  generateRoadObstacles,
  generateStreetlights,
  generateVillageHouses,
  getDistanceRemaining,
  getProgressRatio,
  getThreatLevel,
  stepPlayer,
  stepPocong,
} from './rules';
import { createProceduralTextures, ProceduralTexturePack } from './textures';
import {
  DEFAULT_CONFIG,
  GamePhase,
  HudSnapshot,
  InputState,
  PlayerState,
  PocongState,
  RoadObstacle,
  RunConfig,
  StreetlightDef,
} from './types';

const BEST_TIME_KEY = 'kejaran_pocong_best_time_s';
const BEST_DIST_KEY = 'kejaran_pocong_best_dist_m';

// Pre-allocated scratch helpers outside the render loop (zero GC)
const _vForward = new THREE.Vector3();
const _vTarget = new THREE.Vector3();
const _vLookPos = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onFastMeters?: (stamina: number, ghostStamina: number, exhausted: boolean, threat: number) => void;
  onRunEnded?: (result: { won: boolean; elapsedSec: number; distanceTraveledM: number }) => void;
}

export class KejaranPocongEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private config: RunConfig = { ...DEFAULT_CONFIG };
  private isSoftwareGl: boolean;
  private flashlightBaseIntensity = 27;
  private revivedThisRun = false;
  private runReported = false;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: ProceduralTexturePack;
  private materials: SharedMaterials;
  private audio = new HorrorAudioEngine();

  // Dynamic entities & pooled lights
  private obstacles: RoadObstacle[] = [];
  private streetlightDefs: StreetlightDef[] = [];
  private streetlightVisuals: Array<{
    def: StreetlightDef;
    bulbMat: THREE.MeshStandardMaterial;
    haloSprite: THREE.Sprite;
    lightPos: THREE.Vector3;
  }> = [];
  private dynamicStreetLights: THREE.PointLight[] = [];
  private fogPuffs: Array<{ sprite: THREE.Sprite; baseX: number; baseZ: number; speed: number; phase: number }> = [];
  private spawnHazardBulb?: THREE.Mesh;

  private pocongRig!: {
    group: THREE.Group;
    bodyPivot: THREE.Group;
    eyeLeft: THREE.Mesh;
    eyeRight: THREE.Mesh;
  };
  private flashlight!: THREE.SpotLight;
  private flashlightTarget = new THREE.Object3D();
  private safeHouseLight!: THREE.PointLight;

  // Game state
  private phase: GamePhase = 'title';
  private player: PlayerState = createInitialPlayerState();
  private pocong: PocongState = createInitialPocongState();
  private elapsedSec = 0;
  private titleTime = 0;
  private worldTime = 0;
  private ghostStamina = 100;
  private bestTimeSec: number | null = null;
  private bestDistanceM = 0;
  private jumpscareTimer = 0;
  private randomScareCooldown = 12;
  private scareFlashTimer = 0;
  private scareKind: 'flash' | 'shadow' | 'catch' | null = null;
  private jumpscareCount = 0;
  private blackoutTimer = 0;
  private lookBackBlend = 0;
  private caughtReason: string | null = null;

  // Input state
  private keys = new Set<string>();
  private joystickX = 0;
  private joystickY = 0;
  private touchSprintHeld = false;
  private touchLookBackHeld = false;
  private pendingTurnDelta = 0;
  private pendingPitchDelta = 0;
  private dragPointerId: number | null = null;
  private lastDragX = 0;
  private lastDragY = 0;

  // Loop & lifecycle
  private frameId = 0;
  private lastFrameMs = 0;
  private hudThrottleAcc = 0;
  private disposed = false;
  private resizeObserver: ResizeObserver;

  constructor(container: HTMLElement, callbacks: EngineCallbacks, autoStart = false) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();
    this.loadBestScores();

    // Renderer setup adhering strictly to Three.js PBR & software-WebGL guidance
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const skyColor = 0x0a1320;
    this.scene.background = new THREE.Color(skyColor);
    this.scene.fog = new THREE.FogExp2(skyColor, 0.028);

    // Zero-dependency procedural studio environment map dialed down to moody midnight level
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.14;
    pmrem.dispose();

    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(72, width / height, 0.1, 140);
    this.renderer.setSize(width, height);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso);
    this.materials = createSharedMaterials(this.textures);

    this.buildLighting();
    this.buildEnvironment();
    this.buildActors();
    this.bindEvents();

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Expose read-only state hook for automated inspection (no debug UI rendered)
    (window as unknown as { __KEJARAN_POCONG_STATE__?: () => Record<string, unknown> }).__KEJARAN_POCONG_STATE__ =
      () => ({
        phase: this.phase,
        playerX: Number(this.player.x.toFixed(2)),
        playerZ: Number(this.player.z.toFixed(2)),
        yaw: Number(this.player.yaw.toFixed(2)),
        stamina: Math.round(this.player.stamina),
        flashlightOn: this.player.flashlightOn,
        pocongX: Number(this.pocong.x.toFixed(2)),
        pocongZ: Number(this.pocong.z.toFixed(2)),
        pocongDistance: Math.round(Math.hypot(this.player.x - this.pocong.x, this.player.z - this.pocong.z)),
        distanceRemaining: getDistanceRemaining(this.player.z, this.config),
        isSoftwareGl: this.isSoftwareGl,
      });

    if (autoStart) {
      this.startRun();
    } else {
      this.syncBodyState();
      this.emitHud(true);
    }

    this.lastFrameMs = performance.now();
    this.loop();
  }

  private loadBestScores(): void {
    try {
      const bt = localStorage.getItem(BEST_TIME_KEY);
      if (bt) {
        const parsed = parseFloat(bt);
        if (!Number.isNaN(parsed) && parsed > 0) this.bestTimeSec = parsed;
      }
      const bd = localStorage.getItem(BEST_DIST_KEY);
      if (bd) {
        const parsed = parseInt(bd, 10);
        if (!Number.isNaN(parsed) && parsed >= 0) this.bestDistanceM = parsed;
      }
    } catch {
      // Ignore storage errors
    }
  }

  private saveBestScores(won: boolean): void {
    const distM = Math.min(
      this.config.roadLength,
      Math.max(0, Math.round(this.config.roadLength - getDistanceRemaining(this.player.z, this.config))),
    );
    if (distM > this.bestDistanceM) {
      this.bestDistanceM = distM;
      try {
        localStorage.setItem(BEST_DIST_KEY, String(this.bestDistanceM));
      } catch {
        // ignore
      }
    }
    if (won && (this.bestTimeSec === null || this.elapsedSec < this.bestTimeSec)) {
      this.bestTimeSec = Math.round(this.elapsedSec * 10) / 10;
      try {
        localStorage.setItem(BEST_TIME_KEY, String(this.bestTimeSec));
      } catch {
        // ignore
      }
    }
  }

  private buildLighting(): void {
    // Cool midnight sky/ground fill
    const hemi = new THREE.HemisphereLight(0x4c6e96, 0x161d1c, 0.92);
    this.scene.add(hemi);

    // Moonlight directional key light with tight shadow frustum on GPU
    const moon = new THREE.DirectionalLight(0x8db2dc, 0.85);
    moon.position.set(-24, 38, -28);
    if (!this.isSoftwareGl) {
      moon.castShadow = true;
      moon.shadow.mapSize.set(1024, 1024);
      moon.shadow.camera.near = 1;
      moon.shadow.camera.far = 120;
      moon.shadow.camera.left = -30;
      moon.shadow.camera.right = 30;
      moon.shadow.camera.top = 30;
      moon.shadow.camera.bottom = -30;
      moon.shadow.bias = -0.0006;
    }
    this.scene.add(moon);

    // Subtle full moon disc in the midnight sky over the safe house horizon
    const moonDisc = new THREE.Mesh(
      new THREE.CircleGeometry(6.5, 24),
      new THREE.MeshBasicMaterial({ color: 0xbdd2ec, fog: false }),
    );
    moonDisc.position.set(-34, 42, -260);
    moonDisc.lookAt(0, 2, 0);
    this.scene.add(moonDisc);

    // Player flashlight SpotLight
    this.flashlight = new THREE.SpotLight(0xfff1d6, 26, 36, Math.PI / 5.4, 0.52, 1.35);
    this.flashlight.castShadow = false;
    this.scene.add(this.flashlight);
    this.scene.add(this.flashlightTarget);
    this.flashlight.target = this.flashlightTarget;

    // Pool of 4 dynamic warm-sodium streetlights moved to the closest poles around player
    for (let i = 0; i < 4; i++) {
      const pl = new THREE.PointLight(0xffa644, 18, 28, 1.25);
      this.scene.add(pl);
      this.dynamicStreetLights.push(pl);
    }

    // Distant warm golden Safe House landmark beacon light
    this.safeHouseLight = new THREE.PointLight(0xffb44c, 34, 42, 1.2);
    this.safeHouseLight.position.set(0, 2.8, -this.config.roadLength + 3.4);
    this.scene.add(this.safeHouseLight);
  }

  private buildEnvironment(): void {
    const roadLen = this.config.roadLength + 72;
    const roadCenterZ = -this.config.roadLength * 0.5 + 10;

    // Expansive surrounding terrain so horizon fades naturally into fog (never boxed in walls)
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.textures.groundMap,
      roughness: 0.94,
      metalness: 0.0,
    });
    const terrain = new THREE.Mesh(new THREE.PlaneGeometry(180, roadLen + 110), groundMat);
    terrain.rotation.x = -Math.PI / 2;
    terrain.position.set(0, -0.05, roadCenterZ - 15);
    terrain.receiveShadow = true;
    this.scene.add(terrain);

    // Narrow wet Indonesian asphalt village road (offset Y > 0.02 above terrain)
    const roadMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.textures.asphaltMap,
      bumpMap: this.textures.asphaltBump,
      bumpScale: 0.04,
      roughnessMap: this.textures.asphaltRough,
      roughness: 0.96,
      metalness: 0.0,
    });
    const road = new THREE.Mesh(new THREE.PlaneGeometry(this.config.roadHalfWidth * 2.15, roadLen), roadMat);
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0.0, roadCenterZ);
    road.receiveShadow = true;
    this.scene.add(road);

    // Dark midnight rice-field (sawah) strips flanking road beyond shoulders
    const paddyMat = new THREE.MeshStandardMaterial({
      color: 0x7c8d94,
      map: this.textures.paddyWaterMap,
      roughness: 0.54,
      metalness: 0.1,
    });
    for (const side of [-1, 1] as const) {
      const paddy = new THREE.Mesh(new THREE.PlaneGeometry(24, roadLen), paddyMat);
      paddy.rotation.x = -Math.PI / 2;
      paddy.position.set(side * 19.5, -0.03, roadCenterZ);
      this.scene.add(paddy);
    }

    // Generate & mount deterministic road obstacles
    this.obstacles = generateRoadObstacles(this.config);
    for (const obs of this.obstacles) {
      if (obs.id === 'spawn-moto') {
        const moto = buildMotorcycleMesh(this.materials, true);
        moto.group.position.set(obs.x, 0, obs.z);
        moto.group.rotation.y = obs.rotY;
        this.spawnHazardBulb = moto.hazardBulb;
        this.scene.add(moto.group);
      } else {
        const mesh = buildObstacleMesh(obs.kind, this.materials);
        mesh.position.set(obs.x, 0, obs.z);
        mesh.rotation.y = obs.rotY;
        this.scene.add(mesh);
      }
    }

    // Broken & flickering streetlights along both sides with warm sodium fog halos
    this.streetlightDefs = generateStreetlights(this.config);
    for (const def of this.streetlightDefs) {
      const { group, bulbMat } = buildStreetlightMesh(def.side, this.materials);
      group.position.set(def.x, 0, def.z);
      this.scene.add(group);
      const inward = def.side === -1 ? 1 : -1;
      const haloMat = new THREE.SpriteMaterial({
        map: this.textures.fogPuffMap,
        color: 0xffa644,
        transparent: true,
        opacity: 0.48,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const haloSprite = new THREE.Sprite(haloMat);
      haloSprite.position.set(def.x + inward * 1.28, 4.95, def.z);
      haloSprite.scale.set(4.2, 4.2, 1);
      this.scene.add(haloSprite);

      this.streetlightVisuals.push({
        def,
        bulbMat,
        haloSprite,
        lightPos: new THREE.Vector3(def.x + inward * 1.28, 4.75, def.z),
      });
    }

    // Traditional Indonesian village houses (Rumah Kampung)
    const houses = generateVillageHouses(this.config);
    for (const h of houses) {
      const houseMesh = buildVillageHouse(h, this.materials);
      houseMesh.position.set(h.x, 0, h.z);
      this.scene.add(houseMesh);
    }

    // Safe House landmark at end of road
    const safeHouse = buildSafeHouse(this.materials);
    safeHouse.group.position.set(0, 0, -this.config.roadLength);
    this.scene.add(safeHouse.group);

    // Banana trees & tall coconut palms bordering the village road naturally
    const rng = createRng(77221);
    for (let z = 28; z >= -this.config.roadLength - 8; z -= 8.5) {
      for (const side of [-1, 1] as const) {
        // Banana clusters close to shoulders
        if (rng() < 0.72) {
          const bx = side * (this.config.roadHalfWidth + 1.85 + rng() * 3.1);
          const bScale = 0.78 + rng() * 0.48;
          const banana = buildBananaTree(this.materials, bScale);
          banana.position.set(bx, 0, z + (rng() - 0.5) * 4.5);
          banana.rotation.y = rng() * Math.PI * 2;
          this.scene.add(banana);
        }
        // Tall coconut palms silhouetted behind
        if (rng() < 0.62) {
          const cx = side * (this.config.roadHalfWidth + 4.4 + rng() * 9.5);
          const cHeight = 7.8 + rng() * 4.2;
          const lean = -side * (0.6 + rng() * 1.4);
          const palm = buildCoconutPalm(this.materials, cHeight, lean);
          palm.position.set(cx, 0, z + (rng() - 0.5) * 5.0);
          palm.rotation.y = rng() * Math.PI * 0.4;
          this.scene.add(palm);
        }
      }
    }

    // Low-lying wooden fence stakes along road shoulders to reinforce corridor clarity
    const stakeGeo = new THREE.CylinderGeometry(0.05, 0.06, 0.85, 5);
    const stakes = new THREE.InstancedMesh(stakeGeo, this.materials.bamboo, 64);
    const dummy = new THREE.Object3D();
    let si = 0;
    for (let z = 6; z >= -this.config.roadLength + 12 && si < 64; z -= 13.5) {
      for (const side of [-1, 1] as const) {
        if (si >= 64) break;
        dummy.position.set(side * (this.config.roadHalfWidth + 0.65), 0.4, z);
        dummy.rotation.set((rng() - 0.5) * 0.14, 0, (rng() - 0.5) * 0.16);
        dummy.updateMatrix();
        stakes.setMatrixAt(si++, dummy.matrix);
      }
    }
    stakes.count = si;
    stakes.instanceMatrix.needsUpdate = true;
    stakes.computeBoundingSphere();
    this.scene.add(stakes);

    // Pooled drifting midnight ground fog sprites across the road
    const fogMat = new THREE.SpriteMaterial({
      map: this.textures.fogPuffMap,
      transparent: true,
      depthWrite: false,
      opacity: 0.28,
      color: 0x7b98b8,
    });
    for (let i = 0; i < 36; i++) {
      const sprite = new THREE.Sprite(fogMat);
      const bx = (rng() - 0.5) * 14;
      const bz = 14 - rng() * (this.config.roadLength + 18);
      sprite.position.set(bx, 0.85 + rng() * 0.7, bz);
      const s = 5.5 + rng() * 4.5;
      sprite.scale.set(s * 1.4, s * 0.55, 1);
      this.scene.add(sprite);
      this.fogPuffs.push({
        sprite,
        baseX: bx,
        baseZ: bz,
        speed: 0.25 + rng() * 0.4,
        phase: rng() * Math.PI * 2,
      });
    }
  }

  private buildActors(): void {
    this.pocongRig = buildPocongMesh(this.materials);
    // Start Pocong menacingly silhouetted down the road for Title Screen vista!
    this.pocongRig.group.position.set(-0.6, 0, -22);
    this.scene.add(this.pocongRig.group);
  }

  private handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }

    if (this.phase === 'title' && (code === 'Enter' || code === 'Space')) {
      this.startRun();
      return;
    }

    if (this.phase === 'gameover' || this.phase === 'victory') {
      if (code === 'Enter' || code === 'Space' || code === 'KeyR') {
        this.startRun();
      }
      return;
    }

    if (code === 'Escape' || code === 'KeyP') {
      if (this.phase === 'playing') this.pause();
      else if (this.phase === 'paused') this.resume();
      return;
    }

    if (code === 'KeyM' && !e.repeat) {
      this.toggleMute();
      return;
    }

    if (code === 'KeyF' && !e.repeat && this.phase === 'playing') {
      this.toggleFlashlight();
      return;
    }

    this.keys.add(code);
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private onWindowBlur = (): void => {
    this.keys.clear();
    this.touchSprintHeld = false;
    this.touchLookBackHeld = false;
    this.joystickX = 0;
    this.joystickY = 0;
    this.dragPointerId = null;
  };

  private onPointerDown = (e: PointerEvent): void => {
    if (this.phase !== 'playing') return;
    if (e.target !== this.renderer.domElement) return;
    this.audio.unlock();
    this.dragPointerId = e.pointerId;
    this.lastDragX = e.clientX;
    this.lastDragY = e.clientY;
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (this.phase !== 'playing' || this.dragPointerId !== e.pointerId) return;
    const dx = e.clientX - this.lastDragX;
    const dy = e.clientY - this.lastDragY;
    this.lastDragX = e.clientX;
    this.lastDragY = e.clientY;
    const sens = 0.0042;
    this.pendingTurnDelta -= dx * sens;
    this.pendingPitchDelta -= dy * sens * 0.72;
  };

  private onPointerUp = (e: PointerEvent): void => {
    if (this.dragPointerId === e.pointerId) {
      this.dragPointerId = null;
    }
  };

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
  }

  // Public actions for React UI & Touch controls
  public startRun(): void {
    this.audio.unlock();
    this.keys.clear();
    this.joystickX = 0;
    this.joystickY = 0;
    this.touchSprintHeld = false;
    this.touchLookBackHeld = false;
    this.pendingTurnDelta = 0;
    this.pendingPitchDelta = 0;
    this.dragPointerId = null;

    this.player = createInitialPlayerState();
    this.pocong = createInitialPocongState();
    this.elapsedSec = 0;
    this.ghostStamina = 100;
    this.jumpscareTimer = 0;
    this.randomScareCooldown = 14 + Math.random() * 8;
    this.scareFlashTimer = 0;
    this.scareKind = null;
    this.jumpscareCount = 0;
    this.blackoutTimer = 0;
    this.lookBackBlend = 0;
    this.caughtReason = null;
    this.revivedThisRun = false;
    this.runReported = false;

    this.phase = 'playing';
    this.syncBodyState();
    this.emitHud(true);
  }

  public applyUpgrades(upgrades: ComputedUpgrades): void {
    this.config.staminaDrainRate = upgrades.staminaDrainRate;
    this.config.staminaRegenRate = upgrades.staminaRegenRate;
    this.flashlightBaseIntensity = upgrades.flashlightIntensity;
    if (this.flashlight) {
      this.flashlight.color.setHex(upgrades.flashlightColor);
      this.flashlight.distance = upgrades.flashlightDistance;
      this.flashlight.angle = upgrades.flashlightAngle;
    }
  }

  public playCoinSfx(): void {
    this.audio.unlock();
    this.audio.playCoinChime();
  }

  public reviveRun(): void {
    if (this.phase !== 'gameover' || this.revivedThisRun) return;
    this.revivedThisRun = true;
    this.runReported = false;
    this.audio.unlock();
    this.audio.playRevivePulse();

    // Push Pocong safely back behind player & restore full stamina
    const fx = -Math.sin(this.player.yaw);
    const fz = -Math.cos(this.player.yaw);
    this.pocong.x = Math.max(
      -this.config.roadHalfWidth + 0.6,
      Math.min(this.config.roadHalfWidth - 0.6, this.player.x - fx * 18),
    );
    this.pocong.z = Math.min(20, this.player.z - fz * 18);
    this.pocong.y = 0;
    this.pocong.hopPhase = 'windup';
    this.pocong.phaseTimer = 0.9;
    this.pocong.lookAwayTimer = 0;
    this.pocong.teleportCooldown = 8;

    this.player.stamina = 100;
    this.ghostStamina = 100;
    this.player.exhausted = false;
    this.player.trauma = 0;
    this.lookBackBlend = 0;
    this.caughtReason = null;
    this.keys.clear();

    this.lastFrameMs = performance.now();
    this.phase = 'playing';
    this.syncBodyState();
    this.emitHud(true);
  }

  public pause(): void {
    if (this.phase !== 'playing') return;
    this.phase = 'paused';
    this.keys.clear();
    this.audio.updateTension(0, false);
    this.syncBodyState();
    this.emitHud(true);
  }

  public resume(): void {
    if (this.phase !== 'paused') return;
    this.phase = 'playing';
    this.lastFrameMs = performance.now();
    this.syncBodyState();
    this.emitHud(true);
  }

  public returnToTitle(): void {
    this.phase = 'title';
    this.keys.clear();
    this.audio.updateTension(0, false);
    this.pocongRig.group.position.set(-0.6, 0, -22);
    this.pocongRig.group.rotation.set(0, 0, 0);
    this.syncBodyState();
    this.emitHud(true);
  }

  public toggleFlashlight(): void {
    this.audio.unlock();
    this.player.flashlightOn = !this.player.flashlightOn;
    this.audio.playFlashlightClick();
    this.emitHud(true);
  }

  public toggleMute(): void {
    this.audio.unlock();
    this.audio.setMuted(!this.audio.isMuted());
    this.emitHud(true);
  }

  public setJoystick(x: number, y: number): void {
    this.joystickX = Math.max(-1, Math.min(1, x));
    this.joystickY = Math.max(-1, Math.min(1, y));
  }

  public setSprintHeld(held: boolean): void {
    if (held) this.audio.unlock();
    this.touchSprintHeld = held;
  }

  public setLookBackHeld(held: boolean): void {
    this.touchLookBackHeld = held;
  }

  private syncBodyState(): void {
    if (this.phase === 'victory' || this.phase === 'jumpscare') {
      document.body.dataset.state = 'gameover';
    } else {
      document.body.dataset.state = this.phase;
    }
  }

  private gatherInput(dt: number): InputState {
    let moveForward = this.joystickY;
    let moveRight = this.joystickX;

    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveForward += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveForward -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveRight += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveRight -= 1;

    let turnDelta = this.pendingTurnDelta;
    this.pendingTurnDelta = 0;
    const keyTurnSpeed = 1.9;
    if (this.keys.has('KeyQ')) turnDelta += keyTurnSpeed * dt;
    if (this.keys.has('KeyE')) turnDelta -= keyTurnSpeed * dt;

    const pitchDelta = this.pendingPitchDelta;
    this.pendingPitchDelta = 0;

    return {
      moveForward: Math.max(-1, Math.min(1, moveForward)),
      moveRight: Math.max(-1, Math.min(1, moveRight)),
      sprintHeld: this.touchSprintHeld || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight'),
      lookBackHeld: this.touchLookBackHeld || this.keys.has('KeyB') || this.keys.has('Space'),
      turnDelta,
      pitchDelta,
    };
  }

  private updateStreetlights(refX: number, refZ: number): void {
    const t = this.worldTime;
    const blackout = this.blackoutTimer > 0;

    // Update flickering bulb emissive glow
    for (const sv of this.streetlightVisuals) {
      let intensity = sv.def.broken ? 0.15 : 2.35;
      if (!sv.def.broken) {
        const wave = Math.sin(t * sv.def.flickerSpeed + sv.def.flickerPhase);
        const buzz = Math.sin(t * 23.0 + sv.def.flickerPhase * 3);
        if (wave > 0.72 && buzz > 0.25) intensity = 0.25;
        else if (wave < -0.82) intensity = 1.25;
      } else if (Math.sin(t * 7.5 + sv.def.flickerPhase) > 0.94) {
        intensity = 1.65;
      }
      if (blackout) intensity *= 0.08;
      sv.bulbMat.emissiveIntensity = intensity;
      (sv.haloSprite.material as THREE.SpriteMaterial).opacity = Math.min(0.65, intensity * 0.24);
    }

    // Assign pooled real PointLights to the 4 closest streetlights to the player/camera
    const ranked = this.streetlightVisuals
      .map((sv) => ({ sv, d2: (sv.def.x - refX) ** 2 + (sv.def.z - refZ) ** 2 }))
      .sort((a, b) => a.d2 - b.d2);

    for (let i = 0; i < this.dynamicStreetLights.length; i++) {
      const pl = this.dynamicStreetLights[i];
      const entry = ranked[i];
      if (!entry) {
        pl.intensity = 0;
        continue;
      }
      pl.position.copy(entry.sv.lightPos);
      pl.intensity = entry.sv.bulbMat.emissiveIntensity * 10.5;
    }

    // Broken motorcycle blinking amber hazard taillight at spawn
    if (this.spawnHazardBulb) {
      const m = this.spawnHazardBulb.material as THREE.MeshStandardMaterial;
      const blink = Math.sin(t * 6.2) > 0.0 ? 3.2 : 0.15;
      m.emissiveIntensity = blink;
    }

    // Safe house warm inviting beacon subtle pulse
    this.safeHouseLight.intensity = 22 + Math.sin(t * 2.1) * 2.5;
  }

  private updateFogPuffs(dt: number): void {
    for (const p of this.fogPuffs) {
      p.sprite.position.x = p.baseX + Math.sin(this.worldTime * p.speed + p.phase) * 2.2;
      p.sprite.position.y = 0.85 + Math.sin(this.worldTime * 0.45 + p.phase) * 0.2;
      // Gently recycle puffs far ahead/behind if needed
      p.sprite.position.z = p.baseZ;
    }
    void dt;
  }

  private updatePocongMesh(faceX: number, faceZ: number): void {
    this.pocongRig.group.position.set(this.pocong.x, this.pocong.y, this.pocong.z);
    // Rotate toward target (player or title camera)
    const angle = Math.atan2(faceX - this.pocong.x, faceZ - this.pocong.z);
    this.pocongRig.group.rotation.y = angle;

    // Squash & stretch / forward tilt during hopping cycle
    let sx = 1;
    let sy = 1;
    let tiltX = 0;
    if (this.pocong.hopPhase === 'windup') {
      sy = 0.86;
      sx = 1.1;
      tiltX = 0.14;
    } else if (this.pocong.hopPhase === 'airborne') {
      sy = 1.12;
      sx = 0.92;
      tiltX = 0.26;
    } else {
      sy = 0.9;
      sx = 1.08;
      tiltX = -0.05;
    }
    this.pocongRig.bodyPivot.scale.set(sx, sy, sx);
    this.pocongRig.bodyPivot.rotation.x = tiltX;

    // Eerie glowing eye flicker
    const pulse = 2.6 + Math.sin(this.worldTime * 9.5) * 1.1;
    this.materials.eyeGlow.emissiveIntensity = this.phase === 'jumpscare' ? 6.5 : pulse;
  }

  private stepSimulation(dt: number): void {
    this.worldTime += dt;

    if (this.phase === 'title') {
      this.titleTime += dt;
      // Atmospheric slow camera tour down the misty Indonesian midnight road
      const cx = Math.sin(this.titleTime * 0.22) * 0.85;
      const cz = 3.2 + Math.sin(this.titleTime * 0.14) * 1.2;
      const cy = 1.65 + Math.sin(this.titleTime * 0.45) * 0.08;
      this.camera.position.set(cx, cy, cz);
      this.camera.lookAt(Math.sin(this.titleTime * 0.18) * 0.6, 1.45, -24);

      // Flashlight beam sweeps subtly down road from spawn
      this.flashlight.visible = true;
      this.flashlight.position.set(cx + 0.2, cy - 0.15, cz);
      this.flashlightTarget.position.set(Math.sin(this.titleTime * 0.25) * 1.8, 1.2, -22);
      this.flashlight.intensity = this.flashlightBaseIntensity * 0.85;

      // Pocong stands ominously under the mist in the distance, gently swaying
      this.pocong.x = -0.65;
      this.pocong.z = -24;
      this.pocong.y = Math.max(0, Math.sin(this.titleTime * 1.4) * 0.08);
      this.pocong.hopPhase = 'windup';
      this.updatePocongMesh(cx, cz);
      this.updateStreetlights(cx, cz);
      this.updateFogPuffs(dt);
      return;
    }

    if (this.phase === 'paused') {
      this.updateStreetlights(this.player.x, this.player.z);
      return;
    }

    if (this.phase === 'victory') {
      // Gentle relieved gaze toward the warm Safe House porch
      this.camera.position.lerp(_vLookPos.set(0, 1.8, -this.config.roadLength + 9.5), Math.min(1, dt * 2.5));
      this.camera.lookAt(0, 2.2, -this.config.roadLength);
      this.flashlight.intensity = Math.max(0, this.flashlight.intensity - dt * 15);
      this.audio.updateTension(0, false);
      this.updateStreetlights(0, -this.config.roadLength + 10);
      this.updateFogPuffs(dt);
      return;
    }

    if (this.phase === 'jumpscare') {
      // Terrifying close-up Pocong lunge right in front of the player's face!
      this.jumpscareTimer -= dt;
      this.scareFlashTimer = Math.max(0, this.scareFlashTimer - dt);

      const shakeX = (Math.random() - 0.5) * 0.36;
      const shakeY = (Math.random() - 0.5) * 0.28;
      this.camera.position.set(this.player.x + shakeX, this.config.eyeHeight + shakeY, this.player.z);

      const fx = -Math.sin(this.player.yaw);
      const fz = -Math.cos(this.player.yaw);
      // Pin Pocong face millimeters away from camera eyes
      this.pocong.x = this.player.x + fx * 1.05;
      this.pocong.z = this.player.z + fz * 1.05;
      this.pocong.y = -0.14 + Math.sin(this.worldTime * 48) * 0.08;
      this.pocong.hopPhase = 'airborne';
      this.updatePocongMesh(this.player.x, this.player.z);

      this.camera.lookAt(this.pocong.x, 1.62, this.pocong.z);
      this.flashlight.visible = true;
      this.flashlight.position.copy(this.camera.position);
      this.flashlightTarget.position.set(this.pocong.x, 1.58, this.pocong.z);
      this.flashlight.intensity = Math.sin(this.worldTime * 55) > 0 ? 48 : 8;
      this.updateStreetlights(this.player.x, this.player.z);

      if (this.jumpscareTimer <= 0) {
        this.phase = 'gameover';
        this.scareKind = null;
        this.audio.updateTension(0, false);
        this.syncBodyState();
        if (!this.runReported) {
          this.runReported = true;
          const traveledM = Math.max(0, Math.round(this.config.roadLength - getDistanceRemaining(this.player.z, this.config)));
          this.callbacks.onRunEnded?.({ won: false, elapsedSec: this.elapsedSec, distanceTraveledM: traveledM });
        }
        this.emitHud(true);
      }
      return;
    }

    if (this.phase === 'gameover') {
      this.updateStreetlights(this.player.x, this.player.z);
      this.updateFogPuffs(dt);
      return;
    }

    // === PLAYING STATE ===
    this.elapsedSec += dt;
    const input = this.gatherInput(dt);
    const { stepped } = stepPlayer(this.player, input, this.obstacles, dt, this.config);
    if (stepped) {
      this.audio.playFootstep(this.player.isSprinting, this.player.inPothole);
    }

    // Trailing delayed drain ghost stamina bar
    if (this.ghostStamina > this.player.stamina) {
      this.ghostStamina = Math.max(this.player.stamina, this.ghostStamina - dt * 18);
    } else {
      this.ghostStamina = this.player.stamina;
    }

    // Advance Pocong chase AI
    const { caught, distance: pocongDist } = stepPocong(this.pocong, this.player, dt, this.config, true);
    if (this.pocong.landedEvent) {
      this.audio.playPocongHopThud(pocongDist);
      if (pocongDist < 10) {
        this.player.trauma = Math.min(1, this.player.trauma + (1 - pocongDist / 10) * 0.25);
      }
    }
    if (this.pocong.teleportedEvent) {
      this.audio.playTeleportWhoosh();
      this.scareFlashTimer = 0.28;
      this.scareKind = 'shadow';
      this.player.trauma = Math.min(1, this.player.trauma + 0.35);
    }

    // Random horror atmospheric jumpscare scheduler
    if (this.elapsedSec > 10) {
      this.randomScareCooldown -= dt;
      if (this.randomScareCooldown <= 0) {
        this.triggerRandomScare();
        this.randomScareCooldown = 16 + Math.random() * 14;
      }
    }
    if (this.scareFlashTimer > 0) this.scareFlashTimer = Math.max(0, this.scareFlashTimer - dt);
    if (this.blackoutTimer > 0) this.blackoutTimer = Math.max(0, this.blackoutTimer - dt);

    // Smooth look-back rotation blend (lets players glance behind at the chasing Pocong!)
    const targetLookBack = input.lookBackHeld ? 1 : 0;
    this.lookBackBlend = THREE.MathUtils.damp(this.lookBackBlend, targetLookBack, 11, dt);

    // First-person camera bob + decaying trauma shake + sprint FOV kick
    const bobAmp = this.player.isMoving ? (this.player.isSprinting ? 0.085 : 0.048) : 0.008;
    const bobY = Math.sin(this.player.bobPhase) * bobAmp;
    const bobX = Math.cos(this.player.bobPhase * 0.5) * bobAmp * 0.5;

    const shake = this.player.trauma * this.player.trauma;
    const shakeX = (Math.random() - 0.5) * 0.18 * shake;
    const shakeY = (Math.random() - 0.5) * 0.14 * shake;

    const renderYaw = this.player.yaw + this.lookBackBlend * Math.PI;
    this.camera.position.set(this.player.x + bobX + shakeX, this.config.eyeHeight + bobY + shakeY, this.player.z);

    // Camera look target along yaw & pitch
    _vForward.set(
      -Math.sin(renderYaw) * Math.cos(this.player.pitch),
      Math.sin(this.player.pitch),
      -Math.cos(renderYaw) * Math.cos(this.player.pitch),
    );
    _vTarget.copy(this.camera.position).add(_vForward);
    this.camera.lookAt(_vTarget);

    // Subtle dynamic FOV kick while sprinting
    const targetFov = this.player.isSprinting ? 78 : 72;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 7, dt);
      this.camera.updateProjectionMatrix();
    }

    // Flashlight follows camera slightly offset right-down like a handheld beam
    this.flashlight.visible = this.player.flashlightOn;
    const flickerDim = this.blackoutTimer > 0 && Math.sin(this.worldTime * 36) > 0 ? 0.15 : 1;
    this.flashlight.intensity = this.player.flashlightOn ? this.flashlightBaseIntensity * flickerDim : 0;
    this.flashlight.position.set(
      this.camera.position.x + Math.cos(renderYaw) * 0.16,
      this.camera.position.y - 0.12,
      this.camera.position.z - Math.sin(renderYaw) * 0.16,
    );
    this.flashlightTarget.position.copy(this.camera.position).addScaledVector(_vForward, 12);

    this.updatePocongMesh(this.player.x, this.player.z);
    this.updateStreetlights(this.player.x, this.player.z);
    this.updateFogPuffs(dt);

    const threat = getThreatLevel(pocongDist);
    this.audio.updateTension(threat, true);

    // Direct fast DOM meter callback (avoids React 60Hz reconciliation)
    this.callbacks.onFastMeters?.(this.player.stamina, this.ghostStamina, this.player.exhausted, threat);

    // Check Defeat (Pocong catch jumpscare!)
    if (caught) {
      this.phase = 'jumpscare';
      this.jumpscareTimer = this.config.jumpscareDuration;
      this.scareFlashTimer = this.config.jumpscareDuration;
      this.scareKind = 'catch';
      this.caughtReason = 'Tertangkap oleh Pocong di jalan desa yang gelap';
      this.audio.playJumpscareSting(true);
      this.saveBestScores(false);
      this.syncBodyState();
      this.emitHud(true);
      return;
    }

    // Check Victory (Reached Safe House veranda!)
    if (checkVictory(this.player, this.config)) {
      this.phase = 'victory';
      this.audio.playVictoryChord();
      this.audio.updateTension(0, false);
      this.saveBestScores(true);
      this.syncBodyState();
      if (!this.runReported) {
        this.runReported = true;
        this.callbacks.onRunEnded?.({
          won: true,
          elapsedSec: this.elapsedSec,
          distanceTraveledM: this.config.roadLength,
        });
      }
      this.emitHud(true);
      return;
    }

    // Throttled HUD snapshot update (~10Hz)
    this.hudThrottleAcc += dt;
    if (this.hudThrottleAcc >= 0.1) {
      this.hudThrottleAcc = 0;
      this.emitHud(false);
    }
  }

  private triggerRandomScare(): void {
    this.jumpscareCount++;
    const roll = Math.random();
    if (roll < 0.45) {
      // Streetlight & flashlight flicker blackout surge
      this.blackoutTimer = 1.1;
      this.player.trauma = Math.min(1, this.player.trauma + 0.4);
      this.audio.playJumpscareSting(false);
    } else {
      // Brief chilling phantom face flash overlay + shudder
      this.scareFlashTimer = 0.42;
      this.scareKind = 'flash';
      this.player.trauma = Math.min(1, this.player.trauma + 0.55);
      this.audio.playJumpscareSting(false);
    }
    this.emitHud(true);
  }

  private emitHud(force: boolean): void {
    void force;
    const pocongDist = Math.hypot(this.player.x - this.pocong.x, this.player.z - this.pocong.z);
    this.callbacks.onHudUpdate({
      phase: this.phase,
      distanceRemaining: getDistanceRemaining(this.player.z, this.config),
      progressPct: Math.round(getProgressRatio(this.player.z, this.config) * 100),
      stamina: Math.round(this.player.stamina),
      exhausted: this.player.exhausted,
      flashlightOn: this.player.flashlightOn,
      isSprinting: this.player.isSprinting,
      pocongDistance: Math.round(pocongDist),
      threatLevel: getThreatLevel(pocongDist),
      lookingBack: this.lookBackBlend > 0.35,
      muted: this.audio.isMuted(),
      elapsedSec: this.elapsedSec,
      bestTimeSec: this.bestTimeSec,
      bestDistanceM: this.bestDistanceM,
      scareActive: this.scareFlashTimer > 0,
      scareKind: this.scareFlashTimer > 0 ? this.scareKind : null,
      inPothole: this.player.inPothole,
      jumpscareCount: this.jumpscareCount,
      caughtReason: this.caughtReason,
      canRevive: !this.revivedThisRun,
    });
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private loop = (): void => {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = (now - this.lastFrameMs) / 1000;
    this.lastFrameMs = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    this.stepSimulation(dt);
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.loop);
    } else {
      this.frameId = requestAnimationFrame(this.loop);
    }
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);

    this.audio.dispose();
    this.textures.dispose();
    this.materials.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
