export default function Meter({
  title = "Meter",
  rate = 0,
  size = 200,
  strokeWidth = 18,
  trackColor = "#e8e8e0",
  fillColor = "#189d80",
  tipColor = "#35C0A3",
  textColor = "#2C2C2A",
  labelColor = "#888780",
}) {
  const r = (size - strokeWidth) / 2 - 2;
  const cx = size / 2;
  const cy = size * 0.72;
  const circumference = Math.PI * r;
  const clampedRate = Math.min(100, Math.max(0, rate));
  const dashOffset = circumference - (clampedRate / 100) * circumference;

  const startX = cx - r;
  const endX = cx + r;

  const tipAngle = (clampedRate / 100) * Math.PI;
  const tipStartAngle = tipAngle - 0.14;
  const tipStart = {
    x: cx + r * Math.cos(Math.PI - tipStartAngle),
    y: cy - r * Math.sin(Math.PI - tipStartAngle),
  };
  const tipEnd = {
    x: cx + r * Math.cos(Math.PI - tipAngle),
    y: cy - r * Math.sin(Math.PI - tipAngle),
  };

  const cropTop = r * 0.3;
  const height = cy + strokeWidth / 2 + 4;
  const viewBoxHeight = height - cropTop;

  return (
    <div className="meter" id="box">
      <strong
        style={{
          textAlign: "center",
          margin: 0,
        }}
      >
        {title}
      </strong>
      <svg
        viewBox={`0 ${cropTop} ${size} ${viewBoxHeight}`}
        width="100%" // ← scales horizontally to container
        height="100%" // ← scales vertically to container
        preserveAspectRatio="xMidYMid meet" // ← maintains proportions
        xmlns="http://www.w3.org/2000/svg"
        style={{ display: "block" }} // ← removes inline-block gap
      >
        {/* Track */}
        <path
          d={`M${startX},${cy} A${r},${r} 0 0,1 ${endX},${cy}`}
          fill="none"
          stroke={trackColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />
        {/* Fill */}
        <path
          d={`M${startX},${cy} A${r},${r} 0 0,1 ${endX},${cy}`}
          fill="none"
          stroke={fillColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
        />
        {/* Tip accent */}
        {clampedRate > 5 && tipStartAngle > 0 && (
          <path
            d={`M${tipStart.x},${tipStart.y} A${r},${r} 0 0,1 ${tipEnd.x},${tipEnd.y}`}
            fill="none"
            stroke={tipColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
        )}
        {/* Label */}
        <text
          x={cx}
          y={cy - size * 0.12}
          textAnchor="middle"
          fontSize={size * 0.07}
          fill={labelColor}
          fontFamily="sans-serif"
        >
          Total Score
        </text>
        {/* Score */}
        <text
          x={cx}
          y={cy + size * 0.02}
          textAnchor="middle"
          fontSize={size * 0.14}
          fontWeight="500"
          fontFamily="sans-serif"
          fill={textColor}
        >
          {clampedRate}%
        </text>
      </svg>
    </div>
  );
}
