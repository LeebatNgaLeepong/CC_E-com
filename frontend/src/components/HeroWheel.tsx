"use client";

import Image from "next/image";
import Link from "next/link";
import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { formatPeso } from "@/lib/format";
import type { HeroWheelItem } from "@/lib/hero";

type HeroWheelProps = {
  items: HeroWheelItem[];
};

const mod = (value: number, base: number) => ((value % base) + base) % base;
const DRIFT_PER_SECOND = 7 / 40;

export default function HeroWheel({ items }: HeroWheelProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Array<HTMLAnchorElement | null>>([]);
  const angleRef = useRef(0);
  const speedRef = useRef(DRIFT_PER_SECOND);
  const frameRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number | null>(null);
  const visibleRef = useRef(true);
  const focusedRef = useRef(false);
  const hoveredRef = useRef(false);
  const pressedRef = useRef(false);
  const keyboardPausedRef = useRef(false);
  const reducedRef = useRef(false);
  const ignoreClickRef = useRef(false);
  const pointerSamplesRef = useRef<Array<{ time: number; angle: number }>>([]);
  const dragRef = useRef<{ x: number; y: number; angle: number; dragging: boolean; capture: boolean } | null>(null);
  const tweenRef = useRef<{ from: number; to: number; startedAt: number; duration: number } | null>(null);
  const flickResetRef = useRef<number | null>(null);
  const [frontIndex, setFrontIndex] = useState(0);
  const [ready, setReady] = useState(false);
  const [showHint, setShowHint] = useState(true);
  const [manuallyPaused, setManuallyPaused] = useState(false);

  const getFrontIndex = (angle: number) => {
    let bestIndex = 0;
    let bestDepth = -1;
    items.forEach((_, index) => {
      let relative = index - angle;
      relative = mod(relative + items.length / 2, items.length) - items.length / 2;
      const depth = (Math.cos((relative / items.length) * Math.PI * 2) + 1) / 2;
      if (depth > bestDepth) {
        bestDepth = depth;
        bestIndex = index;
      }
    });
    return bestIndex;
  };

  const stopFrame = () => {
    if (frameRef.current !== null) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }
    lastFrameRef.current = null;
  };

  const renderWheel = (angle = angleRef.current) => {
    const stage = stageRef.current;
    if (!stage) return;
    const width = stage.getBoundingClientRect().width;
    if (!width) return;

    const ringWidth = width * 0.36;
    const ringHeight = Math.min(width * 0.1, 60);
    const chipSize = Math.min(width * 0.36, 240);
    const stageHeight = stage.getBoundingClientRect().height;

    const depths = items.map((_, index) => {
      let relative = index - angle;
      relative = mod(relative + items.length / 2, items.length) - items.length / 2;
      return (Math.cos((relative / items.length) * Math.PI * 2) + 1) / 2;
    });
    const visibleIndexes = new Set(
      depths
        .map((depth, index) => ({ depth, index }))
        .sort((a, b) => b.depth - a.depth)
        .slice(0, 5)
        .map(({ index }) => index),
    );
    const nextFrontIndex = getFrontIndex(angle);
    if (nextFrontIndex !== frontIndex) setFrontIndex(nextFrontIndex);

    itemRefs.current.forEach((element, index) => {
      if (!element) return;
      let relative = index - angle;
      relative = mod(relative + items.length / 2, items.length) - items.length / 2;
      const theta = (relative / items.length) * Math.PI * 2;
      const depth = (Math.cos(theta) + 1) / 2;
      const scale = 0.5 + 0.5 * Math.pow(depth, 0.72);
      const opacity = visibleIndexes.has(index) ? 0.58 + 0.42 * depth : 0;
      const tilt = Math.max(-5, Math.min(5, Math.sin(theta) * -5));
      const x = width / 2 + Math.sin(theta) * ringWidth;
      const y = stageHeight * 0.44 + Math.cos(theta) * ringHeight;

      element.style.width = `${chipSize}px`;
      element.style.height = `${chipSize}px`;
      element.style.opacity = String(opacity);
      element.style.zIndex = String(Math.round(100 + depth * 100));
      element.style.visibility = visibleIndexes.has(index) ? "visible" : "hidden";
      element.style.transform = `translate(-50%, -50%) translate(${x - width / 2}px, ${y - stageHeight * 0.44}px) scale(${scale}) rotate(${tilt}deg)`;
      element.dataset.shadow = depth > 0.82 ? "front" : depth > 0.52 ? "near" : "back";
      element.style.setProperty("--contact-width", `${34 + 38 * depth}%`);
      element.style.setProperty("--contact-opacity", String(0.06 + 0.16 * depth));
      element.style.setProperty("--far-blur", depth < 0.18 ? "1px" : "0px");
    });
  };

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      reducedRef.current = media.matches;
      if (media.matches) speedRef.current = 0;
    };
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!stageRef.current) return;
    const stage = stageRef.current;
    const observer = new ResizeObserver(() => {
      renderWheel();
      setReady(true);
    });
    observer.observe(stage);
    renderWheel();
    setReady(true);
    return () => observer.disconnect();
  }, [items.length]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const intersection = new IntersectionObserver(([entry]) => {
      visibleRef.current = entry.isIntersecting;
      if (!entry.isIntersecting) stopFrame();
      else startLoop();
    }, { threshold: 0.05 });
    intersection.observe(stage);
    const visibility = () => {
      if (document.hidden) stopFrame();
      else startLoop();
    };
    document.addEventListener("visibilitychange", visibility);
    return () => {
      intersection.disconnect();
      document.removeEventListener("visibilitychange", visibility);
      stopFrame();
    };
  }, [items.length]);

  function getTargetSpeed() {
    if (reducedRef.current || pressedRef.current || focusedRef.current || keyboardPausedRef.current) return 0;
    if (hoveredRef.current) return DRIFT_PER_SECOND * 0.2;
    return DRIFT_PER_SECOND;
  }

  function startLoop() {
    if (frameRef.current !== null || !visibleRef.current || document.hidden) return;
    const tick = (now: number) => {
      const previous = lastFrameRef.current ?? now;
      lastFrameRef.current = now;
      const elapsed = Math.min((now - previous) / 1000, 0.05);

      const tween = tweenRef.current;
      if (tween) {
        const progress = Math.min(1, (now - tween.startedAt) / tween.duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        angleRef.current = tween.from + (tween.to - tween.from) * eased;
        if (progress >= 1) tweenRef.current = null;
      } else if (!reducedRef.current && !dragRef.current) {
        let target = getTargetSpeed();
        if (flickResetRef.current !== null) {
          if (now >= flickResetRef.current) {
            flickResetRef.current = null;
          } else {
            target = DRIFT_PER_SECOND;
          }
        }
        const tau = flickResetRef.current !== null ? 1.1 : hoveredRef.current ? 0.4 : 0.35;
        const easing = 1 - Math.exp(-elapsed / tau);
        speedRef.current += (target - speedRef.current) * easing;
        angleRef.current += speedRef.current * elapsed;
      }

      renderWheel(angleRef.current);
      if (reducedRef.current && !tweenRef.current && !dragRef.current) {
        frameRef.current = null;
        lastFrameRef.current = null;
        return;
      }
      frameRef.current = requestAnimationFrame(tick);
    };
    frameRef.current = requestAnimationFrame(tick);
  }

  useEffect(() => {
    startLoop();
  }, []);

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    pressedRef.current = true;
    speedRef.current = 0;
    dragRef.current = {
      x: event.clientX,
      y: event.clientY,
      angle: angleRef.current,
      dragging: false,
      capture: false,
    };
    pointerSamplesRef.current = [{ time: performance.now(), angle: angleRef.current }];
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.dragging) {
      if (Math.abs(dx) < 6 || Math.abs(dy) > Math.abs(dx)) return;
      drag.dragging = true;
      drag.capture = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      setShowHint(false);
    }
    const width = stageRef.current?.getBoundingClientRect().width ?? 360;
    const angle = drag.angle - dx / (width * 0.16);
    angleRef.current = angle;
    const now = performance.now();
    pointerSamplesRef.current.push({ time: now, angle });
    pointerSamplesRef.current = pointerSamplesRef.current.filter((sample) => now - sample.time <= 100);
    renderWheel(angle);
  };

  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    pressedRef.current = false;
    dragRef.current = null;
    if (!drag) return;
    if (drag.dragging) {
      ignoreClickRef.current = true;
      window.setTimeout(() => { ignoreClickRef.current = false; }, 350);
      if (drag.capture && event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
      if (!reducedRef.current) {
        const samples = pointerSamplesRef.current;
        if (samples.length >= 2) {
          const first = samples[0];
          const last = samples[samples.length - 1];
          const seconds = Math.max((last.time - first.time) / 1000, 0.01);
          speedRef.current = (last.angle - first.angle) / seconds;
          const maxSpeed = DRIFT_PER_SECOND * 8;
          speedRef.current = Math.max(-maxSpeed, Math.min(maxSpeed, speedRef.current));
          flickResetRef.current = performance.now() + 2500;
        } else {
          speedRef.current = DRIFT_PER_SECOND;
        }
      } else {
        speedRef.current = 0;
      }
    } else {
      setShowHint(false);
    }
  };

  const moveOnePiece = (direction: -1 | 1) => {
    if (reducedRef.current) {
      angleRef.current = mod(angleRef.current + direction, items.length);
      renderWheel(angleRef.current);
      return;
    }
    const from = angleRef.current;
    const to = from + direction;
    tweenRef.current = { from, to, startedAt: performance.now(), duration: 600 };
  };

  const onWheelKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      moveOnePiece(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      moveOnePiece(1);
    } else if (event.key === " ") {
      event.preventDefault();
      keyboardPausedRef.current = !keyboardPausedRef.current;
      setManuallyPaused(keyboardPausedRef.current);
    }
  };

  const togglePause = () => {
    keyboardPausedRef.current = !keyboardPausedRef.current;
    setManuallyPaused(keyboardPausedRef.current);
  };

  const front = items[frontIndex];

  return (
    <div
      className="hero-wheel isolate"
      role="region"
      aria-roledescription="carousel"
      aria-label="Featured pieces"
      tabIndex={0}
      onKeyDown={onWheelKeyDown}
      onMouseEnter={() => { hoveredRef.current = true; }}
      onMouseLeave={() => { hoveredRef.current = false; }}
      onFocus={() => { focusedRef.current = true; speedRef.current = 0; }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          focusedRef.current = false;
        }
      }}
    >
      <div
        ref={stageRef}
        className={`hero-wheel-stage${ready ? " is-ready" : ""}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onClickCapture={(event) => {
          setShowHint(false);
          if (ignoreClickRef.current) {
            event.preventDefault();
            event.stopPropagation();
          }
        }}
      >
        <div className="hero-wheel-ring" aria-hidden="true" />
        {items.map((item, index) => (
          <Link
            key={item.id}
            ref={(element) => { itemRefs.current[index] = element; }}
            href={item.href}
            aria-label={`${item.name}${item.color ? `, ${item.color}` : ""}, ${index + 1} of ${items.length}`}
            aria-current={index === frontIndex ? "true" : undefined}
            draggable={false}
            className="hero-wheel-chip"
          >
            <span className="hero-wheel-contact" aria-hidden="true" />
            <Image
              src={item.cutoutSrc}
              alt=""
              fill
              priority={index < 3}
              sizes="240px"
              draggable={false}
              className="hero-wheel-image"
            />
          </Link>
        ))}
      </div>

      {front && (
        <div className="hero-wheel-caption" aria-live="off" key={frontIndex}>
          <span className="hero-wheel-name">
            {front.name}{front.color && <span className="hero-wheel-color"> · {front.color}</span>}
          </span>
          {front.price > 0 && <span className="hero-wheel-price">{formatPeso(front.price)}</span>}
          <Link href={front.href} className="hero-wheel-view">View piece</Link>
        </div>
      )}
      <button
        type="button"
        className="hero-wheel-pause"
        aria-label={manuallyPaused ? "Resume wheel" : "Pause wheel"}
        onClick={togglePause}
      >
        {manuallyPaused ? <Play size={18} aria-hidden /> : <Pause size={18} aria-hidden />}
      </button>
      {showHint && <p className="hero-wheel-hint" aria-hidden="true">Drag to spin</p>}
    </div>
  );
}
