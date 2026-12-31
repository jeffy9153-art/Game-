import React, { useRef, useState } from 'react';
import { HudSnapshot } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  staminaFillRef: React.RefObject<HTMLDivElement | null>;
  staminaGhostRef: React.RefObject<HTMLDivElement | null>;
  vignetteRef: React.RefObject<HTMLDivElement | null>;
  onJoystick: (x: number, y: number) => void;
  onSprintChange: (held: boolean) => void;
  onLookBackChange: (held: boolean) => void;
  onToggleFlashlight: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  onRestart: () => void;
}

const JOYSTICK_MAX_RADIUS = 38;

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  staminaFillRef,
  staminaGhostRef,
  vignetteRef,
  onJoystick,
  onSprintChange,
  onLookBackChange,
  onToggleFlashlight,
  onToggleMute,
  onPause,
  onRestart,
}) => {
  const joyBaseRef = useRef<HTMLDivElement | null>(null);
  const joyPointerIdRef = useRef<number | null>(null);
  const [knobPos, setKnobPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [sprintActive, setSprintActive] = useState(false);
  const [lookBackActive, setLookBackActive] = useState(false);

  const updateJoystickFromEvent = (clientX: number, clientY: number) => {
    const el = joyBaseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > JOYSTICK_MAX_RADIUS) {
      dx = (dx / dist) * JOYSTICK_MAX_RADIUS;
      dy = (dy / dist) * JOYSTICK_MAX_RADIUS;
    }
    setKnobPos({ x: dx, y: dy });
    onJoystick(dx / JOYSTICK_MAX_RADIUS, -dy / JOYSTICK_MAX_RADIUS);
  };

  const resetJoystick = () => {
    joyPointerIdRef.current = null;
    setKnobPos({ x: 0, y: 0 });
    onJoystick(0, 0);
  };

  return (
    <div className="fixed inset-0 z-10 pointer-events-none select-none overflow-hidden">
      {/* Dynamic crimson Pocong proximity tension vignette (mutated via ref at 60Hz) */}
      <div
        ref={vignetteRef}
        className="fixed inset-0 pointer-events-none"
        style={{
          opacity: 0,
          background:
            'radial-gradient(circle at 50% 50%, rgba(0,0,0,0) 42%, rgba(125,18,18,0.68) 84%, rgba(70,5,5,0.92) 100%)',
        }}
      />

      {/* Random horror jump scare phantom flash overlay */}
      {hud.scareActive && hud.scareKind === 'flash' && (
        <div
          className="fixed inset-0 flex items-center justify-center pointer-events-none animate-scare-flash"
          style={{ background: 'rgba(18, 6, 6, 0.55)' }}
        >
          <svg
            viewBox="0 0 220 260"
            className="w-[70vmin] max-w-[380px] h-auto animate-jumpscare opacity-90"
            aria-hidden="true"
          >
            <path
              d="M110 8 C84 26, 70 46, 86 68 C50 88, 42 150, 62 248 L158 248 C178 150, 170 88, 134 68 C150 46, 136 26, 110 8 Z"
              fill="#b8b4a8"
              opacity="0.72"
            />
            <ellipse cx="110" cy="118" rx="40" ry="50" fill="#889288" />
            <ellipse cx="94" cy="108" rx="13" ry="11" fill="#080808" />
            <ellipse cx="126" cy="108" rx="13" ry="11" fill="#080808" />
            <circle cx="94" cy="108" r="4.5" fill="#ff2418" />
            <circle cx="126" cy="108" r="4.5" fill="#ff2418" />
            <ellipse cx="110" cy="146" rx="18" ry="14" fill="#0b0505" />
          </svg>
        </div>
      )}

      {/* Subtle shadow-teleport flash when Pocong blinks closer behind player */}
      {hud.scareActive && hud.scareKind === 'shadow' && (
        <div
          className="fixed inset-0 pointer-events-none animate-scare-flash"
          style={{ background: 'radial-gradient(circle, transparent 35%, rgba(160,24,24,0.45) 100%)' }}
        />
      )}

      {/* Center minimal crosshair dot */}
      <div
        className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full pointer-events-none"
        style={{ background: 'rgba(226, 232, 240, 0.45)', boxShadow: '0 0 4px rgba(0,0,0,0.9)' }}
      />

      {/* TOP-LEFT CLUSTER: Distance to Safe House + Road Progress */}
      <div className="fixed top-4 left-4 sm:top-5 sm:left-6 flex flex-col gap-1.5">
        <div className="flex items-end gap-2.5 hud-text-shadow">
          <svg viewBox="0 0 24 24" className="w-6 h-6 text-[#f2b35c] shrink-0 mb-0.5" aria-hidden="true">
            <path
              d="M3 11L12 3l9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9z"
              fill="rgba(242,179,92,0.22)"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
            <rect x="10.5" y="15.5" width="3" height="5" fill="currentColor" />
          </svg>
          <div>
            <div className="text-[10px] font-bold tracking-[0.2em] uppercase text-[#cbd5e1]/80 leading-none">
              Rumah Aman
            </div>
            <div
              className="text-2xl sm:text-3xl font-black text-[#f4efe6] leading-none tabular-nums mt-0.5"
              data-testid="distance-readout"
            >
              {hud.distanceRemaining}
              <span className="text-sm font-semibold text-[#94a3b8] ml-0.5">m</span>
            </div>
          </div>
        </div>

        {/* Minimal progress track */}
        <div className="w-36 sm:w-44 h-1.5 bg-[#0a1019]/90 border border-[#334155]/80 overflow-hidden">
          <div
            className="h-full bg-[#e6a44e] transition-[width] duration-150"
            style={{ width: `${hud.progressPct}%` }}
          />
        </div>

        {hud.pocongDistance <= 22 && (
          <div className="text-[11px] font-bold tracking-[0.16em] uppercase text-[#ff5a4f] hud-text-shadow tabular-nums">
            Pocong: {hud.pocongDistance}m
          </div>
        )}
        {hud.lookingBack && (
          <div className="text-[10px] font-bold tracking-[0.2em] uppercase text-[#cbd5e1] hud-text-shadow">
            Melihat ke Belakang
          </div>
        )}
      </div>

      {/* TOP-RIGHT CLUSTER: Compact Square Utility Controls */}
      <div className="fixed top-4 right-4 sm:top-5 sm:right-6 flex items-center gap-2 pointer-events-auto">
        <button
          type="button"
          tabIndex={-1}
          aria-label={hud.muted ? 'Nyalakan suara' : 'Bisukan suara'}
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMute();
          }}
          className="w-10 h-10 flex items-center justify-center bg-[#0a111a]/85 hover:bg-[#162232] border border-[#334155]/85 text-[#cbd5e1] cursor-pointer"
        >
          {hud.muted ? (
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M11 5L6 9H2v6h4l5 4V5z" />
              <line x1="23" y1="9" x2="17" y2="15" />
              <line x1="17" y1="9" x2="23" y2="15" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M11 5L6 9H2v6h4l5 4V5z" />
              <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
            </svg>
          )}
        </button>

        <button
          type="button"
          tabIndex={-1}
          aria-label="Ulangi permainan"
          onClick={(e) => {
            e.currentTarget.blur();
            onRestart();
          }}
          className="w-10 h-10 flex items-center justify-center bg-[#0a111a]/85 hover:bg-[#162232] border border-[#334155]/85 text-[#cbd5e1] cursor-pointer"
        >
          <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
            <path d="M3 3v5h5" />
          </svg>
        </button>

        <button
          type="button"
          tabIndex={-1}
          aria-label="Jeda permainan"
          onClick={(e) => {
            e.currentTarget.blur();
            onPause();
          }}
          className="w-10 h-10 flex items-center justify-center bg-[#0a111a]/85 hover:bg-[#162232] border border-[#334155]/85 text-[#cbd5e1] cursor-pointer"
        >
          <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor">
            <rect x="6" y="4" width="4" height="16" />
            <rect x="14" y="4" width="4" height="16" />
          </svg>
        </button>
      </div>

      {/* STAMINA BAR: Top-center on mobile (clears thumb controls), Bottom-center on desktop */}
      <div className="fixed top-[98px] left-1/2 -translate-x-1/2 sm:top-auto sm:bottom-6 flex flex-col items-center gap-1 w-36 sm:w-56">
        <div className="w-full flex items-center justify-between text-[10px] font-bold tracking-[0.2em] uppercase hud-text-shadow">
          <span className={hud.exhausted ? 'text-[#ff5a4f]' : 'text-[#cbd5e1]'}>
            {hud.exhausted ? 'Lelah!' : 'Stamina'}
          </span>
          <span className="text-[#94a3b8] tabular-nums" data-testid="stamina-readout">
            {hud.stamina}%
          </span>
        </div>
        <div className="relative w-full h-2.5 bg-[#0a1018]/92 border border-[#3a4a5e]/85 overflow-hidden">
          <div
            ref={staminaGhostRef}
            className="absolute inset-y-0 left-0 bg-[#e2e8f0]/45"
            style={{ width: `${hud.stamina}%` }}
          />
          <div
            ref={staminaFillRef}
            className="absolute inset-y-0 left-0"
            style={{
              width: `${hud.stamina}%`,
              backgroundColor: hud.exhausted ? '#c92a2a' : '#d8e4f0',
            }}
          />
        </div>
      </div>

      {/* BOTTOM-LEFT: Mobile Touch Virtual Joystick */}
      <div className="fixed bottom-6 left-5 sm:bottom-7 sm:left-7 pointer-events-auto">
        <div
          ref={joyBaseRef}
          aria-label="Joystick gerak"
          role="application"
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            e.currentTarget.setPointerCapture(e.pointerId);
            joyPointerIdRef.current = e.pointerId;
            updateJoystickFromEvent(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (joyPointerIdRef.current !== e.pointerId) return;
            e.stopPropagation();
            updateJoystickFromEvent(e.clientX, e.clientY);
          }}
          onPointerUp={(e) => {
            if (joyPointerIdRef.current !== e.pointerId) return;
            resetJoystick();
          }}
          onPointerCancel={() => resetJoystick()}
          className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-full border-2 border-[#64748b]/60 flex items-center justify-center touch-none cursor-grab active:cursor-grabbing"
          style={{ background: 'rgba(10, 17, 26, 0.56)' }}
        >
          {/* Directional subtle chevrons */}
          <span className="absolute top-2 text-[9px] text-[#94a3b8]/70 font-bold">▲</span>
          <span className="absolute bottom-2 text-[9px] text-[#94a3b8]/70 font-bold">▼</span>
          <span className="absolute left-2 text-[9px] text-[#94a3b8]/70 font-bold">◀</span>
          <span className="absolute right-2 text-[9px] text-[#94a3b8]/70 font-bold">▶</span>

          <div
            className="w-11 h-11 rounded-full border-2 border-[#cbd5e1]/80 shadow-lg pointer-events-none"
            style={{
              background: 'rgba(203, 213, 225, 0.28)',
              transform: `translate(${knobPos.x}px, ${knobPos.y}px)`,
            }}
          />
        </div>
      </div>

      {/* BOTTOM-RIGHT: Mobile Touch Action Buttons (Flashlight, Look Back, Sprint) */}
      <div className="fixed bottom-6 right-5 sm:bottom-7 sm:right-7 flex flex-col items-end gap-2.5 pointer-events-auto">
        <div className="flex items-center gap-2.5">
          {/* Flashlight Toggle Button */}
          <button
            type="button"
            tabIndex={-1}
            aria-label={hud.flashlightOn ? 'Matikan senter' : 'Nyalakan senter'}
            aria-pressed={hud.flashlightOn}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleFlashlight();
            }}
            className={`w-14 h-14 rounded-full border-2 flex flex-col items-center justify-center gap-0.5 text-[9px] font-bold tracking-wider uppercase cursor-pointer transition-colors ${
              hud.flashlightOn
                ? 'bg-[#d9a24b]/30 border-[#f4c772] text-[#ffe9be]'
                : 'bg-[#0a111a]/75 border-[#475569] text-[#94a3b8]'
            }`}
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6l-4 4m4-4l2 2-4 4m-2-2l-7 7a2.12 2.12 0 1 1-3-3l7-7m3 3l-3-3" />
            </svg>
            <span>Senter</span>
          </button>

          {/* Look Back Button (glances behind to check the Pocong!) */}
          <button
            type="button"
            tabIndex={-1}
            aria-label="Tahan untuk lihat belakang"
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setLookBackActive(true);
              onLookBackChange(true);
            }}
            onPointerUp={() => {
              setLookBackActive(false);
              onLookBackChange(false);
            }}
            onPointerLeave={() => {
              setLookBackActive(false);
              onLookBackChange(false);
            }}
            onPointerCancel={() => {
              setLookBackActive(false);
              onLookBackChange(false);
            }}
            className={`w-14 h-14 rounded-full border-2 flex flex-col items-center justify-center gap-0.5 text-[9px] font-bold tracking-wider uppercase cursor-pointer touch-none transition-colors ${
              lookBackActive || hud.lookingBack
                ? 'bg-[#9e2424]/45 border-[#ff6b6b] text-[#ffe5e5]'
                : 'bg-[#0a111a]/75 border-[#475569] text-[#cbd5e1]'
            }`}
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6z" />
              <circle cx="12" cy="12" r="2.5" />
            </svg>
            <span>Balik</span>
          </button>
        </div>

        {/* Large Primary Sprint Hold Button */}
        <button
          type="button"
          tabIndex={-1}
          aria-label="Tahan untuk lari cepat"
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setSprintActive(true);
            onSprintChange(true);
          }}
          onPointerUp={() => {
            setSprintActive(false);
            onSprintChange(false);
          }}
          onPointerLeave={() => {
            setSprintActive(false);
            onSprintChange(false);
          }}
          onPointerCancel={() => {
            setSprintActive(false);
            onSprintChange(false);
          }}
          className={`w-24 h-16 sm:w-28 sm:h-16 rounded-full border-2 flex items-center justify-center gap-2 font-black tracking-[0.18em] text-sm uppercase cursor-pointer touch-none transition-colors ${
            sprintActive || hud.isSprinting
              ? 'bg-[#b92525]/75 border-[#ff8b8b] text-white'
              : hud.exhausted
                ? 'bg-[#1a1012]/80 border-[#7f1d1d] text-[#f87171]'
                : 'bg-[#0a111a]/80 border-[#94a3b8]/75 text-[#f1f5f9]'
          }`}
        >
          <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.4">
            <path d="M13 5l7 7-7 7M5 5l7 7-7 7" />
          </svg>
          <span>Lari</span>
        </button>
      </div>
    </div>
  );
};
