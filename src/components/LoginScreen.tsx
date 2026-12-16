import { ShieldCheck, ClipboardList, Stethoscope, FlaskConical } from 'lucide-react';
import { HospitalLogo } from './Logo.tsx';

interface LoginScreenProps {
  onSignIn: () => void;
  isSigningIn: boolean;
  notice: string | null;
}

export function LoginScreen({ onSignIn, isSigningIn, notice }: LoginScreenProps) {
  return (
    <div className="min-h-screen bg-[#F5F8FC] flex flex-col justify-between px-4 py-8 sm:px-8">
      <header className="max-w-6xl w-full mx-auto flex items-center justify-between">
        <div className="flex items-center gap-3">
          <HospitalLogo size={38} />
          <span className="font-display text-lg font-bold text-slate-900 tracking-tight whitespace-nowrap">
            Hospital Assist
          </span>
        </div>
        <span className="text-xs font-medium text-slate-500 whitespace-nowrap">
          Clinical Intern & Ward Operations
        </span>
      </header>

      <main className="max-w-5xl w-full mx-auto my-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <section className="lg:col-span-7 bg-white border border-slate-200/90 rounded-2xl p-8 sm:p-10 flex flex-col justify-between">
          <div>
            <p className="text-xs font-semibold text-[#1976D2] tracking-wide mb-3">
              Clinical Documentation · Ward Triage · Investigation Workflow
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 leading-tight mb-4 [text-wrap:balance]">
              Streamline ward rounds, examinations, and diagnostic orders
            </h1>
            <p className="text-slate-600 text-base leading-relaxed max-w-xl mb-8">
              Built for medical interns, junior doctors, and clinical teams to cut repetitive charting time while keeping clinician review at the center of every order.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-[#F5F8FC] border border-slate-200/70">
                <Stethoscope className="w-5 h-5 text-[#1976D2] mb-2" />
                <h3 className="font-display text-sm font-semibold text-slate-900 mb-1">
                  Structured Examinations
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Capture vitals, systemic findings, and daily progress notes in one unified view.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-[#F5F8FC] border border-slate-200/70">
                <FlaskConical className="w-5 h-5 text-[#14B8A6] mb-2" />
                <h3 className="font-display text-sm font-semibold text-slate-900 mb-1">
                  Investigation Configurator
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Configure lab and imaging panels with mandatory attending authorization tracking.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-[#F5F8FC] border border-slate-200/70">
                <ClipboardList className="w-5 h-5 text-[#1976D2] mb-2" />
                <h3 className="font-display text-sm font-semibold text-slate-900 mb-1">
                  Intern Task Workspace
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Track assigned patients, pending examinations, follow-ups, and shift handovers.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-[#F5F8FC] border border-slate-200/70">
                <ShieldCheck className="w-5 h-5 text-[#14B8A6] mb-2" />
                <h3 className="font-display text-sm font-semibold text-slate-900 mb-1">
                  Clinician-Reviewed AI Assist
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Organize rough notes into SOAP and SBAR drafts with strict non-diagnostic safeguards.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="lg:col-span-5 bg-white border border-slate-200/90 rounded-2xl p-8 sm:p-10 flex flex-col justify-center">
          <div className="mb-6">
            <h2 className="font-display text-2xl font-bold text-slate-900 mb-2">
              Sign in with your Gmail account
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Authenticate securely using Google Sign-In to access your ward dashboard, patient records, and clinical task checklist.
            </p>
          </div>

          {notice && (
            <div className="mb-5 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed">
              {notice}
            </div>
          )}

          <button
            type="button"
            onClick={onSignIn}
            disabled={isSigningIn}
            className="gsi-material-button w-full"
          >
            <div className="gsi-material-button-content-wrapper">
              <div className="gsi-material-button-icon">
                <svg
                  version="1.1"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 48 48"
                  style={{ display: 'block' }}
                >
                  <path
                    fill="#EA4335"
                    d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                  />
                  <path
                    fill="#34A853"
                    d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                  />
                  <path fill="none" d="M0 0h48v48H0z" />
                </svg>
              </div>
              <span className="gsi-material-button-contents">
                {isSigningIn ? 'Signing in...' : 'Sign in with Google'}
              </span>
            </div>
          </button>

          <p className="mt-6 text-xs text-slate-500 leading-relaxed">
            Hospital Assist supports clinical administration only. AI outputs never diagnose, prescribe, or authorize investigations independently.
          </p>
        </section>
      </main>

      <footer className="max-w-6xl w-full mx-auto text-xs text-slate-500 flex flex-wrap items-center justify-between gap-4">
        <span>Hospital Assist · Clinical Workflow Platform</span>
        <span>All records encrypted in transit & isolated per clinician workspace</span>
      </footer>
    </div>
  );
}
