// BuyCard.jsx: the green $129 buy card of a premium plugin. Every purchase goes to the Patrick Kellogg Foundation
// for the Performing Arts (through its Ko-fi page). The plugin, its updates and support come by email.
import Contact from "./Contact.jsx";

export const BUY = "https://ko-fi.com/aikellogg";
export const PRICE = "$129";

export default function BuyCard({ name, compact, price = PRICE, per = "a year, per site", what = "The plugin, its updates and support come to your email." }) {
  return (
    <div className={"sa-buy" + (compact ? " sa-buy--compact" : "")}>
      <div className="sa-buy-price">
        <span className="sa-buy-amount">{price}</span>
        <span className="sa-buy-per">{per}</span>
      </div>
      <div className="sa-buy-text">
        <p className="sa-buy-heart">♥ Every purchase goes to the <b>Patrick Kellogg Foundation for the Performing Arts</b>.</p>
        <p className="sa-buy-small">
          Pay on the Foundation's Ko-fi page ({price}, or more if you like) and write "{name}" in the message. {what} Questions first? <Contact label="Contact me" subject={name} />.
        </p>
      </div>
      <a className="sa-buy-btn" href={BUY} target="_blank" rel="noopener noreferrer">
        Buy it · support the Foundation
      </a>
    </div>
  );
}
