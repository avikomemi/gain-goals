// "בוא נוודא שזה נשמר" — אבי, 25.9.26.
// אימון הפיזיו הוא הסוג הראשון עם מפתח שאינו A/B/C. הבדיקות כאן מוודאות שהוא
// שורד את המסלול המלא: שמירה → סריאליזציה לענן (JSON) → hydrate בחזרה → ספירה.
import { describe, expect, it } from 'vitest';
import { hydrate, DB, WorkoutLog } from './store';
import { nextRoutine } from './adi';
import { fullReview } from './review';
import { workoutKcal, workoutMinutes, effortOf } from './effort';
import { PHYSIO_BACK, routineByKey, routineLabel, PROGRAM, WARMUP_COMMON, FLEX_SESSION } from '../data/program';

const physio = (date: string): WorkoutLog => ({
  id: `p-${date}`, date, routine: 'P', loc: 'home', stoppedEarly: false, flexDone: true,
  exercises: PHYSIO_BACK.exercises.map(ex => ({
    id: ex.id, name: ex.name, rpe: 6,
    sets: Array.from({ length: ex.setsDefault }, () => ({ reps: ex.repsDefault, done: true })),
  })),
});

/** בדיוק מה שקורה מול Supabase: העמודה היא jsonb, כלומר JSON round-trip */
const roundTrip = (db: DB): DB => hydrate(JSON.parse(JSON.stringify(db)));

// חלון הסקירה נמדד מהיום אחורה, ולכן תאריך קבוע בפיקסצ'ר יוצא ממנו ברגע
// שהזמן עובר. הבדיקה נשברה ב-15.10 כי 21 יום אחורה נחתו בדיוק על 24.9.
const daysBack = (n: number) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);

describe('אימון הפיזיו נשמר', () => {
  const base = hydrate({ startDate: '2026-09-01', weights: [{ date: '2026-09-20', kg: 90 }] });

  it('שורד סריאליזציה לענן וחזרה', () => {
    const saved = roundTrip({ ...base, workouts: [physio('2026-09-25')] });
    expect(saved.workouts).toHaveLength(1);
    expect(saved.workouts[0].routine).toBe('P');
    expect(saved.workouts[0].exercises).toHaveLength(8);
    expect(saved.workouts[0].exercises.every(e => e.sets.every(s => s.done))).toBe(true);
  });

  it('לא מאבד את שאר האימונים', () => {
    const abc: WorkoutLog = { id: 'a1', date: '2026-09-23', routine: 'A', loc: 'gym', exercises: [], stoppedEarly: false };
    const saved = roundTrip({ ...base, workouts: [abc, physio('2026-09-25')] });
    expect(saved.workouts.map(w => w.routine)).toEqual(['A', 'P']);
  });

  it('מזוהה בשם ולא כאות', () => {
    expect(routineLabel('P')).toBe('שיקום גב');
    expect(routineLabel('A')).toBe('אימון A');
    expect(routineByKey('P')).toBe(PHYSIO_BACK);
  });
});

describe('אימון הפיזיו נספר בסטטיסטיקה', () => {
  const db = roundTrip(hydrate({
    startDate: daysBack(45),
    weights: [{ date: daysBack(25), kg: 90 }],
    workouts: [physio(daysBack(5)), physio(daysBack(4))],   // בתוך חלון ה-21 יום, תמיד
  }));

  it('נספר כאימון בסקירה', () => {
    const r = fullReview(db, 21);
    const m = r.metrics.find(x => x.label === 'אימונים');
    expect(m?.value.startsWith('2 ')).toBe(true);
  });

  it('מופיע בשורת העומס — דקות וקלוריות', () => {
    const load = fullReview(db, 21).metrics.find(x => x.label === 'עומס אימונים');
    expect(load).toBeTruthy();
    expect(load!.value).toMatch(/\d+ דקות/);
    expect(load!.value).toMatch(/\d+ קק"ל/);
  });

  it('תורם זמן וקלוריות אמיתיים, לא אפס', () => {
    const w = db.workouts[0];
    expect(workoutMinutes(db, w)).toBeGreaterThan(20);
    expect(workoutKcal(db, w)).toBeGreaterThan(100);
    expect(effortOf(db, db.workouts).workouts).toBe(2);
  });

  it('ועדיין לא נוגע בסבב ABC', () => {
    expect(nextRoutine(roundTrip({ ...db, workouts: [
      { id: 'a', date: '2026-09-23', routine: 'A', loc: 'gym', exercises: [], stoppedEarly: false },
      physio('2026-09-25'),
    ] }))).toBe('B');
  });
});

// התוכנית חייבת להישאר נאמנה למקור מ-Lovable. הפריטים האלה נשמטו פעם אחת
// והוחלפו — הבדיקות כאן הן כדי שזה לא יקרה שוב בלי ששמים לב.
describe('נאמנות למקור', () => {
  const A = PROGRAM.find(r => r.key === 'A')!;
  const B = PROGRAM.find(r => r.key === 'B')!;
  const names = (r: typeof A) => r.flexibility.map(f => f.name);

  it('בלוק הגב העליון של המקור נמצא באימון A', () => {
    // ב-1.12 בלוק הגמישות של A צומצם לשלושת הקבועים שאבי מבצע, ושלושת
    // פריטי ה-Thoracic mobility של המקור נכנסו לתוך הפריט הראשון — שם
    // הם יושבים מבחינה מבנית. לכן הבדיקה על התוכן ולא על שמות הפריטים.
    const all = [...names(A), ...A.flexibility.map(f => f.dose)].join(' ');
    expect(all).toMatch(/ארצ'רס|Archers/);
    expect(all).toMatch(/T-Spine|T-spine/);
    expect(all).toMatch(/Updog|Upward Dog/);
  });

  it('הירכיים עברו לסקשן הגמישות, לא נמחקו', () => {
    // 90/90 ו-Couch Stretch הם תוספות של האפליקציה ולא של המאמן, ואבי
    // אינו מבצע אותם בסוף אימון. הם לא אבדו — הם בסקשן העומד בפני עצמו.
    const flexSession = FLEX_SESSION.exercises.map(e => e.name).join(' ');
    expect(flexSession).toContain('90/90');
    expect(flexSession).toContain('Couch Stretch');
  });

  it('החימום כולל את שני הפריטים שנשמטו', () => {
    expect(WARMUP_COMMON.some(w => w.includes('Jefferson'))).toBe(true);
    expect(WARMUP_COMMON.some(w => w.includes('Press + Squat'))).toBe(true);
  });

  it('ג׳פרסון קרל מסומן כראשון שיורד — הכלל של אבי', () => {
    const j = WARMUP_COMMON.find(w => w.includes('Jefferson'))!;
    expect(j).toMatch(/הראשון שיורד/);
  });

  it('מאסל-אפ נשאר — אבי ביקש במפורש', () => {
    expect(B.exercises.some(e => e.id === 'b-mu')).toBe(true);
  });

  it('Lever נמדד בשניות ולא בהצלחה/כישלון', () => {
    const lv = B.exercises.find(e => e.id === 'b-lever')!;
    expect(lv.timeBased).toBe(true);
    expect(lv.note).toMatch(/שניות/);
  });

  it('עבודת הכתף שנשענת על המדידה נשארה, וכלל האסימטריה איתה', () => {
    // ב-26.11 בלוק הגמישות של B צומצם לשלושת הקבועים שאבי באמת מבצע,
    // ועבודת הכתף נכנסה לתוך הפריט הראשון במקום לצידו. Wall Slides ירד:
    // הוא טווח מעל הראש, והמדידה של אבי היא הושטה מאחורי הגב. לכן
    // הבדיקה על התוכן ולא על שמות הפריטים.
    const all = [...names(B), ...B.flexibility.map(f => f.dose)].join(' ');
    expect(all).toContain('Sleeper');
    expect(all).toMatch(/מזוזה|Doorway/);
    expect(all, 'כלל הסט הנוסף על שמאל הוא היחיד שנשען על מספר').toContain('שמאל');
  });
});

describe('דגשים קבועים', () => {
  it('למאסל-אפ יש דגשים שמוצגים תמיד, לא בסבב', () => {
    const mu = PROGRAM.find(r => r.key === 'B')!.exercises.find(e => e.id === 'b-mu')!;
    expect(mu.cues?.length).toBeGreaterThanOrEqual(3);
    // 'אחיזה שקרית' ירדה ב-1.12: היא דרישה של טבעות ולא של מוט. במקומה
    // גלגול הכתפיים, שהוא מה שפותר את המעבר על מוט.
    expect(mu.cues!.some(c => c.includes('שקרית'))).toBe(false);
    expect(mu.cues!.some(c => c.includes('גלגול כתפיים'))).toBe(true);
    expect(mu.cues!.some(c => c.includes('אגן'))).toBe(true);
  });
});
