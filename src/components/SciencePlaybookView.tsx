import { ArrowRight, Brain, Check, ShieldCheck, Sparkles } from 'lucide-react';
import { SCIENCE_FRAMEWORKS } from '../data/science';
import { WorkspaceTab } from '../types';

interface SciencePlaybookViewProps {
  onNavigate: (tab: WorkspaceTab) => void;
  isSignedIn: boolean;
  onSignIn: () => void;
}

export function SciencePlaybookView({
  onNavigate,
  isSignedIn,
  onSignIn,
}: SciencePlaybookViewProps) {
  return (
    <div className="space-y-10">
      <section className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8">
        <div className="max-w-3xl">
          <p className="text-xs font-medium text-teal-700 mb-2">
            Evidence-Based Cognitive Design · Built for Real Life
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-stone-900 tracking-tight text-balance">
            Proven behavioral science—without the guilt or rigid schedules
          </h2>
          <p className="mt-3 text-base text-stone-600 leading-relaxed">
            Every part of Buoyant is grounded in peer-reviewed cognitive psychology. Instead of asking you to try harder, we lower the number of choices your prefrontal cortex has to make each day.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
          {SCIENCE_FRAMEWORKS.map((fw, index) => (
            <article
              key={fw.id}
              className="border border-stone-200 rounded-xl p-6 bg-[#FAFAF8] flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-4 text-xs text-stone-500 mb-3">
                  <span>0{index + 1}. {fw.researchers}</span>
                  <span className="font-medium text-teal-700">{fw.loadReduction}</span>
                </div>
                <h3 className="font-display text-lg font-bold text-stone-900 mb-2">
                  {fw.title}
                </h3>
                <p className="text-sm text-stone-600 leading-relaxed mb-4">
                  {fw.summary}
                </p>
                <div className="pt-3 border-t border-stone-200/80 text-sm text-stone-700">
                  <span className="font-semibold text-stone-900">In daily life: </span>
                  {fw.parentWorkExample}
                </div>
              </div>
              <div className="mt-5">
                <button
                  type="button"
                  onClick={() => onNavigate(fw.targetTab)}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-orange-600 hover:text-orange-700 transition-colors whitespace-nowrap shrink-0"
                >
                  {fw.actionLabel}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7">
            <p className="text-xs font-medium text-orange-600 mb-2">
              Zero Upfront Cost · Ready to Launch Today
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-stone-900 tracking-tight text-balance">
              Start completely free—nothing locked behind a paywall
            </h2>
            <p className="mt-3 text-base text-stone-600 leading-relaxed">
              When you are already stretched thin, the last thing you need is a surprise subscription prompt. Use every core tool right now with zero upfront cost.
            </p>

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm text-stone-700">
              <div className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                <span>Unlimited AI brain-dump auto-categorization & triage</span>
              </div>
              <div className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                <span>Effortless Decision Autopilot & custom If-Then scripts</span>
              </div>
              <div className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                <span>Full interactive e-book library with highlights & notes</span>
              </div>
              <div className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                <span>Private Google cloud sync across desktop and phone</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 border border-stone-200 rounded-xl p-6 bg-[#FAFAF8]">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-stone-200">
              <div>
                <p className="text-sm font-semibold text-stone-900">Personal Calm Launch Plan</p>
                <p className="text-xs text-stone-500">For busy professionals & working parents</p>
              </div>
              <span className="font-display text-3xl font-bold text-stone-900 font-mono-tabular">
                $0
              </span>
            </div>

            <ul className="mt-4 space-y-2.5 text-sm text-stone-600">
              <li className="flex items-center justify-between">
                <span>AI Triage & Decision Assistant</span>
                <span className="font-mono-tabular font-medium text-stone-900">Included</span>
              </li>
              <li className="flex items-center justify-between">
                <span>If-Then Autopilot Rules</span>
                <span className="font-mono-tabular font-medium text-stone-900">Up to 40 rules</span>
              </li>
              <li className="flex items-center justify-between">
                <span>E-Book Highlights & Action Notes</span>
                <span className="font-mono-tabular font-medium text-stone-900">Unlimited</span>
              </li>
              <li className="flex items-center justify-between">
                <span>Credit Card Required</span>
                <span className="font-mono-tabular font-medium text-teal-700">None</span>
              </li>
            </ul>

            <div className="mt-6 flex flex-wrap gap-3">
              {!isSignedIn ? (
                <button
                  type="button"
                  onClick={onSignIn}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-orange-600 text-white text-sm font-semibold hover:bg-orange-700 transition-colors whitespace-nowrap shrink-0"
                >
                  <ShieldCheck className="w-4 h-4" />
                  Save Workspace Free with Google
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onNavigate('hub')}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0"
                >
                  <Sparkles className="w-4 h-4" />
                  Synced & Ready — Return to Calm Hub
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate('reader')}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-stone-200 bg-white text-stone-700 text-sm font-medium hover:bg-stone-50 transition-colors whitespace-nowrap shrink-0"
              >
                <Brain className="w-4 h-4" />
                Explore E-Books Now
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
