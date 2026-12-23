// QrCode.jsx: a QR code as an SVG, drawn from qrcode.js (the port of the Certificate ID & QR Verifier's PHP encoder).
import { useMemo } from "react";
import { qrMatrix, qrSvgPath } from "./qrcode.js";

export default function QrCode({ text, label = "Certificate verification QR code", className }) {
  const m = useMemo(() => qrMatrix(text), [text]);
  if (!m) return null;
  const n = m.length + 8;
  return (
    <svg className={className} viewBox={`0 0 ${n} ${n}`} role="img" aria-label={label} shapeRendering="crispEdges">
      <rect width={n} height={n} fill="#fff" />
      <path d={qrSvgPath(m)} fill="#000" />
    </svg>
  );
}
