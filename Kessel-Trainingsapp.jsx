import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { Dumbbell, Flame, Waves, CalendarDays, Plus, Minus, ChevronLeft, ChevronRight, Circle, CheckCircle2, Scale, Camera, Trash2, TrendingUp, TrendingDown, Minus as MinusIcon, X, Bike } from "lucide-react";
import { LineChart, Line, AreaChart, Area, ResponsiveContainer, YAxis, Tooltip } from "recharts";

// ---------------------------------------------------------------
// Storage adapter: uses Claude's artifact storage when available,
// falls back to browser localStorage when hosted standalone
// (e.g. on GitHub Pages). Either way, data stays on-device only.
// ---------------------------------------------------------------
const hasClaudeStorage = typeof window !== "undefined" && window.storage && typeof window.storage.get === "function";

const storageAdapter = {
  async get(key) {
    if (hasClaudeStorage) {
      try {
        const r = await window.storage.get(key);
        return r?.value ?? null;
      } catch (e) {
        return null;
      }
    }
    try {
      return window.localStorage.getItem(key);
    } catch (e) {
      return null;
    }
  },
  async set(key, value) {
    if (hasClaudeStorage) {
      try {
        await window.storage.set(key, value);
      } catch (e) {}
      return;
    }
    try {
      window.localStorage.setItem(key, value);
    } catch (e) {}
  },
};

// ---------------------------------------------------------------
// Data
// ---------------------------------------------------------------
const EX_A = [
  { id: "goblet-squat", name: "Goblet Squat", meta: "Kettlebell", sets: 3, reps: "8–12", pause: "90 Sek.", type: "kg", status: "watch", note: "Nur bis schmerzfreie Tiefe, bei Ziehen Wdh. Richtung 8 halten." },
  { id: "liegestuetze", name: "Liegestütze", meta: "Aufwärmen, submaximal", sets: 2, reps: "8–10", pause: "45 Sek.", type: "bw", status: "ok" },
  { id: "kb-bankdruecken", name: "Kettlebell-Bankdrücken", meta: "Bank", sets: 4, reps: "12–15", pause: "60 Sek.", type: "kg", status: "ok" },
  { id: "klimmzuege", name: "Klimmzüge", meta: "assistiert falls nötig", sets: 5, reps: "max.", pause: "90 Sek.", type: "bw", status: "ok" },
  { id: "schulterdruecken", name: "Schulterdrücken", meta: "sitzend, Bank + Kettlebells", sets: 3, reps: "8–12", pause: "60 Sek.", type: "kg", status: "ok" },
  { id: "face-pulls", name: "Face Pulls", meta: "Haken + Band", sets: 2, reps: "10–12", pause: "–", type: "band", status: "ok", superset: "a-1" },
  { id: "dips", name: "Dips", meta: "Power Tower", sets: 2, reps: "10–12", pause: "45–60 Sek. n. Paar", type: "bw", status: "ok", superset: "a-1" },
  { id: "seitheben", name: "Seitheben", meta: "Kettlebells", sets: 4, reps: "12–15", pause: "–", type: "kg", status: "ok", superset: "a-2" },
  { id: "bizeps-curl", name: "Bizeps-Curl", meta: "Kettlebell", sets: 3, reps: "12–15", pause: "45–60 Sek. n. Paar", type: "kg", status: "ok", superset: "a-2" },
];

const EX_B = [
  { id: "goblet-squat", name: "Goblet Squat", meta: "Kettlebell", sets: 3, reps: "8–12", pause: "90 Sek.", type: "kg", status: "watch", note: "Nur bis schmerzfreie Tiefe, bei Ziehen Wdh. Richtung 8 halten." },
  { id: "liegestuetze", name: "Liegestütze", meta: "Aufwärmen, submaximal", sets: 2, reps: "8–10", pause: "45 Sek.", type: "bw", status: "ok" },
  { id: "kb-bankdruecken", name: "Kettlebell-Bankdrücken", meta: "Bank", sets: 4, reps: "12–15", pause: "60 Sek.", type: "kg", status: "ok" },
  { id: "rudern-stehend", name: "Rudern einarmig", meta: "stehend, Kettlebell — je Seite", sets: 5, reps: "12–15", pause: "60 Sek.", type: "kg", status: "ok" },
  { id: "schulterdruecken", name: "Schulterdrücken", meta: "sitzend, Bank + Kettlebells", sets: 3, reps: "8–12", pause: "60 Sek.", type: "kg", status: "ok" },
  { id: "face-pulls", name: "Face Pulls", meta: "Haken + Band", sets: 2, reps: "10–12", pause: "–", type: "band", status: "ok", superset: "b-1" },
  { id: "dips", name: "Dips", meta: "Power Tower", sets: 2, reps: "10–12", pause: "45–60 Sek. n. Paar", type: "bw", status: "ok", superset: "b-1" },
  { id: "seitheben", name: "Seitheben", meta: "Kettlebells", sets: 4, reps: "12–15", pause: "–", type: "kg", status: "ok", superset: "b-2" },
  { id: "bizeps-curl", name: "Bizeps-Curl", meta: "Kettlebell", sets: 3, reps: "12–15", pause: "45–60 Sek. n. Paar", type: "kg", status: "ok", superset: "b-2" },
];

const EX_C = [
  { id: "ergobike", name: "Ergobike", meta: "Zone 2", sets: "1x", reps: "durchgehend", type: "min", status: "ok", note: "Unproblematisch, eher günstig (Durchblutung, wenig Kompression)." },
];

const ZUSATZ = [
  {
    title: "Vor Training A",
    items: [
      { name: "Beckenkippen", umfang: "1 × 15", ausf: "Rückenlage, Knie gebeugt. Bauch leicht anspannen, LWS sanft zum Boden drücken → lösen." },
      { name: "Nervengleiten links", umfang: "1 × 10", ausf: "Bein strecken + Fuß zu dir, Kopf leicht nach hinten. Knie beugen + Fuß entspannen, Kopf leicht nach vorne. Fließend, nicht dehnen." },
    ],
  },
  {
    title: "Nach Training A",
    items: [
      { name: "Figure-4 links", umfang: "2 × 30–45 s", ausf: "Knöchel auf gegenüberliegendes Knie, Bein zur Brust ziehen. Dehnung tief im linken Gesäß." },
      { name: "Glute Bridge", umfang: "3 × 10–15", ausf: "Becken hoch, oben 1–2 s Gesäß anspannen, langsam absenken." },
      { name: "Dead Bug", umfang: "2 × 6–10 / Seite", ausf: "Gegenüberliegenden Arm + Bein langsam absenken, LWS kontrolliert stabil halten." },
    ],
  },
  {
    title: "Vor Training B",
    items: [
      { name: "Cat-Cow", umfang: "1 × 10", ausf: "Vierfüßlerstand. Rücken langsam runden, dann kontrolliert strecken. Kein extremes Hohlkreuz." },
      { name: "Nervengleiten links", umfang: "1 × 10", ausf: "Wie bei A: Bein strecken/beugen mit Fuß- und Kopfbewegung. Locker, ohne aggressives Ziehen." },
    ],
  },
  {
    title: "Nach Training B",
    items: [
      { name: "Hüftbeuger-Dehnung", umfang: "2 × 30 s", ausf: "Kniender Ausfallschritt, Becken leicht nach vorne kippen bis Zug im vorderen Hüftbereich links." },
      { name: "Bird Dog", umfang: "2 × 6–10 / Seite", ausf: "Gegenüberliegenden Arm + Bein ausstrecken, kurz halten, kontrolliert zurück." },
      { name: "Seitliches Beinheben", umfang: "2 × 12–15 / Seite", ausf: "Seitlage, oberes Bein kontrolliert seitlich anheben. Becken bleibt stabil." },
    ],
  },
  {
    title: "Separat — nicht Trainingspflicht",
    items: [
      { name: "Trigger-Ball Gesäß / Hüfte", umfang: "2–4 Min. gesamt", ausf: "Pro Punkt 30–60 Sek., Druck ca. 4–5/10. Nicht auf Punkt drücken, der stark bis in Fuß/Bein schießt. Danach 1–2 Min. locker bewegen. Abends, separat vom Training." },
    ],
  },
];

const BAND_LEVELS = ["leicht", "mittel", "stark"];
const STATUS_META = {
  ok: { color: "var(--ok)", label: "OK" },
  watch: { color: "var(--watch)", label: "Beobachten" },
  adjust: { color: "var(--adjust)", label: "Angepasst" },
};
const DAY_TYPES = [
  { id: "A", label: "Training A", color: "var(--steel)" },
  { id: "B", label: "Training B", color: "var(--ember)" },
  { id: "C", label: "Training C · Cardio", color: "var(--cardio)" },
  { id: "Z", label: "Nur Zusatz", color: "var(--ok)" },
  { id: "R", label: "Ruhetag", color: "var(--text-dim)" },
];
const WEEKDAYS = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
const MONTHS = ["Januar","Februar","März","April","Mai","Juni","Juli","August","September","Oktober","November","Dezember"];

function pad(n) { return n < 10 ? "0" + n : "" + n; }
function dateKey(d) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }

// ---------------------------------------------------------------
// Weight / level stepper
// ---------------------------------------------------------------
function WeightControl({ exercise, value, onChange }) {
  if (exercise.type === "bw") {
    return <div className="bw-tag">Körpergewicht</div>;
  }
  if (exercise.type === "band") {
    const idx = Math.max(0, BAND_LEVELS.indexOf(value || "mittel"));
    const set = (i) => onChange(BAND_LEVELS[(i + BAND_LEVELS.length) % BAND_LEVELS.length]);
    return (
      <div className="stepper">
        <button className="stepper-btn" onClick={() => set(idx - 1)} aria-label="Stufe runter"><ChevronLeft size={16} /></button>
        <div className="dial dial-band">{BAND_LEVELS[idx]}</div>
        <button className="stepper-btn" onClick={() => set(idx + 1)} aria-label="Stufe hoch"><ChevronRight size={16} /></button>
      </div>
    );
  }
  if (exercise.type === "min") {
    const min = value ?? 40;
    const set = (n) => onChange(Math.max(0, n));
    return (
      <div className="stepper">
        <button className="stepper-btn" onClick={() => set(min - 5)} aria-label="Weniger Zeit"><Minus size={16} /></button>
        <div className="dial">
          <span className="dial-num">{min}</span>
          <span className="dial-unit">min</span>
        </div>
        <button className="stepper-btn" onClick={() => set(min + 5)} aria-label="Mehr Zeit"><Plus size={16} /></button>
      </div>
    );
  }
  const kg = value ?? 0;
  const set = (n) => onChange(Math.max(0, Math.round((n + Number.EPSILON) * 2) / 2));
  return (
    <div className="stepper">
      <button className="stepper-btn" onClick={() => set(kg - 1)} aria-label="Weniger Gewicht"><Minus size={16} /></button>
      <div className="dial">
        <span className="dial-num">{kg}</span>
        <span className="dial-unit">kg</span>
      </div>
      <button className="stepper-btn" onClick={() => set(kg + 1)} aria-label="Mehr Gewicht"><Plus size={16} /></button>
    </div>
  );
}

// ---------------------------------------------------------------
// Exercise card
// ---------------------------------------------------------------
function ExerciseCard({ exercise, weights, setWeight, bare }) {
  const meta = STATUS_META[exercise.status];
  return (
    <div className={`ex-card ${exercise.status !== "ok" ? "ex-card--flag" : ""} ${bare ? "ex-card--bare" : ""}`}>
      <div className="ex-top">
        <div className="ex-title">
          <span className="ex-name">{exercise.name}</span>
          <span className="ex-meta">{exercise.meta}</span>
        </div>
        <div className="ex-status" style={{ "--dot": meta.color }}>
          <Circle size={8} fill={meta.color} stroke="none" />
          <span>{meta.label}</span>
        </div>
      </div>
      <div className="ex-bottom">
        <div className="ex-setsreps">
          <span className="sr-num">{exercise.sets}</span>
          <span className="sr-x">×</span>
          <span className="sr-num">{exercise.reps}</span>
          {exercise.pause && <span className="sr-pause">Pause {exercise.pause}</span>}
        </div>
        <WeightControl
          exercise={exercise}
          value={weights[exercise.id]}
          onChange={(v) => setWeight(exercise.id, v)}
        />
      </div>
      {exercise.note && (
        <div className="ex-note" style={{ borderColor: meta.color }}>{exercise.note}</div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------
// Training screen (A, B, or C)
// ---------------------------------------------------------------
function groupExercises(exercises) {
  const groups = [];
  let i = 0;
  while (i < exercises.length) {
    const ex = exercises[i];
    if (ex.superset) {
      const items = [ex];
      let j = i + 1;
      while (j < exercises.length && exercises[j].superset === ex.superset) {
        items.push(exercises[j]);
        j++;
      }
      groups.push({ kind: "superset", id: ex.superset, items });
      i = j;
    } else {
      groups.push({ kind: "single", ex });
      i++;
    }
  }
  return groups;
}

function TrainingScreen({ title, subtitle, exercises, weights, setWeight }) {
  const groups = useMemo(() => groupExercises(exercises), [exercises]);
  return (
    <div className="screen">
      <div className="screen-head">
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      <div className="ex-list">
        {groups.map((g) =>
          g.kind === "single" ? (
            <ExerciseCard key={g.ex.id} exercise={g.ex} weights={weights} setWeight={setWeight} />
          ) : (
            <div key={g.id} className="superset-group">
              <span className="superset-label">⇄ Superset — im Wechsel</span>
              {g.items.map((ex) => (
                <ExerciseCard key={ex.id} exercise={ex} weights={weights} setWeight={setWeight} bare />
              ))}
            </div>
          )
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------
// Zusatzprogramm screen
// ---------------------------------------------------------------
function ZusatzScreen() {
  return (
    <div className="screen">
      <div className="screen-head">
        <h1>Zusatzprogramm</h1>
        <p>Mobilisation &amp; Stabilität, ca. 8–10 Min pro Einheit</p>
      </div>
      {ZUSATZ.map((block) => (
        <div key={block.title} className="zus-block">
          <div className="section-label">{block.title}</div>
          {block.items.map((it) => (
            <div key={it.name} className="zus-card">
              <div className="zus-top">
                <span className="zus-name">{it.name}</span>
                <span className="zus-umfang">{it.umfang}</span>
              </div>
              <p className="zus-ausf">{it.ausf}</p>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------
// Calendar screen
// ---------------------------------------------------------------
function CalendarScreen({ sessions, setSession }) {
  const today = useMemo(() => new Date(), []);
  const [cursor, setCursor] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [selected, setSelected] = useState(dateKey(today));
  const [note, setNote] = useState("");

  useEffect(() => {
    setNote(sessions[selected]?.note || "");
  }, [selected, sessions]);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const firstDay = new Date(year, month, 1);
  const startOffset = (firstDay.getDay() + 6) % 7; // Monday = 0
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells = [];
  for (let i = 0; i < startOffset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));

  const changeMonth = (delta) => setCursor(new Date(year, month + delta, 1));

  const selectedTypeMeta = sessions[selected]?.type
    ? DAY_TYPES.find((t) => t.id === sessions[selected].type)
    : null;

  return (
    <div className="screen">
      <div className="screen-head">
        <h1>Kalender</h1>
        <p>Trainingstage protokollieren</p>
      </div>

      <div className="cal-nav">
        <button className="cal-nav-btn" onClick={() => changeMonth(-1)} aria-label="Vorheriger Monat"><ChevronLeft size={18} /></button>
        <span className="cal-month">{MONTHS[month]} {year}</span>
        <button className="cal-nav-btn" onClick={() => changeMonth(1)} aria-label="Nächster Monat"><ChevronRight size={18} /></button>
      </div>

      <div className="cal-grid cal-weekdays">
        {WEEKDAYS.map((w) => <div key={w} className="cal-weekday">{w}</div>)}
      </div>
      <div className="cal-grid">
        {cells.map((d, i) => {
          if (!d) return <div key={i} className="cal-cell cal-cell--empty" />;
          const key = dateKey(d);
          const s = sessions[key];
          const typeMeta = s ? DAY_TYPES.find((t) => t.id === s.type) : null;
          const isToday = key === dateKey(today);
          const isSelected = key === selected;
          return (
            <button
              key={i}
              className={`cal-cell ${isSelected ? "cal-cell--selected" : ""} ${isToday ? "cal-cell--today" : ""}`}
              onClick={() => setSelected(key)}
            >
              <span className="cal-daynum">{d.getDate()}</span>
              {typeMeta && <span className="cal-dot" style={{ background: typeMeta.color }} />}
            </button>
          );
        })}
      </div>

      <div className="cal-legend">
        {DAY_TYPES.map((t) => (
          <div key={t.id} className="cal-legend-item">
            <span className="cal-dot" style={{ background: t.color }} />
            <span>{t.label}</span>
          </div>
        ))}
      </div>

      <div className="cal-editor">
        <div className="cal-editor-date">
          {new Date(selected).toLocaleDateString("de-DE", { weekday: "long", day: "2-digit", month: "long" })}
        </div>
        <div className="cal-type-row">
          {DAY_TYPES.map((t) => {
            const active = sessions[selected]?.type === t.id;
            return (
              <button
                key={t.id}
                className={`cal-type-btn ${active ? "cal-type-btn--active" : ""}`}
                style={active ? { borderColor: t.color, color: t.color } : {}}
                onClick={() => setSession(selected, { ...(sessions[selected] || {}), type: active ? null : t.id, note })}
              >
                {active && <CheckCircle2 size={14} />}
                {t.label}
              </button>
            );
          })}
        </div>
        <textarea
          className="cal-note"
          placeholder="Notiz (z. B. Ausstrahlung, Belastung, Wohlbefinden)…"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          onBlur={() => setSession(selected, { ...(sessions[selected] || {}), note })}
        />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------
// Body tracking screen (Gewicht, Taille, Foto — 1x/Woche)
// ---------------------------------------------------------------
function compressImage(file, maxWidth = 480, quality = 0.72) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function Delta({ value, unit }) {
  if (value == null) return <span className="delta delta--flat"><MinusIcon size={11} /> —</span>;
  if (Math.abs(value) < 0.05) return <span className="delta delta--flat"><MinusIcon size={11} /> 0 {unit}</span>;
  const down = value < 0;
  return (
    <span className={`delta ${down ? "delta--down" : "delta--up"}`}>
      {down ? <TrendingDown size={12} /> : <TrendingUp size={12} />}
      {down ? "" : "+"}{value.toFixed(1)} {unit}
    </span>
  );
}

function TrendChart({ data, dataKey, color, unit, label }) {
  return (
    <div className="chart-card">
      <div className="chart-card-head">
        <span>{label}</span>
      </div>
      <ResponsiveContainer width="100%" height={100}>
        <LineChart data={data} margin={{ top: 6, right: 10, left: 4, bottom: 0 }}>
          <YAxis domain={["dataMin - 1", "dataMax + 1"]} hide />
          <Tooltip
            contentStyle={{ background: "#1E2126", border: "1px solid #33383F", borderRadius: 8, fontSize: 12 }}
            labelStyle={{ color: "#92989F" }}
            formatter={(v) => [`${v} ${unit}`, label]}
          />
          <Line type="monotone" dataKey={dataKey} stroke={color} strokeWidth={2} dot={{ r: 3, fill: color }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function GalleryModal({ photos, onClose }) {
  const [pickA, setPickA] = useState(photos[0]?.id ?? null);
  const [pickB, setPickB] = useState(photos[photos.length - 1]?.id ?? null);

  const findEntry = (id) => photos.find((p) => p.id === id) || null;
  const entryA = findEntry(pickA);
  const entryB = findEntry(pickB);

  const fmt = (d) => new Date(d).toLocaleDateString("de-DE", { day: "2-digit", month: "short", year: "numeric" });

  const handlePick = (id) => {
    if (pickA === id) { setPickA(null); return; }
    if (pickB === id) { setPickB(null); return; }
    if (pickA == null) { setPickA(id); return; }
    if (pickB == null) { setPickB(id); return; }
    setPickA(pickB);
    setPickB(id);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <span className="modal-title">Vorher / Nachher</span>
          <button className="form-close" onClick={onClose} aria-label="Schließen"><X size={16} /></button>
        </div>

        <div className="compare-row">
          <div className="compare-slot">
            <span className="compare-tag">Vorher</span>
            {entryA ? <img src={entryA.photo} alt="Vorher" /> : <div className="compare-placeholder">Foto wählen</div>}
            {entryA && <span className="compare-date">{fmt(entryA.date)}</span>}
          </div>
          <div className="compare-slot">
            <span className="compare-tag">Nachher</span>
            {entryB ? <img src={entryB.photo} alt="Nachher" /> : <div className="compare-placeholder">Foto wählen</div>}
            {entryB && <span className="compare-date">{fmt(entryB.date)}</span>}
          </div>
        </div>

        <div className="gallery-hint">Zwei Fotos antippen, um sie oben zu vergleichen.</div>
        <div className="gallery-grid">
          {photos.map((p) => {
            const selected = p.id === pickA || p.id === pickB;
            return (
              <button
                key={p.id}
                className={`gallery-item ${selected ? "gallery-item--selected" : ""}`}
                onClick={() => handlePick(p.id)}
              >
                <img src={p.photo} alt="" />
                <span>{fmt(p.date)}</span>
                {p.id === pickA && <span className="gallery-badge">Vorher</span>}
                {p.id === pickB && <span className="gallery-badge">Nachher</span>}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function BodyScreen({ entries, addEntry, deleteEntry }) {
  const [date, setDate] = useState(todayStr());
  const [weight, setWeight] = useState("");
  const [waist, setWaist] = useState("");
  const [photo, setPhoto] = useState(null);
  const [busy, setBusy] = useState(false);
  const [formOpen, setFormOpen] = useState(entries.length === 0);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const fileRef = useRef(null);

  const sorted = useMemo(
    () => [...entries].sort((a, b) => (a.date < b.date ? 1 : -1)),
    [entries]
  );

  const weightChartData = useMemo(
    () =>
      [...entries]
        .sort((a, b) => (a.date > b.date ? 1 : -1))
        .filter((e) => e.weight != null)
        .map((e) => ({ date: e.date, weight: e.weight })),
    [entries]
  );

  const waistChartData = useMemo(
    () =>
      [...entries]
        .sort((a, b) => (a.date > b.date ? 1 : -1))
        .filter((e) => e.waist != null)
        .map((e) => ({ date: e.date, waist: e.waist })),
    [entries]
  );

  const photosAsc = useMemo(
    () => sorted.filter((e) => e.photo).sort((a, b) => (a.date > b.date ? 1 : -1)),
    [sorted]
  );
  const photosDesc = useMemo(() => sorted.filter((e) => e.photo), [sorted]);

  const latest = sorted[0] || null;
  const findPrev = (idx, key) => {
    for (let i = idx + 1; i < sorted.length; i++) {
      if (sorted[i][key] != null) return sorted[i][key];
    }
    return null;
  };
  const latestWeightDelta = latest?.weight != null ? (() => {
    const p = findPrev(0, "weight");
    return p != null ? latest.weight - p : null;
  })() : null;
  const latestWaistDelta = latest?.waist != null ? (() => {
    const p = findPrev(0, "waist");
    return p != null ? latest.waist - p : null;
  })() : null;
  const firstWithWeight = weightChartData[0]?.weight;
  const sinceStartDelta = latest?.weight != null && firstWithWeight != null && weightChartData.length > 1
    ? latest.weight - firstWithWeight
    : null;

  const handlePhoto = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const dataUrl = await compressImage(file);
      setPhoto(dataUrl);
    } catch (err) { /* ignore */ }
    setBusy(false);
  };

  const canSave = weight !== "" || waist !== "" || photo;

  const handleSave = () => {
    if (!canSave) return;
    addEntry({
      id: `${date}-${Date.now()}`,
      date,
      weight: weight === "" ? null : parseFloat(weight),
      waist: waist === "" ? null : parseFloat(waist),
      photo: photo || null,
    });
    setWeight("");
    setWaist("");
    setPhoto(null);
    setFormOpen(false);
    if (fileRef.current) fileRef.current.value = "";
  };

  return (
    <div className="screen">
      <div className="screen-head">
        <h1>Körper</h1>
        <p>Gewicht, Taillenumfang &amp; Foto — 1× pro Woche</p>
      </div>

      <div className="hero-card">
        <div className="hero-content">
          <span className="hero-label">Aktuelles Gewicht</span>
          {latest?.weight != null ? (
            <>
              <div className="hero-num-row">
                <span className="hero-num">{latest.weight}</span>
                <span className="hero-unit">kg</span>
              </div>
              <Delta value={latestWeightDelta} unit="kg" />
            </>
          ) : (
            <div className="hero-empty">Noch kein Gewicht erfasst</div>
          )}
        </div>
      </div>

      <div className="mini-stats">
        <div className="mini-card">
          <span className="mini-label">Taille</span>
          {latest?.waist != null ? (
            <>
              <span className="mini-value">{latest.waist} <small>cm</small></span>
              <Delta value={latestWaistDelta} unit="cm" />
            </>
          ) : (
            <span className="mini-empty">—</span>
          )}
        </div>
        <div className="mini-card">
          <span className="mini-label">Seit Start</span>
          {sinceStartDelta != null ? (
            <span className="mini-value"><Delta value={sinceStartDelta} unit="kg" /></span>
          ) : (
            <span className="mini-empty">—</span>
          )}
        </div>
      </div>

      {weightChartData.length >= 2 && (
        <TrendChart data={weightChartData} dataKey="weight" color="var(--ember)" unit="kg" label="Gewichtsverlauf" />
      )}
      {waistChartData.length >= 2 && (
        <TrendChart data={waistChartData} dataKey="waist" color="var(--steel)" unit="cm" label="Taillenverlauf" />
      )}

      {photosDesc.length > 0 && (
        <>
          <div className="section-label-row">
            <div className="section-label">Fotoverlauf</div>
            <button className="gallery-open-btn" onClick={() => setGalleryOpen(true)}>Vergleichen</button>
          </div>
          <div className="photo-strip">
            {photosDesc.map((e) => (
              <button key={e.id} className="photo-strip-item" onClick={() => setGalleryOpen(true)}>
                <img src={e.photo} alt="" />
                <span>{new Date(e.date).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" })}</span>
              </button>
            ))}
          </div>
        </>
      )}

      {galleryOpen && (
        <GalleryModal photos={photosAsc} onClose={() => setGalleryOpen(false)} />
      )}

      {!formOpen ? (
        <button className="add-entry-btn" onClick={() => setFormOpen(true)}>
          <Plus size={16} /> Neuer Eintrag
        </button>
      ) : (
        <div className="body-form">
          <div className="body-form-top">
            <span className="body-form-title">Neuer Eintrag</span>
            <button className="form-close" onClick={() => setFormOpen(false)} aria-label="Schließen"><X size={16} /></button>
          </div>
          <div className="body-form-row">
            <label>
              <span>Datum</span>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="body-input" />
            </label>
          </div>
          <div className="body-form-row body-form-row--split">
            <label>
              <span>Gewicht (kg)</span>
              <input type="number" inputMode="decimal" step="0.1" placeholder="—" value={weight} onChange={(e) => setWeight(e.target.value)} className="body-input" />
            </label>
            <label>
              <span>Taille (cm)</span>
              <input type="number" inputMode="decimal" step="0.5" placeholder="—" value={waist} onChange={(e) => setWaist(e.target.value)} className="body-input" />
            </label>
          </div>
          <div className="body-form-row">
            <input ref={fileRef} type="file" accept="image/*" capture="environment" onChange={handlePhoto} style={{ display: "none" }} id="photo-input" />
            {photo ? (
              <div className="photo-preview-wrap">
                <img src={photo} alt="Vorschau" className="photo-preview" />
                <button className="photo-remove" onClick={() => { setPhoto(null); if (fileRef.current) fileRef.current.value = ""; }}>
                  <X size={14} />
                </button>
              </div>
            ) : (
              <label htmlFor="photo-input" className="photo-btn">
                <Camera size={18} />
                <span>{busy ? "Wird verarbeitet…" : "Foto aufnehmen"}</span>
              </label>
            )}
          </div>
          <button className="save-btn" disabled={!canSave} onClick={handleSave}>Eintrag speichern</button>
          <p className="privacy-note">Fotos bleiben ausschließlich lokal auf diesem Gerät gespeichert.</p>
        </div>
      )}

      <div className="section-label">Verlauf</div>
      <div className="body-list">
        {sorted.length === 0 && <p className="empty-hint">Noch keine Einträge.</p>}
        {sorted.map((e, idx) => {
          const prevWeight = findPrev(idx, "weight");
          const prevWaist = findPrev(idx, "waist");
          const wDelta = e.weight != null && prevWeight != null ? e.weight - prevWeight : null;
          const waDelta = e.waist != null && prevWaist != null ? e.waist - prevWaist : null;
          return (
            <div key={e.id} className="verlauf-row">
              <div className="verlauf-date">
                <span className="verlauf-day">{new Date(e.date).getDate()}</span>
                <span className="verlauf-month">{new Date(e.date).toLocaleDateString("de-DE", { month: "short" })}</span>
              </div>
              <div className="body-row-main">
                <div className="body-row-stats">
                  {e.weight != null && (
                    <span className="body-stat">{e.weight} kg <Delta value={wDelta} unit="kg" /></span>
                  )}
                  {e.waist != null && (
                    <span className="body-stat">{e.waist} cm <Delta value={waDelta} unit="cm" /></span>
                  )}
                  {e.weight == null && e.waist == null && <span className="body-stat body-stat--photo">Nur Foto</span>}
                </div>
              </div>
              <button className="row-delete" onClick={() => deleteEntry(e.id)} aria-label="Eintrag löschen">
                <Trash2 size={15} />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------
// Bottom navigation
// ---------------------------------------------------------------
const TABS = [
  { id: "A", label: "A", icon: Dumbbell },
  { id: "B", label: "B", icon: Flame },
  { id: "C", label: "C", icon: Bike },
  { id: "zusatz", label: "Zusatz", icon: Waves },
  { id: "kalender", label: "Kalender", icon: CalendarDays },
  { id: "koerper", label: "Körper", icon: Scale },
];

function BottomNav({ active, setActive }) {
  return (
    <nav className="bottom-nav">
      {TABS.map((t) => {
        const Icon = t.icon;
        const isActive = active === t.id;
        return (
          <button
            key={t.id}
            className={`nav-btn ${isActive ? "nav-btn--active" : ""}`}
            onClick={() => setActive(t.id)}
          >
            <Icon size={22} strokeWidth={isActive ? 2.4 : 1.8} />
            <span>{t.label}</span>
          </button>
        );
      })}
    </nav>
  );
}

// ---------------------------------------------------------------
// Root App
// ---------------------------------------------------------------
export default function App() {
  const [active, setActive] = useState("A");
  const [weights, setWeights] = useState({});
  const [sessions, setSessions] = useState({});
  const [progress, setProgress] = useState([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=Oswald:wght@500;600;700&family=Inter:wght@400;500;600;700&display=swap";
    document.head.appendChild(link);
    return () => document.head.removeChild(link);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const w = await storageAdapter.get("kessel-weights");
        if (w) setWeights(JSON.parse(w));
      } catch (e) { /* no data yet */ }
      try {
        const s = await storageAdapter.get("kessel-sessions");
        if (s) setSessions(JSON.parse(s));
      } catch (e) { /* no data yet */ }
      try {
        const p = await storageAdapter.get("kessel-progress");
        if (p) setProgress(JSON.parse(p));
      } catch (e) { /* no data yet */ }
      setReady(true);
    })();
  }, []);

  const setWeight = useCallback((id, value) => {
    setWeights((prev) => {
      const next = { ...prev, [id]: value };
      storageAdapter.set("kessel-weights", JSON.stringify(next));
      return next;
    });
  }, []);

  const setSession = useCallback((key, data) => {
    setSessions((prev) => {
      const next = { ...prev };
      if (data.type == null && !data.note) {
        delete next[key];
      } else {
        next[key] = data;
      }
      storageAdapter.set("kessel-sessions", JSON.stringify(next));
      return next;
    });
  }, []);

  const addProgressEntry = useCallback((entry) => {
    setProgress((prev) => {
      const next = [...prev, entry];
      storageAdapter.set("kessel-progress", JSON.stringify(next));
      return next;
    });
  }, []);

  const deleteProgressEntry = useCallback((id) => {
    setProgress((prev) => {
      const next = prev.filter((e) => e.id !== id);
      storageAdapter.set("kessel-progress", JSON.stringify(next));
      return next;
    });
  }, []);

  return (
    <div className="app-root">
      <style>{CSS}</style>
      <div className="app-header">
        <span className="brand">KESSEL</span>
        <span className="brand-sub">Trainingsplan A · B</span>
      </div>
      <div className="app-body">
        {!ready ? (
          <div className="loading">Lädt…</div>
        ) : active === "A" ? (
          <TrainingScreen title="Training A" subtitle="Home-Gym · ca. 35–45 Min · Satzpause 60 s" exercises={EX_A} weights={weights} setWeight={setWeight} />
        ) : active === "B" ? (
          <TrainingScreen title="Training B" subtitle="Home-Gym · ca. 35–45 Min · Satzpause 60 s" exercises={EX_B} weights={weights} setWeight={setWeight} />
        ) : active === "C" ? (
          <TrainingScreen title="Training C" subtitle="Cardio-Tag · Zone 2" exercises={EX_C} weights={weights} setWeight={setWeight} />
        ) : active === "zusatz" ? (
          <ZusatzScreen />
        ) : active === "kalender" ? (
          <CalendarScreen sessions={sessions} setSession={setSession} />
        ) : (
          <BodyScreen entries={progress} addEntry={addProgressEntry} deleteEntry={deleteProgressEntry} />
        )}
      </div>
      <BottomNav active={active} setActive={setActive} />
    </div>
  );
}

// ---------------------------------------------------------------
// Styles
// ---------------------------------------------------------------
const CSS = `
:root {
  --bg: #15171B;
  --surface: #1E2126;
  --surface-2: #262A31;
  --border: #33383F;
  --text: #ECEDEF;
  --text-dim: #92989F;
  --steel: #6E93B7;
  --ember: #DD8A3B;
  --cardio: #4F9DA6;
  --superset: #8B7FD1;
  --ok: #6FA97B;
  --watch: #D9A441;
  --adjust: #8AA0B8;
}
* { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
.app-root {
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
  background: var(--bg);
  color: var(--text);
  width: 100%;
  height: 100vh;
  max-height: 100vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.app-header {
  flex: 0 0 auto;
  padding: 18px 20px 12px;
  border-bottom: 1px solid var(--border);
  display: flex;
  align-items: baseline;
  gap: 10px;
}
.brand {
  font-family: 'Oswald', sans-serif;
  font-weight: 700;
  font-size: 22px;
  letter-spacing: 0.06em;
  color: var(--text);
}
.brand-sub { font-size: 12px; color: var(--text-dim); }
.app-body { flex: 1 1 auto; overflow-y: auto; padding: 16px 16px 8px; }
.loading { text-align: center; color: var(--text-dim); padding-top: 60px; font-size: 14px; }

.screen-head { margin-bottom: 16px; }
.screen-head h1 { font-family: 'Oswald', sans-serif; font-size: 24px; font-weight: 600; margin: 0 0 2px; letter-spacing: 0.02em; }
.screen-head p { margin: 0; font-size: 13px; color: var(--text-dim); }

.section-label {
  font-family: 'Oswald', sans-serif;
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: var(--text-dim);
  margin: 18px 0 8px;
}

.ex-list { display: flex; flex-direction: column; gap: 10px; }
.ex-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 14px;
  padding: 12px 14px;
}
.ex-card--flag { background: linear-gradient(180deg, var(--surface), var(--surface-2)); }
.ex-card--bare { border: none; background: transparent; padding: 0; }
.superset-group {
  border: 1px solid var(--superset);
  border-radius: 14px;
  padding: 10px 12px 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  position: relative;
}
.superset-label {
  font-size: 10.5px;
  font-weight: 600;
  color: var(--superset);
  letter-spacing: 0.04em;
}
.superset-group .ex-card--bare + .ex-card--bare { padding-top: 10px; border-top: 1px dashed var(--border); }
.ex-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; }
.ex-title { display: flex; flex-direction: column; }
.ex-name { font-size: 15px; font-weight: 600; }
.ex-meta { font-size: 12px; color: var(--text-dim); margin-top: 1px; }
.ex-status { display: flex; align-items: center; gap: 5px; font-size: 11px; color: var(--text-dim); white-space: nowrap; padding-top: 2px; }
.ex-bottom { display: flex; justify-content: space-between; align-items: center; margin-top: 12px; }
.ex-setsreps { display: flex; align-items: baseline; gap: 4px; font-family: 'Oswald', sans-serif; }
.sr-num { font-size: 18px; font-weight: 600; }
.sr-x { font-size: 12px; color: var(--text-dim); }
.sr-pause { font-size: 10.5px; color: var(--text-dim); margin-left: 6px; padding-left: 6px; border-left: 1px solid var(--border); }
.ex-note {
  margin-top: 10px;
  padding: 8px 10px;
  border-left: 3px solid;
  background: rgba(255,255,255,0.03);
  border-radius: 4px;
  font-size: 12px;
  line-height: 1.4;
  color: var(--text-dim);
}
.bw-tag {
  font-size: 12px;
  color: var(--text-dim);
  border: 1px solid var(--border);
  padding: 6px 12px;
  border-radius: 20px;
}

.stepper { display: flex; align-items: center; gap: 8px; }
.stepper-btn {
  width: 30px; height: 30px;
  border-radius: 50%;
  border: 1px solid var(--border);
  background: var(--surface-2);
  color: var(--text);
  display: flex; align-items: center; justify-content: center;
  cursor: pointer;
}
.stepper-btn:active { background: var(--steel); border-color: var(--steel); }
.dial {
  min-width: 58px;
  height: 40px;
  border-radius: 50%;
  background: radial-gradient(circle at 32% 28%, #4d5a68, #232830 70%);
  border: 1px solid var(--border);
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  line-height: 1;
}
.dial-num { font-family: 'Oswald', sans-serif; font-size: 15px; font-weight: 600; }
.dial-unit { font-size: 8px; color: var(--text-dim); letter-spacing: 0.05em; }
.dial-band { font-size: 11px; font-weight: 600; text-transform: capitalize; border-radius: 20px; width: auto; padding: 0 14px; }

.zus-block { margin-bottom: 4px; }
.zus-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 10px 14px;
  margin-bottom: 8px;
}
.zus-top { display: flex; justify-content: space-between; align-items: baseline; }
.zus-name { font-size: 14px; font-weight: 600; }
.zus-umfang { font-size: 12px; color: var(--steel); font-family: 'Oswald', sans-serif; }
.zus-ausf { font-size: 12px; color: var(--text-dim); margin: 4px 0 0; line-height: 1.45; }

.cal-nav { display: flex; align-items: center; justify-content: center; gap: 18px; margin-bottom: 10px; }
.cal-nav-btn { background: var(--surface-2); border: 1px solid var(--border); border-radius: 50%; width: 30px; height: 30px; color: var(--text); display: flex; align-items: center; justify-content: center; cursor: pointer; }
.cal-month { font-family: 'Oswald', sans-serif; font-size: 15px; font-weight: 600; min-width: 130px; text-align: center; }
.cal-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; }
.cal-weekdays { margin-bottom: 4px; }
.cal-weekday { text-align: center; font-size: 11px; color: var(--text-dim); }
.cal-cell {
  aspect-ratio: 1;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 10px;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 3px;
  color: var(--text);
  cursor: pointer;
  font-size: 13px;
}
.cal-cell--empty { background: transparent; border: none; }
.cal-cell--today { border-color: var(--steel); }
.cal-cell--selected { background: var(--surface-2); border-color: var(--ember); }
.cal-dot { width: 6px; height: 6px; border-radius: 50%; }
.cal-legend { display: flex; flex-wrap: wrap; gap: 12px; margin: 14px 2px; }
.cal-legend-item { display: flex; align-items: center; gap: 5px; font-size: 11px; color: var(--text-dim); }

.cal-editor { background: var(--surface); border: 1px solid var(--border); border-radius: 14px; padding: 14px; margin-top: 4px; margin-bottom: 12px; }
.cal-editor-date { font-family: 'Oswald', sans-serif; font-size: 14px; font-weight: 600; margin-bottom: 10px; text-transform: capitalize; }
.cal-type-row { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 10px; }
.cal-type-btn {
  display: flex; align-items: center; gap: 5px;
  font-size: 12px;
  border: 1px solid var(--border);
  color: var(--text-dim);
  background: var(--surface-2);
  padding: 7px 12px;
  border-radius: 20px;
  cursor: pointer;
}
.cal-type-btn--active { background: rgba(255,255,255,0.04); }
.cal-note {
  width: 100%;
  min-height: 60px;
  background: var(--surface-2);
  border: 1px solid var(--border);
  border-radius: 10px;
  color: var(--text);
  font-size: 13px;
  font-family: 'Inter', sans-serif;
  padding: 10px;
  resize: vertical;
}
.cal-note::placeholder { color: var(--text-dim); }

.hero-card {
  position: relative;
  background: linear-gradient(160deg, var(--surface), var(--surface-2));
  border: 1px solid var(--border);
  border-radius: 18px;
  padding: 18px 18px 16px;
  overflow: hidden;
  margin-bottom: 12px;
  min-height: 108px;
}
.hero-content { position: relative; z-index: 1; display: flex; flex-direction: column; gap: 4px; }
.hero-label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.09em; color: var(--text-dim); }
.hero-num-row { display: flex; align-items: baseline; gap: 5px; }
.hero-num { font-family: 'Oswald', sans-serif; font-size: 42px; font-weight: 600; line-height: 1; }
.hero-unit { font-size: 15px; color: var(--text-dim); }
.hero-empty { font-size: 14px; color: var(--text-dim); padding-top: 6px; }

.mini-stats { display: flex; gap: 10px; margin-bottom: 12px; }
.mini-card {
  flex: 1;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 14px;
  padding: 12px 14px;
  display: flex; flex-direction: column; gap: 4px;
}
.mini-label { font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.08em; color: var(--text-dim); }
.mini-value { font-family: 'Oswald', sans-serif; font-size: 20px; font-weight: 600; }
.mini-value small { font-size: 11px; color: var(--text-dim); font-family: 'Inter', sans-serif; }
.mini-empty { font-size: 16px; color: var(--text-dim); }

.chart-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 14px;
  padding: 10px 6px 4px;
  margin-bottom: 10px;
}
.chart-card-head { padding: 0 10px 2px; font-size: 11px; font-weight: 600; color: var(--text-dim); text-transform: uppercase; letter-spacing: 0.06em; }

.section-label-row { display: flex; align-items: center; justify-content: space-between; margin-top: 18px; margin-bottom: 8px; }
.section-label-row .section-label { margin: 0; }
.gallery-open-btn {
  background: var(--surface-2);
  border: 1px solid var(--border);
  color: var(--steel);
  font-size: 11px;
  font-weight: 600;
  border-radius: 20px;
  padding: 5px 12px;
  cursor: pointer;
}

.photo-strip { display: flex; gap: 8px; overflow-x: auto; padding-bottom: 6px; -webkit-overflow-scrolling: touch; }
.photo-strip-item { flex: 0 0 auto; display: flex; flex-direction: column; align-items: center; gap: 4px; background: transparent; border: none; padding: 0; cursor: pointer; }
.photo-strip-item img { width: 64px; height: 84px; object-fit: cover; border-radius: 10px; border: 1px solid var(--border); }
.photo-strip-item span { font-size: 10px; color: var(--text-dim); }

.modal-overlay {
  position: fixed; inset: 0;
  background: rgba(10,11,13,0.85);
  z-index: 50;
  display: flex; align-items: flex-end;
}
.modal-sheet {
  background: var(--bg);
  border-top: 1px solid var(--border);
  border-radius: 20px 20px 0 0;
  width: 100%;
  max-height: 88vh;
  overflow-y: auto;
  padding: 16px 16px calc(20px + env(safe-area-inset-bottom));
}
.modal-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
.modal-title { font-family: 'Oswald', sans-serif; font-size: 16px; font-weight: 600; }

.compare-row { display: flex; gap: 10px; margin-bottom: 10px; }
.compare-slot {
  flex: 1;
  display: flex; flex-direction: column; align-items: center; gap: 4px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 8px;
}
.compare-slot img { width: 100%; aspect-ratio: 3/4; object-fit: cover; border-radius: 8px; }
.compare-placeholder {
  width: 100%; aspect-ratio: 3/4;
  border: 1px dashed var(--border);
  border-radius: 8px;
  display: flex; align-items: center; justify-content: center;
  color: var(--text-dim); font-size: 11px;
}
.compare-tag { font-size: 10px; text-transform: uppercase; letter-spacing: 0.06em; color: var(--ember); font-weight: 600; }
.compare-date { font-size: 10.5px; color: var(--text-dim); }

.gallery-hint { font-size: 11px; color: var(--text-dim); margin-bottom: 10px; }
.gallery-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.gallery-item {
  position: relative;
  background: transparent;
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 0;
  overflow: hidden;
  cursor: pointer;
}
.gallery-item img { width: 100%; aspect-ratio: 3/4; object-fit: cover; display: block; }
.gallery-item span {
  position: absolute; bottom: 4px; left: 4px;
  font-size: 9px; color: #fff;
  background: rgba(0,0,0,0.55);
  padding: 1px 5px; border-radius: 6px;
}
.gallery-item--selected { border-color: var(--ember); }
.gallery-badge {
  position: absolute; top: 4px; right: 4px; left: auto; bottom: auto;
  background: var(--ember); color: #1A1200; font-weight: 700;
}

.add-entry-btn {
  display: flex; align-items: center; justify-content: center; gap: 6px;
  width: 100%;
  background: var(--surface);
  border: 1px dashed var(--border);
  color: var(--ember);
  font-family: 'Oswald', sans-serif;
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.03em;
  border-radius: 12px;
  padding: 12px;
  cursor: pointer;
  margin: 14px 0 4px;
}

.body-form {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 14px;
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin: 14px 0 4px;
}
.body-form-top { display: flex; align-items: center; justify-content: space-between; }
.body-form-title { font-family: 'Oswald', sans-serif; font-size: 14px; font-weight: 600; letter-spacing: 0.02em; }
.form-close { background: var(--surface-2); border: 1px solid var(--border); border-radius: 50%; width: 26px; height: 26px; display: flex; align-items: center; justify-content: center; color: var(--text-dim); cursor: pointer; }
.body-form-row { display: flex; gap: 10px; }
.body-form-row--split label { flex: 1; }
.body-form-row label { display: flex; flex-direction: column; gap: 5px; flex: 1; font-size: 11px; color: var(--text-dim); }
.body-input {
  background: var(--surface-2);
  border: 1px solid var(--border);
  border-radius: 10px;
  color: var(--text);
  font-family: 'Inter', sans-serif;
  font-size: 14px;
  padding: 9px 10px;
  width: 100%;
  color-scheme: dark;
}
.photo-btn {
  display: flex; align-items: center; justify-content: center; gap: 8px;
  border: 1px dashed var(--border);
  border-radius: 10px;
  padding: 14px;
  width: 100%;
  color: var(--text-dim);
  font-size: 13px;
  cursor: pointer;
}
.photo-preview-wrap { position: relative; width: 100%; }
.photo-preview { width: 100%; max-height: 220px; object-fit: cover; border-radius: 10px; display: block; }
.photo-remove {
  position: absolute; top: 8px; right: 8px;
  width: 26px; height: 26px; border-radius: 50%;
  background: rgba(21,23,27,0.8); border: 1px solid var(--border);
  color: var(--text); display: flex; align-items: center; justify-content: center;
  cursor: pointer;
}
.save-btn {
  background: var(--ember);
  color: #1A1200;
  font-weight: 600;
  font-family: 'Oswald', sans-serif;
  letter-spacing: 0.03em;
  border: none;
  border-radius: 10px;
  padding: 11px;
  font-size: 13px;
  cursor: pointer;
}
.save-btn:disabled { background: var(--surface-2); color: var(--text-dim); cursor: not-allowed; }
.privacy-note { font-size: 10.5px; color: var(--text-dim); margin: 0; text-align: center; }

.body-list { display: flex; flex-direction: column; gap: 8px; padding-bottom: 8px; }
.empty-hint { font-size: 12px; color: var(--text-dim); }
.verlauf-row {
  display: flex; align-items: center; gap: 12px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 9px 12px;
}
.verlauf-date {
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  width: 38px; flex-shrink: 0;
  font-family: 'Oswald', sans-serif;
  color: var(--steel);
  line-height: 1.1;
}
.verlauf-day { font-size: 16px; font-weight: 600; }
.verlauf-month { font-size: 9px; text-transform: uppercase; color: var(--text-dim); letter-spacing: 0.05em; }
.body-row-main { flex: 1; min-width: 0; }
.body-row-stats { display: flex; gap: 12px; flex-wrap: wrap; }
.body-stat { font-size: 13px; font-weight: 600; display: flex; align-items: center; gap: 5px; }
.body-stat--photo { color: var(--text-dim); font-weight: 500; }
.delta { font-size: 10.5px; font-weight: 500; display: inline-flex; align-items: center; gap: 2px; }
.delta--down { color: var(--ok); }
.delta--up { color: var(--watch); }
.delta--flat { color: var(--text-dim); }
.row-delete { background: transparent; border: none; color: var(--text-dim); cursor: pointer; padding: 6px; flex-shrink: 0; }

.bottom-nav {
  flex: 0 0 auto;
  display: flex;
  border-top: 1px solid var(--border);
  background: rgba(30,33,38,0.9);
  backdrop-filter: blur(10px);
  padding: 6px 4px calc(6px + env(safe-area-inset-bottom));
}
.nav-btn {
  flex: 1;
  display: flex; flex-direction: column; align-items: center; gap: 3px;
  background: transparent; border: none; color: var(--text-dim);
  font-size: 10px;
  padding: 6px 0 4px;
  cursor: pointer;
}
.nav-btn--active { color: var(--ember); }
`;
