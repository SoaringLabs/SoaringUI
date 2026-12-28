'use client'

/**
 * Geometric SVG primitives matching SoaringUI's Lua vector drawing system (Drawing.lua).
 * Replaces raw Unicode symbols so every glyph sits dead-center across all OS/font stacks.
 */

export function CheckGlyph({ size = 10, checked = false }) {
  return (
    <svg
      className="glyph glyph-check"
      data-checked={checked ? 'true' : 'false'}
      width={size}
      height={size}
      viewBox="0 0 12 12"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M2.2 6.2L4.9 8.9L9.8 3.3"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/**
 * Morphable chevron mirroring Lua `updateChevronGeometry(progress)`:
 * folds cleanly through horizontal without shifting its visual center.
 */
export function ChevronGlyph({ size = 10, progress = 0 }) {
  const s = 1 - 2 * progress
  const outer = +(6 - 2.2 * s).toFixed(2)
  const inner = +(6 + 2.2 * s).toFixed(2)
  return (
    <svg
      className="glyph glyph-chevron"
      width={size}
      height={size}
      viewBox="0 0 12 12"
      fill="none"
      aria-hidden="true"
    >
      <path
        d={`M2.4 ${outer}L6 ${inner}L9.6 ${outer}`}
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function CloseGlyph({ size = 10 }) {
  return (
    <svg
      className="glyph"
      width={size}
      height={size}
      viewBox="0 0 12 12"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M2.6 2.6L9.4 9.4M9.4 2.6L2.6 9.4"
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function SearchGlyph({ size = 12 }) {
  return (
    <svg
      className="glyph"
      width={size}
      height={size}
      viewBox="0 0 14 14"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="6" cy="6" r="3.75" stroke="currentColor" strokeWidth="1.35" />
      <path
        d="M8.9 8.9L12.1 12.1"
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function SortGlyph({ direction }) {
  return (
    <svg
      className="glyph glyph-sort"
      data-dir={direction || 'none'}
      width="10"
      height="10"
      viewBox="0 0 10 10"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M2.2 6.3L5 3.5L7.8 6.3"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function CornerTicks() {
  return (
    <span className="corner-ticks" aria-hidden="true">
      <i className="ct-tl" />
      <i className="ct-tr" />
      <i className="ct-bl" />
      <i className="ct-br" />
    </span>
  )
}

export function RoleGlyph({ role = 'HEALER', size = 16 }) {
  if (role === 'TANK') {
    return (
      <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <path
          d="M10 2.4L16.2 4.8V9.6C16.2 13.5 13.5 16.4 10 17.8C6.5 16.4 3.8 13.5 3.8 9.6V4.8L10 2.4Z"
          fill="currentColor"
          fillOpacity="0.18"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path d="M10 4.6V15.4" stroke="currentColor" strokeWidth="1.1" strokeOpacity="0.65" />
      </svg>
    )
  }
  if (role === 'DAMAGER') {
    return (
      <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <path
          d="M15.6 4.4L12.6 10.6L9.4 7.4L15.6 4.4Z"
          fill="currentColor"
          fillOpacity="0.22"
          stroke="currentColor"
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        <path
          d="M11 9L5.4 14.6M4.4 12.2L7.8 15.6M4.4 15.6L5.8 14.2"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
    )
  }
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="M8.2 3.8H11.8V8.2H16.2V11.8H11.8V16.2H8.2V11.8H3.8V8.2H8.2V3.8Z"
        fill="currentColor"
        fillOpacity="0.2"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function ClassGlyph({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="M10 2.5L12.4 7.6L17.5 10L12.4 12.4L10 17.5L7.6 12.4L2.5 10L7.6 7.6L10 2.5Z"
        fill="currentColor"
        fillOpacity="0.2"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <circle cx="10" cy="10" r="1.9" fill="currentColor" />
    </svg>
  )
}

export function ItemGlyph({ size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 3.2C8.4 4.2 5.4 7.5 5.4 11.8C5.4 16.5 8.2 20 12 20.8C15.8 20 18.6 16.5 18.6 11.8C18.6 7.5 15.6 4.2 12 3.2Z"
        fill="currentColor"
        fillOpacity="0.16"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="M12 7.2C14.2 7.2 15.4 9 15.4 11.1C15.4 13.5 13.6 15 11.6 15C9.9 15 8.8 13.8 8.8 12.2C8.8 10.9 9.8 10 11 10C12 10 12.7 10.7 12.7 11.6C12.7 12.4 12.1 12.9 11.4 12.9"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  )
}
