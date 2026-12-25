export function RadarChart({ scores, compare, size = 220 }) {
  const categories = Object.keys(scores);
  const n = categories.length;
  const cx = size / 2, cy = size / 2;
  const r = size * 0.38;
  const levels = [1, 2, 3, 4, 5];
  const angle = (i) => (Math.PI * 2 * i) / n - Math.PI / 2;
  const point = (i, val) => ({
    x: cx + r * (val / 5) * Math.cos(angle(i)),
    y: cy + r * (val / 5) * Math.sin(angle(i))
  });
  const gridPoints = (level) => categories.map((_, i) => point(i, level)).map(p => `${p.x},${p.y}`).join(" ");
  const dataPoints = categories.map((k, i) => point(i, scores[k]));
  const dataPath = dataPoints.map((p, i) => `${i === 0 ? "M" : "L"}${p.x},${p.y}`).join(" ") + "Z";
  const labels = { hip_flexors: "Hoftebøjer", hamstrings: "Baglår", hip_rotators: "Hofte-rot.", thoracic: "Øvre ryg", shoulders: "Skuldre", ankles: "Ankler", squat_mobility: "Squat", lower_back: "Lænde" };
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {levels.map(l => <polygon key={l} points={gridPoints(l)} fill="none" stroke="rgba(78,205,196,0.15)" strokeWidth="1" />)}
      {categories.map((_, i) => { const p = point(i, 5); return <line key={i} x1={cx} y1={cy} x2={p.x} y2={p.y} stroke="rgba(78,205,196,0.2)" strokeWidth="1" />; })}
      {compare && <path d={categories.map((k, i) => { const p = point(i, compare[k] || 1); return `${i === 0 ? "M" : "L"}${p.x},${p.y}`; }).join(" ") + "Z"} fill="none" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="4,3" />}
      <path d={dataPath} fill="rgba(78,205,196,0.25)" stroke="#4ECDC4" strokeWidth="2" />
      {dataPoints.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={4} fill="#4ECDC4" />)}
      {categories.map((k, i) => { const p = point(i, 5.7); return <text key={i} x={p.x} y={p.y} textAnchor="middle" dominantBaseline="central" fontSize="8.5" fill="#94a3b8" fontFamily="Inter, sans-serif">{labels[k] || k}</text>; })}
    </svg>
  );
}

