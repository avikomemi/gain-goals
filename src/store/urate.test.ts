// חומצת שתן — לוח התוצאות של הגאוט. מה שנשבר כאן = אבי לא יודע אם הטיפול
// עובד, וזה המדד היחיד שעונה על זה.
import { describe, expect, it } from 'vitest';
import { urateStatus, urateLine, URATE_TARGET, URATE_SATURATION } from './urate';
import { DB } from './store';

const db = (vals: [string, number][]): DB =>
  ({ urate: vals.map(([date, value]) => ({ date, value })) } as unknown as DB);

describe('שלושה מצבים, ולא שניים', () => {
  it('מתחת ליעד · בין היעד לסף · מעל סף הרוויה', () => {
    // ההבחנה בין 'near' ל-'high' אינה קוסמטית: מעל סף הרוויה נוצרים גבישים
    // חדשים, ובין הסף ליעד הם מפסיקים להיווצר אך הישנים לא נמסים.
    expect(urateStatus(db([['2026-12-01', 5.4]])).state).toBe('target');
    expect(urateStatus(db([['2026-12-01', 6.4]])).state).toBe('near');
    expect(urateStatus(db([['2026-12-01', 7.2]])).state).toBe('high');
    expect(URATE_TARGET).toBeLessThan(URATE_SATURATION);
  });

  it('בלי מדידה — none, ולא אפס ולא "תקין"', () => {
    const st = urateStatus(db([]));
    expect(st.state).toBe('none');
    expect(st.last).toBeUndefined();
    expect(urateLine(st)).toBe('לא נמדד');
  });

  it('הגבול עצמו: 6.0 אינו "ביעד"', () => {
    expect(urateStatus(db([['2026-12-01', 6]])).state).toBe('near');
    expect(urateStatus(db([['2026-12-01', 5.9]])).state).toBe('target');
  });
});

describe('הרצף — כמה זמן מחזיקים, לא מדידה אחת', () => {
  it('נספר מהסוף אחורה', () => {
    // מה שממיס גבישים הוא החזקה מתחת ליעד לאורך זמן. מדידה בודדת ביעד
    // אחרי שנה מעליו אינה אותו דבר, ולכן הרצף הוא המדד ולא הערך האחרון.
    expect(urateStatus(db([['2026-01-01', 8], ['2026-06-01', 5.5], ['2026-12-01', 5.2]])).streak).toBe(2);
  });

  it('מדידה אחת מעל היעד מאפסת את הרצף', () => {
    expect(urateStatus(db([['2026-01-01', 5.1], ['2026-06-01', 7], ['2026-12-01', 5.2]])).streak).toBe(1);
  });

  it('הכל מעל היעד — רצף אפס', () => {
    expect(urateStatus(db([['2026-01-01', 8], ['2026-12-01', 7]])).streak).toBe(0);
  });

  it('סדר הכנסה לא משנה — ממוין לפי תאריך', () => {
    const a = urateStatus(db([['2026-12-01', 5.2], ['2026-01-01', 8]]));
    expect(a.last!.value).toBe(5.2);
    expect(a.streak).toBe(1);
  });
});

describe('השורה שמוצגת', () => {
  it('מראה את המרחק מהיעד, לכל כיוון', () => {
    expect(urateLine(urateStatus(db([['2026-12-01', 7.5]])))).toContain('1.5+ מעל היעד');
    expect(urateLine(urateStatus(db([['2026-12-01', 5]])))).toContain('1 מתחת ליעד');
  });

  it('הרצף מופיע רק כשיש מה להראות', () => {
    expect(urateLine(urateStatus(db([['2026-12-01', 5]])))).not.toContain('ברצף');
    expect(urateLine(urateStatus(db([['2026-06-01', 5.5], ['2026-12-01', 5]])))).toContain('2 מדידות ברצף');
  });

  it('גיל המדידה נספר', () => {
    expect(urateStatus(db([['2026-06-01', 5]]), '2026-12-01').daysAgo).toBe(183);
  });
});
