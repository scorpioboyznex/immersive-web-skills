/**
 * The mark: nine punched pattern-card holes, 3×3, one blue thread through
 * the middle row and out the right edge. Same mark in the favicon, the
 * header, the giant pattern card in the scene, the finale label, the
 * README banner and the OG image — one system, not three pictures.
 */
export default function Logo({
  size = 30,
  tone = "bone",
}: {
  size?: number;
  tone?: "bone" | "ink";
}) {
  const hole = tone === "bone" ? "#EDE8DC" : "#070B12";
  const cells = [16, 32, 48];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role="img"
      aria-label="immersive-web-skills pattern-card mark"
      style={{ flex: "none", display: "block" }}
    >
      <g fill={hole}>
        {cells.map((y) =>
          cells.map((x) =>
            x === 32 && y === 32 ? null : (
              <circle key={`${x}-${y}`} cx={x} cy={y} r="5" />
            ),
          ),
        )}
      </g>
      <rect x="4" y="30" width="58" height="4" fill="#2E7CF6" />
      <circle cx="32" cy="32" r="6" fill="#2E7CF6" />
    </svg>
  );
}
