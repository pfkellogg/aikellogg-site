// WifiHere.jsx: FM-1 Big Screen over Wi-Fi is released (#/wifi): Mac, Windows, Linux 1.4.19 and Android 1.7.13.
import { Ver } from "../components/AppVersion.jsx";

const DESK = "https://github.com/pfkellogg/fm1-big-screen/releases/latest";
const ANDROID = "https://github.com/pfkellogg/fm1-big-screen-android/releases/latest";
const FW = "https://github.com/pfkellogg/fm1-base-wifi/releases/tag/classical-wifi-1.2";

export default function WifiHere() {
  return (
    <div className="detail sa">
      <p className="kicker">FM-1 Big Screen <Ver app="desktop" /> · Android <Ver app="android" /></p>
      <h1>
        Wi-Fi is <span className="sa-green">here</span>
      </h1>
      <p className="lead">
        Unbuckle your seat belts: the FM-1's screen now comes to your computer or tablet over Wi-Fi, with no cable. The
        FM-1 makes its own little network, so there's no router to set up. Walk around, sit on the couch, and make beats.
      </p>
      <p>
        <a className="btn" href={DESK}>Get FM-1 Big Screen <Ver app="desktop" /> (Mac, Windows, Linux)</a>{" "}
        <a className="btn" href={ANDROID}>Android <Ver app="android" /></a>
      </p>

      <h2>How to connect</h2>
      <ol>
        <li>
          Put a firmware with Wi-Fi on the FM-1. For now that's <a href={FW}>Big Screen Classical Wi-Fi 1.2</a> (free).
          Wi-Fi comes to the other Big Screen firmwares next.
        </li>
        <li>
          <b>Hold PLAY on the FM-1 for 2 seconds.</b> Its screen shows its network's name (FM1- and four letters) and its
          password.
        </li>
        <li>Join that network on your computer or tablet, with that password.</li>
        <li>
          Open FM-1 Big Screen. When it asks, <b>hold PLAY again for 2 seconds</b>: that lets this computer in. No one
          else on the network can see or play your FM-1 unless you let them in at the FM-1.
        </li>
      </ol>

      <h2>Always know how you're connected</h2>
      <p>
        A small light under the bug button, at the top right, always says how the FM-1 is linked: <b>USB</b> (gold),{" "}
        <b>Wi-Fi</b> (green) or <b>BT</b> (blue). With the cable plugged in and the FM-1's network joined too, it says{" "}
        <b>USB</b> and <b>Wi-Fi ready</b>: the cable wins, and when you unplug it, Wi-Fi takes over within about 10
        seconds.
      </p>
      <p>
        <b>About the knobs:</b> in the app, the FM-1's four knobs at the top right sit 2 by 2, to give the big screen more
        room. On the real FM-1 they're one row of four.
      </p>
      <p>
        <b>Windows:</b> new and not yet tried on a real Windows PC. The first time, allow FM-1 Big Screen through the
        firewall when Windows asks. Tell me how it goes.
      </p>

      <h2>A team effort</h2>
      <p>
        Thank you to <b>Charles Vestal</b>, whose fm1-base the firmware is built on and who merged the Wi-Fi remote
        (fm1-base #132), and to <b>Henri David</b>, whose Wi-Fi it uses. This is a big moment for the FM-1: no more tether.
      </p>
    </div>
  );
}
