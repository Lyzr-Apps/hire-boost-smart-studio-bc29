'use client'

import React, { useState, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import {
  Briefcase, Home, UserPlus, Scale, ClipboardCheck, CalendarDays,
  BarChart3, Banknotes, Mail, Loader2, Search, Send, ChevronRight,
  ChevronDown, ChevronUp, X, Users, Clock, CheckCircle2,
  AlertCircle, ArrowRight, ExternalLink, Star, Target, MessageSquare,
  DollarSign, Award, Lightbulb, FileText
} from 'lucide-react'

// ---- Agent IDs ----
const AGENTS = {
  SOURCING: '69a0798237338bab9db7dfee',
  MATCHING: '69a07983c60d82b8927ff073',
  EVALUATION: '69a0798337338bab9db7dff0',
  SCHEDULER: '69a079ac3a887d899042b208',
  ANALYSIS: '69a079ad9bccfa077df996b2',
  NEGOTIATION: '69a079846e827eaf7ecbcfeb',
  COMMUNICATION: '69a079ad6e827eaf7ecbcff1',
} as const

const AGENT_INFO = [
  { id: AGENTS.SOURCING, name: 'Candidate Sourcing', purpose: 'Scans job boards to find candidates' },
  { id: AGENTS.MATCHING, name: 'Candidate Matching', purpose: 'Ranks candidates against role requirements' },
  { id: AGENTS.EVALUATION, name: 'Candidate Evaluation', purpose: 'Generates assessments and scores responses' },
  { id: AGENTS.SCHEDULER, name: 'Interview Scheduler', purpose: 'Schedules interviews via Google Calendar' },
  { id: AGENTS.ANALYSIS, name: 'Interview Analysis', purpose: 'Analyzes transcripts for hiring insights' },
  { id: AGENTS.NEGOTIATION, name: 'Compensation Negotiation', purpose: 'Generates offer strategy and benchmarks' },
  { id: AGENTS.COMMUNICATION, name: 'Candidate Communication', purpose: 'Drafts and sends recruitment emails' },
]

// ---- Theme ----
const THEME_VARS: React.CSSProperties = {
  '--background': '0 0% 100%',
  '--foreground': '222 47% 11%',
  '--card': '0 0% 98%',
  '--card-foreground': '222 47% 11%',
  '--primary': '222 47% 11%',
  '--primary-foreground': '210 40% 98%',
  '--secondary': '210 40% 96%',
  '--secondary-foreground': '222 47% 11%',
  '--accent': '210 40% 92%',
  '--muted': '210 40% 94%',
  '--muted-foreground': '215 16% 47%',
  '--border': '214 32% 91%',
  '--destructive': '0 84% 60%',
  '--chart-1': '12 76% 61%',
  '--chart-2': '173 58% 39%',
  '--chart-3': '197 37% 24%',
  '--chart-4': '43 74% 66%',
  '--chart-5': '27 87% 67%',
  '--radius': '0.875rem',
} as React.CSSProperties

// ---- Types ----
interface SourcingCandidate {
  name: string
  current_title: string
  current_company: string
  location: string
  skills: string[]
  years_experience: number
  relevance_summary: string
  relevance_score: number
  source_platform: string
}

interface SourcingResponse {
  candidates: SourcingCandidate[]
  search_summary: string
  total_found: number
}

interface MatchedCandidate {
  name: string
  match_score: number
  skills_match_percentage: number
  top_matching_skills: string[]
  gap_areas: string[]
  experience_relevance: string
  match_rationale: string
  recommendation: string
}

interface MatchingResponse {
  matched_candidates: MatchedCandidate[]
  role_summary: string
  total_evaluated: number
}

interface EvalQuestion {
  id: number
  question: string
  category: string
  difficulty: string
  evaluation_criteria: string
}

interface EvalResult {
  question_id: number
  score: number
  feedback: string
}

interface EvaluationResponse {
  mode: string
  questions: EvalQuestion[]
  evaluations: EvalResult[]
  overall_score: number
  recommendation: string
  summary: string
}

interface ScheduledInterview {
  candidate_name: string
  interviewer_emails: string[]
  scheduled_date: string
  scheduled_time: string
  duration_minutes: number
  meet_link: string
  calendar_event_id: string
  status: string
  confirmation_sent: boolean
}

interface SchedulerResponse {
  scheduled_interviews: ScheduledInterview[]
  scheduling_summary: string
  conflicts_found: string[]
}

interface AnalysisResponse {
  candidate_name: string
  role: string
  competency_scores: {
    technical_skills: number
    communication: number
    problem_solving: number
    leadership_teamwork: number
    culture_fit: number
  }
  key_strengths: string[]
  concerns: string[]
  overall_score: number
  recommendation: string
  detailed_summary: string
}

interface NegotiationResponse {
  recommended_offer: number
  offer_justification: string
  negotiation_talking_points: string[]
  market_benchmarks: {
    percentile_25: number
    percentile_50: number
    percentile_75: number
    data_source: string
  }
  risk_assessment: string
  risk_level: string
  non_monetary_suggestions: string[]
  strategy_summary: string
}

interface CommunicationResponse {
  email_draft: {
    to: string
    subject: string
    body: string
    communication_type: string
  }
  sent_status: boolean
  sent_message: string
}

// ---- Helpers ----
function parseAgentResponse(result: any): any {
  try {
    const data = result?.response?.result
    if (!data) return null
    if (typeof data === 'string') {
      try { return JSON.parse(data) } catch { return { text: data } }
    }
    return data
  } catch { return null }
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) => i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part)
}

function scoreColor(score: number): string {
  if (score >= 80) return 'bg-emerald-100 text-emerald-800'
  if (score >= 60) return 'bg-amber-100 text-amber-800'
  return 'bg-red-100 text-red-800'
}

function scoreBorderColor(score: number): string {
  if (score >= 80) return 'border-emerald-300'
  if (score >= 60) return 'border-amber-300'
  return 'border-red-300'
}

function riskColor(level: string): string {
  const l = (level ?? '').toLowerCase()
  if (l === 'low') return 'bg-emerald-100 text-emerald-800'
  if (l === 'medium') return 'bg-amber-100 text-amber-800'
  return 'bg-red-100 text-red-800'
}

// ---- Sample Data ----
const SAMPLE_SOURCED: SourcingCandidate[] = [
  { name: 'Sarah Chen', current_title: 'Senior Software Engineer', current_company: 'Google', location: 'San Francisco, CA', skills: ['React', 'TypeScript', 'Node.js', 'Python', 'AWS'], years_experience: 7, relevance_summary: 'Strong full-stack engineer with extensive experience in modern web technologies and cloud infrastructure.', relevance_score: 92, source_platform: 'LinkedIn' },
  { name: 'Marcus Johnson', current_title: 'Lead Frontend Developer', current_company: 'Meta', location: 'New York, NY', skills: ['React', 'Vue.js', 'TypeScript', 'GraphQL', 'CSS'], years_experience: 6, relevance_summary: 'Expert frontend developer with leadership experience and deep knowledge of component architectures.', relevance_score: 87, source_platform: 'GitHub' },
  { name: 'Priya Patel', current_title: 'Full Stack Developer', current_company: 'Stripe', location: 'Austin, TX', skills: ['React', 'Python', 'Django', 'PostgreSQL', 'Docker'], years_experience: 5, relevance_summary: 'Versatile full-stack developer with fintech domain expertise and strong backend skills.', relevance_score: 84, source_platform: 'Indeed' },
  { name: 'James O\'Brien', current_title: 'Software Engineer II', current_company: 'Amazon', location: 'Seattle, WA', skills: ['Java', 'React', 'AWS', 'Microservices', 'Kubernetes'], years_experience: 4, relevance_summary: 'Cloud-native developer with strong systems design skills and scalable architecture experience.', relevance_score: 78, source_platform: 'LinkedIn' },
]

const SAMPLE_MATCHED: MatchedCandidate[] = [
  { name: 'Sarah Chen', match_score: 94, skills_match_percentage: 92, top_matching_skills: ['React', 'TypeScript', 'Node.js'], gap_areas: ['GraphQL'], experience_relevance: 'Highly relevant', match_rationale: 'Exceptional alignment with role requirements across all key technical areas.', recommendation: 'Strong Match' },
  { name: 'Marcus Johnson', match_score: 88, skills_match_percentage: 85, top_matching_skills: ['React', 'TypeScript', 'CSS'], gap_areas: ['Python', 'AWS'], experience_relevance: 'Very relevant', match_rationale: 'Strong frontend skills with leadership experience, minor gaps in backend.', recommendation: 'Good Match' },
  { name: 'Priya Patel', match_score: 82, skills_match_percentage: 78, top_matching_skills: ['React', 'Python', 'Docker'], gap_areas: ['TypeScript', 'GraphQL'], experience_relevance: 'Relevant', match_rationale: 'Solid full-stack capabilities with room for growth in specific areas.', recommendation: 'Good Match' },
]

const SAMPLE_DASHBOARD_ROLES = [
  { title: 'Senior Frontend Engineer', department: 'Engineering', candidates: 12, stage: 'Sourcing' },
  { title: 'Product Manager', department: 'Product', candidates: 8, stage: 'Interviews' },
  { title: 'Data Scientist', department: 'Analytics', candidates: 15, stage: 'Evaluation' },
  { title: 'DevOps Engineer', department: 'Infrastructure', candidates: 6, stage: 'Offer' },
]

const SAMPLE_ACTIVITY = [
  { action: 'Sarah Chen advanced to interview stage', time: '2 hours ago', type: 'progress' },
  { action: 'New assessment generated for Frontend role', time: '4 hours ago', type: 'assessment' },
  { action: 'Interview scheduled with Marcus Johnson', time: '5 hours ago', type: 'schedule' },
  { action: 'Offer strategy created for Senior Engineer role', time: '1 day ago', type: 'offer' },
  { action: '15 candidates sourced for Data Scientist role', time: '1 day ago', type: 'sourcing' },
]

// ---- Error Boundary ----
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ---- Navigation Tabs ----
type TabKey = 'dashboard' | 'sourcing' | 'matching' | 'evaluation' | 'scheduling' | 'analysis' | 'negotiation'

const NAV_ITEMS: { key: TabKey; label: string; icon: React.ReactNode }[] = [
  { key: 'dashboard', label: 'Dashboard', icon: <Home className="w-5 h-5" /> },
  { key: 'sourcing', label: 'Sourcing', icon: <UserPlus className="w-5 h-5" /> },
  { key: 'matching', label: 'Matching', icon: <Scale className="w-5 h-5" /> },
  { key: 'evaluation', label: 'Evaluation', icon: <ClipboardCheck className="w-5 h-5" /> },
  { key: 'scheduling', label: 'Scheduling', icon: <CalendarDays className="w-5 h-5" /> },
  { key: 'analysis', label: 'Analysis', icon: <BarChart3 className="w-5 h-5" /> },
  { key: 'negotiation', label: 'Negotiation', icon: <Banknotes className="w-5 h-5" /> },
]

// ---- Sub-components ----

function StatusBanner({ type, message, onDismiss }: { type: 'success' | 'error' | 'info'; message: string; onDismiss?: () => void }) {
  const colors = type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : type === 'error' ? 'bg-red-50 border-red-200 text-red-800' : 'bg-blue-50 border-blue-200 text-blue-800'
  return (
    <div className={`flex items-center justify-between px-4 py-3 rounded-lg border text-sm ${colors}`}>
      <div className="flex items-center gap-2">
        {type === 'success' && <CheckCircle2 className="w-4 h-4" />}
        {type === 'error' && <AlertCircle className="w-4 h-4" />}
        {type === 'info' && <AlertCircle className="w-4 h-4" />}
        <span>{message}</span>
      </div>
      {onDismiss && <button onClick={onDismiss} className="hover:opacity-70"><X className="w-4 h-4" /></button>}
    </div>
  )
}

function LoadingOverlay({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-4">
      <Loader2 className="w-8 h-8 animate-spin text-primary" />
      <p className="text-sm text-muted-foreground">{message}</p>
    </div>
  )
}

function EmptyState({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3 text-center">
      <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center text-muted-foreground">{icon}</div>
      <h3 className="font-medium text-foreground">{title}</h3>
      <p className="text-sm text-muted-foreground max-w-md">{description}</p>
    </div>
  )
}

function SkeletonCards({ count }: { count: number }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <Card key={i} className="overflow-hidden">
          <CardContent className="p-5 space-y-3">
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
            <div className="flex gap-2">
              <Skeleton className="h-6 w-16 rounded-full" />
              <Skeleton className="h-6 w-16 rounded-full" />
              <Skeleton className="h-6 w-16 rounded-full" />
            </div>
            <Skeleton className="h-4 w-full" />
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

// ---- Dashboard Screen ----
function DashboardScreen({ sampleMode }: { sampleMode: boolean }) {
  const metrics = [
    { label: 'Open Roles', value: sampleMode ? '4' : '0', icon: <Briefcase className="w-5 h-5" />, color: 'text-[hsl(12,76%,61%)]' },
    { label: 'In Pipeline', value: sampleMode ? '41' : '0', icon: <Users className="w-5 h-5" />, color: 'text-[hsl(173,58%,39%)]' },
    { label: 'Interviews This Week', value: sampleMode ? '7' : '0', icon: <CalendarDays className="w-5 h-5" />, color: 'text-[hsl(197,37%,24%)]' },
    { label: 'Offers Pending', value: sampleMode ? '2' : '0', icon: <FileText className="w-5 h-5" />, color: 'text-[hsl(43,74%,66%)]' },
  ]

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {metrics.map((m) => (
          <Card key={m.label} className="backdrop-blur-md bg-white/75 border-white/[0.18]">
            <CardContent className="p-5 flex items-center gap-4">
              <div className={`w-10 h-10 rounded-lg bg-muted flex items-center justify-center ${m.color}`}>{m.icon}</div>
              <div>
                <p className="text-2xl font-semibold tracking-tight">{m.value}</p>
                <p className="text-xs text-muted-foreground">{m.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="backdrop-blur-md bg-white/75 border-white/[0.18]">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Active Roles</CardTitle>
          </CardHeader>
          <CardContent>
            {sampleMode ? (
              <div className="space-y-3">
                {SAMPLE_DASHBOARD_ROLES.map((role) => (
                  <div key={role.title} className="flex items-center justify-between p-3 rounded-lg bg-background border border-border">
                    <div>
                      <p className="text-sm font-medium">{role.title}</p>
                      <p className="text-xs text-muted-foreground">{role.department} - {role.candidates} candidates</p>
                    </div>
                    <Badge variant="secondary" className="text-xs">{role.stage}</Badge>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState icon={<Briefcase className="w-5 h-5" />} title="No active roles" description="Start by sourcing candidates for a new role." />
            )}
          </CardContent>
        </Card>

        <Card className="backdrop-blur-md bg-white/75 border-white/[0.18]">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            {sampleMode ? (
              <div className="space-y-3">
                {SAMPLE_ACTIVITY.map((a, i) => (
                  <div key={i} className="flex items-start gap-3 p-2">
                    <div className="w-2 h-2 rounded-full bg-primary mt-1.5 shrink-0" />
                    <div>
                      <p className="text-sm">{a.action}</p>
                      <p className="text-xs text-muted-foreground">{a.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState icon={<Clock className="w-5 h-5" />} title="No recent activity" description="Activity will appear here as you use the platform." />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

// ---- Sourcing Screen ----
function SourcingScreen({
  sampleMode, candidates, loading, error, onSource, onClear, successMsg
}: {
  sampleMode: boolean
  candidates: SourcingCandidate[]
  loading: boolean
  error: string | null
  onSource: (jd: string, platforms: string[]) => void
  onClear: () => void
  successMsg: string | null
}) {
  const [jobDesc, setJobDesc] = useState('')
  const [platforms, setPlatforms] = useState<string[]>(['LinkedIn', 'Indeed'])
  const allPlatforms = ['LinkedIn', 'Indeed', 'Glassdoor', 'GitHub', 'AngelList']

  const togglePlatform = (p: string) => {
    setPlatforms(prev => prev.includes(p) ? prev.filter(x => x !== p) : [...prev, p])
  }

  const displayCandidates = sampleMode && candidates.length === 0 ? SAMPLE_SOURCED : candidates

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
      <div className="lg:col-span-2 space-y-4">
        <Card className="backdrop-blur-md bg-white/75 border-white/[0.18]">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Job Description</CardTitle>
            <CardDescription>Describe the role to source candidates</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <textarea
              className="w-full min-h-[180px] p-3 rounded-lg border border-border bg-background text-sm resize-y focus:outline-none focus:ring-2 focus:ring-primary/20"
              placeholder="e.g., Senior Frontend Engineer with 5+ years of React experience, TypeScript proficiency, and experience with modern web architectures..."
              value={sampleMode && !jobDesc ? 'Senior Frontend Engineer with 5+ years of React experience, TypeScript proficiency, and experience building scalable web applications. Must have experience with Node.js, cloud services (AWS/GCP), and modern CI/CD practices.' : jobDesc}
              onChange={(e) => setJobDesc(e.target.value)}
            />
            <div>
              <p className="text-xs font-medium text-muted-foreground mb-2">Search Platforms</p>
              <div className="flex flex-wrap gap-2">
                {allPlatforms.map((p) => (
                  <button
                    key={p}
                    onClick={() => togglePlatform(p)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${platforms.includes(p) ? 'bg-primary text-primary-foreground border-primary' : 'bg-background text-foreground border-border hover:bg-muted'}`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
            <button
              onClick={() => onSource(sampleMode && !jobDesc ? 'Senior Frontend Engineer with 5+ years of React experience, TypeScript proficiency, and experience building scalable web applications.' : jobDesc, platforms)}
              disabled={loading || (!jobDesc && !sampleMode)}
              className="w-full py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Processing...</> : <><Search className="w-4 h-4" /> Source Candidates</>}
            </button>
          </CardContent>
        </Card>
      </div>

      <div className="lg:col-span-3 space-y-4">
        {error && <StatusBanner type="error" message={error} onDismiss={onClear} />}
        {successMsg && <StatusBanner type="success" message={successMsg} />}

        {loading ? (
          <SkeletonCards count={4} />
        ) : displayCandidates.length > 0 ? (
          <ScrollArea className="h-[calc(100vh-220px)]">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pr-2">
              {displayCandidates.map((c, i) => (
                <Card key={i} className={`overflow-hidden border-l-4 ${scoreBorderColor(c.relevance_score)}`}>
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-semibold text-sm">{c.name}</p>
                        <p className="text-xs text-muted-foreground">{c.current_title} at {c.current_company}</p>
                      </div>
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${scoreColor(c.relevance_score)}`}>{c.relevance_score}%</span>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span>{c.location}</span>
                      <span>{c.years_experience} yrs exp</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {Array.isArray(c.skills) && c.skills.map((s, si) => (
                        <Badge key={si} variant="secondary" className="text-xs py-0">{s}</Badge>
                      ))}
                    </div>
                    <p className="text-xs text-muted-foreground">{c.relevance_summary}</p>
                    <div className="flex items-center justify-between">
                      <Badge variant="outline" className="text-xs">{c.source_platform}</Badge>
                      <button className="text-xs text-primary font-medium flex items-center gap-1 hover:underline">
                        Advance <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </ScrollArea>
        ) : (
          <EmptyState icon={<UserPlus className="w-5 h-5" />} title="No candidates sourced yet" description="Enter a job description and click Source Candidates to find relevant candidates across job boards." />
        )}
      </div>
    </div>
  )
}

// ---- Matching Screen ----
function MatchingScreen({
  sampleMode, candidates, sourcedCandidates, loading, error, onMatch, onClear, successMsg, selectedRole
}: {
  sampleMode: boolean
  candidates: MatchedCandidate[]
  sourcedCandidates: SourcingCandidate[]
  loading: boolean
  error: string | null
  onMatch: (roleDesc: string) => void
  onClear: () => void
  successMsg: string | null
  selectedRole: string
}) {
  const [roleDesc, setRoleDesc] = useState('')
  const [expandedRow, setExpandedRow] = useState<number | null>(null)
  const displayCandidates = sampleMode && candidates.length === 0 ? SAMPLE_MATCHED : candidates
  const sorted = [...displayCandidates].sort((a, b) => (b.match_score ?? 0) - (a.match_score ?? 0))

  return (
    <div className="space-y-6">
      <Card className="backdrop-blur-md bg-white/75 border-white/[0.18]">
        <CardContent className="p-5 flex flex-col md:flex-row items-start md:items-end gap-4">
          <div className="flex-1 w-full">
            <label className="text-xs font-medium text-muted-foreground mb-1 block">Role Description for Matching</label>
            <textarea
              className="w-full min-h-[60px] p-3 rounded-lg border border-border bg-background text-sm resize-y focus:outline-none focus:ring-2 focus:ring-primary/20"
              placeholder="Describe the role requirements or paste the job description..."
              value={sampleMode && !roleDesc ? 'Senior Frontend Engineer - React, TypeScript, Node.js, AWS, 5+ years experience' : roleDesc}
              onChange={(e) => setRoleDesc(e.target.value)}
            />
          </div>
          <button
            onClick={() => onMatch(sampleMode && !roleDesc ? 'Senior Frontend Engineer - React, TypeScript, Node.js, AWS, 5+ years experience' : roleDesc)}
            disabled={loading || (!roleDesc && !sampleMode)}
            className="px-6 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center gap-2 whitespace-nowrap"
          >
            {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Matching...</> : <><Target className="w-4 h-4" /> Match Candidates</>}
          </button>
        </CardContent>
      </Card>

      {error && <StatusBanner type="error" message={error} onDismiss={onClear} />}
      {successMsg && <StatusBanner type="success" message={successMsg} />}

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Card key={i}><CardContent className="p-4 space-y-2"><Skeleton className="h-5 w-1/3" /><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-2/3" /></CardContent></Card>
          ))}
        </div>
      ) : sorted.length > 0 ? (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="text-left text-xs font-medium text-muted-foreground p-3 w-12">#</th>
                  <th className="text-left text-xs font-medium text-muted-foreground p-3">Candidate</th>
                  <th className="text-left text-xs font-medium text-muted-foreground p-3">Match Score</th>
                  <th className="text-left text-xs font-medium text-muted-foreground p-3">Skills Match</th>
                  <th className="text-left text-xs font-medium text-muted-foreground p-3">Top Skills</th>
                  <th className="text-left text-xs font-medium text-muted-foreground p-3">Gaps</th>
                  <th className="text-left text-xs font-medium text-muted-foreground p-3">Recommendation</th>
                  <th className="text-left text-xs font-medium text-muted-foreground p-3 w-10"></th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((c, i) => (
                  <React.Fragment key={i}>
                    <tr className="border-b hover:bg-muted/30 cursor-pointer transition-colors" onClick={() => setExpandedRow(expandedRow === i ? null : i)}>
                      <td className="p-3 text-sm font-medium text-muted-foreground">{i + 1}</td>
                      <td className="p-3 text-sm font-medium">{c.name}</td>
                      <td className="p-3"><span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${scoreColor(c.match_score)}`}>{c.match_score}%</span></td>
                      <td className="p-3 text-sm">{c.skills_match_percentage}%</td>
                      <td className="p-3">
                        <div className="flex flex-wrap gap-1">
                          {Array.isArray(c.top_matching_skills) && c.top_matching_skills.slice(0, 3).map((s, si) => (
                            <Badge key={si} variant="secondary" className="text-xs py-0">{s}</Badge>
                          ))}
                        </div>
                      </td>
                      <td className="p-3">
                        <div className="flex flex-wrap gap-1">
                          {Array.isArray(c.gap_areas) && c.gap_areas.map((g, gi) => (
                            <Badge key={gi} variant="outline" className="text-xs py-0 text-amber-700 border-amber-300">{g}</Badge>
                          ))}
                        </div>
                      </td>
                      <td className="p-3"><Badge variant="secondary" className="text-xs">{c.recommendation}</Badge></td>
                      <td className="p-3">{expandedRow === i ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}</td>
                    </tr>
                    {expandedRow === i && (
                      <tr className="bg-muted/20">
                        <td colSpan={8} className="p-4 text-sm">
                          <div className="space-y-2">
                            <p><strong className="font-medium">Experience Relevance:</strong> {c.experience_relevance}</p>
                            <p><strong className="font-medium">Match Rationale:</strong> {c.match_rationale}</p>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <EmptyState icon={<Scale className="w-5 h-5" />} title="No matching results yet" description="Enter a role description and click Match Candidates to rank sourced candidates against the role requirements." />
      )}
    </div>
  )
}

// ---- Evaluation Screen ----
function EvaluationScreen({
  sampleMode, results, loading, error, onGenerate, onEvaluate, onClear, successMsg
}: {
  sampleMode: boolean
  results: EvaluationResponse | null
  loading: boolean
  error: string | null
  onGenerate: (context: string) => void
  onEvaluate: (candidate: string, responses: string) => void
  onClear: () => void
  successMsg: string | null
}) {
  const [roleContext, setRoleContext] = useState('')
  const [candidateName, setCandidateName] = useState('')
  const [candidateResponses, setCandidateResponses] = useState('')

  return (
    <Tabs defaultValue="generate" className="space-y-4">
      <TabsList className="bg-muted">
        <TabsTrigger value="generate">Generate Assessment</TabsTrigger>
        <TabsTrigger value="review">Review Responses</TabsTrigger>
      </TabsList>

      <TabsContent value="generate" className="space-y-4">
        <Card className="backdrop-blur-md bg-white/75 border-white/[0.18]">
          <CardContent className="p-5 space-y-4">
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Role Context</label>
              <textarea
                className="w-full min-h-[80px] p-3 rounded-lg border border-border bg-background text-sm resize-y focus:outline-none focus:ring-2 focus:ring-primary/20"
                placeholder="Describe the role, required skills, and what you want to assess..."
                value={sampleMode && !roleContext ? 'Senior Frontend Engineer - React, TypeScript, system design, performance optimization' : roleContext}
                onChange={(e) => setRoleContext(e.target.value)}
              />
            </div>
            <button
              onClick={() => onGenerate(sampleMode && !roleContext ? 'Senior Frontend Engineer - React, TypeScript, system design, performance optimization' : roleContext)}
              disabled={loading || (!roleContext && !sampleMode)}
              className="px-6 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center gap-2"
            >
              {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Generating...</> : <><ClipboardCheck className="w-4 h-4" /> Generate Assessment</>}
            </button>
          </CardContent>
        </Card>

        {error && <StatusBanner type="error" message={error} onDismiss={onClear} />}
        {successMsg && <StatusBanner type="success" message={successMsg} />}

        {loading ? (
          <SkeletonCards count={4} />
        ) : Array.isArray(results?.questions) && results.questions.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {results.questions.map((q, i) => (
              <Card key={i}>
                <CardContent className="p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <Badge variant="secondary" className="text-xs">{q.category}</Badge>
                    <Badge variant="outline" className={`text-xs ${(q.difficulty ?? '').toLowerCase() === 'hard' ? 'text-red-700 border-red-300' : (q.difficulty ?? '').toLowerCase() === 'medium' ? 'text-amber-700 border-amber-300' : 'text-emerald-700 border-emerald-300'}`}>{q.difficulty}</Badge>
                  </div>
                  <p className="text-sm font-medium">{q.question}</p>
                  <p className="text-xs text-muted-foreground"><strong>Criteria:</strong> {q.evaluation_criteria}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : null}
      </TabsContent>

      <TabsContent value="review" className="space-y-4">
        <Card className="backdrop-blur-md bg-white/75 border-white/[0.18]">
          <CardContent className="p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">Candidate Name</label>
                <input
                  type="text"
                  className="w-full p-3 rounded-lg border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                  placeholder="e.g., Sarah Chen"
                  value={candidateName}
                  onChange={(e) => setCandidateName(e.target.value)}
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Candidate Responses</label>
              <textarea
                className="w-full min-h-[120px] p-3 rounded-lg border border-border bg-background text-sm resize-y focus:outline-none focus:ring-2 focus:ring-primary/20"
                placeholder="Paste the candidate's assessment responses here..."
                value={candidateResponses}
                onChange={(e) => setCandidateResponses(e.target.value)}
              />
            </div>
            <button
              onClick={() => onEvaluate(candidateName, candidateResponses)}
              disabled={loading || !candidateName || !candidateResponses}
              className="px-6 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center gap-2"
            >
              {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Evaluating...</> : <><Award className="w-4 h-4" /> Evaluate Responses</>}
            </button>
          </CardContent>
        </Card>

        {error && <StatusBanner type="error" message={error} onDismiss={onClear} />}

        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-40 w-full" />
          </div>
        ) : results?.overall_score !== undefined && Array.isArray(results?.evaluations) && results.evaluations.length > 0 ? (
          <div className="space-y-4">
            <Card>
              <CardContent className="p-5">
                <div className="flex items-center gap-4 mb-4">
                  <div className={`w-16 h-16 rounded-full flex items-center justify-center text-xl font-bold ${scoreColor(results.overall_score)}`}>{results.overall_score}</div>
                  <div>
                    <p className="font-semibold">Overall Score</p>
                    <Badge className={`text-xs ${(results.recommendation ?? '').toLowerCase().includes('strong') ? 'bg-emerald-100 text-emerald-800' : (results.recommendation ?? '').toLowerCase().includes('weak') ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'}`}>{results.recommendation}</Badge>
                  </div>
                </div>
                {results.summary && <div className="mt-4 text-sm text-muted-foreground">{renderMarkdown(results.summary)}</div>}
              </CardContent>
            </Card>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {results.evaluations.map((ev, i) => (
                <Card key={i}>
                  <CardContent className="p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium">Question {ev.question_id}</p>
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${scoreColor(ev.score * 10)}`}>{ev.score}/10</span>
                    </div>
                    <p className="text-xs text-muted-foreground">{ev.feedback}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        ) : (
          <EmptyState icon={<ClipboardCheck className="w-5 h-5" />} title="No evaluation results" description="Select a candidate and paste their assessment responses to evaluate." />
        )}
      </TabsContent>
    </Tabs>
  )
}

// ---- Scheduling Screen ----
function SchedulingScreen({
  sampleMode, interviews, loading, error, onSchedule, onClear, successMsg
}: {
  sampleMode: boolean
  interviews: ScheduledInterview[]
  loading: boolean
  error: string | null
  onSchedule: (data: any) => void
  onClear: () => void
  successMsg: string | null
}) {
  const [form, setForm] = useState({
    candidateName: '',
    candidateEmail: '',
    interviewerEmails: '',
    startDate: '',
    endDate: '',
    duration: '60',
    title: '',
  })

  const updateForm = (field: string, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Card className="backdrop-blur-md bg-white/75 border-white/[0.18]">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Schedule Interview</CardTitle>
          <CardDescription>Provide interview details to schedule via Google Calendar</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Candidate Name *</label>
              <input type="text" className="w-full p-2.5 rounded-lg border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20" placeholder="Sarah Chen" value={form.candidateName} onChange={(e) => updateForm('candidateName', e.target.value)} />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Candidate Email *</label>
              <input type="email" className="w-full p-2.5 rounded-lg border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20" placeholder="sarah@email.com" value={form.candidateEmail} onChange={(e) => updateForm('candidateEmail', e.target.value)} />
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block">Interviewer Email(s) *</label>
            <input type="text" className="w-full p-2.5 rounded-lg border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20" placeholder="interviewer@company.com, panel@company.com" value={form.interviewerEmails} onChange={(e) => updateForm('interviewerEmails', e.target.value)} />
            <p className="text-xs text-muted-foreground mt-1">Separate multiple emails with commas</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Start Date *</label>
              <input type="date" className="w-full p-2.5 rounded-lg border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20" value={form.startDate} onChange={(e) => updateForm('startDate', e.target.value)} />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">End Date *</label>
              <input type="date" className="w-full p-2.5 rounded-lg border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20" value={form.endDate} onChange={(e) => updateForm('endDate', e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Duration</label>
              <select className="w-full p-2.5 rounded-lg border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20" value={form.duration} onChange={(e) => updateForm('duration', e.target.value)}>
                <option value="30">30 minutes</option>
                <option value="45">45 minutes</option>
                <option value="60">60 minutes</option>
                <option value="90">90 minutes</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Interview Title *</label>
              <input type="text" className="w-full p-2.5 rounded-lg border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20" placeholder="Technical Interview - Round 1" value={form.title} onChange={(e) => updateForm('title', e.target.value)} />
            </div>
          </div>
          <button
            onClick={() => onSchedule(form)}
            disabled={loading || !form.candidateName || !form.candidateEmail || !form.interviewerEmails || !form.startDate || !form.endDate || !form.title}
            className="w-full py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Scheduling...</> : <><CalendarDays className="w-4 h-4" /> Schedule Interview</>}
          </button>
        </CardContent>
      </Card>

      <div className="space-y-4">
        {error && <StatusBanner type="error" message={error} onDismiss={onClear} />}
        {successMsg && <StatusBanner type="success" message={successMsg} />}

        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 2 }).map((_, i) => <Card key={i}><CardContent className="p-4 space-y-2"><Skeleton className="h-5 w-1/3" /><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-2/3" /></CardContent></Card>)}
          </div>
        ) : Array.isArray(interviews) && interviews.length > 0 ? (
          <ScrollArea className="h-[calc(100vh-220px)]">
            <div className="space-y-4 pr-2">
              {interviews.map((iv, i) => (
                <Card key={i}>
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-semibold text-sm">{iv.candidate_name}</p>
                        <p className="text-xs text-muted-foreground">{iv.scheduled_date} at {iv.scheduled_time} - {iv.duration_minutes} min</p>
                      </div>
                      <Badge variant="secondary" className="text-xs">{iv.status}</Badge>
                    </div>
                    <div className="text-xs text-muted-foreground space-y-1">
                      <p><strong className="font-medium">Interviewers:</strong> {Array.isArray(iv.interviewer_emails) ? iv.interviewer_emails.join(', ') : ''}</p>
                      {iv.meet_link && (
                        <a href={iv.meet_link} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline flex items-center gap-1">
                          <ExternalLink className="w-3 h-3" /> Join Meeting
                        </a>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {iv.confirmation_sent ? (
                        <span className="flex items-center gap-1 text-xs text-emerald-600"><CheckCircle2 className="w-3 h-3" /> Confirmation sent</span>
                      ) : (
                        <span className="flex items-center gap-1 text-xs text-amber-600"><Clock className="w-3 h-3" /> Pending confirmation</span>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </ScrollArea>
        ) : (
          <EmptyState icon={<CalendarDays className="w-5 h-5" />} title="No scheduled interviews" description="Fill in the interview details and click Schedule Interview to create a calendar event." />
        )}
      </div>
    </div>
  )
}

// ---- Analysis Screen ----
function AnalysisScreen({
  sampleMode, report, loading, error, onAnalyze, onClear, successMsg
}: {
  sampleMode: boolean
  report: AnalysisResponse | null
  loading: boolean
  error: string | null
  onAnalyze: (name: string, role: string, transcript: string) => void
  onClear: () => void
  successMsg: string | null
}) {
  const [candidateName, setCandidateName] = useState('')
  const [role, setRole] = useState('')
  const [transcript, setTranscript] = useState('')

  const competencies = report?.competency_scores ? [
    { label: 'Technical Skills', value: report.competency_scores.technical_skills ?? 0, color: 'bg-[hsl(12,76%,61%)]' },
    { label: 'Communication', value: report.competency_scores.communication ?? 0, color: 'bg-[hsl(173,58%,39%)]' },
    { label: 'Problem Solving', value: report.competency_scores.problem_solving ?? 0, color: 'bg-[hsl(197,37%,24%)]' },
    { label: 'Leadership & Teamwork', value: report.competency_scores.leadership_teamwork ?? 0, color: 'bg-[hsl(43,74%,66%)]' },
    { label: 'Culture Fit', value: report.competency_scores.culture_fit ?? 0, color: 'bg-[hsl(27,87%,67%)]' },
  ] : []

  return (
    <div className="space-y-6">
      <Card className="backdrop-blur-md bg-white/75 border-white/[0.18]">
        <CardContent className="p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Candidate Name *</label>
              <input type="text" className="w-full p-2.5 rounded-lg border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20" placeholder="Sarah Chen" value={candidateName} onChange={(e) => setCandidateName(e.target.value)} />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Role *</label>
              <input type="text" className="w-full p-2.5 rounded-lg border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20" placeholder="Senior Frontend Engineer" value={role} onChange={(e) => setRole(e.target.value)} />
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block">Interview Transcript *</label>
            <textarea
              className="w-full min-h-[150px] p-3 rounded-lg border border-border bg-background text-sm resize-y focus:outline-none focus:ring-2 focus:ring-primary/20"
              placeholder="Paste the interview transcript here..."
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
            />
          </div>
          <button
            onClick={() => onAnalyze(candidateName, role, transcript)}
            disabled={loading || !candidateName || !role || !transcript}
            className="px-6 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center gap-2"
          >
            {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Analyzing...</> : <><BarChart3 className="w-4 h-4" /> Analyze Interview</>}
          </button>
        </CardContent>
      </Card>

      {error && <StatusBanner type="error" message={error} onDismiss={onClear} />}
      {successMsg && <StatusBanner type="success" message={successMsg} />}

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      ) : report ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Card className="lg:col-span-1">
              <CardContent className="p-5 flex flex-col items-center justify-center text-center space-y-3">
                <div className={`w-20 h-20 rounded-full flex items-center justify-center text-2xl font-bold ${scoreColor(report.overall_score ?? 0)}`}>{report.overall_score ?? 0}</div>
                <div>
                  <p className="text-sm font-medium">{report.candidate_name ?? 'Candidate'}</p>
                  <p className="text-xs text-muted-foreground">{report.role ?? ''}</p>
                </div>
                <Badge className={`text-xs ${(report.recommendation ?? '').toLowerCase().includes('strong hire') || (report.recommendation ?? '').toLowerCase().includes('hire') ? 'bg-emerald-100 text-emerald-800' : (report.recommendation ?? '').toLowerCase().includes('no') ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'}`}>{report.recommendation ?? 'Pending'}</Badge>
              </CardContent>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Competency Scores</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {competencies.map((comp) => (
                  <div key={comp.label} className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-xs font-medium">{comp.label}</span>
                      <span className="text-xs text-muted-foreground">{comp.value}/100</span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-2.5">
                      <div className={`h-2.5 rounded-full transition-all duration-500 ${comp.color}`} style={{ width: `${Math.min(comp.value, 100)}%` }} />
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2"><Star className="w-4 h-4 text-emerald-600" /> Key Strengths</CardTitle>
              </CardHeader>
              <CardContent>
                {Array.isArray(report.key_strengths) && report.key_strengths.length > 0 ? (
                  <ul className="space-y-2">
                    {report.key_strengths.map((s, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm"><CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" /><span>{s}</span></li>
                    ))}
                  </ul>
                ) : <p className="text-sm text-muted-foreground">No strengths data</p>}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2"><AlertCircle className="w-4 h-4 text-amber-600" /> Concerns</CardTitle>
              </CardHeader>
              <CardContent>
                {Array.isArray(report.concerns) && report.concerns.length > 0 ? (
                  <ul className="space-y-2">
                    {report.concerns.map((c, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm"><AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" /><span>{c}</span></li>
                    ))}
                  </ul>
                ) : <p className="text-sm text-muted-foreground">No concerns noted</p>}
              </CardContent>
            </Card>
          </div>

          {report.detailed_summary && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Detailed Summary</CardTitle>
              </CardHeader>
              <CardContent>{renderMarkdown(report.detailed_summary)}</CardContent>
            </Card>
          )}
        </div>
      ) : (
        <EmptyState icon={<BarChart3 className="w-5 h-5" />} title="No analysis report" description="Enter candidate details and paste the interview transcript to generate a comprehensive analysis." />
      )}
    </div>
  )
}

// ---- Negotiation Screen ----
function NegotiationScreen({
  sampleMode, strategy, loading, error, onNegotiate, onClear, successMsg
}: {
  sampleMode: boolean
  strategy: NegotiationResponse | null
  loading: boolean
  error: string | null
  onNegotiate: (data: any) => void
  onClear: () => void
  successMsg: string | null
}) {
  const [form, setForm] = useState({
    budgetMin: '',
    budgetMax: '',
    candidateExpected: '',
    roleLevel: 'Senior',
    roleTitle: '',
    location: '',
    industry: '',
  })

  const updateForm = (field: string, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  const benchmarks = strategy?.market_benchmarks
  const maxBenchmark = Math.max(benchmarks?.percentile_75 ?? 0, strategy?.recommended_offer ?? 0, 1)

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Card className="backdrop-blur-md bg-white/75 border-white/[0.18]">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Offer Parameters</CardTitle>
          <CardDescription>Provide budget and candidate details for offer strategy</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Budget Min ($) *</label>
              <input type="number" className="w-full p-2.5 rounded-lg border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20" placeholder="120000" value={form.budgetMin} onChange={(e) => updateForm('budgetMin', e.target.value)} />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Budget Max ($) *</label>
              <input type="number" className="w-full p-2.5 rounded-lg border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20" placeholder="180000" value={form.budgetMax} onChange={(e) => updateForm('budgetMax', e.target.value)} />
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block">Candidate Expected Salary ($) *</label>
            <input type="number" className="w-full p-2.5 rounded-lg border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20" placeholder="165000" value={form.candidateExpected} onChange={(e) => updateForm('candidateExpected', e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Role Level</label>
              <select className="w-full p-2.5 rounded-lg border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20" value={form.roleLevel} onChange={(e) => updateForm('roleLevel', e.target.value)}>
                <option value="Junior">Junior</option>
                <option value="Mid">Mid</option>
                <option value="Senior">Senior</option>
                <option value="Lead">Lead</option>
                <option value="Principal">Principal</option>
                <option value="Director">Director</option>
                <option value="VP">VP</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Role Title *</label>
              <input type="text" className="w-full p-2.5 rounded-lg border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20" placeholder="Frontend Engineer" value={form.roleTitle} onChange={(e) => updateForm('roleTitle', e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Location</label>
              <input type="text" className="w-full p-2.5 rounded-lg border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20" placeholder="San Francisco, CA" value={form.location} onChange={(e) => updateForm('location', e.target.value)} />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Industry</label>
              <input type="text" className="w-full p-2.5 rounded-lg border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20" placeholder="Technology" value={form.industry} onChange={(e) => updateForm('industry', e.target.value)} />
            </div>
          </div>
          <button
            onClick={() => onNegotiate(form)}
            disabled={loading || !form.budgetMin || !form.budgetMax || !form.candidateExpected || !form.roleTitle}
            className="w-full py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Generating Strategy...</> : <><DollarSign className="w-4 h-4" /> Generate Offer Strategy</>}
          </button>
        </CardContent>
      </Card>

      <div className="space-y-4">
        {error && <StatusBanner type="error" message={error} onDismiss={onClear} />}
        {successMsg && <StatusBanner type="success" message={successMsg} />}

        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-40 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        ) : strategy ? (
          <ScrollArea className="h-[calc(100vh-220px)]">
            <div className="space-y-4 pr-2">
              <Card className="border-2 border-emerald-200">
                <CardContent className="p-5 text-center">
                  <p className="text-xs text-muted-foreground mb-1">Recommended Offer</p>
                  <p className="text-3xl font-bold text-foreground">${(strategy.recommended_offer ?? 0).toLocaleString()}</p>
                  <p className="text-sm text-muted-foreground mt-2">{strategy.offer_justification}</p>
                </CardContent>
              </Card>

              {benchmarks && (
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base">Market Benchmarks</CardTitle>
                    {benchmarks.data_source && <CardDescription className="text-xs">Source: {benchmarks.data_source}</CardDescription>}
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {[
                      { label: '25th Percentile', value: benchmarks.percentile_25 ?? 0 },
                      { label: '50th Percentile', value: benchmarks.percentile_50 ?? 0 },
                      { label: '75th Percentile', value: benchmarks.percentile_75 ?? 0 },
                    ].map((b) => (
                      <div key={b.label} className="space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-medium">{b.label}</span>
                          <span className="text-xs text-muted-foreground">${b.value.toLocaleString()}</span>
                        </div>
                        <div className="w-full bg-muted rounded-full h-2">
                          <div className="h-2 rounded-full bg-[hsl(173,58%,39%)] transition-all" style={{ width: `${maxBenchmark > 0 ? (b.value / maxBenchmark) * 100 : 0}%` }} />
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}

              <Card>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">Risk Assessment</CardTitle>
                    <Badge className={`text-xs ${riskColor(strategy.risk_level ?? '')}`}>{strategy.risk_level ?? 'Unknown'}</Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">{strategy.risk_assessment}</p>
                </CardContent>
              </Card>

              {Array.isArray(strategy.negotiation_talking_points) && strategy.negotiation_talking_points.length > 0 && (
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base flex items-center gap-2"><MessageSquare className="w-4 h-4" /> Talking Points</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {strategy.negotiation_talking_points.map((tp, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm"><ChevronRight className="w-4 h-4 text-primary shrink-0 mt-0.5" /><span>{tp}</span></li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              )}

              {Array.isArray(strategy.non_monetary_suggestions) && strategy.non_monetary_suggestions.length > 0 && (
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base flex items-center gap-2"><Lightbulb className="w-4 h-4" /> Non-Monetary Suggestions</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {strategy.non_monetary_suggestions.map((s, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm"><CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" /><span>{s}</span></li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              )}

              {strategy.strategy_summary && (
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base">Strategy Summary</CardTitle>
                  </CardHeader>
                  <CardContent>{renderMarkdown(strategy.strategy_summary)}</CardContent>
                </Card>
              )}
            </div>
          </ScrollArea>
        ) : (
          <EmptyState icon={<Banknotes className="w-5 h-5" />} title="No offer strategy" description="Enter budget parameters and candidate expectations to generate a comprehensive compensation strategy." />
        )}
      </div>
    </div>
  )
}

// ---- Communication Panel ----
function CommunicationPanel({
  visible, onClose, loading, error, result, onSend, onClear
}: {
  visible: boolean
  onClose: () => void
  loading: boolean
  error: string | null
  result: CommunicationResponse | null
  onSend: (data: any) => void
  onClear: () => void
}) {
  const [form, setForm] = useState({
    recipientEmail: '',
    candidateName: '',
    roleContext: '',
    commType: 'Status Update',
    customMessage: '',
  })

  const updateForm = (field: string, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  if (!visible) return null

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md bg-background border-l border-border shadow-2xl flex flex-col h-full">
        <div className="flex items-center justify-between p-4 border-b border-border">
          <h2 className="text-base font-semibold flex items-center gap-2"><Mail className="w-4 h-4" /> Send Communication</h2>
          <button onClick={onClose} className="p-1 rounded hover:bg-muted"><X className="w-5 h-5" /></button>
        </div>
        <ScrollArea className="flex-1">
          <div className="p-4 space-y-4">
            {error && <StatusBanner type="error" message={error} onDismiss={onClear} />}

            {result ? (
              <div className="space-y-4">
                <StatusBanner type={result.sent_status ? 'success' : 'info'} message={result.sent_message ?? (result.sent_status ? 'Email sent successfully' : 'Email drafted')} />
                {result.email_draft && (
                  <Card>
                    <CardContent className="p-4 space-y-3">
                      <div>
                        <p className="text-xs text-muted-foreground">To</p>
                        <p className="text-sm font-medium">{result.email_draft.to}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Subject</p>
                        <p className="text-sm font-medium">{result.email_draft.subject}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Type</p>
                        <Badge variant="secondary" className="text-xs">{result.email_draft.communication_type}</Badge>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Body</p>
                        <div className="text-sm bg-muted/50 p-3 rounded-lg whitespace-pre-wrap">{result.email_draft.body}</div>
                      </div>
                    </CardContent>
                  </Card>
                )}
                <button
                  onClick={() => { onClear(); }}
                  className="w-full py-2 rounded-lg bg-secondary text-secondary-foreground text-sm font-medium hover:opacity-90"
                >
                  Send Another
                </button>
              </div>
            ) : (
              <>
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1 block">Recipient Email *</label>
                  <input type="email" className="w-full p-2.5 rounded-lg border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20" placeholder="candidate@email.com" value={form.recipientEmail} onChange={(e) => updateForm('recipientEmail', e.target.value)} />
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1 block">Candidate Name *</label>
                  <input type="text" className="w-full p-2.5 rounded-lg border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20" placeholder="Sarah Chen" value={form.candidateName} onChange={(e) => updateForm('candidateName', e.target.value)} />
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1 block">Role Context</label>
                  <input type="text" className="w-full p-2.5 rounded-lg border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20" placeholder="Senior Frontend Engineer" value={form.roleContext} onChange={(e) => updateForm('roleContext', e.target.value)} />
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1 block">Communication Type *</label>
                  <select className="w-full p-2.5 rounded-lg border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20" value={form.commType} onChange={(e) => updateForm('commType', e.target.value)}>
                    <option value="Status Update">Status Update</option>
                    <option value="Rejection">Rejection</option>
                    <option value="Next Steps">Next Steps</option>
                    <option value="Interview Invitation">Interview Invitation</option>
                    <option value="Offer Letter">Offer Letter</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1 block">Custom Message / Context</label>
                  <textarea className="w-full min-h-[100px] p-3 rounded-lg border border-border bg-background text-sm resize-y focus:outline-none focus:ring-2 focus:ring-primary/20" placeholder="Add any additional context or custom message content..." value={form.customMessage} onChange={(e) => updateForm('customMessage', e.target.value)} />
                </div>
                <button
                  onClick={() => onSend(form)}
                  disabled={loading || !form.recipientEmail || !form.candidateName}
                  className="w-full py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Sending...</> : <><Send className="w-4 h-4" /> Draft &amp; Send Email</>}
                </button>
              </>
            )}
          </div>
        </ScrollArea>
      </div>
    </div>
  )
}

// ---- Main Page ----
export default function Page() {
  // Navigation
  const [activeTab, setActiveTab] = useState<TabKey>('dashboard')
  const [sampleMode, setSampleMode] = useState(false)
  const [selectedRole, setSelectedRole] = useState('')
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  // Communication panel
  const [showCommPanel, setShowCommPanel] = useState(false)

  // Agent states
  const [sourcedCandidates, setSourcedCandidates] = useState<SourcingCandidate[]>([])
  const [sourcingLoading, setSourcingLoading] = useState(false)
  const [sourcingError, setSourcingError] = useState<string | null>(null)
  const [sourcingSuccess, setSourcingSuccess] = useState<string | null>(null)

  const [matchedCandidates, setMatchedCandidates] = useState<MatchedCandidate[]>([])
  const [matchingLoading, setMatchingLoading] = useState(false)
  const [matchingError, setMatchingError] = useState<string | null>(null)
  const [matchingSuccess, setMatchingSuccess] = useState<string | null>(null)

  const [evaluationResults, setEvaluationResults] = useState<EvaluationResponse | null>(null)
  const [evalLoading, setEvalLoading] = useState(false)
  const [evalError, setEvalError] = useState<string | null>(null)
  const [evalSuccess, setEvalSuccess] = useState<string | null>(null)

  const [scheduledInterviews, setScheduledInterviews] = useState<ScheduledInterview[]>([])
  const [schedLoading, setSchedLoading] = useState(false)
  const [schedError, setSchedError] = useState<string | null>(null)
  const [schedSuccess, setSchedSuccess] = useState<string | null>(null)

  const [analysisReport, setAnalysisReport] = useState<AnalysisResponse | null>(null)
  const [analysisLoading, setAnalysisLoading] = useState(false)
  const [analysisError, setAnalysisError] = useState<string | null>(null)
  const [analysisSuccess, setAnalysisSuccess] = useState<string | null>(null)

  const [negotiationStrategy, setNegotiationStrategy] = useState<NegotiationResponse | null>(null)
  const [negoLoading, setNegoLoading] = useState(false)
  const [negoError, setNegoError] = useState<string | null>(null)
  const [negoSuccess, setNegoSuccess] = useState<string | null>(null)

  const [commResult, setCommResult] = useState<CommunicationResponse | null>(null)
  const [commLoading, setCommLoading] = useState(false)
  const [commError, setCommError] = useState<string | null>(null)

  // ---- Agent Handlers ----
  const handleSource = useCallback(async (jd: string, platforms: string[]) => {
    setSourcingLoading(true)
    setSourcingError(null)
    setSourcingSuccess(null)
    setActiveAgentId(AGENTS.SOURCING)
    try {
      const message = `Source candidates for the following role:\n\n${jd}\n\nSearch on: ${platforms.join(', ')}`
      const result = await callAIAgent(message, AGENTS.SOURCING)
      if (result.success) {
        const data = parseAgentResponse(result) as SourcingResponse
        if (data) {
          const cands = Array.isArray(data.candidates) ? data.candidates : []
          setSourcedCandidates(cands)
          setSourcingSuccess(`Found ${data.total_found ?? cands.length} candidates. ${data.search_summary ?? ''}`)
        } else {
          setSourcingError('Unexpected response format from sourcing agent.')
        }
      } else {
        setSourcingError(result.error ?? 'Failed to source candidates.')
      }
    } catch (e: any) {
      setSourcingError(e?.message ?? 'Network error')
    } finally {
      setSourcingLoading(false)
      setActiveAgentId(null)
    }
  }, [])

  const handleMatch = useCallback(async (roleDesc: string) => {
    setMatchingLoading(true)
    setMatchingError(null)
    setMatchingSuccess(null)
    setActiveAgentId(AGENTS.MATCHING)
    try {
      const candidateSummary = sourcedCandidates.length > 0
        ? `\n\nCandidate profiles:\n${sourcedCandidates.map(c => `- ${c.name}: ${c.current_title} at ${c.current_company}, Skills: ${Array.isArray(c.skills) ? c.skills.join(', ') : ''}, ${c.years_experience} years exp`).join('\n')}`
        : ''
      const message = `Match and rank candidates against this role:\n\n${roleDesc}${candidateSummary}`
      const result = await callAIAgent(message, AGENTS.MATCHING)
      if (result.success) {
        const data = parseAgentResponse(result) as MatchingResponse
        if (data) {
          const cands = Array.isArray(data.matched_candidates) ? data.matched_candidates : []
          setMatchedCandidates(cands)
          setMatchingSuccess(`Evaluated ${data.total_evaluated ?? cands.length} candidates. ${data.role_summary ?? ''}`)
        } else {
          setMatchingError('Unexpected response format from matching agent.')
        }
      } else {
        setMatchingError(result.error ?? 'Failed to match candidates.')
      }
    } catch (e: any) {
      setMatchingError(e?.message ?? 'Network error')
    } finally {
      setMatchingLoading(false)
      setActiveAgentId(null)
    }
  }, [sourcedCandidates])

  const handleGenerateAssessment = useCallback(async (context: string) => {
    setEvalLoading(true)
    setEvalError(null)
    setEvalSuccess(null)
    setActiveAgentId(AGENTS.EVALUATION)
    try {
      const message = `Generate screening assessment questions for the following role:\n\n${context}\n\nMode: generate`
      const result = await callAIAgent(message, AGENTS.EVALUATION)
      if (result.success) {
        const data = parseAgentResponse(result) as EvaluationResponse
        if (data) {
          setEvaluationResults(data)
          const qCount = Array.isArray(data.questions) ? data.questions.length : 0
          setEvalSuccess(`Generated ${qCount} assessment questions.`)
        } else {
          setEvalError('Unexpected response format from evaluation agent.')
        }
      } else {
        setEvalError(result.error ?? 'Failed to generate assessment.')
      }
    } catch (e: any) {
      setEvalError(e?.message ?? 'Network error')
    } finally {
      setEvalLoading(false)
      setActiveAgentId(null)
    }
  }, [])

  const handleEvaluateResponses = useCallback(async (candidate: string, responses: string) => {
    setEvalLoading(true)
    setEvalError(null)
    setEvalSuccess(null)
    setActiveAgentId(AGENTS.EVALUATION)
    try {
      const message = `Evaluate candidate responses.\n\nCandidate: ${candidate}\nMode: evaluate\n\nResponses:\n${responses}`
      const result = await callAIAgent(message, AGENTS.EVALUATION)
      if (result.success) {
        const data = parseAgentResponse(result) as EvaluationResponse
        if (data) {
          setEvaluationResults(data)
          setEvalSuccess(`Evaluation complete. Overall score: ${data.overall_score ?? 'N/A'}`)
        } else {
          setEvalError('Unexpected response format from evaluation agent.')
        }
      } else {
        setEvalError(result.error ?? 'Failed to evaluate responses.')
      }
    } catch (e: any) {
      setEvalError(e?.message ?? 'Network error')
    } finally {
      setEvalLoading(false)
      setActiveAgentId(null)
    }
  }, [])

  const handleSchedule = useCallback(async (formData: any) => {
    setSchedLoading(true)
    setSchedError(null)
    setSchedSuccess(null)
    setActiveAgentId(AGENTS.SCHEDULER)
    try {
      const message = `Schedule an interview for candidate ${formData.candidateName} (email: ${formData.candidateEmail}).\nInterviewer(s): ${formData.interviewerEmails}.\nPreferred dates: ${formData.startDate} to ${formData.endDate}.\nDuration: ${formData.duration} minutes.\nInterview title: ${formData.title}.`
      const result = await callAIAgent(message, AGENTS.SCHEDULER)
      if (result.success) {
        const data = parseAgentResponse(result) as SchedulerResponse
        if (data) {
          const interviews = Array.isArray(data.scheduled_interviews) ? data.scheduled_interviews : []
          setScheduledInterviews(prev => [...prev, ...interviews])
          setSchedSuccess(data.scheduling_summary ?? `Interview scheduled for ${formData.candidateName}.`)
          if (Array.isArray(data.conflicts_found) && data.conflicts_found.length > 0) {
            setSchedError(`Conflicts found: ${data.conflicts_found.join(', ')}`)
          }
        } else {
          setSchedError('Unexpected response format from scheduler agent.')
        }
      } else {
        setSchedError(result.error ?? 'Failed to schedule interview.')
      }
    } catch (e: any) {
      setSchedError(e?.message ?? 'Network error')
    } finally {
      setSchedLoading(false)
      setActiveAgentId(null)
    }
  }, [])

  const handleAnalyze = useCallback(async (name: string, role: string, transcript: string) => {
    setAnalysisLoading(true)
    setAnalysisError(null)
    setAnalysisSuccess(null)
    setActiveAgentId(AGENTS.ANALYSIS)
    try {
      const message = `Analyze the following interview transcript.\n\nCandidate: ${name}\nRole: ${role}\n\nTranscript:\n${transcript}`
      const result = await callAIAgent(message, AGENTS.ANALYSIS)
      if (result.success) {
        const data = parseAgentResponse(result) as AnalysisResponse
        if (data) {
          setAnalysisReport(data)
          setAnalysisSuccess(`Analysis complete for ${data.candidate_name ?? name}. Overall score: ${data.overall_score ?? 'N/A'}`)
        } else {
          setAnalysisError('Unexpected response format from analysis agent.')
        }
      } else {
        setAnalysisError(result.error ?? 'Failed to analyze interview.')
      }
    } catch (e: any) {
      setAnalysisError(e?.message ?? 'Network error')
    } finally {
      setAnalysisLoading(false)
      setActiveAgentId(null)
    }
  }, [])

  const handleNegotiate = useCallback(async (formData: any) => {
    setNegoLoading(true)
    setNegoError(null)
    setNegoSuccess(null)
    setActiveAgentId(AGENTS.NEGOTIATION)
    try {
      const message = `Generate an offer strategy.\n\nRole: ${formData.roleLevel} ${formData.roleTitle}\nLocation: ${formData.location || 'Not specified'}\nIndustry: ${formData.industry || 'Not specified'}\nBudget range: $${formData.budgetMin} - $${formData.budgetMax}\nCandidate expected salary: $${formData.candidateExpected}`
      const result = await callAIAgent(message, AGENTS.NEGOTIATION)
      if (result.success) {
        const data = parseAgentResponse(result) as NegotiationResponse
        if (data) {
          setNegotiationStrategy(data)
          setNegoSuccess(`Offer strategy generated. Recommended offer: $${(data.recommended_offer ?? 0).toLocaleString()}`)
        } else {
          setNegoError('Unexpected response format from negotiation agent.')
        }
      } else {
        setNegoError(result.error ?? 'Failed to generate negotiation strategy.')
      }
    } catch (e: any) {
      setNegoError(e?.message ?? 'Network error')
    } finally {
      setNegoLoading(false)
      setActiveAgentId(null)
    }
  }, [])

  const handleSendCommunication = useCallback(async (formData: any) => {
    setCommLoading(true)
    setCommError(null)
    setCommResult(null)
    setActiveAgentId(AGENTS.COMMUNICATION)
    try {
      const message = `Draft and send a ${formData.commType} email.\n\nRecipient email: ${formData.recipientEmail}\nCandidate name: ${formData.candidateName}\nRole: ${formData.roleContext || 'Not specified'}\nCommunication type: ${formData.commType}\n${formData.customMessage ? `Additional context: ${formData.customMessage}` : ''}`
      const result = await callAIAgent(message, AGENTS.COMMUNICATION)
      if (result.success) {
        const data = parseAgentResponse(result) as CommunicationResponse
        if (data) {
          setCommResult(data)
        } else {
          setCommError('Unexpected response format from communication agent.')
        }
      } else {
        setCommError(result.error ?? 'Failed to send communication.')
      }
    } catch (e: any) {
      setCommError(e?.message ?? 'Network error')
    } finally {
      setCommLoading(false)
      setActiveAgentId(null)
    }
  }, [])

  const tabTitles: Record<TabKey, string> = {
    dashboard: 'Dashboard',
    sourcing: 'Candidate Sourcing',
    matching: 'Candidate Matching',
    evaluation: 'Assessment & Evaluation',
    scheduling: 'Interview Scheduling',
    analysis: 'Interview Analysis',
    negotiation: 'Compensation & Offers',
  }

  return (
    <ErrorBoundary>
      <div style={THEME_VARS} className="min-h-screen bg-background text-foreground font-sans tracking-tight">
        <div className="flex h-screen overflow-hidden">
          {/* Sidebar */}
          <aside className="hidden md:flex w-64 flex-col bg-card border-r border-border shrink-0">
            <div className="p-5 border-b border-border">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center">
                  <Briefcase className="w-5 h-5 text-primary-foreground" />
                </div>
                <div>
                  <h1 className="text-base font-semibold tracking-tight">RecruitAI</h1>
                  <p className="text-xs text-muted-foreground">Recruitment Platform</p>
                </div>
              </div>
            </div>

            <nav className="flex-1 p-3 space-y-1">
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.key}
                  onClick={() => setActiveTab(item.key)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${activeTab === item.key ? 'bg-primary text-primary-foreground' : 'text-foreground/70 hover:bg-muted hover:text-foreground'}`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}
            </nav>

            <div className="p-3 border-t border-border">
              <button
                onClick={() => setShowCommPanel(true)}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-foreground/70 hover:bg-muted hover:text-foreground transition-colors"
              >
                <Mail className="w-5 h-5" />
                <span>Communication</span>
              </button>
            </div>

            {/* Agent Status */}
            <div className="p-3 border-t border-border">
              <p className="text-xs font-medium text-muted-foreground mb-2 px-1">AI Agents</p>
              <div className="space-y-1 max-h-40 overflow-y-auto">
                {AGENT_INFO.map((agent) => (
                  <div key={agent.id} className="flex items-center gap-2 px-2 py-1">
                    <div className={`w-1.5 h-1.5 rounded-full shrink-0 ${activeAgentId === agent.id ? 'bg-emerald-500 animate-pulse' : 'bg-muted-foreground/30'}`} />
                    <span className="text-xs text-muted-foreground truncate">{agent.name}</span>
                  </div>
                ))}
              </div>
            </div>
          </aside>

          {/* Mobile nav */}
          <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-card border-t border-border flex overflow-x-auto px-2 py-1">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.key}
                onClick={() => setActiveTab(item.key)}
                className={`flex flex-col items-center gap-0.5 px-3 py-2 text-xs font-medium shrink-0 ${activeTab === item.key ? 'text-primary' : 'text-muted-foreground'}`}
              >
                {item.icon}
                <span className="text-[10px]">{item.label}</span>
              </button>
            ))}
            <button
              onClick={() => setShowCommPanel(true)}
              className="flex flex-col items-center gap-0.5 px-3 py-2 text-xs font-medium shrink-0 text-muted-foreground"
            >
              <Mail className="w-5 h-5" />
              <span className="text-[10px]">Email</span>
            </button>
          </div>

          {/* Main content */}
          <main className="flex-1 flex flex-col overflow-hidden">
            {/* Header */}
            <header className="bg-card border-b border-border px-6 py-4 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-4">
                {/* Mobile logo */}
                <div className="md:hidden flex items-center gap-2">
                  <Briefcase className="w-5 h-5 text-primary" />
                  <span className="font-semibold text-sm">RecruitAI</span>
                </div>
                <h2 className="text-lg font-semibold tracking-tight hidden md:block">{tabTitles[activeTab]}</h2>
              </div>
              <div className="flex items-center gap-4">
                <input
                  type="text"
                  className="hidden sm:block w-48 px-3 py-1.5 rounded-lg border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                  placeholder="Active role..."
                  value={selectedRole}
                  onChange={(e) => setSelectedRole(e.target.value)}
                />
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">Sample Data</span>
                  <button
                    onClick={() => setSampleMode(!sampleMode)}
                    className={`relative w-10 h-5 rounded-full transition-colors ${sampleMode ? 'bg-primary' : 'bg-muted'}`}
                  >
                    <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${sampleMode ? 'left-5' : 'left-0.5'}`} />
                  </button>
                </div>
              </div>
            </header>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6 pb-20 md:pb-6" style={{ background: 'linear-gradient(135deg, hsl(210 20% 97%) 0%, hsl(220 25% 95%) 35%, hsl(200 20% 96%) 70%, hsl(230 15% 97%) 100%)' }}>
              {activeTab === 'dashboard' && <DashboardScreen sampleMode={sampleMode} />}
              {activeTab === 'sourcing' && (
                <SourcingScreen
                  sampleMode={sampleMode}
                  candidates={sourcedCandidates}
                  loading={sourcingLoading}
                  error={sourcingError}
                  onSource={handleSource}
                  onClear={() => { setSourcingError(null); setSourcingSuccess(null) }}
                  successMsg={sourcingSuccess}
                />
              )}
              {activeTab === 'matching' && (
                <MatchingScreen
                  sampleMode={sampleMode}
                  candidates={matchedCandidates}
                  sourcedCandidates={sourcedCandidates}
                  loading={matchingLoading}
                  error={matchingError}
                  onMatch={handleMatch}
                  onClear={() => { setMatchingError(null); setMatchingSuccess(null) }}
                  successMsg={matchingSuccess}
                  selectedRole={selectedRole}
                />
              )}
              {activeTab === 'evaluation' && (
                <EvaluationScreen
                  sampleMode={sampleMode}
                  results={evaluationResults}
                  loading={evalLoading}
                  error={evalError}
                  onGenerate={handleGenerateAssessment}
                  onEvaluate={handleEvaluateResponses}
                  onClear={() => { setEvalError(null); setEvalSuccess(null) }}
                  successMsg={evalSuccess}
                />
              )}
              {activeTab === 'scheduling' && (
                <SchedulingScreen
                  sampleMode={sampleMode}
                  interviews={scheduledInterviews}
                  loading={schedLoading}
                  error={schedError}
                  onSchedule={handleSchedule}
                  onClear={() => { setSchedError(null); setSchedSuccess(null) }}
                  successMsg={schedSuccess}
                />
              )}
              {activeTab === 'analysis' && (
                <AnalysisScreen
                  sampleMode={sampleMode}
                  report={analysisReport}
                  loading={analysisLoading}
                  error={analysisError}
                  onAnalyze={handleAnalyze}
                  onClear={() => { setAnalysisError(null); setAnalysisSuccess(null) }}
                  successMsg={analysisSuccess}
                />
              )}
              {activeTab === 'negotiation' && (
                <NegotiationScreen
                  sampleMode={sampleMode}
                  strategy={negotiationStrategy}
                  loading={negoLoading}
                  error={negoError}
                  onNegotiate={handleNegotiate}
                  onClear={() => { setNegoError(null); setNegoSuccess(null) }}
                  successMsg={negoSuccess}
                />
              )}
            </div>
          </main>
        </div>

        {/* Communication Panel */}
        <CommunicationPanel
          visible={showCommPanel}
          onClose={() => setShowCommPanel(false)}
          loading={commLoading}
          error={commError}
          result={commResult}
          onSend={handleSendCommunication}
          onClear={() => { setCommError(null); setCommResult(null) }}
        />
      </div>
    </ErrorBoundary>
  )
}
