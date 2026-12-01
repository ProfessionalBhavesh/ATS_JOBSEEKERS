import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUpDown,
  ArrowUpRight,
  Bookmark,
  BriefcaseBusiness,
  Building2,
  Check,
  ChevronLeft,
  ChevronRight,
  Globe2,
  MapPin,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Target,
  X,
} from 'lucide-react';
import { AnalysisContext, NoAnalysis, PageHeading } from '../components/Shell';
import { Button, EmptyState, InfoTip, Modal, Skeleton } from '../components/ui';
import { CustomSelect, type SelectOption } from '../components/CustomSelect';
import { useWorkspace } from '../lib/workspace';
import { useUI } from '../components/AppUI';
import { SAMPLE_JOBS } from '../data/demo';
import { fetchJobs, servicesEnabled } from '../services/api';
import { cn, errorMessage, safeExternalUrl, scoreTierClass } from '../lib/utils';
import { navigate } from '../lib/navigation';
import type { Job } from '../types';

type SortKey = 'match' | 'title' | 'company';
const PAGE_SIZE = 6;

const SORT_OPTIONS: SelectOption[] = [
  { value: 'match-desc', label: 'Best match first' },
  { value: 'match-asc', label: 'Lowest match first' },
  { value: 'title-asc', label: 'Job title: A to Z' },
  { value: 'title-desc', label: 'Job title: Z to A' },
  { value: 'company-asc', label: 'Company: A to Z' },
  { value: 'company-desc', label: 'Company: Z to A' },
];

const WORK_TYPE_OPTIONS: SelectOption[] = [
  { value: 'all', label: 'Any arrangement' },
  { value: 'Remote', label: 'Remote' },
  { value: 'Hybrid', label: 'Hybrid' },
  { value: 'On-site', label: 'On-site' },
];

const MATCH_FILTER_OPTIONS: SelectOption[] = [
  { value: '0', label: 'All match scores' },
  { value: '80', label: '80% and above' },
  { value: '90', label: '90% and above' },
];

export function JobsPage() {
  const { analysis, setTarget } = useWorkspace();
  const { toast } = useUI();
  const [preview, setPreview] = useState(false);
  const isDemo = analysis?.mode === 'sample' || preview;
  const [jobs, setJobs] = useState<Job[]>(isDemo ? SAMPLE_JOBS : []);
  const [status, setStatus] = useState<'loading' | 'ready' | 'unavailable' | 'error'>(
    isDemo ? 'ready' : servicesEnabled ? 'loading' : 'unavailable',
  );
  const [error, setError] = useState('');
  const [refresh, setRefresh] = useState(0);
  const [query, setQuery] = useState('');
  const [workType, setWorkType] = useState('all');
  const [minMatch, setMinMatch] = useState('0');
  const [location, setLocation] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sort, setSort] = useState<SortKey>('match');
  const [direction, setDirection] = useState<'asc' | 'desc'>('desc');
  const [tab, setTab] = useState<'all' | 'strong' | 'saved'>('all');
  const [saved, setSaved] = useState<Set<string>>(new Set());
  const [page, setPage] = useState(1);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);

  useEffect(() => {
    if (!analysis) return;
    if (isDemo) {
      setJobs(SAMPLE_JOBS);
      setStatus('ready');
      return;
    }
    if (!servicesEnabled) {
      setJobs([]);
      setStatus('unavailable');
      return;
    }
    const controller = new AbortController();
    setStatus('loading');
    setError('');
    fetchJobs(
      analysis.skills.map((skill) => skill.name),
      analysis.target?.title || '',
      controller.signal,
    )
      .then((result) => {
        if (!controller.signal.aborted) {
          setJobs(result);
          setStatus('ready');
        }
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) {
          setError(errorMessage(err));
          setStatus('error');
        }
      });
    return () => controller.abort();
  }, [analysis, isDemo, refresh]);

  useEffect(() => {
    setPage(1);
  }, [query, workType, minMatch, location, sort, direction, tab, isDemo]);
  const filtered = useMemo(() => {
    const text = query.toLowerCase().trim();
    return jobs
      .filter(
        (job) =>
          (!text ||
            [job.title, job.company, job.location, ...job.skills]
              .join(' ')
              .toLowerCase()
              .includes(text)) &&
          (workType === 'all' || job.workType === workType) &&
          job.match >= Number(minMatch) &&
          (!location || job.location.toLowerCase().includes(location.toLowerCase().trim())) &&
          (tab !== 'strong' || job.match >= 80) &&
          (tab !== 'saved' || saved.has(job.id)),
      )
      .sort((a, b) => {
        const result = sort === 'match' ? a.match - b.match : a[sort].localeCompare(b[sort]);
        return direction === 'desc' ? -result : result;
      });
  }, [jobs, query, workType, minMatch, location, sort, direction, tab, saved]);
  if (!analysis) return <NoAnalysis />;
  const hasResults = status === 'ready';
  const strongCount = jobs.filter((job) => job.match >= 80).length;
  const remoteCount = jobs.filter((job) => job.workType === 'Remote').length;
  const average = jobs.length
    ? Math.round(jobs.reduce((sum, job) => sum + job.match, 0) / jobs.length)
    : 0;
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pages);
  const pageJobs = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const activeFilterCount =
    Number(workType !== 'all') + Number(minMatch !== '0') + Number(!!location);
  const resetFilters = () => {
    setQuery('');
    setWorkType('all');
    setMinMatch('0');
    setLocation('');
    setTab('all');
    setPage(1);
  };
  const setSortKey = (key: SortKey) => {
    if (sort === key) setDirection(direction === 'asc' ? 'desc' : 'asc');
    else {
      setSort(key);
      setDirection(key === 'match' ? 'desc' : 'asc');
    }
  };
  const toggleSaved = (job: Job) => {
    const next = new Set(saved);
    if (next.has(job.id)) {
      next.delete(job.id);
      toast('Opportunity removed from your saved list.');
    } else {
      next.add(job.id);
      toast('Saved for this visit. A possibility worth keeping.');
    }
    setSaved(next);
  };
  return (
    <>
      <PageHeading
        eyebrow="GOOD THINGS ARE OUT THERE"
        title="Your job opportunities"
        description="A next step that fits your skills, your ambitions, and you."
        action={
          isDemo ? (
            <Button variant="secondary" size="sm" onClick={() => navigate('/upload')}>
              Upload your resume <ArrowUpRight size={14} />
            </Button>
          ) : (
            <Button
              variant="secondary"
              size="sm"
              loading={status === 'loading'}
              onClick={() => {
                if (!servicesEnabled)
                  toast('Connect a legitimate job provider in the backend to load live results.');
                else setRefresh((value) => value + 1);
              }}
            >
              <RefreshCw size={14} />
              Refresh results
            </Button>
          )
        }
      />
      <AnalysisContext />
      <div className="jobs-metrics-grid">
        <JobMetric
          icon={<BriefcaseBusiness size={18} strokeWidth={1.5} />}
          label="Total jobs found"
          value={hasResults ? jobs.length : null}
          detail="Possibilities worth a look"
        />
        <JobMetric
          icon={<Target size={18} strokeWidth={1.5} />}
          label="Strong matches"
          value={hasResults ? strongCount : null}
          detail="80% alignment and above"
        />
        <JobMetric
          icon={<Globe2 size={18} strokeWidth={1.5} />}
          label="Remote jobs"
          value={hasResults ? remoteCount : null}
          detail="A little more flexibility"
        />
        <JobMetric
          icon={<Check size={18} strokeWidth={1.5} />}
          label="Average match score"
          value={hasResults && jobs.length ? `${average}%` : null}
          detail={isDemo ? 'Illustrative skill alignment' : 'Across returned opportunities'}
        />
      </div>
      <div className="opportunities-heading">
        <div>
          <h2>A few doors worth opening.</h2>
          <p>
            {isDemo
              ? 'A preview of what your next chapter could look like.'
              : 'Current opportunities, from connected job sources.'}
          </p>
        </div>
        {isDemo && (
          <span className="demo-data-label">
            <span className="status-dot" />
            DEMONSTRATION DATA
            <InfoTip label="About demonstration jobs">
              These companies and roles are fictional. They are not live openings, and match scores
              are illustrative — not calculated from your uploaded resume.
            </InfoTip>
          </span>
        )}
      </div>
      {isDemo && (
        <div className="demo-jobs-notice">
          <span>
            Sample opportunities, not live openings.{' '}
            {analysis.mode !== 'sample' && 'These match scores aren’t based on your resume.'}
          </span>
          {preview && analysis.mode !== 'sample' && (
            <button
              onClick={() => {
                setPreview(false);
                resetFilters();
              }}
            >
              Back to live results <ArrowRight size={12} />
            </button>
          )}
        </div>
      )}
      <section className="panel jobs-table-panel" aria-label="Job recommendations">
        <div className="jobs-toolbar">
          <div className="search-field">
            <Search size={16} strokeWidth={1.6} />
            <input
              aria-label="Search job opportunities"
              placeholder="Search roles, companies, or skills…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {query && (
              <button aria-label="Clear search" onClick={() => setQuery('')}>
                <X size={13} />
              </button>
            )}
          </div>
          <div className="jobs-toolbar-actions">
            <button
              className={cn('button button-secondary button-sm', filtersOpen && 'filter-is-open')}
              aria-expanded={filtersOpen}
              aria-controls="job-filters"
              onClick={() => setFiltersOpen(!filtersOpen)}
            >
              <SlidersHorizontal size={14} />
              Filters
              {activeFilterCount > 0 && <span className="filter-count">{activeFilterCount}</span>}
            </button>
            <CustomSelect
              icon={<ArrowUpDown size={13} />}
              aria-label="Sort opportunities"
              value={`${sort}-${direction}`}
              options={SORT_OPTIONS}
              align="right"
              onChange={(val) => {
                const [nextSort, nextDirection] = val.split('-');
                setSort(nextSort as SortKey);
                setDirection(nextDirection as 'asc' | 'desc');
              }}
            />
          </div>
        </div>
        {filtersOpen && (
          <div className="job-filters" id="job-filters">
            <div>
              <label htmlFor="work-type">Work arrangement</label>
              <CustomSelect
                id="work-type"
                align="left"
                className="filter-select"
                value={workType}
                onChange={setWorkType}
                options={WORK_TYPE_OPTIONS}
              />
            </div>
            <div>
              <label htmlFor="match-filter">Match score</label>
              <CustomSelect
                id="match-filter"
                align="left"
                className="filter-select"
                value={minMatch}
                onChange={setMinMatch}
                options={MATCH_FILTER_OPTIONS}
              />
            </div>
            <div>
              <label htmlFor="job-location">Location</label>
              <input
                id="job-location"
                className="input"
                placeholder="City or country"
                value={location}
                onChange={(event) => setLocation(event.target.value)}
              />
            </div>
            <button className="text-link" onClick={resetFilters}>
              Reset filters <X size={12} />
            </button>
          </div>
        )}
        <div className="table-view-tabs" role="group" aria-label="Opportunity views">
          <button className={tab === 'all' ? 'active' : ''} onClick={() => setTab('all')}>
            All opportunities <span>{jobs.length}</span>
          </button>
          <button className={tab === 'strong' ? 'active' : ''} onClick={() => setTab('strong')}>
            Strong matches <span>{strongCount}</span>
          </button>
          <button className={tab === 'saved' ? 'active' : ''} onClick={() => setTab('saved')}>
            <Bookmark size={12} />
            Saved <span>{saved.size}</span>
          </button>
          <span className="table-live-description" aria-live="polite">
            {filtered.length} {filtered.length === 1 ? 'opportunity' : 'opportunities'}
          </span>
        </div>
        {hasResults && filtered.length > 0 && (
          <div className="table-scroll-hint">
            <span>There’s more to the right. Swipe to explore.</span>
            <ArrowRight size={12} />
          </div>
        )}
        {status === 'loading' ? (
          <div className="table-loading" role="status" aria-label="Loading job opportunities">
            {Array.from({ length: 6 }, (_, index) => (
              <div key={index}>
                <Skeleton className="skeleton-company" />
                <Skeleton />
                <Skeleton />
                <Skeleton />
              </div>
            ))}
          </div>
        ) : status !== 'ready' ? (
          <EmptyState
            className="jobs-empty"
            icon={<BriefcaseBusiness size={28} strokeWidth={1.2} />}
            title={
              status === 'error'
                ? 'A small pause in the search.'
                : 'Your next opportunity is out there.'
            }
            action={
              <>
                <Button
                  variant="secondary"
                  onClick={() => {
                    if (servicesEnabled) setRefresh((value) => value + 1);
                    else
                      toast(
                        'The job service isn’t configured. Set up the backend to use live job sources.',
                      );
                  }}
                >
                  <RefreshCw size={14} />
                  Retry connection
                </Button>
                <button className="text-link" onClick={() => setPreview(true)}>
                  Preview sample opportunities <ArrowRight size={14} />
                </button>
              </>
            }
          >
            <p>
              {error ||
                'Live recommendations will appear here when a legitimate job provider is connected. We won’t fill this space with pretend openings.'}
            </p>
          </EmptyState>
        ) : !filtered.length ? (
          <EmptyState
            className="jobs-empty"
            icon={<Search size={25} strokeWidth={1.3} />}
            title={
              tab === 'saved' ? 'Keep a possibility close.' : 'A small change might open a door.'
            }
            action={
              <Button variant="secondary" onClick={resetFilters}>
                See all opportunities <ArrowRight size={14} />
              </Button>
            }
          >
            <p>
              {tab === 'saved'
                ? 'Use the bookmark beside a role to save it for this visit.'
                : 'No roles match these filters. Try a broader search or a different work arrangement.'}
            </p>
          </EmptyState>
        ) : (
          <div
            className="table-scroll"
            tabIndex={0}
            role="region"
            aria-label="Scrollable job listings"
          >
            <table className="jobs-table">
              <thead>
                <tr>
                  <th
                    scope="col"
                    aria-sort={
                      sort === 'title' ? (direction === 'asc' ? 'ascending' : 'descending') : 'none'
                    }
                  >
                    <button onClick={() => setSortKey('title')}>
                      Job title <ArrowUpDown size={11} />
                    </button>
                  </th>
                  <th
                    scope="col"
                    aria-sort={
                      sort === 'company'
                        ? direction === 'asc'
                          ? 'ascending'
                          : 'descending'
                        : 'none'
                    }
                  >
                    <button onClick={() => setSortKey('company')}>
                      Company <ArrowUpDown size={11} />
                    </button>
                  </th>
                  <th scope="col">Location</th>
                  <th scope="col">Work type</th>
                  <th scope="col">Salary / year</th>
                  <th
                    scope="col"
                    aria-sort={
                      sort === 'match' ? (direction === 'asc' ? 'ascending' : 'descending') : 'none'
                    }
                  >
                    <button onClick={() => setSortKey('match')}>
                      Match{' '}
                      <ArrowDown size={11} className={cn(direction === 'asc' && 'rotate-180')} />
                    </button>
                  </th>
                  <th scope="col">Source</th>
                  <th scope="col">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {pageJobs.map((job, index) => (
                  <tr key={job.id}>
                    <td>
                      <div className="job-title-cell">
                        <span className={`company-monogram monogram-${index % 4}`}>
                          {job.monogram}
                        </span>
                        <button onClick={() => setSelectedJob(job)}>
                          <strong>{job.title}</strong>
                          <span>{job.employment}</span>
                        </button>
                      </div>
                    </td>
                    <td className="company-cell">{job.company}</td>
                    <td className="location-cell">{job.location}</td>
                    <td>
                      <span
                        className={cn('work-type', job.workType === 'Remote' && 'work-type-remote')}
                      >
                        {job.workType === 'Remote' && <span className="status-dot" />}
                        {job.workType}
                      </span>
                    </td>
                    <td className="salary-cell">{job.salary || 'Not disclosed'}</td>
                    <td>
                      <div className={cn('table-match', job.match >= 80 && 'strong-match', scoreTierClass(job.match))}>
                        <span>{job.match}%</span>
                        <span className="table-match-track">
                          <i style={{ width: `${job.match}%` }} />
                        </span>
                      </div>
                    </td>
                    <td>
                      <span className="job-source">{isDemo ? 'Demo' : job.source}</span>
                    </td>
                    <td>
                      <div className="table-row-actions">
                        <button
                          className={cn('icon-button', saved.has(job.id) && 'is-saved')}
                          aria-label={`${saved.has(job.id) ? 'Unsave' : 'Save'} ${job.title} at ${job.company}`}
                          aria-pressed={saved.has(job.id)}
                          onClick={() => toggleSaved(job)}
                        >
                          <Bookmark
                            size={15}
                            fill={saved.has(job.id) ? 'currentColor' : 'none'}
                            strokeWidth={1.5}
                          />
                        </button>
                        <button
                          className="icon-button job-details-action"
                          aria-label={`View ${job.title} at ${job.company}`}
                          onClick={() => setSelectedJob(job)}
                        >
                          <ArrowUpRight size={17} strokeWidth={1.5} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {status === 'ready' && filtered.length > 0 && (
          <div className="table-pagination">
            <span>
              Showing{' '}
              <strong>
                {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filtered.length)}
              </strong>{' '}
              of <strong>{filtered.length}</strong> opportunities
            </span>
            <div>
              <button
                className="pagination-button"
                aria-label="Previous page"
                disabled={safePage === 1}
                onClick={() => setPage(safePage - 1)}
              >
                <ChevronLeft size={15} />
              </button>
              <span>
                Page {safePage} of {pages}
              </span>
              <button
                className="pagination-button"
                aria-label="Next page"
                disabled={safePage === pages}
                onClick={() => setPage(safePage + 1)}
              >
                <ChevronRight size={15} />
              </button>
            </div>
          </div>
        )}
      </section>
      <p className="jobs-footnote">
        {isDemo
          ? 'All sample companies and roles are fictional. No applications are sent from ATS Buddy.'
          : 'Openings and salary ranges are provided by connected sources. Always verify details on the original listing.'}
      </p>
      <div className="next-step-strip">
        <div>
          <span className="next-step-icon">
            <Target size={20} strokeWidth={1.4} />
          </span>
          <div>
            <h3>A little growth goes a long way.</h3>
            <p>See which skills could bring your next role a little closer.</p>
          </div>
        </div>
        <Button variant="secondary" size="sm" onClick={() => navigate('/skills')}>
          Explore skill gaps <ArrowRight size={14} />
        </Button>
      </div>
      {selectedJob && (
        <Modal
          title="A closer look at the role."
          onClose={() => setSelectedJob(null)}
          className="job-detail-modal"
        >
          {isDemo && (
            <div className="job-detail-demo">
              <InfoTip label="Fictional role">
                This company and opportunity are fictional demonstration data.
              </InfoTip>
              Sample opportunity · not a real vacancy
            </div>
          )}
          <div className="job-detail-title">
            <span className="company-monogram">{selectedJob.monogram}</span>
            <div>
              <h3>{selectedJob.title}</h3>
              <p>{selectedJob.company}</p>
            </div>
            <span className={cn('job-detail-match', scoreTierClass(selectedJob.match))}>
              {selectedJob.match}%<small>{isDemo ? 'sample match' : 'match'}</small>
            </span>
          </div>
          <div className="job-detail-meta">
            <span>
              <MapPin size={14} />
              {selectedJob.location}
            </span>
            <span>
              <Globe2 size={14} />
              {selectedJob.workType}
            </span>
            <span>
              <Building2 size={14} />
              {selectedJob.employment}
            </span>
          </div>
          <div className="job-detail-salary">
            <span>SALARY / YEAR</span>
            <strong>{selectedJob.salary || 'Not disclosed'}</strong>
          </div>
          <h4>About this opportunity</h4>
          <p className="job-description-text">
            {selectedJob.description || 'See the original listing for the full description.'}
          </p>
          <h4>Skills in focus</h4>
          <div className="skills-cloud">
            {selectedJob.skills.map((skill) => (
              <span className="skill-tag" key={skill}>
                {skill}
              </span>
            ))}
          </div>
          <div className="modal-actions">
            <Button
              variant="secondary"
              onClick={() => {
                setTarget({
                  title: selectedJob.title,
                  company: selectedJob.company,
                  text: `${selectedJob.description}\n\nSkills required: ${selectedJob.skills.join(', ')}`,
                });
                setSelectedJob(null);
                navigate('/job-description');
              }}
            >
              Use as target role <ArrowRight size={14} />
            </Button>
            {!isDemo && safeExternalUrl(selectedJob.url) && (
              <a
                className="button button-primary button-md"
                href={safeExternalUrl(selectedJob.url)!}
                target="_blank"
                rel="noopener noreferrer"
              >
                View original listing <ArrowUpRight size={15} />
              </a>
            )}
          </div>
        </Modal>
      )}
    </>
  );
}

function JobMetric({
  icon,
  label,
  value,
  detail,
}: {
  icon: React.ReactNode;
  label: string;
  value: number | string | null;
  detail: string;
}) {
  return (
    <section className="job-metric panel">
      <div className="job-metric-label">
        {icon}
        <h2>{label}</h2>
      </div>
      <strong>{value ?? '—'}</strong>
      <span>{value === null ? 'Awaiting a live job connection' : detail}</span>
    </section>
  );
}
