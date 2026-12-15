import { Link } from 'react-router-dom';
export default function Home() {
  return (
    <>
      <section className="hero-section">
        <div className="hero-copy">
          <span className="eyebrow">Learn smarter. Build faster.</span>
          <h1>Turn curiosity into <em>career-ready skills.</em></h1>
          <p>Explore expert-led courses, learn at your pace, and get AI-powered guidance every step of the way.</p>
          <div className="hero-actions"><Link className="button" to="/courses">Explore courses</Link><Link className="button ghost" to="/register">Start learning free</Link></div>
          <div className="trust"><strong>12k+</strong> active learners <strong>240+</strong> expert lessons</div>
        </div>
        <div className="hero-visual">
          <div className="orb"></div>
          <div className="floating-card progress-card"><span>Course progress</span><b>78%</b><div className="progress"><i /></div></div>
          <div className="floating-card ai-card"><span className="spark">✦</span><div><b>AI Study Assistant</b><p>Ready to explain your next topic</p></div></div>
          <div className="course-preview"><div className="preview-art"><span>◆</span></div><b>Modern Web Development</b><small>12 modules · Beginner</small></div>
        </div>
      </section>
      <section className="features"><article><b>01</b><h3>Learn by doing</h3><p>Practical lessons and guided projects.</p></article><article><b>02</b><h3>AI guidance</h3><p>Context-aware help whenever you're stuck.</p></article><article><b>03</b><h3>Earn certificates</h3><p>Track progress and showcase achievements.</p></article></section>
    </>
  );
}
