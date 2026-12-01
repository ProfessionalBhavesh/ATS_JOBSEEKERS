import { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  Search,
  SlidersHorizontal,
  Target,
  X,
} from 'lucide-react';
import type { SkillStatus } from '../types';
import { AnalysisContext, NoAnalysis, PageHeading } from '../components/Shell';
import { Button, EmptyState, InfoTip, StatusBadge } from '../components/ui';
import { SkillDonut } from '../components/Charts';
import { LearningPanel } from '../components/LearningPanel';
import { useWorkspace } from '../lib/workspace';
import { navigate } from '../lib/navigation';
import { cn, skillDistribution } from '../lib/utils';

export function SkillsPage() {
  const { analysis } = useWorkspace();
  const [filter, setFilter] = useState<SkillStatus | 'all'>('all');
  const [query, setQuery] = useState('');
  const [selectedSkill, setSelectedSkill] = useState('');
  const [showNote, setShowNote] = useState(false);
  const comparison = analysis?.comparison || [];
  const distribution = useMemo(() => skillDistribution(comparison), [comparison]);
  const gaps = useMemo(
    () =>
      comparison
        .filter((skill) => skill.status !== 'matched')
        .sort((a, b) => (a.status === b.status ? 0 : a.status === 'missing' ? -1 : 1)),
    [comparison],
  );
  const statusOrder = { missing: 0, partial: 1, matched: 2 };
  const visible = comparison
    .filter(
      (skill) =>
        (filter === 'all' || skill.status === filter) &&
        (!query ||
          `${skill.required} ${skill.existing || ''}`
            .toLowerCase()
            .includes(query.toLowerCase().trim())),
    )
    .sort((a, b) => statusOrder[a.status] - statusOrder[b.status]);
  if (!analysis) return <NoAnalysis />;
  return (
    <>
      <PageHeading
        eyebrow="BUILD ON WHAT’S ALREADY YOURS"
        title="Understand your skill gap"
        description="See your strengths. Find your focus. Take a meaningful next step."
        action={
          <Button variant="secondary" size="sm" onClick={() => navigate('/job-description')}>
            Edit target role <ArrowUpRight size={14} />
          </Button>
        }
      />
      <AnalysisContext />
      {!analysis.target || !comparison.length ? (
        <section className="panel no-target-panel">
          <EmptyState
            icon={<Target size={32} strokeWidth={1.1} />}
            title={
              analysis.target
                ? 'Some things deserve a closer look.'
                : 'A clearer gap needs a direction.'
            }
            action={
              <Button onClick={() => navigate('/job-description')}>
                {analysis.target ? 'Review job description' : 'Add a target role'}
                <ArrowRight size={15} />
              </Button>
            }
          >
            <p>
              {analysis.target
                ? 'We couldn’t recognize skill requirements in this description. Our dictionary is limited, so a manual review is worthwhile. Try adding a fuller description.'
                : 'You’re viewing general resume readiness. Add a job description to compare recognized skills and find relevant learning opportunities.'}
            </p>
          </EmptyState>
          {analysis.skills.length > 0 && (
            <div className="general-detected-skills">
              <span className="eyebrow">MEANWHILE, HERE’S WHAT WE FOUND</span>
              <div className="skills-cloud">
                {analysis.skills.map((skill) => (
                  <span className="skill-tag" key={skill.id}>
                    <Check size={11} />
                    {skill.name}
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>
      ) : (
        <>
          <section className="skill-summary panel" aria-label="Skill match distribution">
            <div className="skill-summary-chart">
              <SkillDonut comparison={comparison} />
            </div>
            <div className="skill-summary-copy">
              <span className="eyebrow">YOUR SKILL ALIGNMENT</span>
              <h2>
                {(analysis.scores.skillMatch || 0) >= 65
                  ? 'A good foundation. Room to grow.'
                  : 'Your next steps, a little clearer.'}
              </h2>
              <p>
                {distribution.entries[0].count} of {distribution.total} role requirements have a
                matching term in your resume.
                <br />
                The rest are a starting point, not a stopping point.
              </p>
              <button
                className="skill-method-toggle"
                onClick={() => setShowNote(!showNote)}
                aria-expanded={showNote}
              >
                How to read this comparison{' '}
                <ChevronDown size={12} className={showNote ? 'rotate-180' : ''} />
              </button>
            </div>
            <div className="distribution-metrics">
              {distribution.entries.map((entry) => (
                <div key={entry.key}>
                  <span className={`distribution-dot dot-${entry.key}`} />
                  <div>
                    <strong>
                      {entry.percent}
                      <small>%</small>
                    </strong>
                    <span>
                      {entry.key === 'matched'
                        ? 'Matched'
                        : entry.key === 'partial'
                          ? 'Partially matched'
                          : 'Missing'}
                    </span>
                  </div>
                  <span className="distribution-count">
                    {entry.count} of {distribution.total}
                  </span>
                </div>
              ))}
            </div>
          </section>
          {showNote && (
            <div className="skill-method-note">
              <InfoTip label="Keyword comparison limitations">
                Skill terms are looked up in a bounded dictionary. Not every role, synonym, or
                experience is recognized.
              </InfoTip>
              <p>
                <strong>Matched</strong> means a recognized skill term appears in both documents.{' '}
                <strong>Partial</strong> means related or explicitly introductory experience was
                found. <strong>Missing</strong> means a term wasn’t found, not that you don’t have
                the skill. Percentages describe this comparison, not your proficiency.
              </p>
            </div>
          )}
          <div className="skill-content-grid">
            <section className="panel comparison-panel" aria-labelledby="comparison-heading">
              <div className="comparison-heading">
                <div>
                  <span className="eyebrow">YOUR EXPERIENCE, IN CONTEXT</span>
                  <h2 id="comparison-heading">A little side-by-side clarity.</h2>
                </div>
                <span className="comparison-count">{comparison.length} SKILLS</span>
              </div>
              <div
                className="comparison-tabs"
                role="group"
                aria-label="Filter skills by match status"
              >
                <button
                  className={filter === 'all' ? 'active' : ''}
                  onClick={() => setFilter('all')}
                >
                  All skills<span>{comparison.length}</span>
                </button>
                {distribution.entries.map((entry) => (
                  <button
                    key={entry.key}
                    className={filter === entry.key ? 'active' : ''}
                    onClick={() => setFilter(entry.key)}
                  >
                    {entry.key === 'matched'
                      ? 'Matched'
                      : entry.key === 'partial'
                        ? 'Partial'
                        : 'Missing'}
                    <span>{entry.count}</span>
                  </button>
                ))}
              </div>
              <div className="comparison-search">
                <div className="search-field">
                  <Search size={14} />
                  <input
                    aria-label="Search skills"
                    placeholder="Find a skill…"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                  />
                  {query && (
                    <button aria-label="Clear skill search" onClick={() => setQuery('')}>
                      <X size={12} />
                    </button>
                  )}
                </div>
                <SlidersHorizontal size={14} strokeWidth={1.5} />
              </div>
              {visible.length > 0 && (
                <div className="table-scroll-hint">
                  <span>Swipe for the full comparison. Growth areas appear first.</span>
                  <ArrowRight size={12} />
                </div>
              )}
              {visible.length ? (
                <div
                  className="table-scroll comparison-scroll"
                  tabIndex={0}
                  role="region"
                  aria-label="Skill comparison"
                >
                  <table className="comparison-table">
                    <thead>
                      <tr>
                        <th scope="col">My skills</th>
                        <th scope="col">
                          Match status{' '}
                          <InfoTip label="Match status definitions">
                            Matched = recognized keyword; partial = related or basic mention;
                            missing = no recognized term. None of these verifies skill proficiency.
                          </InfoTip>
                        </th>
                        <th scope="col">Skills required</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visible.map((skill) => (
                        <tr
                          className={cn(
                            skill.status !== 'matched' && 'skill-gap-row',
                            selectedSkill === skill.required && 'selected-skill-row',
                          )}
                          key={skill.id}
                        >
                          <td>
                            <span
                              className={cn('my-skill', !skill.existing && 'no-existing-skill')}
                            >
                              {skill.existing || '—'}
                            </span>
                          </td>
                          <td>
                            <StatusBadge status={skill.status} short />
                          </td>
                          <td>
                            <div className="required-skill">
                              <div>
                                <button
                                  className={cn(
                                    'required-skill-name',
                                    skill.status === 'matched' && 'not-selectable',
                                  )}
                                  title={skill.detail}
                                  onClick={() => {
                                    if (skill.status !== 'matched')
                                      setSelectedSkill(
                                        selectedSkill === skill.required ? '' : skill.required,
                                      );
                                  }}
                                  aria-pressed={
                                    skill.status !== 'matched'
                                      ? selectedSkill === skill.required
                                      : undefined
                                  }
                                  disabled={skill.status === 'matched'}
                                >
                                  {skill.required}
                                  {skill.status !== 'matched' && <ArrowUpRight size={12} />}
                                </button>
                                <span>{skill.category}</span>
                              </div>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <EmptyState
                  icon={<Search size={24} strokeWidth={1.3} />}
                  title="No skills in this view."
                  action={
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setFilter('all');
                        setQuery('');
                      }}
                    >
                      See all skills <ArrowRight size={13} />
                    </Button>
                  }
                >
                  <p>Try a different filter or a broader search.</p>
                </EmptyState>
              )}
              <div className="comparison-footnote">
                <span className="status-dot" />
                <p>Click a partial or missing skill to focus your learning.</p>
                <span aria-live="polite">{visible.length} shown</span>
              </div>
            </section>
            <LearningPanel gaps={gaps} selected={selectedSkill} onSelect={setSelectedSkill} />
          </div>
          <div className="skills-endnote">
            <span>✳</span>
            <p>
              Your resume is a snapshot. <strong>Your potential is still unfolding.</strong>
            </p>
          </div>
        </>
      )}
    </>
  );
}
