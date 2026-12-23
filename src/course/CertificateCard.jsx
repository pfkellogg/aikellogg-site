// CertificateCard.jsx: the printable landscape certificate, in the look of Patrick Kellogg's "Certificate ID & QR
// Verifier for LearnDash" (its navy and gold landscape background, a certificate ID and a QR code to the verify page).
import QrCode from "./QrCode.jsx";

const BG = import.meta.env.BASE_URL + "shrub-course/certificate-background.jpg";
export const fmtDate = (s) => new Date(String(s).length === 10 ? s + "T12:00:00" : s).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });

export default function CertificateCard({ c, title, lessons, note, kicker = "Certificate of completion" }) {
  const verify = c.verify || `https://aikellogg.com/#/verify-certificate?id=${c.id}`;
  return (
    <article className="cert" aria-label={`Certificate: ${c.name}, ${title}`}>
      <img className="cert-bg" src={BG} alt="" />
      <p className="cert-kicker">{kicker}</p>
      <p className="cert-title">{title}</p>
      <p className="cert-small cert-certifies">This certifies that</p>
      <p className="cert-name">{c.name}</p>
      <p className="cert-small cert-has">has passed all {lessons} lessons and the timed final exam of</p>
      <p className="cert-course">{c.course}</p>
      <div className="cert-qr"><QrCode text={verify} /></div>
      <div className="cert-left">
        <p><span className="cert-label">Date</span>{fmtDate(c.date)}</p>
        <p><span className="cert-label">Certificate ID</span><b className="cert-id">{c.id}</b></p>
      </div>
      <div className="cert-right">
        <p><span className="cert-label">Course author</span><span className="cert-sign">{c.author}</span></p>
        <p><span className="cert-label">Verify</span>{verify.replace(/^https:\/\//, "")}</p>
      </div>
      <p className="cert-note">{note}</p>
    </article>
  );
}
