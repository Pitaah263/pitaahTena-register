import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useAttendanceStore } from "@/hooks/useAttendanceStore";
import { TermSetup } from "@/components/TermSetup";
import { TermSwitcher } from "@/components/TermSwitcher";
import { LearnerManager } from "@/components/LearnerManager";
import { HolidayManager } from "@/components/HolidayManager";
import { ClassSelector } from "@/components/ClassSelector";
import { WeekSelector } from "@/components/WeekSelector";
import { AttendanceGrid } from "@/components/AttendanceGrid";
import { MarkingMode } from "@/components/MarkingMode";
import { TermSummary } from "@/components/TermSummary";
import { PrintableRegister } from "@/components/PrintableRegister";
import { Button } from "@/components/ui/button";
import { BookOpen, Printer, BarChart3, LogOut, Zap } from "lucide-react";

type PrintMode = "register" | "summary";

const Index = () => {
  const { user, loading: authLoading, signOut } = useAuth();
  const navigate = useNavigate();
  const store = useAttendanceStore();
  const [selectedWeek, setSelectedWeek] = useState(1);
  const [showSummary, setShowSummary] = useState(false);
  const [markingMode, setMarkingMode] = useState(false);
  const [printMode, setPrintMode] = useState<PrintMode>("register");
  const [pendingTermName, setPendingTermName] = useState<string | undefined>(undefined);

  useEffect(() => {
    document.title = "Attendance Register";
    if (!authLoading && !user) navigate("/auth", { replace: true });
  }, [user, authLoading, navigate]);

  const currentWeek = store.weeks.find((w) => w.weekNumber === selectedWeek);
  if (store.weeks.length > 0 && !currentWeek) {
    setSelectedWeek(store.weeks[0].weekNumber);
  }

  const triggerPrint = (mode: PrintMode) => {
    setPrintMode(mode);
    // Defer so the printable area re-renders before the dialog opens
    setTimeout(() => window.print(), 50);
  };
  const handlePrint = () => triggerPrint("register");
  const handlePrintSummary = () => triggerPrint("summary");

  if (!user) return null;

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-primary text-primary-foreground no-print">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <BookOpen className="h-6 w-6" />
            <div>
              <h1 className="text-lg font-bold tracking-tight">Attendance Register</h1>
              {store.activeClass && store.term && (
                <p className="text-xs opacity-80">
                  {store.activeClass.name} • Current Term: {store.term.name}
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <ClassSelector
              classes={store.classes}
              activeClassId={store.activeClassId}
              onSelect={store.setActiveClassId}
              onCreate={store.createClass}
            />
            {store.term && store.learners.length > 0 && (
              <>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setMarkingMode(!markingMode);
                    setShowSummary(false);
                  }}
                >
                  <Zap className="h-4 w-4 mr-1" />
                  <span className="hidden sm:inline">
                    {markingMode ? "Register" : "Quick Mark"}
                  </span>
                </Button>
                <Button variant="secondary" size="sm" onClick={() => { setShowSummary(!showSummary); setMarkingMode(false); }}>
                  <BarChart3 className="h-4 w-4 mr-1" />
                  <span className="hidden sm:inline">Summary</span>
                </Button>
                <Button variant="secondary" size="sm" onClick={handlePrint}>
                  <Printer className="h-4 w-4 mr-1" />
                  <span className="hidden sm:inline">Print</span>
                </Button>
              </>
            )}
            <Button variant="ghost" size="sm" onClick={signOut} className="text-primary-foreground hover:bg-primary-foreground/10">
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6 space-y-6 no-print">
        {!store.activeClassId ? (
          <div className="text-center py-16 text-muted-foreground">
            Create your first class to get started.
          </div>
        ) : store.loading ? (
          <div className="text-center py-16 text-muted-foreground">Loading…</div>
        ) : (
          <>
            <TermSwitcher
              terms={store.terms}
              activeTermId={store.activeTermId}
              onSelect={(id) => {
                store.setActiveTermId(id);
                setPendingTermName(undefined);
                setShowSummary(false);
                setMarkingMode(false);
                setSelectedWeek(1);
              }}
              onCreate={(name) => {
                store.setActiveTermId(null);
                setPendingTermName(name);
              }}
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <TermSetup
                term={store.term}
                defaultName={pendingTermName}
                onSave={(input) => {
                  store.saveTerm(input);
                  setPendingTermName(undefined);
                }}
              />
              {store.term && (
                <LearnerManager
                  learners={store.learners}
                  onAdd={store.addLearner}
                  onRemove={store.removeLearner}
                  onUpdatePhoto={store.updateLearnerPhoto}
                />
              )}
            </div>

            {store.term && (
              <HolidayManager
                holidays={store.holidays}
                onAdd={store.addHoliday}
                onRemove={store.removeHoliday}
                termStart={store.term.start_date}
                termEnd={store.term.end_date}
              />
            )}

            {showSummary && store.term && store.activeClass && (
              <TermSummary
                termName={store.term.name}
                className={store.activeClass.name}
                data={store.getTermSummary()}
                counts={store.counts}
                onClose={() => setShowSummary(false)}
                onPrint={handlePrint}
                onPrintSummary={handlePrintSummary}
              />
            )}

            {store.term && store.weeks.length > 0 && !showSummary && (
              <div className="space-y-4">
                <WeekSelector
                  weeks={store.weeks}
                  selectedWeek={selectedWeek}
                  onSelect={setSelectedWeek}
                />
                {currentWeek && (
                  markingMode ? (
                    <MarkingMode
                      learners={store.learners}
                      week={currentWeek}
                      holidays={store.holidays}
                      attendance={store.attendance}
                      onMark={store.markAttendance}
                      onMarkAll={store.markAllForDate}
                      onExit={() => setMarkingMode(false)}
                    />
                  ) : (
                    <AttendanceGrid
                      learners={store.learners}
                      week={currentWeek}
                      attendance={store.attendance}
                      holidays={store.holidays}
                      onMark={store.markAttendance}
                      getDailyTotal={store.getDailyTotal}
                      getWeeklyTotal={store.getWeeklyTotal}
                    />
                  )
                )}
              </div>
            )}
          </>
        )}
      </main>

      {/* Printable area: hidden on screen, shown on print */}
      {store.term && store.activeClass && store.learners.length > 0 && (
        <div className="print-only">
          {printMode === "summary" && (
            <TermSummary
              termName={store.term.name}
              className={store.activeClass.name}
              data={store.getTermSummary()}
              counts={store.counts}
              onClose={() => {}}
              onPrint={() => {}}
              onPrintSummary={() => {}}
            />
          )}
          <PrintableRegister
            className={store.activeClass.name}
            termName={store.term.name}
            termRange={`${store.term.start_date} → ${store.term.end_date}`}
            weeks={store.weeks}
            learners={store.learners}
            attendance={store.attendance}
            holidays={store.holidays}
            counts={store.counts}
          />
        </div>
      )}
    </div>
  );
};

export default Index;
