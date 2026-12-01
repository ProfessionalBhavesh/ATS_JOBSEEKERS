import { ArrowUpRight, BookOpen, Sparkles, Youtube } from 'lucide-react';
import { CustomSelect } from './CustomSelect';
import type { SkillComparison } from '../types';

interface SearchQueryItem {
  id: string;
  skill: string;
  title: string;
  description: string;
  query: string;
  url: string;
  tag: string;
}

export function LearningPanel({
  gaps,
  selected,
  onSelect,
}: {
  gaps: SkillComparison[];
  selected: string;
  onSelect: (skill: string) => void;
}) {
  const visibleSkills = selected ? [selected] : gaps.map((s) => s.required);
  const activeSkill = selected || (gaps[0]?.required ?? 'Software Engineering');

  const searchQueries: SearchQueryItem[] = [
    {
      id: 'full-course',
      skill: activeSkill,
      title: `${activeSkill} Complete Tutorial & Course`,
      description: 'Comprehensive beginner-to-advanced courses and guides from top developer channels.',
      query: `${activeSkill} tutorial for beginners full course`,
      url: `https://www.youtube.com/results?search_query=${encodeURIComponent(`${activeSkill} tutorial for beginners full course`)}`,
      tag: 'Full Course',
    },
    {
      id: 'crash-course',
      skill: activeSkill,
      title: `${activeSkill} Crash Course`,
      description: 'Quick-paced conceptual overview, fundamental syntax, and core patterns.',
      query: `${activeSkill} crash course`,
      url: `https://www.youtube.com/results?search_query=${encodeURIComponent(`${activeSkill} crash course`)}`,
      tag: 'Crash Course',
    },
    {
      id: 'project-tutorial',
      skill: activeSkill,
      title: `${activeSkill} Project Tutorial`,
      description: 'Step-by-step project building, real-world implementations, and best practices.',
      query: `${activeSkill} project tutorial step by step`,
      url: `https://www.youtube.com/results?search_query=${encodeURIComponent(`${activeSkill} project tutorial step by step`)}`,
      tag: 'Hands-on Project',
    },
    {
      id: 'interview-prep',
      skill: activeSkill,
      title: `${activeSkill} Interview Prep & Concepts`,
      description: 'Top technical questions, common architectural pitfalls, and deep-dive explanations.',
      query: `${activeSkill} interview questions and concepts`,
      url: `https://www.youtube.com/results?search_query=${encodeURIComponent(`${activeSkill} interview questions and concepts`)}`,
      tag: 'Interview Prep',
    },
  ];

  return (
    <aside className="learning-panel panel" aria-labelledby="learning-title">
      <div className="learning-header">
        <div className="learning-youtube-mark">
          <Youtube size={22} strokeWidth={1.4} />
          <span>LEARN A LITTLE. GO A LITTLE FURTHER.</span>
        </div>
        <h2 id="learning-title">Recommended learning</h2>
        <p>Targeted YouTube search queries for your growth skills.</p>
      </div>

      {gaps.length > 0 && (
        <div className="learning-skill-select">
          <label htmlFor="learning-skill">LEARNING FOR</label>
          <CustomSelect
            id="learning-skill"
            align="right"
            className="learning-select-wrap"
            value={selected}
            onChange={onSelect}
            options={[
              { value: '', label: 'All growth areas' },
              ...gaps.map((skill) => ({
                value: skill.required,
                label: skill.required,
              })),
            ]}
          />
        </div>
      )}

      {gaps.length > 0 ? (
        <div className="learning-video-list" style={{ gap: '14px' }}>
          {searchQueries.map((item) => (
            <article
              key={item.id}
              className="learning-video"
              style={{
                padding: '16px',
                background: 'var(--surface-raised)',
                borderRadius: '8px',
                border: '1px solid var(--border)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '8px',
                }}
              >
                <span className="video-skill-label" style={{ margin: 0 }}>
                  {item.tag}
                </span>
                <span
                  style={{
                    fontSize: '10px',
                    color: 'var(--text-secondary)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  <Youtube size={14} style={{ color: '#ef4444' }} /> YouTube Search
                </span>
              </div>
              <h3 style={{ marginTop: '6px', fontSize: '13px' }}>
                <a href={item.url} target="_blank" rel="noopener noreferrer">
                  {item.title}
                </a>
              </h3>
              <p
                style={{
                  fontSize: '11px',
                  color: 'var(--text-secondary)',
                  marginTop: '4px',
                  marginBottom: '12px',
                  lineHeight: '1.5',
                }}
              >
                {item.description}
              </p>
              <a
                className="video-watch-link"
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                Search on YouTube <ArrowUpRight size={12} />
              </a>
            </article>
          ))}
        </div>
      ) : (
        <div className="learning-empty">
          <div className="learning-illustration" aria-hidden="true">
            <span className="learning-book">
              <BookOpen size={55} strokeWidth={1} />
            </span>
            <span className="learning-play">
              <Sparkles size={16} />
            </span>
          </div>
          <h3>All caught up!</h3>
          <p>
            No missing skill gaps detected. You can explore learning topics directly using the links
            below.
          </p>
        </div>
      )}

      {gaps.length > 0 && (
        <div className="learning-search">
          <span>EXPLORE SPECIFIC SKILLS</span>
          <p>Search YouTube tutorials for each skill gap directly:</p>
          <div>
            {visibleSkills.map((skill) => (
              <a
                key={skill}
                href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`${skill} tutorial for beginners`)}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                {skill}
                <ArrowUpRight size={12} />
              </a>
            ))}
          </div>
          <span className="learning-search-note">
            Direct YouTube search links. Always real, verified results.
          </span>
        </div>
      )}
    </aside>
  );
}
