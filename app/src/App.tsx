import { useEffect, useRef, lazy, Suspense } from 'react';
import { useSearchParams } from 'react-router-dom';
import { format, parseISO, isValid } from 'date-fns';
import { usePlanStore } from './store/usePlanStore';
import { Header } from './components/Header';
import { LandingHero } from './components/LandingHero';
import { PlanSelector } from './components/PlanSelector';
import { ErrorBoundary } from './components/ErrorBoundary';
import { isValidRaceDistance, parseTimeString } from './lib/paceCalculator';
import { MAX_RACE_YEAR, MIN_RACE_YEAR } from './lib/constants';

const APP_KEYS = ['plan', 'date', 'dist', 'time', 'units'];

// PlanViewer pulls in dnd-kit, the YAML parser (js-yaml + AJV) and both charts —
// none of which the landing page needs. Lazy-load it so first paint/interactive
// on the calibration screen doesn't pay for the schedule machinery. The chunk
// loads when a race date is set (Build button or deep link), behind the same
// spinner PlanViewer already shows while fetching the plan YAML.
const PlanViewer = lazy(() =>
  import('./components/PlanViewer').then((m) => ({ default: m.PlanViewer }))
);

// THROWAWAY UI prototypes (dev-only, branch prototype/three-quick-wins):
// ?proto=landing|today|red&variant=A|B|C — see src/prototypes/PROTOTYPE.md.
const Prototypes = import.meta.env.DEV
  ? lazy(() => import('./prototypes/Prototypes').then((m) => ({ default: m.Prototypes })))
  : null;

const PlanViewerFallback = () => (
  <div className="flex items-center justify-center py-20" role="status" aria-label="Loading training plan">
    <div className="w-8 h-8 border-4 border-pencil/30 border-t-marker rounded-full animate-spin"></div>
  </div>
);

function manifestUrl(): string {
  const base = import.meta.env.BASE_URL || '/';
  return base.endsWith('/') ? `${base}plans/manifest.json` : `${base}/plans/manifest.json`;
}

function App() {
  const [searchParams, setSearchParams] = useSearchParams();
  // Select slices individually so URL sync / header edits don't re-render App
  // on every unrelated store change.
  const raceDate = usePlanStore((s) => s.raceDate);
  const selectedPlanId = usePlanStore((s) => s.selectedPlanId);
  const manifestLoaded = usePlanStore((s) => s.manifestLoaded);
  const raceInput = usePlanStore((s) => s.raceInput);
  const units = usePlanStore((s) => s.units);
  const isInitializing = useRef(true);

  // Load manifest on mount (base-aware so subpath deploys work)
  useEffect(() => {
    const { setAvailablePlans, setManifestLoaded } = usePlanStore.getState();
    fetch(manifestUrl())
      .then(res => {
        if (!res.ok) throw new Error('Failed to fetch manifest');
        return res.json();
      })
      .then(plans => {
        setAvailablePlans(plans);
        setManifestLoaded(true);
      })
      .catch(err => {
        console.error(err);
        // Keep the bundled fallback catalog (generated from the same YAML
        // in src/data/plans.json, already the store's initial state).
        setManifestLoaded(true);
      });
  }, []);

  // 1. Initialize store from URL params on mount (once, after manifest)
  useEffect(() => {
    if (!manifestLoaded || !isInitializing.current) return;
    const state = usePlanStore.getState();
    const plans = state.availablePlans;

    const urlPlan = searchParams.get('plan');
    const urlDate = searchParams.get('date');
    const urlDist = searchParams.get('dist');
    const urlTime = searchParams.get('time');
    const urlUnits = searchParams.get('units');

    if (urlPlan || urlDate || urlDist || urlTime || urlUnits) {
      if (urlPlan) {
        if (plans.some(p => p.id === urlPlan)) {
          state.setPlanId(urlPlan);
        } else {
          // Use default plan if invalid or doesn't exist
          state.setPlanId('pfitz_18_55_4th');
        }
      }
      if (urlDate) {
        const parsed = parseISO(urlDate);
        if (isValid(parsed) && parsed.getFullYear() >= MIN_RACE_YEAR && parsed.getFullYear() <= MAX_RACE_YEAR) {
          state.setRaceDate(parsed);
        }
      }
      if (urlUnits === 'mi' || urlUnits === 'km') {
        state.setUnits(urlUnits);
      }
      // Only override the parts of raceInput that validate — a bad ?time=
      // must never wipe a good stored input.
      const currentInput = usePlanStore.getState().raceInput || { distance: '10K' as const, time: '' };
      let nextDistance = currentInput.distance;
      let nextTime = currentInput.time;
      let touched = false;
      if (urlDist && isValidRaceDistance(urlDist)) {
        nextDistance = urlDist;
        touched = true;
      }
      if (urlTime && parseTimeString(urlTime) != null) {
        nextTime = urlTime;
        touched = true;
      }
      if (touched) {
        state.setRaceInput({ distance: nextDistance, time: nextTime });
      }
    }
    isInitializing.current = false;
    // Run once after manifest load — searchParams intentionally not a dep.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [manifestLoaded]);

  // 2. Sync store changes to URL params (functional update avoids
  // depending on the searchParams identity, which would loop).
  useEffect(() => {
    if (!manifestLoaded || isInitializing.current) return;
    setSearchParams((prev) => {
      const next = new URLSearchParams();
      prev.forEach((v, k) => {
        if (!APP_KEYS.includes(k)) next.set(k, v);
      });
      const s = usePlanStore.getState();
      if (s.selectedPlanId) next.set('plan', s.selectedPlanId);
      if (s.raceDate) {
        try {
          next.set('date', format(new Date(s.raceDate), 'yyyy-MM-dd'));
        } catch (e) {
          console.error(e);
        }
      }
      if (s.units) next.set('units', s.units);
      if (s.raceInput) {
        next.set('dist', s.raceInput.distance);
        next.set('time', s.raceInput.time);
      }
      // No-op when nothing changed so we don't trigger a navigation loop.
      if (next.toString() === prev.toString()) return prev;
      return next;
    }, { replace: true });
  }, [manifestLoaded, selectedPlanId, raceDate, units, raceInput, setSearchParams]);

  const setPlanId = usePlanStore((s) => s.setPlanId);

  // Dev-only prototype branch (see Prototypes lazy above). Checked after all
  // hooks so hook order is stable whether or not the param is present.
  const protoParam = searchParams.get('proto');
  const isPrototype = Prototypes != null && (protoParam === 'landing' || protoParam === 'today' || protoParam === 'red');
  const variantParam = searchParams.get('variant');
  const protoVariant = variantParam === 'B' || variantParam === 'C' ? variantParam : 'A';

  if (isPrototype && Prototypes) {
    return (
      <ErrorBoundary>
        <div className="min-h-screen text-ink font-sans selection:bg-marker selection:text-paper transition-colors duration-300">
          <Header />
          <main className="container mx-auto px-4 py-8 max-w-5xl w-full min-w-0 overflow-x-clip">
            <Suspense fallback={<PlanViewerFallback />}>
              <Prototypes proto={protoParam as 'landing' | 'today' | 'red'} variant={protoVariant} />
            </Suspense>
          </main>
        </div>
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen text-ink font-sans selection:bg-marker selection:text-paper transition-colors duration-300">
        <Header />

        <main className="container mx-auto px-4 py-8 max-w-5xl w-full min-w-0 overflow-x-clip">
          {!raceDate ? (
            <div className="w-full max-w-4xl mx-auto mt-6 sm:mt-10 min-w-0">
              <LandingHero />

              <div id="plan-schedules" className="border-t-2 border-ink pt-4 mt-10 mb-6 scroll-mt-24">
                <h2 className="font-display font-semibold text-2xl sm:text-3xl text-ink">
                  Choose your schedule
                </h2>
                <p className="text-pencil text-sm mt-1 max-w-[68ch]">
                  Grouped by race distance. Higher mileage means faster — pick what your base supports.
                </p>
              </div>

              <PlanSelector selectedId={selectedPlanId} onSelect={setPlanId} />
            </div>
          ) : (
            <Suspense fallback={<PlanViewerFallback />}>
              <PlanViewer />
            </Suspense>
          )}
        </main>
      </div>
    </ErrorBoundary>
  );
}

export default App;
