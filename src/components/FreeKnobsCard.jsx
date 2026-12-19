// FreeKnobsCard.jsx: the green download card of FM-1 Knobs, free with FM-1 Big Screen since 2026-12-18 (it was $15 once).
// One zip for Live, FL Studio and GarageBand/Logic, on the FM-1 Big Screen 1.3.62 release.
export const KNOBS_ZIP = "https://github.com/pfkellogg/fm1-big-screen/releases/download/v1.3.62/FM-1-Knobs.zip";

export default function FreeKnobsCard({ compact }) {
  return (
    <div className={"sa-buy" + (compact ? " sa-buy--compact" : "")}>
      <div className="sa-buy-price">
        <span className="sa-buy-amount">Free</span>
        <span className="sa-buy-per">with FM-1 Big Screen</span>
      </div>
      <div className="sa-buy-text">
        <p className="sa-buy-heart">FM-1 Knobs used to cost $15. Now it comes with FM-1 Big Screen, at no charge.</p>
        <p className="sa-buy-small">
          One download for Ableton Live (10, 11, 12), FL Studio and GarageBand. Steps inside, in "READ ME FIRST".
          Like it? <a href="https://ko-fi.com/aikellogg" target="_blank" rel="noopener noreferrer">Support the Patrick Kellogg Foundation for the Performing Arts</a>.
        </p>
      </div>
      <a className="sa-buy-btn" href={KNOBS_ZIP}>
        Download FM-1 Knobs (free)
      </a>
    </div>
  );
}
