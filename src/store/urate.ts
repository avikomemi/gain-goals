// חומצת שתן — לוח התוצאות של הגאוט.
//
// --- למה זה מדד ולא עוד שדה ---
// אבי שאל איך "להעלים את הגאוט כליל". התשובה הקיימת היא אמיתית אבל יש לה
// תנאי אחד: גבישי מונוסודיום-אוראט נמסים רק כשרמת חומצת השתן בדם מוחזקת
// מתחת לסף הרוויה לאורך זמן. מחזיקים מספיק זמן — המאגר מתרוקן וההתקפים
// נפסקים. זו הסיבה היחידה שהמספר הזה חשוב, וזו גם הסיבה שהוא מדד:
// בלי מדידה חוזרת אי אפשר לדעת אם הטיפול בכלל עובד.
//
// הסף הקליני המקובל הוא 6 mg/dL, ועם שקיעות גדולות נהוג לכוון נמוך יותר.
// המספרים כאן הם ספים כלליים ולא מרשם; ההחלטה היא של הרופא של אבי.
import { DB, UrateEntry } from './store';

export const URATE_TARGET = 6;        // mg/dL — היעד הקליני המקובל
export const URATE_SATURATION = 6.8;  // מעליו גבישים ממשיכים להיווצר

export type UrateState = 'target' | 'near' | 'high' | 'none';

export interface UrateStatus {
  last?: UrateEntry;
  state: UrateState;
  daysAgo?: number;
  /** כמה מדידות ברצף מתחת ליעד — זה מה שמודד "כמה זמן מחזיקים". */
  streak: number;
}

const days = (from: string, to: string) =>
  Math.round((new Date(to).getTime() - new Date(from).getTime()) / 864e5);

export function urateStatus(db: DB, today = new Date().toISOString().slice(0, 10)): UrateStatus {
  const all = [...(db.urate || [])].sort((a, b) => a.date.localeCompare(b.date));
  const last = all[all.length - 1];
  if (!last) return { state: 'none', streak: 0 };
  // הרצף נספר מהסוף אחורה: כמה מדידות עוקבות עמדו ביעד.
  let streak = 0;
  for (let i = all.length - 1; i >= 0 && all[i].value < URATE_TARGET; i--) streak++;
  const state: UrateState =
    last.value < URATE_TARGET ? 'target'
      : last.value < URATE_SATURATION ? 'near'
        : 'high';
  return { last, state, daysAgo: days(last.date, today), streak };
}

/** מה להציג: המספר, המרחק מהיעד, וכמה זמן מחזיקים. */
export function urateLine(st: UrateStatus): string {
  if (!st.last) return 'לא נמדד';
  const d = +(st.last.value - URATE_TARGET).toFixed(1);
  const gap = d > 0 ? `${d}+ מעל היעד` : `${Math.abs(d)} מתחת ליעד`;
  const hold = st.streak >= 2 ? ` · ${st.streak} מדידות ברצף ביעד` : '';
  return `${st.last.value} mg/dL · ${gap}${hold}`;
}
