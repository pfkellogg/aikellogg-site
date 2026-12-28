// Fm1Rescue.jsx: FM-1 Rescue (#/fm1-rescue): help someone far away bring back an FM-1 that does not start.
import Video from "../components/Video.jsx";

const REPO = "https://github.com/pfkellogg/fm1-rescue";
const GET = REPO + "/releases/download/v0.1.0/";
const BIG = { fontSize: "1.4rem", fontWeight: 700, padding: "18px 28px", display: "inline-block", margin: "0 16px 12px 0", background: "#ffd21f", color: "#000", borderRadius: 14, textDecoration: "none" };
const VIDEO = "LJB4d6FQ4LI";

export default function Fm1Rescue() {
  return (
    <div className="lab">
      <h1>FM-1 <span className="y">Rescue</span></h1>
      <p className="lead">
        A bad update can leave an M-VAVE FM-1 with a black screen. Many can be brought back, and now somebody who
        knows how can help you <b>from far away</b>. Free, for Mac and Windows.
      </p>
      <p className="note">
        <b>Use it only if your FM-1 is bricked.</b> It is new: it passed its tests on pretend FM-1s, and has <b>not yet been
        tried on a real bricked one</b>. You use it at your own risk, with no warranty and no liability. But if your unit is
        thick as a brick, what do you have to lose? If your FM-1 works, leave it alone and press Practice instead.
      </p>
      <p>
        <a style={BIG} href={GET + "FM-1-Rescue-mac.zip"}>Download for Mac</a>
        <a style={BIG} href={GET + "FM-1-Rescue-windows.exe"}>Download for Windows</a>
      </p>
      <p>Beta 0.1.0, free. <a href={REPO}>See the code on GitHub</a> · <a href={REPO + "/releases"}>All versions</a></p>
      {VIDEO && <Video id={VIDEO} title="FM-1 Rescue" caption="A whole rescue, step by step." />}

      <h2>Open it the first time</h2>
      <ul>
        <li><b>Mac:</b> open the zip file, then open FM-1 Rescue. The Mac stops it the first time, because it is not signed by Apple.
          Open <b>System Settings</b>, then <b>Privacy &amp; Security</b>. Scroll down, press <b>Open Anyway</b>, and open the app again.</li>
        <li><b>Windows:</b> open the file. If Windows stops it, press <b>More info</b>, then <b>Run anyway</b>.</li>
      </ul>

      <h2>If your FM-1 is broken</h2>
      <ol>
        <li>Open FM-1 Rescue. Press <b>My FM-1 is broken</b>.</li>
        <li>Read the code to the person who helps you. Give it only to somebody you know.</li>
        <li>Their name comes up. Press <b>YES, let them in</b>.</li>
        <li>Plug the FM-1 into the computer with its USB cable, and switch it on. Its screen can stay black.</li>
        <li>Your helper asks to look at it. Press <b>YES, look at it</b>. If the computer asks for its password, type it there, and never tell it to anybody.</li>
        <li>Your helper asks to repair it. Press <b>YES, repair it</b>. Do not unplug it or switch it off.</li>
        <li>When it says <b>Repaired</b>: unplug the cable, switch the FM-1 off, count to 5, switch it on, and plug the cable in again.</li>
      </ol>

      <h2>If you are the helper</h2>
      <ol>
        <li>Open FM-1 Rescue on your own computer. Press <b>I am helping someone</b>.</li>
        <li>Type your first name and their code. Press <b>Connect</b>.</li>
        <li>When they let you in and the FM-1 is plugged in, press <b>1. Look at the FM-1</b>. You see what is wrong.</li>
        <li>Press <b>2. Repair it</b>, and wait for their YES.</li>
      </ol>
      <p>Want to try it first? Press <b>Practice</b>: it has a pretend FM-1 inside.</p>

      <h2>Is it safe?</h2>
      <ul>
        <li>The helper can only <b>ask</b> for two things: look, and repair. The owner says YES or NO to each one.</li>
        <li>The helper cannot see the owner's screen or files, cannot send a file, and cannot write their own messages.</li>
        <li>Before a repair, a full copy of the FM-1 is saved on the owner's computer.</li>
        <li>The repair puts back M-VAVE's official firmware, V15, and checks all of it. It runs on the owner's computer, so it goes on even if the internet stops.</li>
      </ul>

      <h2>When it cannot help</h2>
      <ul>
        <li><b>The computer sees nothing at all.</b> First try another USB cable: some only charge. If there is still nothing, the FM-1 needs
          the <a href="https://github.com/kurogedelic/FM-1-transporter">FM-1 Transporter</a>, a small board with three wires.</li>
        <li><b>A broken part</b> (the USB socket, the battery, the chip) needs a repair shop.</li>
      </ul>
      <p className="note">
        Not affiliated with M-VAVE. The part that talks to the FM-1 comes
        from <a href="https://github.com/jvitkauskas/m-flasher">M-Flasher</a> by Julius Vitkauskas (MIT), which follows Andrey
        Grigoryev's <a href="https://github.com/kagaimiq/jl-uboot-tool">jl-uboot-tool</a>. Thanks also
        to <a href="https://github.com/Quixotic7/MvaveFM1Unbricker">MvaveFM1Unbricker</a> and its guides. If you need no helper, use M-Flasher itself.
      </p>
    </div>
  );
}
