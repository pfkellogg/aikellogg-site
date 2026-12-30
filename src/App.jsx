// App.jsx: aikellogg.com, a single-page site. HashRouter: GitHub Pages serves one file, so pages live after "#"
// (aikellogg.com/#/flute-lab) and every link works, even opened fresh.
import { HashRouter, Navigate, NavLink, Route, Routes } from "react-router-dom";
import Home from "./pages/Home.jsx";
import FluteLab from "./pages/FluteLab.jsx";
import ViewerForH5P from "./pages/ViewerForH5P.jsx";
import MarkCompleteGate from "./pages/MarkCompleteGate.jsx";
import CertificateVerifier from "./pages/CertificateVerifier.jsx";
import SecureAnswers from "./pages/SecureAnswers.jsx";
import SpacedRepetition from "./pages/SpacedRepetition.jsx";
import SummitGamification from "./pages/SummitGamification.jsx";
import GatingScoring from "./pages/GatingScoring.jsx";
import Fm1Knobs from "./pages/Fm1Knobs.jsx";
import Fm1KnobsFl from "./pages/Fm1KnobsFl.jsx";
import Fm1KnobsGb from "./pages/Fm1KnobsGb.jsx";
import SampleMaker from "./pages/SampleMaker.jsx";
import KidsGroups from "./pages/KidsGroups.jsx";
import EnhancedSurveys from "./pages/EnhancedSurveys.jsx";
import VideoNotes from "./pages/VideoNotes.jsx";
import EnhancedDashboard from "./pages/EnhancedDashboard.jsx";
import LmsPlugins from "./pages/LmsPlugins.jsx";
import Fm1BigScreen from "./pages/Fm1BigScreen.jsx";
import NewLook from "./pages/NewLook.jsx";
import WifiHere from "./pages/WifiHere.jsx";
import Elearning from "./pages/Elearning.jsx";
import Hire from "./pages/Hire.jsx";
import MakeBigScreen from "./pages/MakeBigScreen.jsx";
import FixYourFirmware from "./pages/FixYourFirmware.jsx";
import Shrink from "./pages/Shrink.jsx";
import Debugger from "./pages/Debugger.jsx";
import LendFm1 from "./pages/LendFm1.jsx";
import Fm1Rescue from "./pages/Fm1Rescue.jsx";
import Smk37 from "./pages/Smk37.jsx";
import Play from "./pages/Play.jsx";
import SimplyTheBest from "./pages/SimplyTheBest.jsx";
import Fmmy from "./pages/Fmmy.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Disasm from "./pages/Disasm.jsx";
import Guide from "./pages/Guide.jsx";
import Ratings from "./pages/Ratings.jsx";
import ScreenProtocols from "./pages/ScreenProtocols.jsx";
import ShrubCourse from "./pages/ShrubCourse.jsx";
import SloopCourse from "./pages/SloopCourse.jsx";
import S1vaveCourse from "./pages/S1vaveCourse.jsx";
import InfektCourse from "./pages/InfektCourse.jsx";
import SerumCourse from "./pages/SerumCourse.jsx";
import FirmwareCourse from "./pages/FirmwareCourse.jsx";
import Academy from "./pages/Academy.jsx";
import AcademyTry from "./pages/AcademyTry.jsx";
import AcademyTest from "./pages/AcademyTest.jsx";
import AcademyCalibrate from "./pages/AcademyCalibrate.jsx";
import VerifyCertificate from "./pages/VerifyCertificate.jsx";
import Contact from "./components/Contact.jsx";

// A static page outside the React app (public/...): go there.
function GoTo({ href }) {
  window.location.replace(href);
  return null;
}

export default function App() {
  return (
    <HashRouter>
      <header className="top">
        <NavLink to="/" className="brand">AIKellogg</NavLink>
        <nav>
          <NavLink to="/">Home</NavLink>
          <NavLink to="/make-big-screen">Big Screen FWs</NavLink>
          <NavLink to="/dashboard">Dashboard</NavLink>
          <NavLink to="/guide/1">Guide</NavLink>
          <NavLink to="/fix-your-firmware">Fix your firmware</NavLink>
          <NavLink to="/fm1-rescue">FM-1 Rescue</NavLink>
          <NavLink to="/smk37">SMK-37</NavLink>
          <NavLink to="/screen-protocols">3 Ways Out</NavLink>
          <NavLink to="/squeeze">FM-1 Squeeze</NavLink>
          <NavLink to="/fm1-debugger">FM-1 Debugger</NavLink>
          <NavLink to="/fmmy">FMMYs</NavLink>
          <NavLink to="/play">Play</NavLink>
          <NavLink to="/academy">FM-1 Academy</NavLink>
          <NavLink to="/flute-lab">Flute Lab</NavLink>
          <NavLink to="/lms-plugins">LMS Plugins</NavLink>
          <NavLink to="/ratings">Ratings</NavLink>
          <NavLink to="/elearning">eLearning</NavLink>
          <NavLink to="/hire" className="nav-hire">Hire me</NavLink>
          <Contact className="nav-contact" />
        </nav>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/make-big-screen" element={<MakeBigScreen />} />
          <Route path="/bigscreen-fws" element={<MakeBigScreen />} />
          <Route path="/fix-your-firmware" element={<FixYourFirmware />} />
          <Route path="/screen-protocols" element={<ScreenProtocols />} />
          <Route path="/three-ways-out" element={<ScreenProtocols />} />
          <Route path="/squeeze" element={<Shrink />} />
          <Route path="/fm1-debugger" element={<Debugger />} />
          <Route path="/debugger-order" element={<Debugger />} />
          <Route path="/shrink" element={<Shrink />} />
          <Route path="/lend-fm1" element={<LendFm1 />} />
          <Route path="/fm1-rescue" element={<Fm1Rescue />} />
          <Route path="/smk37" element={<Smk37 />} />
          <Route path="/fm1-shrink" element={<Shrink />} />
          <Route path="/fm1-v16-guide" element={<GoTo href="/fm1-v16-guide/" />} />
          <Route path="/gobble" element={<GoTo href="/gobble/" />} />
          <Route path="/classical" element={<GoTo href="/classical/" />} />
          <Route path="/birds" element={<GoTo href="/birds/" />} />
          <Route path="/deep-light" element={<GoTo href="/deep-light/" />} />
          <Route path="/grand-piano" element={<GoTo href="/grand-piano/" />} />
          <Route path="/play" element={<Play />} />
          <Route path="/simply-the-best" element={<SimplyTheBest />} />
          <Route path="/fmmy" element={<Fmmy />} />
          <Route path="/fmmy/:cat" element={<Fmmy />} />
          <Route path="/fammy" element={<Fmmy />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/disassembler" element={<Disasm />} />
          <Route path="/guide" element={<Guide />} />
          <Route path="/guide/:part" element={<Guide />} />
          <Route path="/fm1-dashboard" element={<Dashboard />} />
          <Route path="/flute-lab" element={<FluteLab />} />
          <Route path="/lms-plugins" element={<LmsPlugins />} />
          <Route path="/fm1-big-screen" element={<Fm1BigScreen />} />
          <Route path="/new-look" element={<NewLook />} />
          <Route path="/wifi" element={<WifiHere />} />
          <Route path="/beta" element={<Navigate to="/new-look" replace />} />
          <Route path="/fm1" element={<Navigate to="/fm1-big-screen" replace />} />
          <Route path="/elearning" element={<Elearning />} />
          <Route path="/hire" element={<Hire />} />
          <Route path="/hire-me" element={<Navigate to="/hire" replace />} />
          <Route path="/elearning-solutions" element={<Navigate to="/elearning" replace />} />
          <Route path="/viewer-for-h5p" element={<ViewerForH5P />} />
          <Route path="/mark-complete-gate" element={<MarkCompleteGate />} />
          <Route path="/certificate-verifier" element={<CertificateVerifier />} />
          <Route path="/secure-answers-for-h5p" element={<SecureAnswers />} />
          <Route path="/adaptive-spaced-repetition" element={<SpacedRepetition />} />
          <Route path="/spaced-repetition" element={<Navigate to="/adaptive-spaced-repetition" replace />} />
          <Route path="/summit-gamification" element={<SummitGamification />} />
          <Route path="/summit" element={<Navigate to="/summit-gamification" replace />} />
          <Route path="/kids-groups" element={<KidsGroups />} />
          <Route path="/kids-groups-for-learndash" element={<Navigate to="/kids-groups" replace />} />
          <Route path="/enhanced-surveys" element={<EnhancedSurveys />} />
          <Route path="/enhanced-surveys-for-learndash" element={<Navigate to="/enhanced-surveys" replace />} />
          <Route path="/video-notes" element={<VideoNotes />} />
          <Route path="/video-notes-for-learndash" element={<Navigate to="/video-notes" replace />} />
          <Route path="/enhanced-dashboard" element={<EnhancedDashboard />} />
          <Route path="/enhanced-dashboard-for-learndash" element={<Navigate to="/enhanced-dashboard" replace />} />
          <Route path="/h5p-gating-scoring" element={<GatingScoring />} />
          <Route path="/fm1-knobs" element={<Fm1Knobs />} />
          <Route path="/fm1-knobs-fl" element={<Fm1KnobsFl />} />
          <Route path="/fm1-knobs-gb" element={<Fm1KnobsGb />} />
          <Route path="/sample-maker" element={<SampleMaker />} />
          <Route path="/ratings" element={<Ratings />} />
          <Route path="/academy" element={<Academy />} />
          <Route path="/academy/try" element={<AcademyTry />} />
          <Route path="/academy/test" element={<AcademyTest />} />
          <Route path="/test-your-knowledge" element={<Navigate to="/academy/test" replace />} />
          <Route path="/academy/calibrate" element={<AcademyCalibrate />} />
          <Route path="/try" element={<Navigate to="/academy/try" replace />} />
          <Route path="/fm1-academy" element={<Navigate to="/academy" replace />} />
          <Route path="/shrub-course" element={<ShrubCourse />} />
          <Route path="/shrub-course/:lesson" element={<ShrubCourse />} />
          <Route path="/shrub" element={<Navigate to="/shrub-course" replace />} />
          <Route path="/s1vave-course" element={<S1vaveCourse />} />
          <Route path="/s1vave-course/:lesson" element={<S1vaveCourse />} />
          <Route path="/infekt-course" element={<InfektCourse />} />
          <Route path="/infekt-course/:lesson" element={<InfektCourse />} />
          <Route path="/sloop-course" element={<SloopCourse />} />
          <Route path="/sloop-course/:lesson" element={<SloopCourse />} />
          <Route path="/serum-course" element={<SerumCourse />} />
          <Route path="/serum-course/:lesson" element={<SerumCourse />} />
          <Route path="/firmware-course" element={<FirmwareCourse />} />
          <Route path="/firmware-course/:lesson" element={<FirmwareCourse />} />
          <Route path="/verify-certificate" element={<VerifyCertificate />} />
          <Route path="/certificate-library" element={<Navigate to="/certificate-verifier" replace />} /> {/* no longer sold (2026-12-06) */}
          <Route path="*" element={<Home />} />
        </Routes>
      </main>
      <footer className="site-footer">
        <span>Questions, ideas, a plugin you'd like? </span>
        <Contact className="footer-contact" label="✉ Contact me" />
        <span className="footer-sep">·</span>
        <a href="https://www.youtube.com/@AIKellogg">YouTube</a>
        <span className="footer-sep">·</span>
        <a href="https://ko-fi.com/aikellogg">Support the Patrick Kellogg Foundation for the Performing Arts</a>
        <p className="footer-tm">Moodle™ is a registered trademark of Moodle Pty Ltd. These plugins are not affiliated with or endorsed by Moodle Pty Ltd.</p>
      </footer>
    </HashRouter>
  );
}
