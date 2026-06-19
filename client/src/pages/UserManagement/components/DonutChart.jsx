import { useState, useCallback, useEffect } from "react";

const DEFAULT_COLORS = [
  "#35c0a3",
  "#0F6E56",
  "#9FE1CB",
  "#5DCAA7",
  "#085041",
  "#B5D4F4",
  "#378ADD",
  "#D85A30",
];

function polarToXY(cx, cy, r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function buildArc(cx, cy, r, startDeg, endDeg, thickness) {
  const inner = r - thickness;
  const s1 = polarToXY(cx, cy, r, startDeg);
  const e1 = polarToXY(cx, cy, r, endDeg);
  const s2 = polarToXY(cx, cy, inner, endDeg);
  const e2 = polarToXY(cx, cy, inner, startDeg);
  const large = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${s1.x} ${s1.y} A ${r} ${r} 0 ${large} 1 ${e1.x} ${e1.y} L ${s2.x} ${s2.y} A ${inner} ${inner} 0 ${large} 0 ${e2.x} ${e2.y} Z`;
}

// --- DonutChart ---
// Props:
//   data      (array)   - [{ id, label, count, portion }]
//   colors    (array)   - optional hex color array
//   size      (number)  - SVG diameter in px (default 200)
//   thickness (number)  - arc thickness in px (default 28)
//   gap       (number)  - gap between segments in degrees (default 2.5)

export default function DonutChart({
  data = [],
  colors = DEFAULT_COLORS,
  size = 240,
  thickness = 32,
  gap = 2.5,
}) {
  const [highlight, setHighlight] = useState(-1);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 640);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 640);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleEnter = useCallback((i) => setHighlight(i), []);
  const handleLeave = useCallback(() => setHighlight(-1), []);

  const total = data.reduce((s, d) => s + d.count, 0);
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - 4;

  const arcs = [];
  let cursor = 0;
  data.forEach((item, i) => {
    const sweep = (item.portion / 100) * 360;
    const start = cursor + gap / 2;
    const end = cursor + sweep - gap / 2;
    cursor += sweep;
    arcs.push({ item, i, d: buildArc(cx, cy, r, start, end, thickness) });
  });

  return (
    <div
      style={{
        maxWidth: "100%",
        padding: isMobile ? "0.5rem 0" : "1rem 32px",
        margin: "auto",
        width: "100%",
        boxSizing: "border-box"
      }}
    >
      <div style={{ 
        display: "flex", 
        flexDirection: isMobile ? "column" : "row",
        alignItems: "center", 
        gap: isMobile ? 32 : 100, 
        justifyContent: "center" 
      }}>
        {/* Donut SVG */}
        <div
          style={{
            position: "relative",
            flexShrink: 0,
            width: isMobile ? 180 : size,
            height: isMobile ? 180 : size,
          }}
        >
          <svg 
            width={isMobile ? 180 : size} 
            height={isMobile ? 180 : size} 
            viewBox={`0 0 ${size} ${size}`}
          >
            {arcs.map(({ item, i, d }) => (
              <path
                key={item.id}
                d={d}
                fill={colors[i % colors.length]}
                opacity={highlight === -1 || highlight === i ? 1 : 0.25}
                style={{ cursor: "pointer", transition: "opacity 0.2s" }}
                onMouseEnter={() => handleEnter(i)}
                onMouseLeave={handleLeave}
              />
            ))}
          </svg>
          {/* Center total */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              pointerEvents: "none",
            }}
          >
            <h1
              style={{
                lineHeight: 1,
                margin: 0,
                fontSize: isMobile ? "28px" : "36px",
                fontWeight: 800,
                color: "var(--app-text)"
              }}
            >
              {total}
            </h1>
            <span style={{ fontSize: 13, fontWeight: 700, color: "var(--app-muted)", marginTop: "-2px" }}>
              total
            </span>
          </div>
        </div>

        {/* Legend */}
        <div
          style={{ display: "flex", flexDirection: "column", gap: 8 }}
        >
          {data.map((item, i) => (
            <div
              key={item.id}
              onMouseEnter={() => handleEnter(i)}
              onMouseLeave={handleLeave}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                cursor: "pointer",
                borderRadius: 6,
                padding: "2px 4px",
                opacity: highlight === -1 || highlight === i ? 1 : 0.35,
                transition: "opacity 0.2s",
                background: highlight === i ? "var(--app-primary-soft)" : "transparent",
              }}
            >
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: "50%",
                  flexShrink: 0,
                  background: colors[i % colors.length],
                }}
              />
              <span
                style={{ 
                  fontSize: 14, 
                  color: "var(--app-text)", 
                  fontWeight: 500, 
                  minWidth: isMobile ? 120 : 180 
                }}
              >
                {item.label}
              </span>
              <span
                style={{
                  fontSize: 14,
                  fontWeight: 700,
                  color: "var(--app-primary)",
                  minWidth: 48,
                  textAlign: "right",
                }}
              >
                {item.portion.toFixed(1)}%
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
