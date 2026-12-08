// Fm1BigScreen.jsx: everything for the M-VAVE FM-1 in one place (the home page's "FM-1 Big Screen" door).
import Fm1Cards from "../components/Fm1Cards.jsx";

export default function Fm1BigScreen() {
  return (
    <div className="home">
      <p className="kicker">M-VAVE FM-1</p>
      <h1>FM-1 Big Screen</h1>
      <p className="lead">The FM-1's tiny screen, big: apps for Mac, Windows, Linux and Android, over 180 Big Screen firmwares, sounds you can play in your browser, and guides.</p>
      <div className="cards">
        <Fm1Cards />
      </div>
      <p className="support">
        Support the Patrick Kellogg Foundation for the Performing Arts: <a href="https://ko-fi.com/aikellogg">ko-fi.com/aikellogg</a>
      </p>
    </div>
  );
}
