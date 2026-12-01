import { useState } from 'react';
import {
  ArrowUpRight,
  Check,
  CheckCheck,
  ChevronDown,
  CircleCheck,
  FileCheck2,
  Focus,
  Minus,
  ScanText,
  Target,
} from 'lucide-react';
import { AnalysisContext, NoAnalysis, PageHeading } from '../components/Shell';
import { Button, InfoTip, Modal, SectionHeading, TextLink } from '../components/ui';
import { ScoreRing } from '../components/Charts';
import { useWorkspace } from '../lib/workspace';
import { useUI } from '../components/AppUI';
import { navigate } from '../lib/navigation';
import { cn, scoreTierClass } from '../lib/utils';

export function Dashboard() {
  const { analysis } = useWorkspace();
  const { openDialog } = useUI();
  const [showChecks, setShowChecks] = useState(false);
  const [skillTab, setSkillTab] = useState<'detected' | 'relevant' | 'context'>('detected');
  const [expandedRecommendation, setExpandedRecommendation] = useState<string | null>(null);
  if (!analysis) return <NoAnalysis />;
  const { scores, skills, comparison, target, checks, recommendations } = analysis;
  const matched = comparison.filter((skill) => skill.status === 'matched');
  const partial = comparison.filter((skill) => skill.status === 'partial');
  const missing = comparison.filter((skill) => skill.status === 'missing');
  const relevantIds = new Set(
    comparison.filter((skill) => skill.status !== 'missing').map((skill) => skill.id),
  );
  const partialIds = new Set(partial.map((skill) => skill.id));
  const visibleSkills = skills.filter(
    (skill) =>
      skillTab === 'detected' ||
      (skillTab === 'relevant' ? relevantIds.has(skill.id) : partialIds.has(skill.id)),
  );
  const passedChecks = checks.filter((check) => check.passed).length;
  const readinessLabel =
    scores.readiness >= 80
      ? 'A strong foundation'
      : scores.readiness >= 60
        ? 'Good things to build on'
        : 'A little room to grow';
  const fitLabel =
    scores.jobFit === null
      ? 'Not assessed'
      : scores.jobFit >= 80
        ? 'Strong alignment'
        : scores.jobFit >= 60
          ? 'Promising alignment'
          : 'Room to build alignment';

  return (
    <>
      <PageHeading
        eyebrow="YOUR CAREER, A LITTLE CLEARER"
        title="Welcome to ATS Buddy!"
        description="A fresh perspective on your resume. A thoughtful plan for what’s next."
        exportable
      />
      <AnalysisContext />
      <div className="scorecards-grid">
        <section className="readiness-card">
          <div className="metric-topline">
            <span>YOUR ATS READINESS</span>
            <InfoTip label="ATS-readiness score definition">
              A weighted checklist of text, sections, contact information, length, and measurable
              impact. Not a score assigned by an ATS platform.
            </InfoTip>
          </div>
          <div className="readiness-main">
            <ScoreRing value={scores.readiness} size={132} label="ATS readiness" />
            <div className="readiness-copy">
              <span className={cn('readiness-status', scoreTierClass(scores.readiness))}>
                <span className="status-dot" />
                {readinessLabel}
              </span>
              <h2>
                Your resume,
                <br />
                at a glance.
              </h2>
              <p>Here’s a useful place to start.</p>
            </div>
          </div>
          <button className="readiness-checks" onClick={() => setShowChecks(true)}>
            <span>
              <CheckCheck size={14} />
              {passedChecks} of {checks.length} foundational checks passed
            </span>
            <ArrowUpRight size={15} />
          </button>
        </section>
        <MetricCard
          value={scores.parseability}
          title="Resume parseability"
          icon={<ScanText size={19} strokeWidth={1.5} />}
          description="How clearly your resume reads."
          tooltip="Based on extracted text quality and recognizable section headings. This is not a guarantee that a specific ATS can parse your document layout."
          variant="lavender"
        />
        <MetricCard
          value={scores.skillMatch}
          title="Skill match"
          icon={<Focus size={19} strokeWidth={1.5} />}
          description={
            target
              ? `${matched.length} of ${comparison.length} terms fully aligned.`
              : 'Add a role to find your alignment.'
          }
          tooltip="Recognized role skills found in your resume. Exact mentions count fully, related or introductory mentions count half. Keywords are not a measure of proficiency."
          variant="mint"
        />
        <MetricCard
          value={scores.experienceMatch}
          title="Experience match"
          icon={<FileCheck2 size={19} strokeWidth={1.5} />}
          description={
            analysis.requiredYears && analysis.experienceYears
              ? `${analysis.experienceYears} years stated · ${analysis.requiredYears} requested.`
              : target
                ? 'Years of experience not explicit.'
                : 'A target role gives this context.'
          }
          tooltip="Ratio of explicitly stated years of experience to the years requested, capped at 100%. Not assessed when either document doesn’t state a comparable number."
          variant="peach"
        />
      </div>
      <div className="dashboard-middle-grid">
        <section className="panel skills-overview">
          <SectionHeading
            title="Skills overview"
            subtitle="A snapshot of what you bring."
            action={
              <button
                className="icon-button"
                aria-label="View skill analysis"
                onClick={() => navigate('/skills')}
              >
                <ArrowUpRight size={18} />
              </button>
            }
          />
          <div className="compact-tabs" role="group" aria-label="Skills overview filter">
            <button
              className={skillTab === 'detected' ? 'active' : ''}
              onClick={() => setSkillTab('detected')}
            >
              Detected <span>{skills.length}</span>
            </button>
            <button
              className={skillTab === 'relevant' ? 'active' : ''}
              onClick={() => setSkillTab('relevant')}
              disabled={!target}
            >
              Relevant <span>{relevantIds.size}</span>
            </button>
            <button
              className={skillTab === 'context' ? 'active' : ''}
              onClick={() => setSkillTab('context')}
              disabled={!target}
            >
              Needs context <span>{partial.length}</span>
            </button>
          </div>
          <div className="skills-cloud">
            {visibleSkills.length ? (
              visibleSkills.slice(0, 12).map((skill) => (
                <span
                  key={skill.id}
                  className={cn('skill-tag', partialIds.has(skill.id) && 'skill-tag-partial')}
                >
                  {partialIds.has(skill.id) ? <Minus size={11} /> : <Check size={11} />}
                  {skill.name}
                </span>
              ))
            ) : (
              <p className="skills-empty-text">
                {skillTab === 'context'
                  ? 'No partial skill mentions were detected.'
                  : skillTab === 'relevant'
                    ? 'No recognized skill terms align yet. A manual review may help.'
                    : 'No skills from our current dictionary were detected. This is a limitation of keyword checks, not a reflection of your abilities.'}
              </p>
            )}
          </div>
          <div className="skills-overview-footer">
            <span>
              STRONGEST SIGNALS{' '}
              <InfoTip label="About strongest signals">
                These are recognized, aligned keyword mentions, not a ranking of your proficiency.
              </InfoTip>
            </span>
            <p>
              {(matched.length
                ? matched.slice(0, 3).map((skill) => skill.required)
                : skills.slice(0, 3).map((skill) => skill.name)
              ).join(' · ') || 'Add clear, relevant skill terms to surface signals.'}
            </p>
          </div>
        </section>
        <section className="panel job-match-panel">
          <SectionHeading
            title="Job match"
            subtitle="How your story meets the role."
            action={
              <InfoTip label="Job-fit indicator definition">
                Job fit combines 80% skill alignment and 20% comparable experience. When experience
                cannot be assessed, it reflects skill alignment only. Not a prediction of hiring
                success.
              </InfoTip>
            }
          />
          {target ? (
            <>
              <div className="job-match-role">
                <div>
                  <span className="small-label">YOUR TARGET ROLE</span>
                  <h3>{target.title || 'Your next role'}</h3>
                  <p>{target.company || 'From your job description'}</p>
                </div>
                <div className={cn('job-fit-value', scoreTierClass(scores.jobFit))}>
                  <strong>
                    {scores.jobFit ?? '—'}
                    <span>{scores.jobFit === null ? '' : '%'}</span>
                  </strong>
                  <span>{fitLabel}</span>
                </div>
              </div>
              <div
                className={cn('job-match-bar', scoreTierClass(scores.jobFit))}
                role={scores.jobFit === null ? undefined : 'meter'}
                aria-label={scores.jobFit === null ? undefined : 'Job fit'}
                aria-valuenow={scores.jobFit ?? undefined}
                aria-valuemin={scores.jobFit === null ? undefined : 0}
                aria-valuemax={scores.jobFit === null ? undefined : 100}
              >
                <span style={{ width: `${scores.jobFit ?? 0}%` }} />
              </div>
              <div className="match-breakdown">
                <span>
                  <i className="dot-matched" />
                  {matched.length} aligned
                </span>
                <span>
                  <i className="dot-partial" />
                  {partial.length} partial
                </span>
                <span>
                  <i className="dot-missing" />
                  {missing.length} to explore
                </span>
              </div>
              <div className="job-match-footer">
                <span>
                  {missing.length
                    ? `${missing
                        .slice(0, 2)
                        .map((skill) => skill.required)
                        .join(' & ')} could be your next step.`
                    : comparison.length
                      ? 'Keep building on the experience that makes you, you.'
                      : 'No recognized requirements. Review this role manually.'}
                </span>
                <TextLink onClick={() => navigate('/skills')}>See breakdown</TextLink>
              </div>
            </>
          ) : (
            <div className="general-match-empty">
              <Target size={28} strokeWidth={1.2} />
              <h3>A little direction changes the picture.</h3>
              <p>
                You’re viewing general readiness. Add a job description for a role-specific
                comparison.
              </p>
              <TextLink onClick={() => navigate('/job-description')}>Add a target role</TextLink>
            </div>
          )}
        </section>
      </div>
      <div className="dashboard-bottom-grid">
        <section className="panel recommendations-panel">
          <SectionHeading
            title="Small changes. Meaningful progress."
            subtitle="A few things worth focusing on next."
            action={<span className="recommendation-count">{recommendations.length} INSIGHTS</span>}
          />
          <div className="recommendation-list">
            {recommendations.map((item, index) => (
              <div
                key={item.id}
                className={cn(
                  'recommendation-item',
                  expandedRecommendation === item.id && 'expanded',
                )}
              >
                <button
                  className="recommendation-toggle"
                  aria-expanded={expandedRecommendation === item.id}
                  aria-controls={`recommendation-${item.id}`}
                  onClick={() =>
                    setExpandedRecommendation(expandedRecommendation === item.id ? null : item.id)
                  }
                >
                  <span className="recommendation-number">0{index + 1}</span>
                  <span className="recommendation-text">
                    <span className="recommendation-title">{item.title}</span>
                    <span className="recommendation-description">{item.description}</span>
                  </span>
                  <span className={cn('priority-badge', index === 0 && 'priority-high')}>
                    {item.priority}
                  </span>
                  <ChevronDown className="recommendation-chevron" size={15} />
                </button>
                {expandedRecommendation === item.id && (
                  <div id={`recommendation-${item.id}`} className="recommendation-detail">
                    {item.detail}
                    {item.id === 'missing-skills' && (
                      <TextLink onClick={() => navigate('/skills')}>
                        Explore your skill gaps
                      </TextLink>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
        <section className="next-move-card">
          <div className="next-move-top">
            <span>GOOD THINGS ARE AHEAD</span>
            <span className="next-move-star">✳</span>
          </div>
          <h2>
            Your next move
            <br />
            looks promising.
          </h2>
          <p>
            Find opportunities that value
            <br />
            what you bring to the table.
          </p>
          <button className="next-move-link" onClick={() => navigate('/jobs')}>
            Explore opportunities <ArrowUpRight size={18} />
          </button>
        </section>
      </div>
      <div className="score-disclaimer">
        <span>
          {analysis.mode === 'sample'
            ? 'SAMPLE REPORT · Illustrative resume and job description.'
            : 'LOCAL ANALYSIS · Based on the text extracted from your file.'}{' '}
          <span className="disclaimer-extra">A guide, not a hiring decision.</span>
        </span>
        <button onClick={() => openDialog('methodology')}>
          How we look at your resume <ArrowUpRight size={12} />
        </button>
      </div>
      {showChecks && (
        <Modal
          title="The small things add up."
          onClose={() => setShowChecks(false)}
          className="checks-modal"
        >
          <div className="checks-summary">
            <ScoreRing value={scores.readiness} size={94} label="Readiness checklist score" />
            <div>
              <h3>
                {passedChecks} of {checks.length} checks passed.
              </h3>
              <p>Transparent checks. Useful starting points.</p>
            </div>
          </div>
          <div className="checklist">
            {checks.map((check) => (
              <div key={check.id}>
                <span className={cn('checklist-icon', check.passed && 'passed')}>
                  {check.passed ? <Check size={14} /> : <Minus size={14} />}
                </span>
                <section>
                  <h3>{check.label}</h3>
                  <p>{check.description}</p>
                </section>
                <span>
                  {check.passed ? check.weight : 0}
                  <small>/{check.weight}</small>
                </span>
              </div>
            ))}
          </div>
          <p className="field-hint">
            Weights total 100. A failed check suggests a review, not that a resume is unsuitable.
          </p>
          <div className="modal-actions">
            <Button onClick={() => setShowChecks(false)}>
              A little clearer <CircleCheck size={15} />
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}

function MetricCard({
  value,
  title,
  description,
  icon,
  tooltip,
  variant,
}: {
  value: number | null;
  title: string;
  description: string;
  icon: React.ReactNode;
  tooltip: string;
  variant?: 'lavender' | 'mint' | 'peach';
}) {
  const tier = scoreTierClass(value);
  return (
    <section className={cn('metric-card panel', variant && `card-${variant}`)}>
      <div className="metric-topline">
        <span className="metric-icon">{icon}</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          {value !== null && (
            <span className={cn('metric-pill', tier)}>
              {value >= 75 ? '+ ' + value + '%' : value >= 50 ? value + '%' : 'Needs work'}
            </span>
          )}
          <InfoTip label={`${title} score definition`}>{tooltip}</InfoTip>
        </div>
      </div>
      <div className="metric-value">
        {value ?? '—'}
        {value !== null && <span>%</span>}
      </div>
      <h2>{title}</h2>
      <p>{description}</p>
      <div className="metric-mini-bar" aria-hidden="true">
        <span style={{ width: `${value ?? 0}%` }} />
      </div>
    </section>
  );
}
