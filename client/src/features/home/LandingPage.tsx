import { Link } from 'react-router-dom'
import {
  CheckCircle2,
  GraduationCap,
  Sparkles,
  Users,
  Award,
  ArrowRight,
  ShieldCheck,
  Compass,
  Code,
  Cloud,
  Cpu,
  Layers,
  Lock,
  Star,
} from 'lucide-react'
import { Logo } from '@/components/ui/Logo'
import { ThemeToggle } from '@/components/ui/ThemeToggle'
import { buttonClasses } from '@/components/ui/buttonStyles'
import { useAuth } from '@/context/AuthContext'

export function LandingPage() {
  const { user } = useAuth()

  return (
    <div className="min-h-screen bg-background text-foreground selection:bg-tan selection:text-primary-dark">
      {/* Skip link for accessibility */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-xl focus:bg-surface focus:px-4 focus:py-2 focus:text-foreground focus:shadow-float focus:ring-2 focus:ring-ring"
      >
        Skip to main content
      </a>

      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-border/80 bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center">
            <Logo />
          </Link>

          <nav className="hidden items-center gap-8 md:flex" aria-label="Main Navigation">
            <Link to="/courses" className="text-sm font-medium text-muted hover:text-foreground transition-colors">
              Courses
            </Link>
            <Link to="/learning-paths" className="text-sm font-medium text-muted hover:text-foreground transition-colors">
              Learning Paths
            </Link>
            <Link to="/verify/demo" className="text-sm font-medium text-muted hover:text-foreground transition-colors">
              Verify Certificate
            </Link>
          </nav>

          <div className="flex items-center gap-3">
            <ThemeToggle />
            {user ? (
              <Link to="/dashboard" className={buttonClasses({ size: 'sm' })}>
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-sm font-semibold text-muted hover:text-foreground px-3 py-2 transition-colors"
                >
                  Sign In
                </Link>
                <Link to="/register" className={buttonClasses({ size: 'sm' })}>
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main id="main-content">
        {/* Hero section */}
        <section className="relative overflow-hidden pt-16 pb-24 md:pt-24 md:pb-32">
          {/* Subtle background glow */}
          <div
            className="pointer-events-none absolute -top-40 left-1/2 -z-10 h-[500px] w-[800px] -translate-x-1/2 rounded-full bg-primary/10 blur-[120px] dark:bg-primary/20"
            aria-hidden="true"
          />

          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-border-strong bg-surface-muted/60 px-3.5 py-1.5 text-xs font-medium text-muted mb-6">
              <Sparkles className="size-3.5 text-primary" />
              <span>Next-Generation Learning Platform</span>
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl md:text-6xl max-w-4xl mx-auto leading-tight">
              Master In-Demand Skills with Guided Practice & Peer Review
            </h1>

            <p className="mt-6 text-lg sm:text-xl text-muted max-w-2xl mx-auto leading-relaxed">
              SkillForge combines structured course curriculums, interactive video lessons, automated AI feedback, and
              verified certifications to accelerate your tech career.
            </p>

            <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
              <Link to="/register" className={buttonClasses({ size: 'lg' })}>
                Start Learning Free
                <ArrowRight className="size-4" />
              </Link>
              <Link
                to="/courses"
                className={buttonClasses({ variant: 'secondary', size: 'lg' })}
              >
                Explore Courses
              </Link>
            </div>

            {/* Quick stats banner */}
            <div className="mt-16 grid grid-cols-2 gap-4 sm:grid-cols-4 max-w-3xl mx-auto border-t border-border pt-8 text-center">
              <div>
                <p className="text-2xl sm:text-3xl font-bold text-foreground">100+</p>
                <p className="text-xs text-muted mt-1">Interactive Courses</p>
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-bold text-foreground">98%</p>
                <p className="text-xs text-muted mt-1">Completion Satisfaction</p>
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-bold text-foreground">1-on-1</p>
                <p className="text-xs text-muted mt-1">AI-Powered Feedback</p>
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-bold text-foreground">100%</p>
                <p className="text-xs text-muted mt-1">Verified Credentials</p>
              </div>
            </div>

            {/* Social Proof Brand Bar */}
            <div className="mt-16 border-t border-border/80 pt-8 text-center">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted mb-6">
                Trusted by engineering talent from innovative technology teams
              </p>
              <div className="flex flex-wrap items-center justify-center gap-8 sm:gap-12 opacity-60 grayscale hover:grayscale-0 hover:opacity-100 transition-all text-sm font-bold tracking-tight text-foreground">
                <span className="flex items-center gap-1.5"><Code className="size-4 text-primary" /> Google</span>
                <span className="flex items-center gap-1.5"><Cloud className="size-4 text-primary" /> Amazon AWS</span>
                <span className="flex items-center gap-1.5"><Layers className="size-4 text-primary" /> Stripe</span>
                <span className="flex items-center gap-1.5"><Cpu className="size-4 text-primary" /> Netflix</span>
                <span className="flex items-center gap-1.5"><Lock className="size-4 text-primary" /> Cloudflare</span>
              </div>
            </div>
          </div>
        </section>

        {/* Featured Course Categories */}
        <section className="py-16 border-t border-border bg-surface">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                  Explore In-Demand Categories
                </h2>
                <p className="mt-1 text-sm text-muted">
                  Curated curricula designed around what modern engineering teams are hiring for.
                </p>
              </div>
              <Link to="/courses" className="text-sm font-semibold text-primary hover:underline">
                View all categories →
              </Link>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { title: 'Full-Stack & Web', icon: Code, desc: 'React, Node.js, Next.js, and TypeScript architectures', count: '32 courses' },
                { title: 'Cloud & DevOps', icon: Cloud, desc: 'AWS, Docker, Kubernetes, CI/CD and Terraform', count: '24 courses' },
                { title: 'AI & Data Science', icon: Cpu, desc: 'LLM engineering, Python, PyTorch and vector search', count: '18 courses' },
                { title: 'Security & Systems', icon: Lock, desc: 'Application security, zero-trust and authentication', count: '15 courses' },
              ].map((cat) => {
                const IconComponent = cat.icon
                return (
                  <Link
                    key={cat.title}
                    to="/courses"
                    className="group rounded-2xl border border-border bg-background p-5 transition-all hover:border-primary/40 hover:shadow-soft hover:-translate-y-0.5"
                  >
                    <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary mb-4 group-hover:bg-brand-gradient group-hover:text-on-primary transition-all">
                      <IconComponent className="size-5" />
                    </div>
                    <h3 className="font-bold text-foreground text-base group-hover:text-primary transition-colors">
                      {cat.title}
                    </h3>
                    <p className="mt-1 text-xs text-muted line-clamp-2 leading-relaxed">{cat.desc}</p>
                    <span className="mt-3 block text-xs font-semibold text-primary">{cat.count}</span>
                  </Link>
                )
              })}
            </div>
          </div>
        </section>

        {/* Feature Highlights */}
        <section className="py-20 bg-surface-muted/30 border-y border-border">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-16">
              <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                Built for deep mastery, not passive watching
              </h2>
              <p className="mt-4 text-muted">
                Every feature in SkillForge is crafted to keep you motivated, engaged, and industry-ready.
              </p>
            </div>

            <div className="grid gap-8 md:grid-cols-3">
              {/* Feature 1 */}
              <div className="rounded-2xl border border-border bg-surface p-8 shadow-soft transition-transform hover:-translate-y-1">
                <div className="flex size-12 items-center justify-center rounded-xl bg-tan/25 text-primary mb-6">
                  <GraduationCap className="size-6" />
                </div>
                <h3 className="text-xl font-bold text-foreground">Comprehensive Curriculums</h3>
                <p className="mt-2 text-sm text-muted leading-relaxed">
                  Sequenced lessons with video transcripts, multi-language captions, interactive code exercises, and
                  drip schedule options.
                </p>
              </div>

              {/* Feature 2 */}
              <div className="rounded-2xl border border-border bg-surface p-8 shadow-soft transition-transform hover:-translate-y-1">
                <div className="flex size-12 items-center justify-center rounded-xl bg-tan/25 text-primary mb-6">
                  <Users className="size-6" />
                </div>
                <h3 className="text-xl font-bold text-foreground">Peer Review & Discussions</h3>
                <p className="mt-2 text-sm text-muted leading-relaxed">
                  Submit real project code, get inline line-by-line peer reviews, and engage in instructor-verified
                  community discussions.
                </p>
              </div>

              {/* Feature 3 */}
              <div className="rounded-2xl border border-border bg-surface p-8 shadow-soft transition-transform hover:-translate-y-1">
                <div className="flex size-12 items-center justify-center rounded-xl bg-tan/25 text-primary mb-6">
                  <Award className="size-6" />
                </div>
                <h3 className="text-xl font-bold text-foreground">Cryptographic Certificates</h3>
                <p className="mt-2 text-sm text-muted leading-relaxed">
                  Earn verifiable digital credentials on completion with tamper-proof public verification IDs, expiry
                  tracking, and renewal status.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Roles section */}
        <section className="py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-12 lg:grid-cols-2 items-center">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full bg-tan/20 px-3 py-1 text-xs font-semibold text-primary mb-4">
                  Multi-Role Ecosystem
                </div>
                <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl leading-tight">
                  Tailored experiences for students, educators & teams
                </h2>
                <div className="mt-6 space-y-4">
                  <div className="flex gap-4">
                    <CheckCircle2 className="size-5 text-success shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-semibold text-foreground">Students</h4>
                      <p className="text-sm text-muted">
                        Progress rings, study-time heatmaps, continuous learning streaks, and curated learning paths.
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-4">
                    <CheckCircle2 className="size-5 text-success shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-semibold text-foreground">Instructors</h4>
                      <p className="text-sm text-muted">
                        Real-time student funnels, drop-off analytics, assignment grading with AI assistance, and version history.
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-4">
                    <CheckCircle2 className="size-5 text-success shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-semibold text-foreground">Organizations & Guardians</h4>
                      <p className="text-sm text-muted">
                        CSV bulk enrollment, seat utilization charts, tenant isolation, and read-only guardian oversight.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-border bg-surface p-6 shadow-float">
                <div className="flex items-center justify-between border-b border-border pb-4 mb-4">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="size-5 text-primary" />
                    <span className="font-semibold text-sm text-foreground">Certificate Verification</span>
                  </div>
                  <span className="text-xs text-success font-medium">Publicly Accessible</span>
                </div>
                <p className="text-sm text-muted mb-4">
                  Anyone can verify the legitimacy of a SkillForge certificate in real time without creating an account.
                </p>
                <Link
                  to="/verify/demo"
                  className={buttonClasses({ variant: 'secondary', size: 'sm', fullWidth: true })}
                >
                  <Compass className="size-4" /> Try Verification Tool
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Student Testimonials */}
        <section className="py-20 bg-surface">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-14">
              <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                Learner Stories & Proven Results
              </h2>
              <p className="mt-3 text-muted">
                Hear how engineers and students achieved their career milestones through guided curricula.
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              {[
                {
                  quote:
                    'The combination of sequential learning paths and line-by-line peer code reviews gave me the confidence to transition into a Senior Full-Stack role.',
                  name: 'David Chen',
                  role: 'Senior Software Engineer at Stripe',
                  rating: 5,
                },
                {
                  quote:
                    'Unlike passive tutorial videos, the AI evaluations and interactive knowledge checks ensured I actually retained complex backend architectural concepts.',
                  name: 'Elena Rostova',
                  role: 'Backend Developer at Cloudflare',
                  rating: 5,
                },
                {
                  quote:
                    'Sharing my cryptographically verified SkillForge certificate directly to my LinkedIn profile caught the eye of my current engineering hiring manager.',
                  name: 'Marcus Brody',
                  role: 'Cloud Architect at AWS Partner',
                  rating: 5,
                },
              ].map((t) => (
                <div
                  key={t.name}
                  className="rounded-2xl border border-border bg-background p-6 shadow-soft flex flex-col justify-between"
                >
                  <div className="space-y-4">
                    <div className="flex items-center gap-1 text-warning">
                      {Array.from({ length: t.rating }).map((_, i) => (
                        <Star key={i} className="size-4 fill-current" />
                      ))}
                    </div>
                    <p className="text-sm text-foreground/90 italic leading-relaxed">
                      &quot;{t.quote}&quot;
                    </p>
                  </div>

                  <div className="pt-6 mt-6 border-t border-border flex items-center gap-3">
                    <div className="flex size-10 items-center justify-center rounded-full bg-brand-gradient text-xs font-bold text-on-primary">
                      {t.name.split(' ').map((n) => n[0]).join('')}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-foreground">{t.name}</h4>
                      <p className="text-xs text-muted">{t.role}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Instructor Invitation Banner */}
        <section className="py-16 bg-surface-muted/60 border-t border-border">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="rounded-3xl border border-border bg-gradient-to-r from-surface to-surface-muted p-8 sm:p-12 flex flex-col md:flex-row items-center justify-between gap-8 shadow-soft">
              <div className="space-y-3 max-w-xl text-center md:text-left">
                <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                  <GraduationCap className="size-4" /> Teach What You Love
                </div>
                <h3 className="text-2xl sm:text-3xl font-extrabold text-foreground">
                  Become an Instructor on SkillForge
                </h3>
                <p className="text-sm text-muted leading-relaxed">
                  Join industry leaders publishing courses, assessing student code, and building global learning communities with advanced telemetry and automated AI assistance.
                </p>
              </div>

              <div className="shrink-0">
                <Link to="/register" className={buttonClasses({ size: 'lg' })}>
                  Start Teaching Today
                  <ArrowRight className="size-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* CTA section */}
        <section className="py-20 bg-brand-gradient text-white">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="text-3xl font-extrabold sm:text-4xl text-white">
              Ready to accelerate your learning?
            </h2>
            <p className="mt-4 text-lg text-white/80 max-w-xl mx-auto">
              Join thousands of engineers and professionals advancing their careers on SkillForge.
            </p>
            <div className="mt-8 flex justify-center gap-4">
              <Link
                to="/register"
                className="rounded-xl bg-surface px-6 py-3.5 text-base font-bold text-primary-dark shadow-soft hover:bg-surface-muted transition-all"
              >
                Create Free Account
              </Link>
              <Link
                to="/courses"
                className="rounded-xl border border-white/40 px-6 py-3.5 text-base font-semibold text-white hover:bg-white/10 transition-all"
              >
                Browse Catalog
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-surface py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center">
            <Logo />
          </div>
          <p className="text-xs text-muted">
            &copy; 2026 SkillForge Learning Technologies. All rights reserved.
          </p>
          <div className="flex items-center gap-6 text-xs text-muted">
            <Link to="/courses" className="hover:text-foreground">Courses</Link>
            <Link to="/learning-paths" className="hover:text-foreground">Learning Paths</Link>
            <Link to="/login" className="hover:text-foreground">Sign In</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
