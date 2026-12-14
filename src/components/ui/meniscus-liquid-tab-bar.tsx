/**
 * Meniscus liquid tab bar, adapted from the free component by Code and Chill:
 * https://codeandchill.store/components/meniscus
 */
import {
  useCallback,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';

export interface MeniscusItem {
  label: string;
  href: string;
  icon: ReactNode;
  accent: string;
}

interface MeniscusTabBarProps {
  items: MeniscusItem[];
  defaultValue?: number;
  ariaLabel?: string;
  className?: string;
}

type Geometry = {
  width: number;
  height: number;
  radius: number;
  beadRadius: number;
  shoulder: number;
  slots: number[];
  span: number;
};

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(value, max));
const smooth = (value: number) => value * value * (3 - 2 * value);
const reach = (shoulder: number, beadRadius: number) =>
  Math.sqrt(Math.max((shoulder + beadRadius) ** 2 - shoulder ** 2, 1));

function hexRgb(value: string): [number, number, number] {
  const hex = value.trim().replace('#', '');
  const parsed = Number.parseInt(hex.length === 3 ? hex.replace(/./g, '$&$&') : hex, 16);
  return [(parsed >> 16) & 255, (parsed >> 8) & 255, parsed & 255];
}

function mixRgb(start: number[], end: number[], amount: number) {
  return `${Math.round(start[0] + (end[0] - start[0]) * amount)} ${Math.round(
    start[1] + (end[1] - start[1]) * amount,
  )} ${Math.round(start[2] + (end[2] - start[2]) * amount)}`;
}

function socketPath(geometry: Geometry, center: number, beadRadius: number, left: number, right: number) {
  const { width, height, radius } = geometry;
  const wing = (shoulder: number, side: number) => {
    const length = shoulder + beadRadius;
    const socketX = center + side * reach(shoulder, beadRadius);
    return {
      socketX,
      tangentX: socketX + ((center - socketX) / length) * shoulder,
      tangentY: shoulder + ((-shoulder) / length) * shoulder,
    };
  };
  const a = wing(left, -1);
  const b = wing(right, 1);
  const a0 = Math.atan2(a.tangentY, a.tangentX - center);
  const a1 = Math.atan2(b.tangentY, b.tangentX - center);
  let sweep = ((a0 - a1) * 180) / Math.PI;
  while (sweep < 0) sweep += 360;
  const largeArc = sweep > 180 ? 1 : 0;
  const n = (value: number) => value.toFixed(2);

  return (
    `M0 ${n(radius)}A${n(radius)} ${n(radius)} 0 0 1 ${n(radius)} 0` +
    `L${n(clamp(a.socketX, radius, width - radius))} 0` +
    `A${n(left)} ${n(left)} 0 0 1 ${n(a.tangentX)} ${n(a.tangentY)}` +
    `A${n(beadRadius)} ${n(beadRadius)} 0 ${largeArc} 0 ${n(b.tangentX)} ${n(b.tangentY)}` +
    `A${n(right)} ${n(right)} 0 0 1 ${n(clamp(b.socketX, radius, width - radius))} 0` +
    `L${n(width - radius)} 0A${n(radius)} ${n(radius)} 0 0 1 ${n(width)} ${n(radius)}` +
    `L${n(width)} ${n(height - radius)}A${n(radius)} ${n(radius)} 0 0 1 ${n(width - radius)} ${n(height)}` +
    `L${n(radius)} ${n(height)}A${n(radius)} ${n(radius)} 0 0 1 0 ${n(height - radius)}Z`
  );
}

export default function MeniscusTabBar({
  items,
  defaultValue = 0,
  ariaLabel = 'Navegación principal',
  className = '',
}: MeniscusTabBarProps) {
  const [selected, setSelected] = useState(defaultValue);
  const [ready, setReady] = useState(false);
  const id = useId().replace(/:/g, '');
  const current = clamp(selected, 0, items.length - 1);

  const dockRef = useRef<HTMLDivElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const beadRef = useRef<HTMLSpanElement>(null);
  const tabRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const geometry = useRef<Geometry>({
    width: 0,
    height: 0,
    radius: 17,
    beadRadius: 34,
    shoulder: 12,
    slots: [],
    span: 80,
  });
  const animation = useRef({ x: 0, velocity: 0, target: 0, dragging: false, raf: 0, last: 0 });
  const drag = useRef({ pointerId: -1, startX: 0, suppressClick: false });
  const accents = useRef<number[][]>([]);
  accents.current = items.map((item) => hexRgb(item.accent));

  const paint = useCallback(() => {
    const g = geometry.current;
    const state = animation.current;
    const path = pathRef.current;
    const bead = beadRef.current;
    const dock = dockRef.current;
    if (!path || !bead || !dock || !g.slots.length) return;

    const motion = clamp(state.velocity / 1100, -1, 1) * (state.dragging ? 0.5 : 1);
    const amount = Math.abs(motion);
    const left = clamp(g.shoulder * (1 + 0.06 * amount + 0.4 * motion), g.shoulder * 0.55, g.shoulder * 2.1);
    const right = clamp(g.shoulder * (1 + 0.06 * amount - 0.4 * motion), g.shoulder * 0.55, g.shoulder * 2.1);
    path.setAttribute('d', socketPath(g, state.x, g.beadRadius, left, right));

    const scaleX = 1 + 0.06 * Math.min(amount, 1);
    bead.style.transform = `translate3d(${state.x.toFixed(2)}px,0,0) scale(${scaleX.toFixed(3)},${(1 / scaleX).toFixed(3)})`;

    let nearest = 0;
    let nearestDistance = Infinity;
    g.slots.forEach((slot, index) => {
      const distance = Math.abs(state.x - slot);
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearest = index;
      }
      tabRefs.current[index]?.style.setProperty(
        '--mn-t',
        smooth(clamp(1 - distance / (g.span * 0.55), 0, 1)).toFixed(3),
      );
    });

    const direction = state.x >= g.slots[nearest] ? 1 : -1;
    const other = clamp(nearest + direction, 0, g.slots.length - 1);
    const amountToOther = other === nearest ? 0 : clamp(Math.abs(state.x - g.slots[nearest]) / g.span, 0, 1);
    const start = accents.current[nearest];
    const end = accents.current[other];
    if (start && end) dock.style.setProperty('--mn-glow', mixRgb(start, end, amountToOther));
  }, []);

  const animate = useCallback(
    (now: number) => {
      const state = animation.current;
      state.raf = 0;
      const delta = Math.min((now - state.last) / 1000, 1 / 30);
      state.last = now;
      const stiffness = state.dragging ? 900 : 140;
      const damping = 2 * Math.sqrt(stiffness);
      let step = delta;
      while (step > 0) {
        const h = Math.min(step, 1 / 240);
        state.velocity += (-stiffness * (state.x - state.target) - damping * state.velocity) * h;
        state.x += state.velocity * h;
        step -= h;
      }
      if (Math.abs(state.x - state.target) > 0.05 || Math.abs(state.velocity) > 0.6 || state.dragging) {
        paint();
        state.raf = requestAnimationFrame(animate);
      } else {
        state.x = state.target;
        state.velocity = 0;
        paint();
      }
    },
    [paint],
  );

  const run = useCallback(() => {
    const state = animation.current;
    if (state.raf) return;
    state.last = performance.now();
    state.raf = requestAnimationFrame(animate);
  }, [animate]);

  const jumpTo = useCallback(
    (target: number, shouldAnimate: boolean) => {
      const state = animation.current;
      state.target = target;
      if (!shouldAnimate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        state.x = target;
        state.velocity = 0;
        paint();
        return;
      }
      run();
    },
    [paint, run],
  );

  const measure = useCallback(() => {
    const dock = dockRef.current;
    if (!dock) return false;
    const rect = dock.getBoundingClientRect();
    const width = Math.round(rect.width);
    const height = Math.round(rect.height);
    if (width < 40 || height < 30) return false;

    const g = geometry.current;
    g.slots = tabRefs.current.map((tab) => {
      if (!tab) return 0;
      const tabRect = tab.getBoundingClientRect();
      return tabRect.left - rect.left + tabRect.width / 2;
    });
    g.span = g.slots.length > 1 ? g.slots[1] - g.slots[0] : width;
    g.width = width;
    g.height = height;
    g.radius = clamp(height * 0.2, 13, 20);
    let diameter = Math.min(height * 0.68, g.span * 0.78);
    const room = g.slots[0] - g.radius - 6;
    for (let i = 0; i < 3; i += 1) {
      const halfWidth = reach(diameter * 0.22, diameter / 2 + 6);
      if (halfWidth <= room) break;
      diameter *= room / halfWidth;
    }
    g.shoulder = Math.max(Math.round(diameter), 30) * 0.22;
    g.beadRadius = Math.max(Math.round(diameter), 30) / 2 + 6;
    svgRef.current?.setAttribute('viewBox', `0 0 ${width} ${height}`);
    dock.style.setProperty('--mn-bead', `${Math.max(Math.round(diameter), 30)}px`);
    dock.style.setProperty('--mn-rise', `${(height / 2).toFixed(1)}px`);
    dock.style.setProperty('--mn-r', `${g.radius.toFixed(1)}px`);
    return true;
  }, []);

  const selectedRef = useRef(current);
  selectedRef.current = current;

  useLayoutEffect(() => {
    const dock = dockRef.current;
    if (!dock) return;
    const layout = () => {
      if (!measure()) return;
      const state = animation.current;
      if (state.raf) cancelAnimationFrame(state.raf);
      state.raf = 0;
      state.x = state.target = geometry.current.slots[selectedRef.current];
      state.velocity = 0;
      paint();
      setReady(true);
    };
    layout();
    const observer = new ResizeObserver(layout);
    observer.observe(dock);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(animation.current.raf);
      animation.current.raf = 0;
    };
  }, [measure, paint, items.length]);

  const select = useCallback(
    (index: number) => {
      const next = (index + items.length) % items.length;
      setSelected(next);
      if (next !== current) {
        const item = items[next];
        if (item) window.location.assign(item.href);
      } else {
        jumpTo(geometry.current.slots[next] ?? 0, true);
      }
    },
    [current, items, jumpTo],
  );

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    drag.current = { pointerId: event.pointerId, startX: event.clientX, suppressClick: false };
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const state = animation.current;
    const dock = dockRef.current;
    if (event.pointerId !== drag.current.pointerId || !dock) return;
    if (!state.dragging && Math.abs(event.clientX - drag.current.startX) < 7) return;
    if (!state.dragging) {
      state.dragging = true;
      drag.current.suppressClick = true;
      dock.dataset.dragging = '';
      dock.setPointerCapture(event.pointerId);
    }
    event.preventDefault();
    const slots = geometry.current.slots;
    state.target = clamp(
      event.clientX - dock.getBoundingClientRect().left,
      slots[0],
      slots[slots.length - 1],
    );
    run();
  };

  const release = (event: ReactPointerEvent<HTMLDivElement>) => {
    const state = animation.current;
    if (event.pointerId !== drag.current.pointerId) return;
    drag.current.pointerId = -1;
    if (!state.dragging) return;
    state.dragging = false;
    delete dockRef.current?.dataset.dragging;
    let nearest = 0;
    let distance = Infinity;
    geometry.current.slots.forEach((slot, index) => {
      const nextDistance = Math.abs(state.target - slot);
      if (nextDistance < distance) {
        distance = nextDistance;
        nearest = index;
      }
    });
    select(nearest);
    window.setTimeout(() => {
      drag.current.suppressClick = false;
    }, 0);
  };

  return (
    <div
      ref={dockRef}
      className={`mn-dock relative w-full max-w-[460px] select-none ${className}`}
      style={{ height: 78, touchAction: 'pan-y', WebkitTapHighlightColor: 'transparent' }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <style>{`
        .mn-dock {
          --mn-glow: 52 82 255;
          --mn-bead: 56px;
          --mn-rise: 39px;
          --mn-r: 16px;
          --mn-plate-top: #ffffff;
          --mn-plate-bottom: #f1edf6;
          --mn-rim: #ffffff;
          --mn-rim-top: 1;
          --mn-rim-bottom: .4;
          --mn-icon-off: #6b6478;
          --mn-icon-on: #1a1420;
          --mn-shadow: rgba(40,24,60,.18);
          --mn-cast: rgba(40,24,60,.28);
        }
        .dark .mn-dock {
          --mn-plate-top: #1b1529;
          --mn-plate-bottom: #0c0814;
          --mn-rim: #ffffff;
          --mn-rim-top: .6;
          --mn-rim-bottom: .06;
          --mn-icon-off: #a79eb8;
          --mn-icon-on: #1a1420;
          --mn-shadow: rgba(0,0,0,.5);
          --mn-cast: rgba(0,0,0,.74);
        }
        .mn-tab { --mn-t: 0; }
        .mn-icon { transform: translate(-50%,-50%) translateY(calc(var(--mn-t) * var(--mn-rise) * -1)); will-change: transform; }
        .mn-icon { color: color-mix(in srgb, var(--mn-icon-off) calc((1 - var(--mn-t)) * 100%), var(--mn-icon-on)); }
        .mn-label { color: var(--mn-icon-on); opacity: 0; transform: translateY(calc((1 - var(--mn-t)) * 7px)); }
        .dark .mn-label { color: var(--mn-tab-accent); }
        .mn-shadow { background: var(--mn-plate-bottom); box-shadow: 0 10px 22px -8px var(--mn-cast), 0 32px 56px -20px var(--mn-cast); }
        .mn-svg { filter: drop-shadow(0 6px 14px var(--mn-shadow)); }
        .mn-plate-top { stop-color: var(--mn-plate-top); }
        .mn-plate-bottom { stop-color: var(--mn-plate-bottom); }
        .mn-rim-top { stop-color: var(--mn-rim); stop-opacity: var(--mn-rim-top); }
        .mn-rim-bottom { stop-color: var(--mn-rim); stop-opacity: var(--mn-rim-bottom); }
        .mn-tab[aria-current="page"] .mn-label, .mn-dock[data-dragging] .mn-label { opacity: var(--mn-t); }
        .mn-bead { background: linear-gradient(168deg, color-mix(in srgb, rgb(var(--mn-glow)) 76%, #fff), rgb(var(--mn-glow)) 62%);
          box-shadow: 0 0 0 1px rgb(var(--mn-glow) / .5), 0 0 26px 2px rgb(var(--mn-glow) / .32), 0 10px 18px -7px rgba(0,0,0,.55),
          inset 0 0 0 1px rgba(255,255,255,.42), inset 0 -3px 6px -3px rgba(26,16,34,.18); }
      `}</style>

      <span
        aria-hidden
        className="mn-shadow absolute rounded-full"
        style={{
          inset: '46% 7% 6% 7%',
        }}
      />
      <svg
        ref={svgRef}
        aria-hidden
        focusable="false"
        preserveAspectRatio="none"
        className="mn-svg absolute inset-0 h-full w-full overflow-visible"
      >
        <defs>
          <linearGradient id={`mn-plate-${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop className="mn-plate-top" offset="0" />
            <stop className="mn-plate-bottom" offset="1" />
          </linearGradient>
          <linearGradient id={`mn-rim-${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop className="mn-rim-top" offset="0" />
            <stop className="mn-rim-bottom" offset="1" />
          </linearGradient>
        </defs>
        <path ref={pathRef} fill={`url(#mn-plate-${id})`} stroke={`url(#mn-rim-${id})`} strokeWidth={1} />
      </svg>
      <span
        ref={beadRef}
        aria-hidden
        className="mn-bead pointer-events-none absolute left-0 top-0 rounded-full"
        style={{
          width: 'var(--mn-bead)',
          height: 'var(--mn-bead)',
          margin: 'calc(var(--mn-bead) / -2) 0 0 calc(var(--mn-bead) / -2)',
          opacity: ready ? 1 : 0,
          transition: 'opacity .3s ease',
          willChange: 'transform',
        }}
      />
      <nav
        aria-label={ariaLabel}
        className="absolute inset-0 flex"
        style={{ paddingInline: 'clamp(26px, 10.5%, 54px)' }}
      >
        {items.map((item, index) => (
          <a
            key={item.label}
            href={item.href}
            ref={(element) => {
              tabRefs.current[index] = element;
            }}
            aria-current={index === current ? 'page' : undefined}
            onClick={(event) => {
              if (drag.current.suppressClick) event.preventDefault();
            }}
            className="mn-tab relative block h-full flex-1 cursor-pointer rounded-[14px] border-0 bg-transparent p-0 outline-none focus-visible:ring-2 focus-visible:ring-inset"
            style={{
              ['--mn-tab-accent' as string]: item.accent,
              ['--tw-ring-color' as string]: item.accent,
            }}
          >
            <svg
              aria-hidden
              viewBox="0 0 24 24"
              className="mn-icon absolute left-1/2 top-1/2 h-6 w-6"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {item.icon}
            </svg>
            <span
              className="mn-label pointer-events-none absolute inset-x-0 bottom-[30%] whitespace-nowrap text-center text-[11px] font-semibold tracking-[.06em]"
            >
              {item.label}
            </span>
          </a>
        ))}
      </nav>
    </div>
  );
}
