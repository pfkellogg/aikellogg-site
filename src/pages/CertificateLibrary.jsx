// CertificateLibrary.jsx: the page of the paid WordPress plugin Certificate Library for LearnDash ($129 a year, like
// Secure Answers for H5P). Every purchase goes to the Patrick Kellogg Foundation for the Performing Arts (its Ko-fi
// page); the plugin and its license key come by email.
import { Link } from "react-router-dom";
import Contact from "../components/Contact.jsx";
import Video from "../components/Video.jsx";

const BUY = "https://ko-fi.com/aikellogg";

function BuyCard({ compact }) {
  return (
    <div className={"sa-buy" + (compact ? " sa-buy--compact" : "")}>
      <div className="sa-buy-price">
        <span className="sa-buy-amount">$129</span>
        <span className="sa-buy-per">a year, per site</span>
      </div>
      <div className="sa-buy-text">
        <p className="sa-buy-heart">♥ Every purchase goes to the <b>Patrick Kellogg Foundation for the Performing Arts</b>.</p>
        <p className="sa-buy-small">
          Pay on the Foundation's Ko-fi page ($129, or more if you like) and write "Certificate Library" in the message. The
          plugin and your license key come to your email: a year of updates and support, test and staging sites free.
          Questions first? <Contact label="Contact me" subject="Certificate Library for LearnDash" />.
        </p>
      </div>
      <a className="sa-buy-btn" href={BUY} target="_blank" rel="noopener noreferrer">
        Buy it · support the Foundation
      </a>
    </div>
  );
}

export default function CertificateLibrary() {
  return (
    <div className="detail sa">
      <p className="kicker">WordPress plugin · for LearnDash · premium</p>
      <h1>
        Certificate Library <span className="sa-green">for LearnDash</span>
      </h1>
      <p className="lead">
        Every certificate your learners earn, saved the moment they earn it, emailed to them and to the people who need
        it, and verifiable with a scan. One searchable library for all of them: courses, quizzes and groups.
      </p>

      <img className="sa-hero" src="img/cl-lightbox.jpg" alt="The Certificate Library in WordPress, with Maria Lopez's Fire Safety Quiz certificate opened large" />

      <BuyCard />

      <h2>Watch it work</h2>
      <Video id="CM8WPFAOo1o" title="Certificate Library for LearnDash: Every Certificate Saved, Emailed and Verifiable" caption="A certificate earned, saved, emailed and verified, on a test site with made-up learners (1:42)." />

      <h2>What it does</h2>
      <div className="sa-steps">
        <div>
          <b>1</b>
          <h3>Saved when earned</h3>
          <p>A course completed, a quiz passed, a group completed: the certificate is saved right away, as a PDF and as an image, exactly as LearnDash draws it.</p>
        </div>
        <div>
          <b>2</b>
          <h3>Emailed at once</h3>
          <p>One email with the certificate attached: to the learner, with copies to their group leaders, your admin, and any addresses you add.</p>
        </div>
        <div>
          <b>3</b>
          <h3>Verifiable</h3>
          <p>With our free <Link to="/certificate-verifier">Certificate ID &amp; QR Verifier</Link>, every certificate carries a QR code: scan it, and anyone sees it's real.</p>
        </div>
      </div>

      <h2>The library</h2>
      <p>Every certificate on your site in one place, with a thumbnail of each. Search by name, email or certificate number; filter by course, quiz, group or date; open, download or email any of them.</p>
      <img className="sa-shot" src="img/cl-library.jpg" alt="The library: certificates of Lena Park, Tom Becker, Aisha Khan, Maria Lopez and others, each with a thumbnail and a Verifiable mark" />

      <h2>Emailed the moment it's earned</h2>
      <p>
        No more "where's my certificate?". The learner gets it by email, and the people who need a copy get one too: their
        group leaders (only their own), your training office, a registrar, HR. One email, the PDF and the image attached,
        sent once per certificate.
      </p>
      <img className="sa-shot" src="img/cl-email.jpg" alt="The email: Congratulations, Lena Park! You earned your certificate for First Aid Basics, with the PDF and image attached and three copies" />

      <h2>Every certificate verifiable, even the old ones</h2>
      <p>
        With the free <Link to="/certificate-verifier">Certificate ID &amp; QR Verifier</Link>, every certificate gets a QR code.
        Certificates the library saved before the Verifier was installed are saved again, with the QR, the next time they're
        opened. The library marks each one <b>✓ Verifiable</b>, with a link to its verification page.
      </p>
      <img className="sa-shot" src="img/cl-verifiable.jpg" alt="Tom Becker's older certificate, now marked Verifiable in the library" />
      <img className="sa-shot cl-narrow" src="img/cl-verified.jpg" alt="The verification page: Tom Becker, Workplace Safety Essentials, Certificate Verified" />

      <h2>For learners</h2>
      <p>A "My Certificates" page (a block or a shortcode): learners see their own certificates, download the PDF or the image, and choose which ones to share. Group leaders see their groups' certificates too.</p>
      <img className="sa-shot" src="img/cl-learner.jpg" alt="My Certificates: Aisha Khan's three certificates, one made public with a share button" />

      <h2>Private by design</h2>
      <ul>
        <li><b>Only the right people:</b> a certificate opens for its owner, their own group leaders and your admins. Anyone else gets "not found".</li>
        <li><b>No public file addresses:</b> certificates are stored outside the plugin, under names nobody can guess, in a folder that refuses direct visits.</li>
        <li><b>Shared only on purpose:</b> a learner who makes a certificate public shares its image and verification page; the PDF stays private.</li>
        <li><b>Safe from updates:</b> updating the plugin never touches the certificates.</li>
      </ul>
      <img className="sa-shot" src="img/cl-settings.jpg" alt="Settings: the license, certificate images made on the server, and who gets the email" />

      <h2>Works on any host</h2>
      <ul>
        <li><b>Images everywhere:</b> made on the server with PHP's Imagick (most hosts have it), or, where it's missing, in your browser the first time you open the library. Settings tells you which.</li>
        <li><b>Every kind of LearnDash certificate:</b> courses, quizzes and groups.</li>
        <li><b>Requirements:</b> WordPress 6.0+, LearnDash 4, PHP 7.4+.</li>
        <li><b>Updates in WordPress:</b> with your license key, updates arrive like any other plugin's. Without one, it keeps working.</li>
      </ul>

      <BuyCard compact />

      <p className="fine">
        LearnDash is a trademark of its owner. This plugin is independent: it is not made or endorsed by LearnDash.
        Made by Patrick Kellogg, founder of eLearning Complete (no longer affiliated with it).
      </p>
    </div>
  );
}
