"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";

export interface SlidingNavItem {
  key: string;
  label: string;
  href?: string;
}

/**
 * Horizontal taskbar/menu with an elastic pill that physically stretches and
 * glides smoothly from the active or previously hovered option to the next.
 */
export function SlidingTaskbar({
  items,
  activeKey,
  onSelect,
  variant = "warm",
  className = "",
}: {
  items: SlidingNavItem[];
  activeKey: string;
  onSelect?: (key: string) => void;
  variant?: "warm" | "clay" | "emerald";
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Record<string, HTMLElement | null>>({});
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [indicator, setIndicator] = useState<{
    left: number;
    top: number;
    width: number;
    height: number;
    stretching: boolean;
    ready: boolean;
  }>({ left: 0, top: 0, width: 0, height: 0, stretching: false, ready: false });

  const targetKey = hoveredKey ?? activeKey;

  const updateIndicator = useCallback((key: string, animateStretch: boolean) => {
    const el = key ? itemRefs.current[key] : null;
    const container = containerRef.current;
    if (!el || !container) {
      setIndicator((prev) =>
        prev.width === 0
          ? prev
          : { left: 0, top: 0, width: 0, height: 0, stretching: false, ready: prev.ready }
      );
      return;
    }

    const nextLeft = el.offsetLeft;
    const nextTop = el.offsetTop;
    const nextWidth = el.offsetWidth;
    const nextHeight = el.offsetHeight;

    setIndicator((prev) => {
      if (
        prev.left === nextLeft &&
        prev.top === nextTop &&
        prev.width === nextWidth &&
        prev.height === nextHeight &&
        prev.ready
      ) {
        return prev;
      }
      return {
        left: nextLeft,
        top: nextTop,
        width: nextWidth,
        height: nextHeight,
        stretching: animateStretch && prev.ready && prev.width > 0,
        ready: true,
      };
    });
  }, []);

  useEffect(() => {
    const raf = requestAnimationFrame(() => updateIndicator(targetKey, true));
    const t = setTimeout(() => {
      setIndicator((prev) => (prev.stretching ? { ...prev, stretching: false } : prev));
    }, 420);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(t);
    };
  }, [targetKey, items, updateIndicator]);

  useEffect(() => {
    const onResize = () => updateIndicator(targetKey, false);
    window.addEventListener("resize", onResize);
    const observer =
      typeof ResizeObserver !== "undefined" && containerRef.current
        ? new ResizeObserver(() => updateIndicator(targetKey, false))
        : null;
    if (observer && containerRef.current) {
      observer.observe(containerRef.current);
    }
    return () => {
      window.removeEventListener("resize", onResize);
      observer?.disconnect();
    };
  }, [targetKey, updateIndicator]);

  const pillColor =
    variant === "clay"
      ? "bg-[#c85a17] shadow-md"
      : variant === "emerald"
        ? "bg-[#0f6d52] shadow-md"
        : "bg-[#f2ebe0] border border-[#e4ddd1]";

  const activeTextColor =
    variant === "clay" || variant === "emerald"
      ? "text-white"
      : "text-[#13202e]";

  return (
    <div
      ref={containerRef}
      onMouseLeave={() => setHoveredKey(null)}
      className={`relative inline-flex flex-wrap items-center gap-1 rounded-2xl p-1 ${
        variant === "warm" ? "bg-white/70 border border-[#e4ddd1]" : "bg-[#f2ebe0]/75 border border-[#e4ddd1]"
      } ${className}`}
    >
      {/* Slow-motion Elastic Stretching Pill supporting single-row & multi-row layouts */}
      {indicator.width > 0 && indicator.height > 0 && (
        <span
          aria-hidden="true"
          style={{
            left: 0,
            top: 0,
            width: `${indicator.width}px`,
            height: `${indicator.height}px`,
            transform: `translate3d(${indicator.left}px, ${indicator.top}px, 0) scaleX(${indicator.stretching ? 1.16 : 1}) scaleY(${indicator.stretching ? 0.94 : 1})`,
            transition:
              "transform 620ms cubic-bezier(0.22, 1.18, 0.36, 1), width 620ms cubic-bezier(0.22, 1.18, 0.36, 1), height 520ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
          className={`pointer-events-none absolute rounded-xl will-change-transform ${pillColor}`}
        />
      )}

      {items.map((item) => {
        const isCurrent = targetKey === item.key;
        const sharedClass = `relative z-10 rounded-xl px-4 py-2 text-sm font-bold transition-colors duration-500 whitespace-nowrap ${
          isCurrent ? activeTextColor : "text-[#4a5565] hover:text-[#13202e]"
        }`;

        if (item.href) {
          return (
            <Link
              key={item.key}
              href={item.href}
              ref={(node) => {
                itemRefs.current[item.key] = node;
              }}
              onMouseEnter={() => setHoveredKey(item.key)}
              onFocus={() => setHoveredKey(item.key)}
              onClick={() => onSelect?.(item.key)}
              className={sharedClass}
            >
              {item.label}
            </Link>
          );
        }

        return (
          <button
            key={item.key}
            type="button"
            ref={(node) => {
              itemRefs.current[item.key] = node;
            }}
            onMouseEnter={() => setHoveredKey(item.key)}
            onFocus={() => setHoveredKey(item.key)}
            onClick={() => onSelect?.(item.key)}
            className={sharedClass}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
