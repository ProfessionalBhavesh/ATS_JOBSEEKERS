import { ArrowDown, ArrowRight, ArrowUpRight, LockKeyhole } from 'lucide-react';
import { useUI } from '../components/AppUI';
import { Brand } from '../components/Brand';

export function Landing({
  onStart,
  onSample,
  exiting,
}: {
  onStart: () => void;
  onSample: () => void;
  exiting: boolean;
}) {
  const { openDialog } = useUI();
  return (
    <div className="landing-screen" inert={exiting} id='backgorundanimated'>
      <div className="landing-brand">
        <Brand />
      </div>
      <header className="landing-topline">
        <span>YOUR CAREER. WITH DIRECTION.</span>
        <button onClick={() => openDialog('privacy')}>
          <LockKeyhole size={12} strokeWidth={1.6} />
          PRIVATE BY DESIGN
        </button>
      </header>
      <main className="landing-main" id="main-content">
        <div className="landing-eyebrow">
          <span className="eyebrow-line" />A LITTLE CLARITY. A WORLD OF POSSIBILITY.
          <span className="eyebrow-line" />
        </div>
        <h1 className="landing-title" id="page-title" tabIndex={-1} aria-label="ATS SCORE">
          ATS SC
          <span className="letter-o" aria-hidden="true">
            <svg viewBox="0 0 150 150" fill="none">
              <circle
                cx="75"
                cy="75"
                r="61"
                stroke="currentColor"
                strokeOpacity="0.1"
                strokeWidth="20"
              />
              <circle
                className="landing-ring-value"
                cx="75"
                cy="75"
                r="61"
                pathLength="100"
                stroke="currentColor"
                strokeWidth="20"
                strokeLinecap="butt"
                strokeDasharray="80 100"
                transform="rotate(-90 75 75)"
              />
              <path d="m110 14 12 14-18 3" fill="currentColor" />
            </svg>
          </span>
          RE<span className="landing-title-period">.</span>
        </h1>
       <div id="text-container"className="landing-description">
          <p id="text-one">Know where you stand.</p>
          <p id="text-two">See where you could go.</p>
      </div>
        <div className="landing-actions">
          <button className="landing-start" onClick={onStart}>
            <span>Get Started</span>
            <span className="landing-button-arrow">
              <ArrowUpRight size={20} strokeWidth={1.7} />
            </span>
          </button>
          <button className="landing-sample" onClick={onSample}>
            Take a look inside <ArrowRight size={14} />
          </button>
        </div>
        <span className="landing-reassurance">NO LOGIN. NO NOISE. JUST YOUR NEXT MOVE.</span>
      </main>
      <footer className="landing-footer">
        <div className="landing-footer-intro">
          <span className="landing-asterisk">✳</span>
          <p>
            Less guesswork.
            <br />
            <strong>More possibility.</strong>
          </p>
        </div>
        <div className="landing-steps">
          <div>
            <span>01</span>
            <p>A stronger resume</p>
          </div>
          <span className="landing-step-divider" />
          <div>
            <span>02</span>
            <p>A better job match</p>
          </div>
          <span className="landing-step-divider" />
          <div>
            <span>03</span>
            <p>A clearer path forward</p>
          </div>
        </div>
        <button
          className="landing-how"
          onClick={() => openDialog('methodology')}
          aria-label="How ATS Buddy works"
        >
          <ArrowDown size={18} strokeWidth={1.3} />
        </button>
      </footer>
    </div>
  );
}
