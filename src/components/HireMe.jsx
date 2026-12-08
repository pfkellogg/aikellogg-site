// HireMe.jsx: "Hire me" for eLearning work: the facts, and a button to the Hire me page (#/hire).
import { Link } from "react-router-dom";

export default function HireMe({ big = false }) {
  return (
    <section className={"hire" + (big ? " hire-big" : "")}>
      <div className="hire-text">
        <p className="hire-kicker">Available for hire</p>
        <h2>LearnDash, WordPress &amp; Moodle developer</h2>
        {big ? (
          <ul className="hire-facts">
            <li>Wrote the <b>first certificate tracker for LearnDash</b>, twelve years ago</li>
            <li>Founder of <b>eLearning Complete</b> and builder of its certificate tracker (I've since moved on)</li>
            <li>Plugins live on <b>WordPress.org</b> and the <b>Moodle Marketplace</b></li>
            <li>Closed two big exploitation holes: students masquerading on one profile, and unsecured H5P answers</li>
            <li>Certificates, H5P, quizzes, surveys, dashboards, reports, gamification, integrations</li>
          </ul>
        ) : (
          <p>Custom plugins, certificates, H5P, reports and integrations, from the developer who wrote the first certificate tracker for LearnDash.</p>
        )}
      </div>
      <Link to="/hire" className="hire-btn">Hire me<small>free first meeting</small></Link>
    </section>
  );
}
