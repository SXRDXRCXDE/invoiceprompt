import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Check,
  Download,
  FileText,
  Globe2,
  Menu,
  Sparkles,
  Users,
  Wand2,
  X,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { loginDemoUser } from '../../app/slices/authSlice';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { cn } from '../../utils/cn';

const heroExamples = [
  {
    id: 'ex1',
    prompt: '10 hours of consulting for Acme Corp at $120/hour, payment due in 30 days.',
    invoiceNumber: 'INV-1042',
    client: 'Acme Corp',
    terms: 'Net 30',
    currency: '$',
    items: [{ desc: 'Strategic Consulting Services', qty: 10, price: '$120.00', total: '$1,200.00' }],
    subtotal: '$1,200.00',
    total: '$1,200.00',
  },
  {
    id: 'ex2',
    prompt: 'Logo design project for Bright Studio, $450, due in 14 days.',
    invoiceNumber: 'INV-1043',
    client: 'Bright Studio',
    terms: 'Net 14',
    currency: '$',
    items: [{ desc: 'Logo Design Project', qty: 1, price: '$450.00', total: '$450.00' }],
    subtotal: '$450.00',
    total: '$450.00',
  },
  {
    id: 'ex3',
    prompt: '15 hours UI/UX design for Nordik Labs at €110/hour with 21% VAT.',
    invoiceNumber: 'INV-1044',
    client: 'Nordik Labs',
    terms: 'Upon receipt',
    currency: '€',
    items: [{ desc: 'UI/UX Design Services', qty: 15, price: '€110.00', total: '€1,650.00' }],
    subtotal: '€1,650.00',
    tax: '€346.50 (21%)',
    total: '€1,996.50',
  },
];

const steps = [
  {
    number: '01',
    title: 'Describe your work',
    description:
      'Write a plain-English sentence with your hours, rate, client name, and payment terms—no rigid form fields required.',
    icon: Wand2,
  },
  {
    number: '02',
    title: 'AI generates your invoice',
    description:
      'Gemini structures line items, calculates totals, and leaves unspecified fields blank for you to verify—never inventing data.',
    icon: Sparkles,
  },
  {
    number: '03',
    title: 'Review and download',
    description:
      'Fine-tune quantities, client details, or tax rate in the live editor, then export a clean, print-ready PDF.',
    icon: Download,
  },
];

const features = [
  {
    title: 'AI invoice generation',
    description: 'Turn natural language project descriptions into validated, itemized invoices in seconds.',
    icon: Sparkles,
  },
  {
    title: 'Invoice management',
    description: 'Track Draft, Pending, Paid, and Overdue invoices with search, filters, sorting, and duplication.',
    icon: FileText,
  },
  {
    title: 'Client management',
    description: 'Maintain a clean client directory with billing history, contact details, and one-click invoicing.',
    icon: Users,
  },
  {
    title: 'Multi-currency support',
    description: 'Create and export invoices in USD or EUR with accurate formatting and per-currency summaries.',
    icon: Globe2,
  },
  {
    title: 'Professional PDF exports',
    description: 'Generate crisp vector PDF documents via jsPDF—ready to email to enterprise procurement teams.',
    icon: Download,
  },
  {
    title: 'Business profiles',
    description: 'Customize your company logo, tax ID, invoice prefix, and default payment terms once.',
    icon: Building2,
  },
];

const pricingPlans = [
  {
    name: 'Starter',
    price: 'Free',
    cadence: 'Forever for solo freelancers',
    description: 'Everything you need to draft, manage, and export client-ready invoices.',
    highlighted: false,
    cta: 'Start for free',
    bullets: [
      'Up to 10 AI-generated invoices / month',
      'Unlimited manual invoices & PDF exports',
      'Client directory & status tracking',
      'USD & EUR currency support',
    ],
  },
  {
    name: 'Professional',
    price: '$15',
    cadence: 'per month',
    description: 'Built for independent consultants and active studios billing weekly.',
    highlighted: true,
    cta: 'Try Professional demo',
    bullets: [
      'Unlimited AI invoice generation',
      'Custom business logo & tax ID branding',
      'Recurring revenue dashboard & reminders',
      'Priority Gemini extraction pipeline',
    ],
  },
  {
    name: 'Business',
    price: '$39',
    cadence: 'per month',
    description: 'For agencies and small teams managing multi-client retainers.',
    highlighted: false,
    cta: 'Explore Business demo',
    bullets: [
      'Everything in Professional',
      'Multiple business profiles & prefixes',
      'Team member seats & audit exports',
      'Dedicated onboarding support',
    ],
  },
];

export function LandingPage() {
  const [selectedExampleIndex, setSelectedExampleIndex] = useState(0);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);
  const dispatch = useAppDispatch();

  const activeExample = heroExamples[selectedExampleIndex];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#111827]">
      {/* Navigation */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-sm border-b border-[#E5E7EB]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5 font-semibold text-[#111827] tracking-tight">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#4F46E5] text-white text-sm font-bold">
              P
            </span>
            <span className="text-base">PromptToInvoice</span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#6B7280]">
            <a href="#features" className="hover:text-[#111827] transition-colors">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-[#111827] transition-colors">
              How it works
            </a>
            <a href="#pricing" className="hover:text-[#111827] transition-colors">
              Pricing
            </a>
          </nav>

          <div className="hidden md:flex items-center gap-3">
            {isAuthenticated ? (
              <Link to="/dashboard">
                <Button size="sm">
                  Go to Dashboard
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-sm font-medium text-[#6B7280] hover:text-[#111827] px-3 py-1.5"
                >
                  Sign in
                </Link>
                <Link to="/register">
                  <Button size="sm">Get started</Button>
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileNavOpen((prev) => !prev)}
            aria-label="Toggle navigation"
            className="md:hidden p-2 text-[#6B7280] hover:text-[#111827] rounded-lg"
          >
            {mobileNavOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileNavOpen && (
          <div className="md:hidden border-t border-[#E5E7EB] bg-white px-4 py-4 space-y-3">
            <a
              href="#features"
              onClick={() => setMobileNavOpen(false)}
              className="block text-sm font-medium text-[#374151] py-1.5"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              onClick={() => setMobileNavOpen(false)}
              className="block text-sm font-medium text-[#374151] py-1.5"
            >
              How it works
            </a>
            <a
              href="#pricing"
              onClick={() => setMobileNavOpen(false)}
              className="block text-sm font-medium text-[#374151] py-1.5"
            >
              Pricing
            </a>
            <div className="pt-2 border-t border-[#E5E7EB] flex flex-col gap-2">
              {isAuthenticated ? (
                <Link to="/dashboard" onClick={() => setMobileNavOpen(false)}>
                  <Button className="w-full">Go to Dashboard</Button>
                </Link>
              ) : (
                <>
                  <Link to="/login" onClick={() => setMobileNavOpen(false)}>
                    <Button variant="secondary" className="w-full">
                      Sign in
                    </Button>
                  </Link>
                  <Link to="/register" onClick={() => setMobileNavOpen(false)}>
                    <Button className="w-full">Get started</Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Hero */}
      <section className="pt-14 pb-20 sm:pt-20 sm:pb-24 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-[#E5E7EB] text-xs font-medium text-[#4F46E5] shadow-2xs">
              <Sparkles className="h-3.5 w-3.5" />
              AI-Powered Invoicing for Freelancers &amp; Agencies
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-bold tracking-tight text-[#111827] leading-[1.15]">
              Create professional invoices with just a prompt.
            </h1>

            <p className="text-base sm:text-lg text-[#6B7280] leading-relaxed max-w-xl">
              Turn simple descriptions into polished, ready-to-send invoices in seconds with AI.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/dashboard"
                onClick={() => {
                  if (!isAuthenticated) {
                    dispatch(loginDemoUser());
                  }
                }}
              >
                <Button size="lg">
                  Start for free
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <a href="#how-it-works">
                <Button variant="secondary" size="lg">
                  See how it works
                </Button>
              </a>
            </div>

            <p className="text-xs text-[#6B7280]">
              No credit card required &bull; Instant interactive demo with realistic workspace data
            </p>
          </div>

          {/* Interactive Invoice-Generation Preview */}
          <div className="lg:col-span-6">
            <Card padding="none" className="overflow-hidden border-[#E5E7EB] shadow-md">
              <div className="px-4 py-3 bg-[#F8FAFC] border-b border-[#E5E7EB] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-gray-300" />
                  <span className="h-2.5 w-2.5 rounded-full bg-gray-300" />
                  <span className="h-2.5 w-2.5 rounded-full bg-gray-300" />
                  <span className="ml-2 text-xs font-medium text-[#6B7280]">
                    AI Invoice Preview
                  </span>
                </div>
                <span className="text-[11px] font-medium text-[#4F46E5] bg-[#EEF2FF] px-2 py-0.5 rounded">
                  Interactive
                </span>
              </div>

              <div className="p-5 space-y-4 bg-white">
                {/* Prompt Input Simulation */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
                      Natural Language Prompt
                    </span>
                    <span className="text-[11px] text-[#6B7280]">Click a sample below</span>
                  </div>
                  <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] text-sm text-[#111827] leading-relaxed">
                    &ldquo;{activeExample.prompt}&rdquo;
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {heroExamples.map((ex, index) => (
                      <button
                        key={ex.id}
                        type="button"
                        onClick={() => setSelectedExampleIndex(index)}
                        className={cn(
                          'px-2.5 py-1 rounded-md text-xs font-medium border transition-colors',
                          selectedExampleIndex === index
                            ? 'bg-[#EEF2FF] text-[#4F46E5] border-indigo-200'
                            : 'bg-white text-[#6B7280] border-[#E5E7EB] hover:text-[#111827]'
                        )}
                      >
                        {ex.client}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Structured Output Preview */}
                <div className="rounded-lg border border-[#E5E7EB] p-4 space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
                        Bill To
                      </p>
                      <p className="text-sm font-semibold text-[#111827] mt-0.5">
                        {activeExample.client}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-semibold text-[#111827] tabular-nums">
                        {activeExample.invoiceNumber}
                      </p>
                      <p className="text-[11px] text-[#6B7280]">{activeExample.terms}</p>
                    </div>
                  </div>

                  <div className="border-t border-[#E5E7EB] pt-3 space-y-2">
                    {activeExample.items.map((item) => (
                      <div key={item.desc} className="flex items-center justify-between text-xs">
                        <div>
                          <p className="font-medium text-[#111827]">{item.desc}</p>
                          <p className="text-[#6B7280] tabular-nums">
                            {item.qty} &times; {item.price}
                          </p>
                        </div>
                        <span className="font-semibold text-[#111827] tabular-nums">
                          {item.total}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="border-t border-[#E5E7EB] pt-3 space-y-1 text-xs">
                    <div className="flex justify-between text-[#6B7280]">
                      <span>Subtotal</span>
                      <span className="tabular-nums text-[#111827]">{activeExample.subtotal}</span>
                    </div>
                    {'tax' in activeExample && activeExample.tax && (
                      <div className="flex justify-between text-[#6B7280]">
                        <span>Tax</span>
                        <span className="tabular-nums text-[#111827]">{activeExample.tax}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-sm font-semibold text-[#4F46E5] pt-1">
                      <span>Total Due</span>
                      <span className="tabular-nums">{activeExample.total}</span>
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="py-18 px-4 sm:px-6 bg-white border-y border-[#E5E7EB]">
        <div className="max-w-6xl mx-auto">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#4F46E5]">
              How it works
            </p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[#111827]">
              From a single sentence to a client-ready PDF
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {steps.map((step) => {
              const Icon = step.icon;
              return (
                <Card key={step.number} className="relative">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EEF2FF] text-[#4F46E5]">
                      <Icon className="h-4 w-4" />
                    </div>
                    <span className="text-xs font-semibold text-[#9CA3AF] tabular-nums">
                      {step.number}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-[#111827]">{step.title}</h3>
                  <p className="mt-2 text-sm text-[#6B7280] leading-relaxed">{step.description}</p>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-18 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#4F46E5]">
              Features
            </p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[#111827]">
              Designed for speed, built for real billing workflows
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <Card key={feature.title}>
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] text-[#4F46E5] mb-4">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h3 className="text-base font-semibold text-[#111827]">{feature.title}</h3>
                  <p className="mt-1.5 text-sm text-[#6B7280] leading-relaxed">
                    {feature.description}
                  </p>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-18 px-4 sm:px-6 bg-white border-t border-[#E5E7EB]">
        <div className="max-w-6xl mx-auto">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#4F46E5]">
              Pricing
            </p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[#111827]">
              Simple, transparent plans
            </h2>
            <p className="mt-2 text-sm text-[#6B7280]">
              Plans shown for product preview. Start immediately with the free interactive demo.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {pricingPlans.map((plan) => (
              <Card
                key={plan.name}
                className={cn(
                  'flex flex-col justify-between',
                  plan.highlighted && 'border-[#4F46E5] ring-1 ring-[#4F46E5]'
                )}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-semibold text-[#111827]">{plan.name}</h3>
                    {plan.highlighted && (
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-[#EEF2FF] text-[#4F46E5]">
                        Popular
                      </span>
                    )}
                  </div>
                  <div className="mt-4 flex items-baseline gap-1.5">
                    <span className="text-3xl font-bold text-[#111827] tabular-nums">
                      {plan.price}
                    </span>
                    <span className="text-xs text-[#6B7280]">{plan.cadence}</span>
                  </div>
                  <p className="mt-2 text-sm text-[#6B7280]">{plan.description}</p>

                  <ul className="mt-6 space-y-2.5 text-sm text-[#374151]">
                    {plan.bullets.map((bullet) => (
                      <li key={bullet} className="flex items-start gap-2.5">
                        <Check className="h-4 w-4 text-[#16A34A] shrink-0 mt-0.5" />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-8">
                  <Link
                    to="/dashboard"
                    onClick={() => {
                      if (!isAuthenticated) dispatch(loginDemoUser());
                    }}
                  >
                    <Button
                      variant={plan.highlighted ? 'primary' : 'secondary'}
                      className="w-full"
                    >
                      {plan.cta}
                    </Button>
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-10 px-4 sm:px-6 border-t border-[#E5E7EB] bg-[#F8FAFC]">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#111827]">
            <span className="flex h-6 w-6 items-center justify-center rounded bg-[#4F46E5] text-white text-xs font-bold">
              P
            </span>
            PromptToInvoice
          </div>
          <p className="text-xs text-[#6B7280]">
            &copy; {new Date().getFullYear()} PromptToInvoice. AI-Powered Invoicing SaaS MVP.
          </p>
          <div className="flex items-center gap-5 text-xs text-[#6B7280]">
            <a href="#features" className="hover:text-[#111827]">
              Features
            </a>
            <a href="#pricing" className="hover:text-[#111827]">
              Pricing
            </a>
            <Link to="/login" className="hover:text-[#111827]">
              Sign in
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
