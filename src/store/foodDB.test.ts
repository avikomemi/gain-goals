// רגרסיה לפרסר התזונה של הילה. מה שנשבר כאן = הילה מציגה לאבי מספר לא נכון.
import { describe, expect, it } from 'vitest';
import { estimateFood, mergeFoods, unknownFoods, FoodItem, partialMatches, IMPLAUSIBLE_KCAL, IMPLAUSIBLE_SERVINGS } from './foodDB';
import { hilaReview } from './hila';

const foods: FoodItem[] = mergeFoods(undefined);
const est = (t: string) => estimateFood(t, foods);
const names = (t: string) => est(t).lines.map(l => l.name);

describe('כמה מאכלים במשפט אחד', () => {
  // הבאג שאבי דיווח עליו: בלי פסיקים נספרה רק "שעועית ירוקה" (השם הארוך ביותר),
  // חזה העוף ותפוח האדמה נעלמו בשקט, והכמות נלקחה מהמספר של השכן.
  const want = ['חזה עוף', 'שעועית ירוקה', 'תפוח אדמה'];
  for (const text of [
    'חזה עוף 200 גרם, שעועית ירוקה 100 גרם, חצי תפוח אדמה',
    'חזה עוף 200 גרם ושעועית ירוקה 100 גרם וחצי תפוח אדמה',
    'חזה עוף 200 גרם שעועית ירוקה 100 גרם חצי תפוח אדמה',
  ]) {
    it(`מזהה שלושה מאכלים: ${text}`, () => {
      const e = est(text);
      expect(e.lines.map(l => l.name)).toEqual(want);
      expect(e.lines.map(l => l.macro[0])).toEqual([330, 31, 65]); // 200ג' עוף · 100ג' שעועית · חצי תפו"א
      expect(e.total.kcal).toBe(426);
      expect(e.total.p).toBe(65);   // 62 עוף + 2 שעועית + 1 תפו"א
    });
  }

  it('כל מאכל מקבל את הכמות שנכתבה לידו, לא של השכן', () => {
    const e = est('אורז 150 גרם וחזה עוף');
    expect(e.lines.map(l => l.qtyLabel)).toEqual(["150ג'", "150ג'"]); // עוף בלי מספר → מנה טיפוסית
    expect(e.total.kcal).toBe(443);
  });

  it('מספר יתום לפני שם שייך למאכל שאחריו', () => {
    expect(est('שעועית ירוקה 100 גרם חצי תפוח אדמה').lines.map(l => l.qty)).toEqual([100, 0.5]);
  });

  it('אותו מאכל בשני כינויים נספר פעם אחת', () => {
    expect(names('לחם מחמצת 2 פרוסות')).toEqual(['פרוסת לחם']);
    expect(est('לחם מחמצת 2 פרוסות').total.kcal).toBe(148);
  });

  it('שם ספציפי גובר על שם כללי שמוכל בו', () => {
    expect(names('פיתה שווארמה')).toEqual(['פיתה שווארמה']);
    expect(names('חצי תפוח אדמה')).toEqual(['תפוח אדמה']);   // לא "תפוח עץ"
    expect(names('קפה הפוך בבוקר')).toEqual(['קפה הפוך']);
    expect(names('חמאת בוטנים כף אחת')).toEqual(['חמאת בוטנים']);
  });
});

describe('כמויות', () => {
  it('מנות × משקל מפורש', () => {
    expect(est('2 מנות פרגית (100 גרם)').total.kcal).toBe(330); // 200 גרם, לא 2 גרם
  });
  it('פריט יחידה נספר ביחידות', () => {
    expect(est('2 תפוחי אדמה').lines[0].qty).toBe(2);
    expect(est('חצי אבוקדו').lines[0].qty).toBe(50); // פריט גרמים → חצי מנה
  });
  it('בלי מספר — מנה טיפוסית', () => {
    expect(est('משקה חלבון').total.p).toBe(25);
  });
});

describe('מה שלא במאגר נאמר בפה מלא', () => {
  it('מדווח על מאכל שלא מזוהה', () => {
    expect(est('פירה עם פיתה').notInDB).toEqual(['פירה']);
    expect(names('פירה עם פיתה')).toEqual(['פיתה']);
  });
  it('שקשוקה וחלבון זול נכנסו למאגר', () => {
    for (const t of ['שקשוקה', 'עדשים', 'חזה הודו 200 גרם', 'טופו', 'גרגרי חומוס', 'יוגורט יווני'])
      expect(est(t).notInDB, t).toEqual([]);
    expect(est('חזה הודו 200 גרם').total.p).toBe(58);
  });
  it('לא ממציא מאכלים ממילות זמן', () => {
    expect(names('קוטג בבוקר')).toEqual(['קוטג']);   // "בבוקר" אינו "בקר"
    expect(names('במבה 50 גרם בערב')).toEqual(['במבה']);
  });
});

// ---- המנוע האיכותי של הילה (הערות, לא מספרים) ----
describe('הילה — סיווג', () => {
  it('שעועית ירוקה היא ירק, לא קטנייה ולא מקור חלבון', () => {
    const r = hilaReview('חזה עוף 200 גרם שעועית ירוקה 100 גרם חצי תפוח אדמה', 0, 0);
    expect(r.found).toContain('ירקות/סלט');
    expect(r.found).not.toContain('קטניות');
    expect(r.notes.some(n => n.includes('מקור חלבון אחד'))).toBe(true); // רק העוף
  });
  it('שעועית רגילה עדיין קטנייה', () => {
    expect(hilaReview('אורז עם שעועית לבנה ברוטב עגבניות', 0, 0).found).toContain('קטניות');
  });
});

describe('גבינה לבנה — ניסוחים שאבי כותב', () => {
  it('כל הווריאציות מזוהות כאותו פריט', () => {
    for (const t of ['גבינה לבנה 125 גרם', 'גבינה 5% 125 גרם', 'גבינה 5 אחוז 125 גרם', 'לבנה 5% 125 גרם', 'גבינה רזה 125 גרם']) {
      const e = est(t);
      expect(e.lines.map(l => l.name), t).toEqual(['גבינה לבנה']);
      expect(e.total.kcal, t).toBe(123);   // 125 גרם
      expect(e.notInDB, t).toEqual([]);
    }
  });
  it('אחוז שומן במילים אינו כמות', () => {
    expect(est('גבינה לבנה 9 אחוז').lines[0].qty).toBe(100);  // מנה טיפוסית, לא 9 גרם
    expect(est('קוטג 5 אחוז 250 גרם').lines[0].qty).toBe(250);
  });
  it('גבינה צהובה לא מתבלבלת עם הלבנה', () => {
    expect(names('גבינה צהובה 30 גרם')).toEqual(['גבינה צהובה']);
  });
  it('הילה מסווגת גם את הניסוחים החדשים', () => {
    expect(hilaReview('גבינה 5 אחוז 125 גרם עם ירקות', 0, 0).found).toContain('מוצרי חלב');
  });
});

// ---- השורה האמיתית מהיומן של אבי (17.9) — ארבעה כשלים בבת אחת ----
describe('ספירה מול משקל', () => {
  it('מספר לפני השם הוא מנות, לא גרמים', () => {
    expect(est('3 חזה עוף').lines[0].qty).toBe(450);       // 3 מנות של 150, לא 3 גרם
    expect(est('2 מנות עוף').lines[0].qty).toBe(300);
    expect(est('2 פרוסות גבינה צהובה').lines[0].qty).toBe(60);
  });
  it('מספר אחרי השם הוא משקל', () => {
    expect(est('במבה 50').lines[0].qty).toBe(50);
    expect(est('חזה עוף 200 גרם').lines[0].qty).toBe(200);
  });
  it('ספירה רק כשיש מה לספור — 10 שקדים אינם 10 חופנים', () => {
    expect(est('10 שקדים').lines[0].qty).toBe(10);
  });
  it('מספרים במילים', () => {
    expect(est('שתי במבות').lines[0].qty).toBe(100);
    expect(est('חביתה משתי ביצים').lines[0].qty).toBe(2);
  });
});

describe('שמות שנפלו', () => {
  it('"גבינה" סתם = גבינה לבנה, בלי לבלוע את השאר', () => {
    expect(names('גבינה 125 גרם')).toEqual(['גבינה לבנה']);
    expect(names('גבינה בולגרית 50 גרם')).toEqual(['גבינה בולגרית']);
    expect(names('גבינה צהובה 30 גרם')).toEqual(['גבינה צהובה']);
  });
  it('רבים: במבות, פיתות', () => {
    expect(names('2 פיתות')).toEqual(['פיתה']);   // לא "תות שדה"
    expect(names('שתי במבות')).toEqual(['במבה']);
  });
  it('השורה המלאה של אבי — הכול מזוהה', () => {
    const e = est('יוגורט מולטי 3% שומן, 3 חזה עוף , חצי תפוח אדמה, קערית קטנה שעועית ירוקה. גבינה 125 גרם, 2 פרוסות לחם כוסמין, חביתה משתי ביצים.  שתי במבות');
    expect(e.notInDB).toEqual([]);
    expect(e.lines).toHaveLength(8);
    expect(e.total.kcal).toBe(1970); // לחם כוסמין מהתווית: פרוסה 50 גר' ולא 30
  });
});

describe('אגוזים — כל אגוז והערך שלו', () => {
  it('פקאן מזוהה בכל ניסוח, ובערכים שלו (לא של שקד)', () => {
    for (const t of ['אגוזי פקאן', 'פקאן', 'פקאנים', 'אגוז פקאן']) {
      expect(names(t), t).toEqual(['אגוזי פקאן']);
      expect(est(t).total.kcal, t).toBe(193);   // 28 גר' × 691 — שקד היה נותן 162
    }
  });
  it('אגוז מלך נפרד גם הוא', () => {
    expect(est('אגוזי מלך 30 גרם').lines[0].macro[0]).toBe(196);
  });
  it('שקד/קשיו נשארים במאגר הכללי', () => {
    expect(names('שקדים 30 גרם')).toEqual(['שקדים']);
    expect(est('שקדים 30 גרם').total.kcal).toBe(174);
  });
});

describe('פריט-יחידה עם מספר גדול', () => {
  it('"פיתת מחמצת 150" = 150 גרם, לא 150 פיתות', () => {
    const e = est('פיתת מחמצת 150');
    expect(e.lines).toHaveLength(1);             // פיתת מחמצת = פריט אחד, לא פיתה + לחם
    expect(e.lines[0].qtyLabel).toBe("150ג'");
    expect(e.total.kcal).toBe(413);              // לפני התיקון: 11,115 (150 פיתות)
  });
  it('מספר קטן אחרי פריט-יחידה נשאר ספירה', () => {
    expect(est('ביצים 3').lines[0].qty).toBe(3);
    expect(est('פיתה 2').lines[0].qty).toBe(2);
  });
});

describe('מיזוג המאגר', () => {
  it('פריט-זרע מתעדכן גם אם כבר קיים אצל המשתמש (אחרת תיקונים לא מגיעים למכשיר)', () => {
    const stale: FoodItem = { id: 'white5', names: ['לבנה 5'], per100: [98, 9, 4.3, 5], sugar: 4, freeSugar: 0, fluid: 0, fiber: 0, unit: 'g', def: 100 };
    const merged = mergeFoods([stale]);
    const white = merged.find(f => f.id === 'white5')!;
    expect(white.names).toContain('גבינה');          // הכינוי החדש הגיע
    expect(estimateFood('גבינה 125 גרם', merged).lines).toHaveLength(1);
  });
  it('מאכל שאבי הוסיף בעצמו נשמר', () => {
    const mine: FoodItem = { id: 'my-thing', names: ['התבשיל של אשתי'], per100: [200, 10, 20, 8], sugar: 3, freeSugar: 1, fluid: 0, fiber: 2, unit: 'g', def: 300 };
    expect(mergeFoods([mine]).find(f => f.id === 'my-thing')).toEqual(mine);
  });
});

describe('יוגורט ביו (מהתווית שאבי צילם)', () => {
  it('גביע = 134 קק"ל · 10 גר\' חלבון, והאנרגיה מסתדרת עם המאקרו', () => {
    const e = est('יוגורט ביו');
    expect(e.lines[0].qtyLabel).toBe('1 גביע');
    expect(e.lines[0].macro).toEqual([134, 10, 10, 6]);
    const [kcal, p, c, f] = e.lines[0].macro;
    expect(Math.abs(p * 4 + c * 4 + f * 9 - kcal)).toBeLessThan(15);   // התווית עקבית
  });
  it('משקל מפורש עדיין גובר', () => {
    expect(est('יוגורט ביו 100 גרם').total.kcal).toBe(67);
  });
});

describe('גמישות: סלמון, שוקולד ומזונות נפח', () => {
  it('מזוהים עם הערכים שלהם', () => {
    expect(names('סלמון 150 גרם')).toEqual(['סלמון']);
    expect(est('סלמון 150 גרם').total.p).toBe(33);
    expect(names('שוקולד מריר 30 גרם')).toEqual(['שוקולד מריר']);   // מריר גובר על "שוקולד" סתם
    expect(names('שוקולד 25 גרם')).toEqual(['שוקולד חלב']);
    expect(est('מרק ירקות').total.kcal).toBe(105);                   // 300 גר' — נפח, לא קלוריות
    expect(est('פופקורן').notInDB).toEqual([]);
  });
  it('מרק ירקות אינו סלט ירקות', () => {
    expect(names('מרק ירקות 400 גרם')).toEqual(['מרק ירקות']);
  });
});

describe('סוכריה על מקל (מוליפופ)', () => {
  it('סוכריה אחת = 25 קק"ל', () => {
    expect(est('סוכריה על מקל').total.kcal).toBe(25);
    expect(est('3 מוליפופ').total.kcal).toBe(75);
    expect(names('מוליפופ')).toEqual(['סוכריה על מקל']);
  });
});

// דבש + גודל כף/כפית — אבי: "הילה לא מכירה כפית דבש או חצי כפית דבש."
describe('דבש וגודל הכף', () => {
  const kcal = (t: string) => estimateFood(t, foods).total.kcal;
  const line = (t: string) => estimateFood(t, foods).lines[0];

  it('כפית דבש = 7 גרם', () => {
    expect(kcal('כפית דבש')).toBe(21);
    expect(line('כפית דבש').qtyLabel).toBe('1 כפית');
  });

  it('חצי כפית דבש = חצי מזה', () => {
    expect(kcal('חצי כפית דבש')).toBe(11);
    expect(line('חצי כפית דבש').qtyLabel).toBe("3.5ג'");
  });

  it('"דבש" לבד = כפית', () => {
    expect(kcal('דבש')).toBe(21);
  });

  it('כף דבש = שלוש כפיות', () => {
    expect(kcal('כף דבש')).toBe(64);
    expect(line('כף דבש').qtyLabel).toBe('3 כפיות');
  });

  it('2 כפיות דבש', () => {
    expect(kcal('2 כפיות דבש')).toBe(43);
  });

  it('משקל מפורש בגרמים גובר על גודל הכף', () => {
    expect(kcal('דבש 20 גרם')).toBe(61);
  });

  it('הדבש לא בולע את שאר המשפט', () => {
    const e = estimateFood('כפית דבש, 2 פרוסות לחם כוסמין', foods);
    expect(e.lines).toHaveLength(2);
    expect(e.total.kcal).toBe(21 + 228); // 2 פרוסות כוסמין = 100 גר' מהתווית
  });

  // אותו תיקון מציל פריטי-כף קיימים שנספרו פי-3 יותר מדי
  it('כפית טחינה היא שליש כף, לא כף שלמה', () => {
    expect(kcal('כפית טחינה')).toBe(30);
    expect(kcal('2 כפות טחינה')).toBe(179);
  });

  it('כפית שמן זית', () => {
    expect(kcal('כפית שמן זית')).toBe(40);
  });

  it('"כף טחינה" היא כף אחת, לא מנת ברירת-המחדל של שתיים', () => {
    expect(kcal('כף טחינה')).toBe(89);
    expect(kcal('טחינה')).toBe(179);   // בלי מילת כף — מנת ברירת-המחדל, כמו קודם
  });

  it('חצי כף טחינה', () => {
    expect(kcal('חצי כף טחינה')).toBe(45);
  });
});

// יומן 27.9: "גלידת פיסטוק" נספרה כאגוזים ו"5 עוגיות תמרים" כחמישה תמרים — יחד
// כ-500 קק"ל שלא נספרו. שמות ארוכים חייבים לנצח את השמות שבלועים בתוכם.
describe('גלידה, עוגיות ותה', () => {
  const kcal = (t: string) => estimateFood(t, foods).total.kcal;

  it('גלידת פיסטוק היא גלידה, לא אגוזים', () => {
    const e = estimateFood('גלידת פיסטוק של מקדונלדס', foods);
    expect(e.lines).toHaveLength(1);
    expect(e.lines[0].name).toBe('גלידה');
    expect(e.total.kcal).toBe(290);
  });

  it('"פיסטוק" לבד עדיין אגוזים', () => {
    expect(estimateFood('פיסטוק', foods).lines[0].name).toBe('שקדים');
  });

  it('5 עוגיות תמרים הן עוגיות, לא 5 תמרים', () => {
    const e = estimateFood('5 עוגיות תמרים', foods);
    expect(e.lines).toHaveLength(1);
    expect(e.total.kcal).toBe(504);
  });

  it('"3 תמרים" עדיין תמרים', () => {
    expect(estimateFood('3 תמרים', foods).lines[0].name).toBe('תמר');
  });

  it('תה נספר — ולא בולע מאכלים אחרים', () => {
    expect(kcal('כוס תה')).toBe(2);
    expect(kcal('תה ירוק')).toBe(2);
    // "תה" לבד יושב בתוך "חביתה" ובתוך "פיתה" — לכן רק צירופים מלאים
    expect(estimateFood('חביתה משתי ביצים', foods).lines[0].name).toBe('ביצה');
    expect(estimateFood('פיתה', foods).lines[0].name).toBe('פיתה');
  });

  it('עוגייה גנרית', () => {
    expect(kcal('2 עוגיות')).toBe(188);
  });
});

// חטיף שוקולד-בוטנים מהתווית שאבי צילם (30.9)
describe('קראנץ בוטנים', () => {
  const kcal = (t: string) => estimateFood(t, foods).total.kcal;

  it('בשם שלו, ובשמות הגנריים', () => {
    expect(kcal('קראנץ בוטנים')).toBe(304);
    expect(kcal('קראנץ')).toBe(304);
    expect(kcal('חטיף שוקולד בוטנים')).toBe(304);
    expect(estimateFood('קראנץ בוטנים', foods).lines[0].name).toBe('קראנץ בוטנים');
  });

  it('לא מתפצל לשניים — "בוטנים" נבלע בשם המלא', () => {
    expect(estimateFood('קראנץ בוטנים', foods).lines).toHaveLength(1);
  });

  it('חצי חטיף', () => {
    expect(kcal('חצי קראנץ')).toBe(152);
  });

  it('לא בולע את "בוטנים" ואת "חמאת בוטנים"', () => {
    expect(estimateFood('בוטנים', foods).lines[0].name).toBe('שקדים');
    expect(estimateFood('חמאת בוטנים', foods).lines[0].name).toBe('חמאת בוטנים');
  });

  it('משקל מפורש גובר', () => {
    expect(kcal('קראנץ בוטנים 40 גרם')).toBe(154);
  });
});

// תור המאכלים שלא זוהו — נגזר מהיומן, מרפא את עצמו
// פריט-בדיקה שלעולם לא ייכנס למסד. בעבר השתמשנו במאכלים אמיתיים (קולורבי,
// אמנון) — והם נבלעו ברגע שהמסד גדל, ושברו בדיקות שלא היו קשורות לשינוי.
// חשוב: אסור שיכיל מילת FILLER. הגרסה הראשונה הייתה 'מאכל-בדיקה-שלא-קיים',
// ו'שלא' מכיל את 'של' — ולכן המילה נוקתה והפריט לא דווח כלל.
const SENTINEL = 'מאכל-בדיקה';

describe('ממתינים למסד', () => {
  const d = (back: number) => new Date(Date.now() - back * 864e5).toISOString().slice(0, 10);

  it('אוסף מה שלא זוהה, ומדלג על מה שכן', () => {
    const q = unknownFoods([{ date: d(1), text: 'חזה עוף 200 גרם, ' + SENTINEL }], foods);
    expect(q).toHaveLength(1);
    expect(q[0].text).toContain(SENTINEL);
  });

  it('מאחד חזרות וסופר ימים', () => {
    const q = unknownFoods([
      { date: d(3), text: SENTINEL },
      { date: d(1), text: SENTINEL },
    ], foods);
    expect(q).toHaveLength(1);
    expect(q[0].times).toBe(2);
    expect(q[0].firstSeen).toBe(d(3));
    expect(q[0].lastSeen).toBe(d(1));
  });

  it('מה שחוזר יותר מופיע ראשון', () => {
    const q = unknownFoods([
      { date: d(5), text: 'ירק מוזר אחד' },
      { date: d(4), text: 'ירק מוזר שני' },
      { date: d(3), text: 'ירק מוזר שני' },
    ], foods);
    expect(q[0].text).toContain('שני');
  });

  it('מכבד את טווח התאריכים', () => {
    const entries = [{ date: d(40), text: SENTINEL }];
    expect(unknownFoods(entries, foods, d(21))).toHaveLength(0);
    expect(unknownFoods(entries, foods, d(60))).toHaveLength(1);
  });

  it('נעלם לבד ברגע שהמאכל נכנס למסד', () => {
    const entries = [{ date: d(1), text: 'קראנץ בוטנים' }];
    expect(unknownFoods(entries, foods)).toHaveLength(0);   // כבר במסד
  });

  it('לא נופל על יומן ריק או חסר', () => {
    expect(unknownFoods(undefined, foods)).toEqual([]);
    expect(unknownFoods([{ date: d(1), text: '' }], foods)).toEqual([]);
  });
});

describe('קבבונים', () => {
  const kcal = (t: string) => estimateFood(t, foods).total.kcal;
  const name = (t: string) => estimateFood(t, foods).lines[0].name;

  it('ברבים, ביחיד ובקיצור — אותו פריט', () => {
    expect(name('קבבונים')).toBe('קבבונים');
    expect(name('קבבון')).toBe('קבבונים');   // נו"ן סופית — לא תת-מחרוזת, לכן כינוי נפרד
    expect(name('קבב')).toBe('קבבונים');
  });

  it('סופר יחידות', () => {
    expect(kcal('קבבונים')).toBe(265);     // ברירת מחדל 2
    expect(kcal('3 קבבונים')).toBe(398);
    expect(kcal('קבבונים 200 גרם')).toBe(530);
  });

  it('מסומן גאוט — בשר אדום', () => {
    expect(foods.find(f => f.id === 'kebab')!.gout).toBe('high');
  });

  it('קבבוני הודו הם פריט אחר, בלי דגל גאוט', () => {
    expect(name('קבבוני הודו')).toBe('קבבוני הודו');
    expect(name('4 קבבוני עוף')).toBe('קבבוני הודו');
    expect(foods.find(f => f.id === 'kebab_poultry')!.gout).toBe('ok');
    expect(kcal('קבבוני הודו')).toBeLessThan(kcal('קבבונים'));
  });

  it('לא בולע את הודו ואת הבקר הרגילים', () => {
    expect(name('חזה הודו')).toBe('חזה הודו');
    expect(name('סטייק')).toBe('סטייק');
  });
});

describe('ארוחת מסעדה — עוף בתנור, ממולאים וסלטים', () => {
  const name = (t: string) => estimateFood(t, foods).lines[0].name;
  const kcal = (t: string) => estimateFood(t, foods).total.kcal;

  it('ירך/שוק/כרעיים אינם חזה — פריט נפרד ושמן יותר', () => {
    expect(name('ירך עוף')).toBe('ירך עוף');
    expect(name('שוק עוף')).toBe('ירך עוף');
    expect(name('כרעיים')).toBe('ירך עוף');
    expect(name('עוף בתנור')).toBe('ירך עוף');
    expect(kcal('ירך עוף 200 גרם')).toBeGreaterThan(kcal('חזה עוף 200 גרם'));
  });

  it('לא בולע את חזה העוף, את ההודו ואת השוקולד', () => {
    expect(name('חזה עוף')).toBe('חזה עוף');
    expect(name('עוף')).toBe('חזה עוף');
    expect(name('שניצל')).toBe('חזה עוף');
    expect(name('חזה הודו')).toBe('חזה הודו');
    expect(name('שוקולד')).toBe('שוקולד חלב');   // 'שוק' אינו כינוי בודד בכוונה
    expect(name('שוקולד מריר')).toBe('שוקולד מריר');
  });

  it('ממולא נספר כממולא, לא כירק ריק', () => {
    expect(name('ממולאים')).toBe('ממולאים');
    expect(name('קישואים ממולאים')).toBe('ממולאים');
    expect(name('כרוב ממולא')).toBe('ממולאים');
    expect(name('פלפלים ממולאים')).toBe('ממולאים');
    expect(kcal('3 ממולאים')).toBe(504);
    expect(kcal('קישואים ממולאים')).toBeGreaterThan(5 * kcal('קישוא'));
  });

  it('הירקות החיים נשארים כמו שהם', () => {
    expect(name('קישוא')).toBe('קישוא');
    expect(name('כרוב')).toBe('כרוב');
    expect(name('פלפל')).toBe('פלפל');
  });

  it('עלי גפן, סלט סלק וסחוג נכנסו', () => {
    expect(name('עלי גפן')).toBe('עלי גפן');
    expect(name('סלט סלק')).toBe('סלט סלק');
    expect(name('סחוג')).toBe('סחוג');
    expect(kcal('סלט סלק 100 גרם')).toBeGreaterThan(kcal('סלק 100 גרם'));  // שמן ולימון
  });

  it('סלט סלק לא גונב את סלט הירקות ולא את הסלק החי', () => {
    expect(name('סלט ירקות')).toBe('סלט ירקות');
    expect(name('סלט')).toBe('סלט ירקות');
    expect(name('סלק')).toBe('סלק');
  });

  it('צלחת מסעדה שלמה — כל הפריטים מזוהים', () => {
    const r = estimateFood(
      'ירך עוף 200 גרם, 4 ממולאים, בטטה אפויה 80 גרם, גזר אפוי 80 גרם, סלט ירקות 150 גרם, סלט סלק 100 גרם, כף סחוג',
      foods,
    );
    expect(r.notInDB).toEqual([]);
    expect(r.lines).toHaveLength(7);
    expect(r.total.kcal).toBeGreaterThan(1300);
    expect(r.total.p).toBeGreaterThan(80);
  });

  it('ירק בתנור אינו ירק חי — השמן נספר', () => {
    expect(name('ירקות בתנור')).toBe('ירקות בתנור');
    expect(name('קישואים בתנור')).toBe('ירקות בתנור');
    expect(name('כרוב אפוי')).toBe('ירקות בתנור');
    expect(name('חציל בתנור')).toBe('ירקות בתנור');
    expect(kcal('קישואים בתנור 200 גרם')).toBeGreaterThan(4 * kcal('קישוא 200 גרם'));
    expect(name('קוסא')).toBe('קישוא');   // קוסא = קישוא, והוא עדיין ירק חי
  });

  it('צלחת מסעדה שלמה — כל הפריטים מזוהים', () => {
    const r = estimateFood(
      'ירך עוף 200 גרם, קישואים בתנור 250 גרם, כרוב בתנור 100 גרם, בטטה אפויה 80 גרם, '
      + 'גזר אפוי 80 גרם, סלט ירקות 150 גרם, סלט סלק 100 גרם, כף סחוג',
      foods,
    );
    expect(r.notInDB).toEqual([]);
    expect(r.lines).toHaveLength(8);
    expect(r.total.kcal).toBeGreaterThan(1000);
    expect(r.total.p).toBeGreaterThan(55);
  });
});

describe('אורז שהתבשל בתוך הבשר', () => {
  const name = (t: string) => estimateFood(t, foods).lines[0].name;
  const kcal = (t: string) => estimateFood(t, foods).total.kcal;

  it('סופג שומן — יותר מאורז לבן במים', () => {
    expect(name('אורז מהתבשיל')).toBe('אורז מהתבשיל');
    expect(name('אורז בתנור')).toBe('אורז מהתבשיל');
    expect(name('מילוי אורז')).toBe('אורז מהתבשיל');
    expect(kcal('אורז מהתבשיל 150 גרם')).toBeGreaterThan(kcal('אורז 150 גרם'));
  });

  it('לא בולע את האורז הרגיל', () => {
    expect(name('אורז')).toBe('אורז');
    expect(name('אורז 150 גרם')).toBe('אורז');
  });
});

describe('כינויים חייבים להיות ניתנים-לתפיסה', () => {
  // estimateFood מפצל את הטקסט למקטעים לפני המטצ'ר. כינוי שמכיל מפריד
  // (פסיק, ' עם ', וא"ו חיבור) לא ייתפס לעולם — באג שקט שאין לו שום סימן חיצוני.
  const SEP = /[\n,.·;]+|\s+ו(?!ניל|ופל|יטמין|רוד|רק\s)|\s+עם\s+/;

  it('אף כינוי במסד אינו מכיל מפריד', () => {
    const bad = foods.flatMap(f => f.names.filter(n => SEP.test(n)).map(n => `${f.id}: "${n}"`));
    expect(bad).toEqual([]);
  });

  it('וא"ו של מילה עברית אינה מפרידה, וא"ו חיבור כן', () => {
    expect(estimateFood('גלידת וניל 100 גרם', foods).lines).toHaveLength(1);
    expect(estimateFood('לחם וגבינה', foods).lines).toHaveLength(2);
    expect(estimateFood('יוגורט פרו ואוכמניות', foods).lines).toHaveLength(2);
  });
});

describe('משקה חלבון ביתי', () => {
  const name = (t: string) => estimateFood(t, foods).lines[0].name;
  const line = (t: string) => estimateFood(t, foods).lines[0];
  const ratio = (id: string) => {
    const f = foods.find(x => x.id === id)!;
    return f.per100[0] / f.per100[1];        // קק"ל לכל גרם חלבון
  };

  it('זרעים ואגוזים הם מקור שומן, לא מקור חלבון', () => {
    // זו כל הסיבה שחמאת בוטנים אינה הבסיס הנכון לשייק בחיטוב.
    expect(ratio('skyr')).toBeLessThan(6);          // סקיר — הטוב שבאוכל אמיתי, אך לא במדף
    expect(ratio('cottage')).toBeLessThan(9);       // קוטג' — הטוב שבמה שכן קיים
    expect(ratio('cottage')).toBeLessThan(ratio('greekfull'));   // ולפני היווני 6.5%
    expect(ratio('peanutbutter')).toBeGreaterThan(20);
    expect(ratio('chia')).toBeGreaterThan(ratio('peanutbutter'));   // צ'יה גרועה מחמאת בוטנים
    expect(ratio('flax')).toBeGreaterThan(ratio('peanutbutter'));
    expect(ratio('almondmilk')).toBeGreaterThan(30);  // חלב שקדים = מים בטעם
  });

  it('השייק הביתי אינו סקופ אבקה', () => {
    expect(name('שייק חלבון ביתי')).toBe('שייק חלבון ביתי');
    expect(name('שייק ביתי')).toBe('שייק חלבון ביתי');
    expect(name('משקה חלבון ביתי')).toBe('שייק חלבון ביתי');
    expect(name('שייק חלבון')).toBe('אבקת חלבון');     // הקנוי נשאר הקנוי
    expect(name('סקופ')).toBe('אבקת חלבון');
  });

  it('מספרי השייק תואמים את המתכון שהורכב', () => {
    const l = line('שייק חלבון ביתי');
    expect(l.macro[0]).toBeGreaterThanOrEqual(425);   // ~433 קק"ל על בסיס קוטג'
    expect(l.macro[0]).toBeLessThanOrEqual(440);
    expect(l.macro[1]).toBeGreaterThanOrEqual(36);    // ~38 ח'
  });

  it('המתכון המפורט מסתכם כמו הפריט המורכב', () => {
    const r = estimateFood('קוטג 250 גרם, חלב 150 מל, כף חמאת בוטנים, כפית קקאו', foods);
    expect(r.notInDB).toEqual([]);
    expect(r.total.kcal).toBe(433);
    expect(Math.abs(r.total.kcal - line('שייק חלבון ביתי').macro[0])).toBeLessThanOrEqual(2);
  });

  it('רכיבי השייק מזוהים אחד-אחד, כולל חלב 1%', () => {
    const r = estimateFood('קוטג 250 גרם, חלב 1% 150 מל, כף חמאת בוטנים, כפית קקאו', foods);
    expect(r.notInDB).toEqual([]);
    expect(r.lines).toHaveLength(4);
    expect(r.lines[1].name).toBe('חלב 1%');
    expect(r.lines[1].macro[0]).toBe(63);             // ה-'1' של 1% לא נקרא ככמות
  });

  it('חלב 1% לא בולע את חלב 3%, וחלב שקדים לא את השקדים', () => {
    expect(name('חלב')).toBe('חלב');
    expect(name('כוס חלב')).toBe('חלב');
    expect(name('חלב שקדים')).toBe('חלב שקדים');
    expect(name('שקדים')).toBe('שקדים');
    expect(name('חלב סויה')).toBe('חלב סויה');
  });
});

describe('תפריט השייקים — כל הגרסאות מתפרסרות', () => {
  const RECIPES: [string, string][] = [
    ['שוקולד-תמר',  'קוטג 250 גרם, חלב 1% 150 מל, כפית קקאו, תמר אחד, קינמון'],
    ['פירות יער',   'קוטג 250 גרם, פירות יער 100 גרם, חלב 1% 150 מל'],
    ['תות-דבש',     'קוטג 250 גרם, תות 150 גרם, חלב 1% 150 מל, כפית דבש'],
    ['וניל-קינמון', 'קוטג 250 גרם, חלב 1% 150 מל, כפית דבש, קינמון, וניל'],
    ['בוטנים',      'קוטג 250 גרם, חלב 1% 150 מל, כף חמאת בוטנים, כפית קקאו'],
    ['אייס-קפה',    'קוטג 250 גרם, קפה שחור, כפית קקאו, קרח'],
    ['מלוח',        'קוטג 250 גרם, מלפפון 100 גרם, מלח, נענע, קרח'],
  ];

  it.each(RECIPES)('%s — אפס פריטים לא מזוהים, 29+ גרם חלבון', (_label, text) => {
    const r = estimateFood(text, foods);
    expect(r.notInDB).toEqual([]);              // אחרת זה נוחת בתור של הילה
    expect(r.total.p).toBeGreaterThanOrEqual(29);
    expect(r.total.kcal).toBeLessThan(410);     // התקציב על בסיס קוטג', לא סקיר
  });

  it('תבלינים ללא קלוריות אינם נחשבים "מאכל לא מוכר"', () => {
    // 'קינמון'/'וניל'/'נענע'/'קרח' ב-FILLER ולא כפריט של 0 קק"ל:
    // אחרת כל שייק היה מציף את תור "הילה לא מכירה".
    for (const w of ['קינמון', 'וניל', 'נענע', 'מנטה', 'קרח', 'כורכום']) {
      expect(estimateFood(`קוטג 250 גרם, ${w}`, foods).notInDB).toEqual([]);
    }
  });

  it('פירות יער נכנסו, והתות לא נבלע', () => {
    expect(estimateFood('פירות יער', foods).lines[0].name).toBe('פירות יער');
    expect(estimateFood('פטל', foods).lines[0].name).toBe('פטל');   // הפטל היה כבר במסד — לא נבלע
    expect(estimateFood('תות', foods).lines[0].name).toBe('תות שדה');
    expect(estimateFood('אוכמניות', foods).lines[0].name).toBe('אוכמניות');
  });
});

describe('נס קפה עם חלב — לא כוס חלב', () => {
  it('נספר כקפה עם טיפת חלב, לא ככוס מלאה', () => {
    const r = estimateFood('נס קפה עם חלב', foods);
    expect(r.lines).toHaveLength(1);
    expect(r.lines[0].name).toBe('קפה בחלב');
    expect(r.total.kcal).toBeLessThan(45);          // היה 149: קפה 5 + כוס חלב 144
  });

  it('כל הניסוחים של אבי מגיעים לאותו פריט', () => {
    for (const t of ['נס קפה עם חלב', 'קפה עם חלב', 'קפה שחור עם חלב', 'קפה בחלב', 'נס קפה בחלב']) {
      expect(estimateFood(t, foods).lines[0].name).toBe('קפה בחלב');
    }
  });

  it('לא בולע את הקפה השחור, את ההפוך ואת כוס החלב', () => {
    expect(estimateFood('נס קפה', foods).lines[0].name).toBe('קפה שחור');
    expect(estimateFood('קפה שחור', foods).lines[0].name).toBe('קפה שחור');
    expect(estimateFood('קפה הפוך', foods).lines[0].name).toBe('קפה הפוך');
    expect(estimateFood('כוס חלב', foods).lines[0].name).toBe('חלב');
    expect(estimateFood('כוס חלב', foods).total.kcal).toBe(144);
  });

  it("' עם ' ממשיך להפריד בין מאכלים — תור הלא-מזוהים לא נפגע", () => {
    const r = estimateFood('חזה עוף 200 גרם עם פירה', foods);
    expect(r.lines.map(l => l.name)).toEqual(['חזה עוף']);
    expect(r.notInDB).toEqual(['פירה']);           // חייב להגיע להילה
  });
});

describe('אמנון ודגים לבנים', () => {
  const name = (t: string) => estimateFood(t, foods).lines[0].name;
  const ratio = (id: string) => { const f = foods.find(x => x.id === id)!; return f.per100[0] / f.per100[1]; };

  it('האמנון מזוהה בכל הניסוחים', () => {
    for (const t of ['פילה אמנון', 'אמנון', 'טילפיה', 'מושט']) expect(name(t)).toBe('פילה אמנון');
    expect(estimateFood('פילה אמנון 200 גרם', foods).total.kcal).toBe(192);
    expect(estimateFood('2 פילה אמנון', foods).total.p).toBe(80);
  });

  it('היחס שלו טוב מחזה עוף ומאבקת חלבון', () => {
    expect(ratio('tilapia')).toBeLessThan(ratio('chicken'));
    expect(ratio('tilapia')).toBeLessThan(ratio('whey'));
  });

  it('דגים לבנים נוספים נכנסו, ואין כינוי "דג" בודד', () => {
    for (const t of ['דניס', 'לברק', 'בורי', 'פילה דג', 'דג לבן']) expect(name(t)).toBe('פילה דג');
    // 'דג' כתת-מחרוזת היה הופך דגני בוקר לדג.
    expect(estimateFood('דגני בוקר', foods).lines).toHaveLength(0);
  });

  it('לא בולע את הטונה ואת הסלמון', () => {
    expect(name('טונה')).toBe('טונה');
    expect(name('סלמון')).toBe('סלמון');
  });
});

it('פריט-הבדיקה אכן לא במסד — וחייב להישאר כך', () => {
  expect(estimateFood(SENTINEL, foods).lines).toHaveLength(0);
  expect(estimateFood(SENTINEL, foods).notInDB).toHaveLength(1);
});

describe('יוגורט יווני 6.5% — לא סקיר 0.2%', () => {
  const name = (t: string) => estimateFood(t, foods).lines[0].name;
  const ratio = (id: string) => { const f = foods.find(x => x.id === id)!; return f.per100[0] / f.per100[1]; };

  it('פריט נפרד — לא נבלע לתוך "סקיר"', () => {
    expect(name('יוגורט ים תיכוני')).toBe('יוגורט יווני');
    expect(name('ים תיכוני')).toBe('יוגורט יווני');
    expect(name('יוגורט יווני')).toBe('יוגורט יווני');   // ה-6.5% — זה מה שבמקרר
    expect(name('סקיר')).toBe('סקיר');                   // 0.2%, פריט נפרד שלא במדף
  });

  it('מהתווית: 100 גרם = 117 קק"ל · 10 חלבון, מנה 200 = 234 · 20', () => {
    const l = estimateFood('יוגורט ים תיכוני 100 גרם', foods).lines[0];
    expect(l.macro[0]).toBe(117);
    expect(l.macro[1]).toBe(10);
    const m = estimateFood('יוגורט ים תיכוני 200 גרם', foods).lines[0];
    expect(m.macro[0]).toBe(234);
    expect(m.macro[1]).toBe(20);
  });

  it('החלבון טוב כמו ביווני, היחס גרוע פי שניים — זה השומן', () => {
    const full = foods.find(f => f.id === 'greekfull')!;
    const lean = foods.find(f => f.id === 'skyr')!;
    expect(full.per100[1]).toBeGreaterThanOrEqual(9);          // חלבון אמיתי, 10 מול 11
    expect(ratio('greekfull')).toBeGreaterThan(2 * ratio('skyr'));
    expect(ratio('greekfull')).toBeGreaterThan(ratio('multiyog'));  // אפילו מהמולטי
  });
});

describe('פד תאי, פולקע, ועוגיית שוקולד', () => {
  const name = (t: string) => estimateFood(t, foods).lines[0].name;
  const kcal = (t: string) => estimateFood(t, foods).total.kcal;

  it('עוגיית שוקולד היא עוגייה — לא עוגייה ועוד חפיסת שוקולד', () => {
    const r = estimateFood('שתי עוגיות שוקולד', foods);
    expect(r.lines).toHaveLength(1);              // היו 2: 'עוגיות' + 'שוקולד'
    expect(r.lines[0].name).toBe('עוגיות');       // אותו פריט, בלי השוקולד הנוסף
    expect(r.total.kcal).toBe(188);               // היה 322 — 134 קק"ל רפאים
  });

  it('השוקולד והעוגייה הרגילים לא נפגעו', () => {
    expect(name('שוקולד')).toBe('שוקולד חלב');
    expect(name('שוקולד מריר')).toBe('שוקולד מריר');
    expect(name('עוגיות')).toBe('עוגיות');
    expect(name('עוגיות תמרים')).toBe('עוגיות תמרים');
  });

  it('פד תאי אינו אטריות', () => {
    for (const t of ['פד תאי', 'פאד תאי', 'פד צאי']) expect(name(t)).toBe('פד תאי');
    expect(kcal('פד תאי 250 גרם')).toBe(450);
    expect(name('אטריות')).toBe('פסטה');
    expect(name('פסטה')).toBe('פסטה');
  });

  it('פולקע נספר כשוק עוף', () => {
    for (const t of ['פולקע', 'פולקעס', 'פולקה']) expect(name(t)).toBe('פולקע');
    expect(estimateFood('3 פולקע', foods).total.kcal).toBe(486);   // שוק, לא כרע
    expect(estimateFood('3 פולקע', foods).total.p).toBe(61);
  });

  it('הארוחה המלאה — אפס פריטים לא מזוהים', () => {
    const r = estimateFood('נס קפה, נס קפה, 250 גרם פד צאי, 230 גרם אורז, 3 פולקע, שתי עוגיות שוקולד', foods);
    expect(r.notInDB).toEqual([]);
    expect(r.total.kcal).toBeGreaterThan(1400);   // דווח 681 לפני התיקון
  });
});

describe('סריקת היומן — מה שהילה לא מכירה', () => {
  it('נקודה בין ספרות אינה מפרידה', () => {
    // "משקה חלבון 1.5% שומן" נחתך ל"משקה חלבון 1" + "5% שומן", והשארית
    // נחתה בתור של הילה כמאכל לא מוכר. נקודה אחרי ספרה היא עשרוני, לא סוף משפט.
    const r = estimateFood('משקה חלבון 1.5% שומן', foods);
    expect(r.notInDB).toEqual([]);
    expect(r.lines).toHaveLength(1);
    expect(r.lines[0].name).toBe('משקה חלבון');
  });

  it('נקודה שמסיימת משפט עדיין מפרידה', () => {
    expect(estimateFood('במבה 80 גרם. 3 עוגיות תמרים', foods).lines).toHaveLength(2);
    expect(estimateFood('חביתה.חצי כפית דבש', foods).lines).toHaveLength(2);
  });

  it('פיצוחים, בצל ולימון נכנסו', () => {
    expect(estimateFood('125 גרם פיצוחים', foods).lines[0].name).toBe('שקדים');
    expect(estimateFood('125 גרם פיצוחים', foods).total.kcal).toBe(724);
    expect(estimateFood('בצל סגול', foods).lines[0].name).toBe('בצל סגול');
    expect(estimateFood('סלט ירקות עם לימון', foods).notInDB).toEqual([]);
  });

  it("'שומן' הוא תיאור ולא מאכל", () => {
    expect(estimateFood('גבינה לבנה 5% שומן', foods).notInDB).toEqual([]);
    expect(estimateFood('יוגורט מולטי 3% שומן', foods).notInDB).toEqual([]);
  });
});

describe('תור "זוהה חלקית" — מה שנתפס, אבל לא נכון', () => {
  const name = (t: string) => estimateFood(t, foods).lines[0]?.name;
  const kcal = (t: string) => estimateFood(t, foods).total.kcal;

  it("'חלבון' אינו כוס חלב", () => {
    // 'חלב' יושב בתוך 'חלבון'. כל משפט עם המילה "חלבון" הוסיף 144 קק"ל רפאים.
    expect(estimateFood('חלבון', foods).lines).toHaveLength(0);
    expect(estimateFood('הרבה חלבון', foods).lines).toHaveLength(0);
    expect(name('משקה חלבון')).toBe('משקה חלבון');   // הפריטים האמיתיים לא נפגעו
    expect(name('אבקת חלבון')).toBe('אבקת חלבון');
    expect(name('כוס חלב')).toBe('חלב');
    expect(kcal('חלב 200 מל')).toBe(120);
  });

  it('נקניקיות אינן נתח עוף', () => {
    expect(name('4 נקניקיות פרגית')).toBe('נקניקיות');
    expect(kcal('4 נקניקיות פרגית')).toBe(500);     // היה 990 — 600 גרם חזה
    expect(name('נקניק')).toBe('נקניקיות');
    expect(name('פרגית')).toBe('חזה עוף');          // לא נבלע
  });

  it('מרק עוף הוא מרק, וכרע היא כרע', () => {
    expect(name('מרק עוף')).toBe('מרק עוף');
    expect(kcal('מרק עוף')).toBe(120);              // היה 248 — 150 גרם חזה
    expect(name('מרק ירקות')).toBe('מרק ירקות');
    expect(name('שני כרעי עוף')).toBe('ירך עוף');
    expect(name('כרע עוף')).toBe('ירך עוף');
  });

  it('התור מדרג לפי כמה מהמקטע לא הובן', () => {
    const lean = foods.filter(f => f.id !== 'vegroast');   // כאילו 'ירקות בתנור' לא היה במסד
    const q = partialMatches([{ date: '2026-10-07', text: 'קישואים בתנור 250 גרם' }], lean);
    expect(q).toHaveLength(1);
    expect(q[0].matched).toBe('קישוא');
    expect(q[0].coverage).toBeLessThan(0.6);
  });

  it('מילות כמות אינן נחשבות פער', () => {
    // "שתי ביצים" מובן במלואו — 'שתי' היא כמות, לא שם של מאכל.
    expect(partialMatches([{ date: '2026-10-07', text: 'שתי ביצים' }], foods)).toEqual([]);
    expect(partialMatches([{ date: '2026-10-07', text: 'שלוש פרוסות לחם' }], foods)).toEqual([]);
  });

  it('מילת הכנה כן מסומנת — וזו הכוונה, גם במחיר התרעות שווא', () => {
    // 'קשות' בביצה לא משנה כלום, 'בתנור' בקישוא שינה פי חמישה. התור לא יודע
    // להבדיל, ולכן הוא רשימה לבדיקה בשיקול דעת — לא התרעה לאבי.
    const q = partialMatches([{ date: '2026-10-07', text: 'שתי ביצים קשות' }], foods);
    expect(q).toHaveLength(1);
    expect(q[0].matched).toBe('ביצה');
  });

  it('מה שלא זוהה כלל אינו נכנס לתור הזה', () => {
    const q = partialMatches([{ date: '2026-10-07', text: SENTINEL }], foods);
    expect(q).toEqual([]);        // מקומו ב-unknownFoods
  });
});

describe('קרקרים ופריכיות — מהתווית', () => {
  const name = (t: string) => estimateFood(t, foods).lines[0].name;
  const kcal = (t: string) => estimateFood(t, foods).total.kcal;

  it('מזוהים, ובמנה שעל התווית', () => {
    expect(name('קרקר')).toBe('קרקר');
    expect(name('3 קרקרים')).toBe('קרקר');
    expect(kcal('3 קרקרים')).toBe(114);        // מנה 28.8 ג' מהתווית
    expect(name('פריכיות')).toBe('פריכיות');
    expect(kcal('5 פריכיות')).toBe(146);       // 7.6 ג' ליחידה
  });

  it('הם יבשים — פי 1.5 מלחם לאותו משקל', () => {
    expect(kcal('קרקר 100 גרם')).toBe(396);
    expect(kcal('פריכיות 100 גרם')).toBe(383);
    expect(kcal('לחם 100 גרם')).toBe(247);
  });

  it('לא בולעים את הלחם ולא נבלעים בו', () => {
    expect(name('לחם')).toBe('פרוסת לחם');
    expect(name('פרוסת לחם')).toBe('פרוסת לחם');
    expect(kcal('שתי פרוסות לחם')).toBe(148);
  });
});

describe('סלט יווני אינו יוגורט יווני', () => {
  it('נספר כפריט אחד, לא כסלט ועוד גביע יוגורט', () => {
    const r = estimateFood('סלט יווני', foods);
    expect(r.lines).toHaveLength(1);              // היו 2: 'סלט ירקות' + 'יוגורט יווני'
    expect(r.lines[0].name).toBe('סלט יווני');
    expect(r.total.p).toBeLessThan(12);           // היו 19 גרם חלבון שלא היו שם
  });

  it('לא בולע את היוגורט ואת הסלט הרגיל', () => {
    expect(estimateFood('יוגורט יווני', foods).lines[0].name).toBe('יוגורט יווני');
    expect(estimateFood('יווני', foods).lines[0].name).toBe('יוגורט יווני');
    expect(estimateFood('סקיר', foods).lines[0].name).toBe('סקיר');
    expect(estimateFood('סלט ירקות', foods).lines[0].name).toBe('סלט ירקות');
    expect(estimateFood('סלט', foods).lines[0].name).toBe('סלט ירקות');
  });
});

describe('ספגטי בולונז', () => {
  const name = (t: string) => estimateFood(t, foods).lines[0].name;
  it('המנה כולה, לא רק הפסטה', () => {
    for (const t of ['ספגטי בולונז', 'פסטה בולונז', 'בולונז']) expect(name(t)).toBe('ספגטי בולונז');
    expect(estimateFood('ספגטי בולונז', foods).total.kcal).toBe(448);   // צלחת מרק מלאה, 320 ג'
    expect(foods.find(f => f.id === 'bolognese')!.gout).toBe('high');    // בשר בקר
  });
  it('לא בולע את הפסטה הרגילה', () => {
    expect(name('ספגטי')).toBe('פסטה');
    expect(name('פסטה')).toBe('פסטה');
    expect(name('אטריות')).toBe('פסטה');
    expect(name('פד תאי')).toBe('פד תאי');
  });
});

describe("רוטב פטריות, שום ושומשום", () => {
  const name = (t: string) => estimateFood(t, foods).lines[0].name;
  const kcal = (t: string) => estimateFood(t, foods).total.kcal;

  it('הרוטב הוא בעיקר שמן, גם בלי שמנת', () => {
    expect(kcal('רוטב פטריות')).toBe(234);
    // הירקות עצמם הם 51 מתוך 234 — השאר שמן.
    expect(kcal('פטריות') + kcal('בצל') + kcal('שום')).toBeLessThan(60);
    expect(kcal('ניוקי ברוטב פטריות')).toBe(564);
  });

  it("'שום' לא נתפס בתוך 'שומן'", () => {
    // בלי החריג, "חלב 3% שומן" הוסיף שיני שום בשקט.
    const r = estimateFood('חלב 3% שומן', foods);
    expect(r.lines).toHaveLength(1);
    expect(r.lines[0].name).toBe('חלב');
    expect(kcal('חלב 3% שומן')).toBe(144);
  });

  it("'שומשום' הוא פריט, ולכן הוא גובר על 'שום' שבתוכו", () => {
    // כאן החריג לא עוזר: המ"ם הסופית מציבה את ההתאמה בסוף המילה ואין מה
    // לבדוק אחריה. מה שמציל את זה הוא ההתאמה הארוכה.
    const r = estimateFood('שומשום', foods);
    expect(r.lines).toHaveLength(1);
    expect(r.lines[0].name).toBe('שומשום');
    expect(name('שום')).toBe('שיני שום');
    expect(name('זרעי שומשום')).toBe('שומשום');
  });
});

describe('צלחת בשרים: אסאדו ותפוחי אדמה בתנור', () => {
  const name = (x: string) => estimateFood(x, foods).lines[0].name;
  const kcal = (x: string) => estimateFood(x, foods).total.kcal;

  it("'צלעות בקר' גובר על 'בקר'", () => {
    for (const x of ['אסאדו', 'שפונדרה', 'צלעות בקר', 'צלעות קצרות', 'פלאנקן'])
      expect(name(x)).toBe('אסאדו');
    expect(name('בקר')).toBe('סטייק');
    expect(name('אנטריקוט')).toBe('סטייק');
    // הצלע הקצרה שמנה בהרבה מאנטריקוט — 90 קק"ל ל-100 גרם הפרש
    const rib = foods.find(f => f.id === 'shortrib')!;
    const steak = foods.find(f => f.id === 'steak')!;
    expect(rib.per100[0] - steak.per100[0]).toBeGreaterThan(80);
    expect(rib.gout).toBe('high');
  });

  it("'תפוחי אדמה בתנור' גובר על 'תפוחי אדמה'", () => {
    for (const x of ['תפוחי אדמה בתנור', 'תפוחי אדמה צלויים', 'תפוחי אדמה קטנים'])
      expect(name(x)).toBe('תפוחי אדמה בתנור');
    expect(name('תפוחי אדמה')).toBe('תפוח אדמה');
    expect(name('תפוח אדמה')).toBe('תפוח אדמה');
    expect(kcal('תפוחי אדמה בתנור')).toBe(300);   // 200 ג'
  });

  it('הצלחת כולה מתפרסרת, בלי שום פריט בתור של הילה', () => {
    const r = estimateFood('אנטריקוט 200 גרם, אסאדו 110 גרם, 4 קבבונים, תפוחי אדמה בתנור 270 גרם, סלט ירקות 200 גרם', foods);
    expect(r.notInDB).toEqual([]);
    expect(r.lines).toHaveLength(5);
    expect(r.total.kcal).toBe(1923);
    expect(r.total.p).toBe(110);
  });
});

describe("עוגות: 'עוגת' אינו 'עוגה'", () => {
  const name = (x: string) => estimateFood(x, foods).lines[0].name;
  const kcal = (x: string) => estimateFood(x, foods).total.kcal;

  it('עוגת ביסקוויטים — פריט משלו, פרוסה של 100 גרם', () => {
    for (const x of ['עוגת ביסקוויטים', 'עוגת ביסקוויט', 'עוגת הביסקוויטים'])
      expect(name(x)).toBe('עוגת ביסקוויטים');
    expect(kcal('עוגת ביסקוויטים')).toBe(420);
    expect(name('ביסקוויט')).toBe('עוגיות');      // ביסקוויט בודד הוא עוגייה
    expect(kcal('3 ביסקוויטים')).toBe(282);
  });

  it('"עוגת X" היא עוגה ולא המילוי', () => {
    // תי"ו מול ה"א: 'עוגת' לא הכיל את 'עוגה', ולכן "עוגת שוקולד" נספרה
    // כחפיסת שוקולד של 134 במקום פרוסת עוגה של 304.
    for (const x of ['עוגת שוקולד', 'עוגת גבינה', 'עוגת תפוחים', 'עוגת לימון', 'עוגה'])
      expect(name(x)).toBe('מאפה מתוק');
    for (const x of ['עוגת שוקולד', 'עוגת גבינה', 'עוגת תפוחים'])
      expect(estimateFood(x, foods).lines).toHaveLength(1);   // לא עוגה + מילוי
    expect(kcal('עוגת שוקולד')).toBe(304);
  });

  it('המילויים עצמם לא נפגעו', () => {
    expect(name('שוקולד')).toBe('שוקולד חלב');
    expect(name('גבינה')).toBe('גבינה לבנה');
    expect(name('עוגיות')).toBe('עוגיות');
    expect(name('מאפה')).toBe('מאפה מתוק');
  });
});

describe('גרגרי חומוס מהתווית', () => {
  const est = (x: string) => estimateFood(x, foods).total;

  it('קופסה שלמה = 280 גרם מסונן, 21 גרם חלבון', () => {
    // החזית מצהירה 21 גרם חלבון בקופסה, והתווית 7.5 ל-100 גרם מסונן.
    // 21/7.5 = 280 גרם, וזו הבדיקה שהמספרים עקביים עם עצמם.
    const can = est('גרגרי חומוס 280 גרם');
    expect(can.p).toBe(21);
    expect(can.kcal).toBe(367);
    expect(est('גרגרי חומוס 140 גרם').kcal).toBe(183);   // חצי קופסה
  });

  it('ערך התווית החליף את ה-USDA', () => {
    const f = foods.find(x => x.id === 'chickpeas')!;
    expect(f.src).toBe('תווית');
    expect(f.per100[0]).toBe(131);          // היה 164 (מבושל מיבש) — המשומר לח יותר
    expect(f.gout).toBe('ok');              // פורינים צמחיים
  });

  it("'חומוס' הממרח נשאר נפרד מהגרגרים", () => {
    expect(estimateFood('חומוס', foods).lines[0].name).toBe('חומוס');
    expect(estimateFood('גרגרי חומוס', foods).lines[0].name).toBe('גרגרי חומוס');
  });
});

describe('סלטי מסעדה — שם הסלט גובר על "סלט"', () => {
  const name = (x: string) => estimateFood(x, foods).lines[0].name;
  const est = (x: string) => estimateFood(x, foods).total;

  it('לא נופלים יותר ל"סלט ירקות" של 50', () => {
    // זו הטעות השקטה: 'סלט ניסואז' תפס רק את 'סלט' וצלחת של 551 נספרה כ-50.
    expect(name('סלט ניסואז')).toBe('סלט ניסואז');
    expect(est('סלט ניסואז').kcal).toBe(551);
    expect(est('סלט ניסואז').p).toBe(34);     // טונה + ביצה — החלבון היחיד בתפריט
    expect(name('סלט קיסר')).toBe('סלט קיסר');
    expect(est('סלט קיסר').p).toBe(12);       // רוטב וקרוטונים, כמעט בלי חלבון
    expect(name('סלט ים תיכוני')).toBe('סלט ים תיכוני');
  });

  it('לא בולעים את מה שהיה קודם', () => {
    expect(name('סלט ירקות')).toBe('סלט ירקות');
    expect(name('סלט')).toBe('סלט ירקות');
    expect(name('סלט יווני')).toBe('סלט יווני');
    // 'סלט ים תיכוני' ארוך מ'ים תיכוני' שהוא היוגורט — שניהם במסד
    expect(name('ים תיכוני')).toBe('יוגורט יווני');
    expect(name('יוגורט ים תיכוני')).toBe('יוגורט יווני');
  });
});

describe('נוזלים מהיומן', () => {
  const fl = (x: string) => estimateFood(x, foods).total.fluidMl;

  it('תה וקפה נספרים כנוזל מלא', () => {
    // הרעיון שקפאין מייבש בצריכה רגילה אינו נכון — הם נוזל לכל דבר.
    expect(fl('כוס תה')).toBe(240);
    expect(fl('כוס קפה')).toBe(240);
    expect(fl('כוס תה, כוס תה, כוס קפה, כוס קפה')).toBe(960);
  });

  it('מרק ומשקאות נספרים, מאכל מוצק לא', () => {
    expect(fl('מרק ירקות 350 גרם')).toBe(320);
    expect(fl('כוס חלב')).toBe(220);
    expect(fl('קולה')).toBe(330);
    expect(fl('בננה, עוף 200 גרם, סלט ירקות')).toBe(0);   // מלפפון אינו שתייה
  });

  it('לכל מאכל יש ערך נוזל, והוא לא עולה על משקלו', () => {
    const bad = foods.filter(f => !(f.fluid >= 0) || f.fluid > 100).map(f => f.id);
    expect(bad).toEqual([]);
  });
});

describe('סוכר וסיבים', () => {
  const est = (x: string) => estimateFood(x, foods).total;

  it('סוכר חופשי לעולם אינו עולה על הסוכר הכולל', () => {
    const bad = foods.filter(f => f.freeSugar > f.sugar).map(f => `${f.id}: ${f.freeSugar} > ${f.sugar}`);
    expect(bad).toEqual([]);
  });

  it('פרי, ירק וחלב — אפס סוכר חופשי', () => {
    // זו כל ההבחנה: תמר ב-63 גר' סוכר הוא אפס מוסף, קולה ב-10.6 היא הכל מוסף.
    for (const id of ['date', 'banana', 'apple', 'milk', 'cottage', 'carrot', 'greekfull'])
      expect(foods.find(f => f.id === id)!.freeSugar).toBe(0);
    const cola = foods.find(f => f.id === 'cola')!;
    expect(cola.freeSugar).toBe(cola.sugar);
    expect(foods.find(f => f.id === 'honey')!.freeSugar).toBe(82);
  });

  it('יום של פירות ויוגורט אינו יום של סוכר', () => {
    // זה המקרה שהצבע הקודם צבע בכתום בטעות: 43 גר' סוכר, אפס מוסף.
    const day = estimateFood('בננה, תפוח עץ, 3 תמרים, יוגורט יווני 200 גרם', foods).total;
    expect(day.sugar).toBeGreaterThan(35);
    expect(day.freeSugar).toBe(0);
  });

  it('שניהם חלק מהפחמימות ולא תוספת להן', () => {
    // סוכר + סיבים לא יכולים לעלות על סך הפחמימות — זה אילוץ פיזי, והבדיקה
    // הזאת תפסה ארבעה פריטים שבהם הערכים לא הסתדרו עם עצמם.
    const bad = foods
      .filter(f => f.sugar + f.fiber > f.per100[2] + 0.5)
      .map(f => `${f.id}: ${f.sugar}+${f.fiber} > ${f.per100[2]}`);
    expect(bad).toEqual([]);
  });

  it('אין ערכים שליליים או חסרים', () => {
    const bad = foods.filter(f => !(f.sugar >= 0) || !(f.fiber >= 0)).map(f => f.id);
    expect(bad).toEqual([]);
  });

  it('מספרים מהתווית ומ-USDA', () => {
    expect(est('קולה').sugar).toBe(35);              // פחית — כמעט כל הפחמימות
    expect(est('3 תמרים').sugar).toBe(15);
    expect(est('גרגרי חומוס 280 גרם').sugar).toBe(0);  // מהתווית: אפס סוכר
    expect(est('גרגרי חומוס 280 גרם').fiber).toBe(11);
    expect(est('חזה עוף 200 גרם').sugar).toBe(0);
    expect(est('חזה עוף 200 גרם').fiber).toBe(0);
  });

  it('פריטים קטנים נצברים במקום להתעגל לאפס', () => {
    // עיגול פר-שורה היה הופך עשרים פריטים של 0.4 גר' סיבים לאפס.
    const many = Array(10).fill('מלפפון 50 גרם').join(', ');
    expect(est(many).fiber).toBeGreaterThan(0);
  });
});

describe('מילקשייק', () => {
  const name = (t: string) => estimateFood(t, foods).lines[0].name;
  const kcal = (t: string) => estimateFood(t, foods).total.kcal;

  it('הגרסה הביתית: גלידה וחלב', () => {
    for (const x of ['מילקשייק', 'מילק שייק']) expect(name(x)).toBe('מילקשייק');
    expect(kcal('מילקשייק')).toBe(378);
    const parts = estimateFood('גלידה 130 גרם, חלב 180 מל', foods);
    expect(Math.abs(parts.total.kcal - kcal('מילקשייק'))).toBeLessThanOrEqual(2);
  });

  it("לא מתנגש ב'שייק' של השייקים האחרים", () => {
    // 'שייק' לבד אינו כינוי, ולכן 'מילקשייק' לא בולע ולא נבלע.
    expect(name('שייק פירות')).toBe('שייק פירות');
    expect(name('שייק חלבון ביתי')).toBe('שייק חלבון ביתי');
    expect(name('שייק חלבון')).toBe('אבקת חלבון');
    expect(name('גלידה')).toBe('גלידה');
  });
});

describe('ניוקי', () => {
  const name = (t: string) => estimateFood(t, foods).lines[0].name;
  const kcal = (t: string) => estimateFood(t, foods).total.kcal;

  it('מנה עיקרית של 200 גרם', () => {
    for (const t of ['ניוקי', 'נוקי', 'גנוקי', 'ניוקים']) expect(name(t)).toBe('ניוקי');
    expect(kcal('ניוקי')).toBe(330);
    expect(kcal('ניוקי 300 גרם')).toBe(495);
  });

  it('לא נבלע בפסטה ולא בולע אותה', () => {
    expect(name('פסטה')).toBe('פסטה');
    expect(name('קוסקוס')).toBe('קוסקוס');
    const g = foods.find(f => f.id === 'gnocchi')!;
    const p = foods.find(f => f.id === 'pasta')!;
    expect(g.per100[0]).toBeGreaterThan(p.per100[0]);   // קמח + תפו"א + ביצה
  });
});

describe('כוס של מאכל שנמדד בכפות', () => {
  const kcal = (t: string) => estimateFood(t, foods).total.kcal;
  const label = (t: string) => estimateFood(t, foods).lines[0].qtyLabel;

  it('כוס היא 240 מ"ל, לא כף אחת', () => {
    // הטעות שהייתה כאן: "חצי כוס טחינה" נספרה ככף אחת, 89 במקום 714.
    expect(kcal('חצי כוס טחינה')).toBe(714);
    expect(label('חצי כוס טחינה')).toBe('8 כפות');
    expect(kcal('כוס טחינה')).toBe(1428);
    expect(kcal('חצי כוס חומוס')).toBe(212);
    expect(kcal('חצי כוס קקאו')).toBe(274);     // כפית של 5 ג' → 24 כפיות
  });

  it('הכף והכפית עצמן לא נפגעו', () => {
    expect(kcal('טחינה')).toBe(179);            // ברירת המחדל: 2 כפות
    expect(kcal('2 כפות טחינה')).toBe(179);
    expect(kcal('כף טחינה')).toBe(89);
    expect(kcal('כפית טחינה')).toBe(30);
  });

  it('פריטים שהיחידה שלהם כוס לא נגעו בהם', () => {
    expect(kcal('כוס חלב')).toBe(144);
    expect(kcal('כוס קפה')).toBe(5);
    expect(kcal('שייק חלבון ביתי')).toBe(434);
  });

  it('לא unknownFoods ולא partialMatches רואים כמות שגויה', () => {
    // זו מחלקה שלישית של טעות: המאכל נתפס נכון והכמות לא. שני התורים עיוורים
    // לה — 'כוס' ב-FILLER והכיסוי יוצא מלא. לכן הכיסוי כאן הוא בדיקה, לא תור.
    const e = [{ date: '2026-10-23', text: 'חצי כוס טחינה' }];
    expect(unknownFoods(e, foods)).toEqual([]);
    expect(partialMatches(e, foods)).toEqual([]);
  });
});

describe('שייק טחינה', () => {
  const name = (t: string) => estimateFood(t, foods).lines[0].name;
  const kcal = (t: string) => estimateFood(t, foods).total.kcal;

  it('כוס אחת ושתיים', () => {
    for (const t of ['שייק פירות', 'שייק טחינה', 'שייק פירות טחינה',
                     'שייק פירות על בסיס טחינה', 'שייק פירות על טחינה', 'שייק על טחינה'])
      expect(name(t)).toBe('שייק פירות');
    expect(kcal('שייק פירות')).toBe(308);
    expect(kcal('2 כוסות שייק פירות')).toBe(615);
    expect(kcal('2 כוסות שייק טחינה')).toBe(615);
  });

  it("'שייק פירות יער' נשאר פירות יער", () => {
    // 'שייק פירות' ארוך מ'פירות יער' ולכן היה גובר עליו, והגרסה מהתפריט
    // הייתה הופכת לשייק טחינה של 308 במקום 45. חריג ב-ALIAS_TRAPS.
    expect(name('שייק פירות יער')).toBe('פירות יער');
    expect(kcal('שייק פירות יער')).toBe(45);
    expect(name('פירות יער')).toBe('פירות יער');
  });

  it('הקנקן מתחלק ל-4 כוסות, והכוס מסתכמת כמו הפריט', () => {
    const jug = estimateFood('חצי כוס טחינה, 4 בננות, 4 תמרים, מים', foods);
    expect(jug.notInDB).toEqual([]);            // 'בננות' ברבים — היה בתור של הילה
    expect(jug.total.kcal).toBe(1231);          // בסיס מים: 360 פחות מאותו קנקן בחלב
    const cup = estimateFood('שייק טחינה', foods).total.kcal;
    expect(Math.abs(jug.total.kcal / 4 - cup)).toBeLessThanOrEqual(3);
  });

  it('לא נבלע לתוך השייק הביתי ולא לתוך אבקת חלבון', () => {
    expect(name('שייק חלבון ביתי')).toBe('שייק חלבון ביתי');
    expect(name('שייק חלבון')).toBe('אבקת חלבון');
    expect(name('טחינה')).toBe('טחינה');
  });

  it('זה משקה שומן, לא משקה חלבון', () => {
    const ratio = (id: string) => {
      const f = foods.find(x => x.id === id)!;
      return f.per100[0] / f.per100[1];
    };
    expect(ratio('tahinishake')).toBeGreaterThan(30);
    expect(ratio('tahinishake')).toBeGreaterThan(ratio('homeshake') * 3);
  });
});

describe('קפה לבן', () => {
  const name = (t: string) => estimateFood(t, foods).lines[0].name;
  const kcal = (t: string) => estimateFood(t, foods).total.kcal;

  it('אבקה ומים רותחים בלבד — הכוס אפסית', () => {
    expect(name('קפה לבן')).toBe('קפה לבן');
    expect(kcal('קפה לבן')).toBe(5);
    // 300-360 ל-100 גרם זה האבקה היבשה, והיא נשארת בפילטר. אין פריט חלב:
    // "קפה לבן בחלב" הוא לא משקה שקיים, ופריט כזה היה מזמין דיווח שגוי.
    expect(foods.filter(f => f.names.some(n => n.includes('קפה לבן')))).toHaveLength(1);
  });

  it('שאר סוגי הקפה לא נפגעים', () => {
    expect(name('קפה')).toBe('קפה שחור');
    expect(kcal('קפה שחור')).toBe(5);
    expect(kcal('קפה בחלב')).toBe(35);     // נס עם טיפת חלב
    expect(kcal('קפה עם חלב')).toBe(35);
    expect(kcal('קפה הפוך')).toBe(90);
  });

  it('התור השני תפס את זה לפני שהפריט נוסף', () => {
    // 'קפה' לבד מכסה 3 מ-6 אותיות. unknownFoods לא רואה כלום כי משהו כן נתפס,
    // והערך שדווח היה של קפה שחור. במקרה הזה הוא יצא נכון במקרה.
    const e = [{ date: '2026-10-22', text: 'קפה לבן' }];
    const before = foods.filter(f => f.id !== 'coffee_white');
    expect(unknownFoods(e, before)).toEqual([]);
    const p = partialMatches(e, before);
    expect(p).toHaveLength(1);
    expect(p[0].matched).toBe('קפה שחור');
    expect(p[0].coverage).toBe(0.5);
    expect(partialMatches(e, foods)).toEqual([]);   // אחרי ההוספה — נקי
  });
});

describe('המבורגר', () => {
  const name = (t: string) => estimateFood(t, foods).lines[0].name;
  const kcal = (t: string) => estimateFood(t, foods).total.kcal;

  it('קציצה לבד מול מנה שלמה', () => {
    expect(name('המבורגר')).toBe('המבורגר');
    expect(name('בורגר')).toBe('המבורגר');
    expect(kcal('המבורגר 250 גרם')).toBe(663);
    for (const t of ['מנת המבורגר', 'המבורגר במסעדה', 'המבורגר מהמעשנה'])
      expect(name(t)).toBe('מנת המבורגר');
    expect(kcal('מנת המבורגר')).toBe(1580);   // קציצה + לחמנייה + אייולי + מנת צ'יפס
  });

  it("'לחם' ו'בטטה' לא נבלעים בכינויים החדשים", () => {
    expect(name('לחם')).toBe('פרוסת לחם');
    expect(name('לחמנייה')).toBe('לחמנייה');
    expect(name('בטטה')).toBe('בטטה');
    expect(name("צ'יפס")).toBe("צ'יפס");
    expect(name("צ'יפס בטטה")).toBe("צ'יפס בטטה");
  });

  it('בקר במסעדה מסומן גאוט גבוה', () => {
    for (const id of ['burger', 'burger_meal'])
      expect(foods.find(f => f.id === id)!.gout).toBe('high');
  });
});

describe('משולש פיצה', () => {
  const name = (t: string) => estimateFood(t, foods).lines[0].name;
  const kcal = (t: string) => estimateFood(t, foods).total.kcal;

  it('נספר לפי משולש', () => {
    expect(name('משולש פיצה')).toBe('משולש פיצה');
    expect(name('פיצה')).toBe('משולש פיצה');
    expect(kcal('משולש פיצה')).toBe(333);
    expect(kcal('2 משולשי פיצה')).toBe(665);
  });

  it('טעמי הביסלי לא מקבלים פיצה בתוספת', () => {
    // 'ביסלי פיצה' מכיל גם 'ביסלי' וגם 'פיצה' — שני כינויים נפרדים.
    const r = estimateFood('ביסלי פיצה', foods);
    expect(r.lines).toHaveLength(1);
    expect(r.lines[0].name).toBe('ביסלי');
    expect(r.total.kcal).toBe(266);
    expect(name('ביסלי גריל')).toBe('ביסלי');
    expect(name('ביסלי')).toBe('ביסלי');
  });
});

// ---------------------------------------------------------------------------
// שני אוצרות מילים, אחד לכל מנוע: foodDB מחשב קלוריות, hila.ts מגיבה. הם
// נתחזקו בנפרד ולכן נסחפו — 18 מאכלים שהיו במסד לא היו מוכרים להילה בכלל.
// הבדיקה הזאת היא מה שמונע את הסחיפה הבאה: כל מאכל חדש ב-foodDB חייב להיות
// מזוהה גם על ידה, אחרת הוא ינחת בתור "לא מכירה" למרות שהקלוריות נכונות.
// ---------------------------------------------------------------------------
describe('הילה מכירה את כל מה שיש במסד', () => {
  it('אף מאכל מ-foodDB לא נוחת אצלה כלא-מזוהה', () => {
    const gaps = foods
      .filter(f => hilaReview(f.names[0] + ' 100 גרם בארוחת צהריים').unknown.length > 0)
      .map(f => `${f.id}: "${f.names[0]}"`);
    expect(gaps).toEqual([]);
  });

  it('רישום קצר ומזוהה מקבל תשובה — לא "קצר מדי"', () => {
    // "אסאדו 110 גרם" הוא 13 תווים. קודם השער בדק אורך בלבד והחזיר כלום.
    const r = hilaReview('אסאדו 110 גרם');
    expect(r.found).toContain('בשר אדום');
    expect(r.notes.join(' ')).not.toMatch(/קצרה מדי/);
    expect(hilaReview('ביצה').found).toContain('ביצים');
  });

  it('רישום קצר שלא זוהה בו כלום — עדיין "קצר מדי"', () => {
    expect(hilaReview('בלהבלה').notes.join(' ')).toMatch(/קצרה מדי/);
  });

  it("'שום' לא הופך את 'שומן' ואת 'שומשום' לירקות", () => {
    expect(hilaReview('חלב 3% שומן בבוקר').found).not.toContain('ירקות/סלט');
    expect(hilaReview('שומשום על הסלט').found).toContain('אגוזים/שקדים');
    expect(hilaReview('שומר ובצל בתנור').found).toContain('ירקות/סלט');   // שומר הוא ירק
  });
});

// ---------------------------------------------------------------------------
// התור של הילה, סבב 11.11: ארבעה פריטים שנחתו ב'לא מכירה' או נתפסו לא נכון.
// שלושה מהם היו מוכרים להילה ולא למסד — כלומר בדיקת הסחיפה חד-כיוונית:
// היא בודקת שכל מאכל במסד מוכר להילה, ולא שכל מה שהילה מזהה אפשר לתמחר.
// ---------------------------------------------------------------------------
describe('פריטים שנחתו בתור', () => {
  it("צ'דר ופרמזן הם גבינה צהובה, לא 'לא מכירה'", () => {
    expect(names("גבינת צ'דר 30 גרם")).toEqual(['גבינה צהובה']);
    expect(names('פרמזן 20 גרם')).toEqual(['גבינה צהובה']);
    expect(est("גבינת צ'דר 100 גרם").total.kcal).toBe(350);
  });

  it("'צלחת מרק' ללא שם המרק נופלת למרק ירקות, ורבע צלחת היא רבע", () => {
    expect(names('צלחת מרק')).toEqual(['מרק ירקות']);
    const full = est('צלחת מרק').total.kcal;
    expect(est('רבע צלחת מרק').total.kcal).toBe(Math.round(full * 0.25));
  });

  it('מרק עוף ומרק עדשים גוברים על הכינוי הכללי', () => {
    // 'מרק' בלבד הוא נפילה לאחור. שם ארוך יותר חייב לנצח אותו.
    expect(names('מרק עוף')).toEqual(['מרק עוף']);
    expect(names('מרק עדשים')).toEqual(['עדשים כתומות']);
  });

  it('ירקות שורש מאודים אינם סלט ואינם ירקות בתנור', () => {
    expect(names('ירקות שורש מאודים 200 גרם')).toEqual(['ירקות שורש מאודים']);
    // בלי שמן הם לא 95, ומבושלים הם לא 25.
    const k = est('ירקות שורש מאודים 100 גרם').total.kcal;
    expect(k).toBeGreaterThan(est('סלט ירקות 100 גרם').total.kcal);
    expect(k).toBeLessThan(est('ירקות בתנור 100 גרם').total.kcal);
  });

  it('תירס גמדי נספר ביחידות של 9 גרם', () => {
    expect(names('4 תירס גמדי')).toEqual(['תירס גמדי']);
    expect(est('4 תירס גמדי').total.kcal).toBe(Math.round(26 * 36 / 100));
  });

  it("'יוגורט' לבד הוא מולטי, והשמות המלאים גוברים עליו", () => {
    expect(names('יוגורט')).toEqual(['יוגורט מולטי']);
    expect(names('יוגורט יווני 200 גרם')).toEqual(['יוגורט יווני']);
    expect(names('יוגורט פרו')).toEqual(['יוגורט פרו']);
  });
});

describe('מגש פיצה שלם', () => {
  it('מגש אינו משולש — ההפרש הוא פי שמונה', () => {
    // בלי הפריט הזה "מגש פיצה" נתפס כ'פיצה' ונספר כמשולש בודד.
    expect(names('מגש פיצה')).toEqual(['מגש פיצה']);
    const tray = est('מגש פיצה').total.kcal;
    const slice = est('משולש פיצה').total.kcal;
    expect(tray).toBeGreaterThan(slice * 7);
  });

  it('חצי מגש הוא חצי', () => {
    expect(est('חצי מגש פיצה').total.kcal).toBe(Math.round(est('מגש פיצה').total.kcal / 2));
  });

  it('משולשים סופרים כמשולשים, והשם הארוך לא נבלע', () => {
    expect(est('4 משולשי פיצה').total.kcal).toBe(Math.round(266 * 4 * 125 / 100));
    expect(names('פיצה משפחתית')).toEqual(['מגש פיצה']);
    expect(names('פיצה')).toEqual(['משולש פיצה']);
  });
});

describe('פיצה לבנה נפוליטנית', () => {
  it('אינה מגש ואינה משולש — פיצה אישית שלמה', () => {
    expect(names('פיצה לבנה')).toEqual(['פיצה לבנה']);
    const w = est('פיצה לבנה').total.kcal;
    expect(w).toBeLessThan(est('מגש פיצה').total.kcal / 2);
    expect(w).toBeGreaterThan(est('משולש פיצה').total.kcal * 3);
  });

  it('בלי רוטב עגבניות — אפס סוכר חופשי', () => {
    // ההבדל המהותי מפיצה רגילה: בסיס ריקוטה/שמנת במקום רוטב.
    expect(est('פיצה לבנה').total.freeSugar).toBe(0);
    expect(est('משולש פיצה').total.freeSugar).toBeGreaterThan(0);
  });

  it('שומנית יותר מפיצה רגילה ל-100 גרם', () => {
    const per100 = (t: string, g: number) => est(`${t} ${g} גרם`).total;
    expect(per100('פיצה לבנה', 100).f).toBeGreaterThan(per100('פיצה', 100).f);
  });

  it("השם הארוך גובר, ו'פיצה' לבד נשארת משולש", () => {
    expect(names('פיצה פטריות')).toEqual(['פיצה לבנה']);
    expect(names('פיצה')).toEqual(['משולש פיצה']);
    // 'פיצה עם פטריות' לא יכול להיות כינוי: ' עם ' הוא מפריד ו-splitSegments
    // רץ לפני המטצ'ר. זה סעיף 2 בחוזה הפרסר, והבדיקה הקיימת תפסה את זה.
    expect(names('פיצה עם פטריות')).toContain('משולש פיצה');
  });
});

describe('משולש מהפיצה הלבנה', () => {
  it('שמונה משולשים הם פיצה שלמה', () => {
    // החלוקה היא 8, לא 6 — ספירת החיתוכים בצילום הייתה שגויה ואבי תיקן.
    // משקל הפיצה נגזר מהקוטר ולכן לא זז; רק גודל המשולש.
    expect(est('8 משולשי פיצה לבנה').total.kcal).toBe(est('פיצה לבנה').total.kcal);
  });

  it('שבעה משולשים — מה שאבי אכל ב-19.11', () => {
    expect(est('7 משולשי פיצה לבנה').total.kcal).toBe(1092);
  });

  it('הכינוי גובר גם על משולש פיצה רגיל וגם על פיצה לבנה שלמה', () => {
    expect(names('משולש פיצה לבנה')).toEqual(['משולש פיצה לבנה']);
    expect(names('משולש פיצה')).toEqual(['משולש פיצה']);
    expect(names('פיצה לבנה')).toEqual(['פיצה לבנה']);
  });
});

// ---------------------------------------------------------------------------
// הבאג של 19.11: "7 משולשים פיצה לבנה" החזיר 8,736 קק"ל. 'משולשים' לא היה
// כינוי, הפרסר התעלם ממנו, וה-7 הוכפל בפיצה שלמה. זו מחלקת השגיאה השלישית
// במלוא עוצמתה — המאכל זוהה נכון והכמות שיקרה — והיא לא מופיעה באף תור.
// שתי הגנות: נרמול צורות הרבים, וסף סבירות שתופס גם את מה שעוד לא נשבר.
// ---------------------------------------------------------------------------
describe('מילת מנה ברבים', () => {
  it('"משולשים" נספר כמשולשים, לא כפיצות שלמות', () => {
    expect(est('7 משולשים פיצה לבנה').total.kcal).toBe(1092);
    expect(names('7 משולשים פיצה לבנה')).toEqual(['משולש פיצה לבנה']);
  });

  it('כל שלוש הצורות מגיעות לאותו מספר', () => {
    const k = est('7 משולשי פיצה לבנה').total.kcal;
    expect(est('7 משולשים פיצה לבנה').total.kcal).toBe(k);
    expect(est('שבעה משולשים פיצה לבנה').total.kcal).toBe(k);
  });

  it('גם בפיצה הרגילה', () => {
    expect(est('4 משולשים פיצה').total.kcal).toBe(est('4 משולשי פיצה').total.kcal);
  });
});

describe('סף סבירות — ההגנה על מה שעוד לא נשבר', () => {
  it('שורה מעל הסף מסומנת לבדיקה', () => {
    // "7 פיצה לבנה" הוא ניסוח תקין שמשמעותו שבע פיצות שלמות. אולי זה נכון,
    // ואולי חסרה מילה. הסף לא מתקן — הוא שואל.
    const r = est('7 פיצה לבנה');
    expect(r.total.kcal).toBeGreaterThan(IMPLAUSIBLE_KCAL);
    expect(r.suspect).toHaveLength(1);
    expect(r.suspect[0]).toContain('פיצה לבנה');
  });

  it('ארוחה כבדה אך סבירה אינה מסומנת', () => {
    expect(est('7 משולשים פיצה לבנה').suspect).toEqual([]);
    expect(est('מגש פיצה').suspect).toEqual([]);   // 2,926 — גדול, אבל אמיתי
  });

  it('הסף הוא לשורה בודדת ולא לסך הארוחה', () => {
    // שני מגשים הם ארוחה (מוזרה), לא תקלה בפרסר. רק שורה יחידה חשודה.
    const r = est('מגש פיצה, מגש פיצה');
    expect(r.total.kcal).toBeGreaterThan(IMPLAUSIBLE_KCAL * 2);
    expect(r.suspect).toEqual([]);
  });

  it('שני התנאים נדרשים — קלוריות לבדן או מנות לבדן אינן מספיקות', () => {
    // מגש פיצה: 2,926 קק"ל אבל מנה אחת. לא חשוד.
    const tray = est('מגש פיצה').lines[0];
    expect(tray.macro[0]).toBeGreaterThan(IMPLAUSIBLE_KCAL);
    expect(tray.servings).toBeLessThan(IMPLAUSIBLE_SERVINGS);
    // עשר עגבניות: מכפיל גדול אבל קלוריות זניחות. גם לא חשוד.
    const tom = est('10 עגבניות');
    expect(tom.lines[0].servings).toBeGreaterThanOrEqual(IMPLAUSIBLE_SERVINGS);
    expect(tom.suspect).toEqual([]);
  });
});

describe('מנה מורכבת בולעת את מרכיביה', () => {
  it('"פיצה לבנה עם פטריות" אינו פיצה ועוד 100 גרם פטריות', () => {
    // ' עם ' הוא מפריד, ולכן זה הגיע כשתי שורות והפטריות נספרו פעמיים —
    // פעם בתוך הפיצה (60 גר' מתוך ה-480) ופעם כמנה בפני עצמה.
    const r = est('פיצה לבנה עם פטריות');
    expect(r.lines.map(l => l.name)).toEqual(['פיצה לבנה']);
    expect(r.total.kcal).toBe(est('פיצה לבנה').total.kcal);
  });

  it('גם בגרסת המשולשים, וגם עם הגבינות', () => {
    expect(est('7 משולשי פיצה לבנה עם פטריות').total.kcal).toBe(est('7 משולשי פיצה לבנה').total.kcal);
    expect(est('פיצה לבנה עם גבינה צהובה').total.kcal).toBe(est('פיצה לבנה').total.kcal);
  });

  it('פטריות לבדן עדיין נספרות', () => {
    expect(est('פטריות').total.kcal).toBe(22);
    expect(names('מרק ירקות עם פטריות')).toContain('פטריות');
  });

  it('"של" אינו חוצץ בין מילת המנה לשם', () => {
    // "7 משולשים של פיצה לבנה" נפל חזרה לפיצה שלמה — 8,736 קק"ל.
    expect(est('7 משולשים של פיצה לבנה').total.kcal).toBe(1092);
    expect(est('7 משולשים של פיצה לבנה').suspect).toEqual([]);
  });

  it('אין כינוי במסד שמכיל "של" — התנאי שמתיר להסיר אותו', () => {
    const bad = foods.flatMap(f => f.names).filter(n => /(^|\s)של(\s|$)/.test(n));
    expect(bad).toEqual([]);
  });
});

describe('לחמים תימניים', () => {
  it('קובנה היא השמנה מכולן — החמאה היא 40% מהקלוריות', () => {
    const k = est('קובנה 100 גרם').total;
    expect(k.kcal).toBe(355);
    expect(k.f).toBe(17);
    expect(est('קובנה 100 גרם').total.f).toBeGreaterThan(est('פיתה תימנית 100 גרם').total.f * 5);
  });

  it('לחוח הוא הרזה — קמח ומים, בלי שמן', () => {
    const l = est('לחוח 100 גרם').total;
    expect(l.kcal).toBe(190);
    expect(l.f).toBeLessThanOrEqual(1);   // 0.5 מעוגל כלפי מעלה בשורה
    // אצל הילה הוא סווג 'מאפה מלוח' עם 13 גר' שומן. זה היה שגוי בגדול.
    // ההשוואה מול קובנה ולא מול בורקס: בורקס אינו במסד (הוא מפתח אצל הילה
    // בלבד), ולכן est שלו הוא אפס וההשוואה הייתה חסרת משמעות.
    expect(l.f * 10).toBeLessThan(est('קובנה 100 גרם').total.f);
  });

  it('לחוח נספר ביחידות', () => {
    expect(est('2 לחוחים').total.kcal).toBe(380);
    expect(names('לחוח')).toEqual(['לחוח']);
  });

  it("'פיתה תימנית' גוברת על 'פיתה', והיא גדולה ממנה", () => {
    expect(names('פיתה תימנית')).toEqual(['פיתה תימנית']);
    expect(names('פיתה')).toEqual(['פיתה']);
    expect(est('פיתה תימנית').total.kcal).toBeGreaterThan(est('פיתה').total.kcal);
  });

  it('סלוף ולחם תימני הם אותו פריט', () => {
    const k = est('פיתה תימנית').total.kcal;
    expect(est('סלוף').total.kcal).toBe(k);
    expect(est('לחם תימני').total.kcal).toBe(k);
  });

  it('רק בקובנה יש סוכר מוסף', () => {
    expect(est('קובנה 150 גרם').total.freeSugar).toBeGreaterThan(0);
    expect(est('לחוח').total.freeSugar).toBe(0);
    expect(est('פיתה תימנית').total.freeSugar).toBe(0);
  });
});

describe('מלכודות כינוי אצל הילה', () => {
  const found = (t: string) => hilaReview(t + ' בארוחת בוקר').found;

  it('"סלוף" אינו בשר מעובד — הוא מכיל "לוף"', () => {
    expect(found('סלוף עם ביצה')).not.toContain('בשר מעובד');
    expect(found('סלוף עם ביצה')).toContain('לחם תימני רזה');
    expect(found('לוף בפיתה')).toContain('בשר מעובד');   // לוף אמיתי עדיין נתפס
  });

  it('"פיתה" אינה תה — היא מכילה "תה"', () => {
    expect(found('פיתה עם חומוס')).not.toContain('תה');
    expect(found('פיתה תימנית עם חומוס')).not.toContain('תה');
    expect(found('כוס תה')).toContain('תה');            // תה אמיתי עדיין נתפס
    expect(found('פיתה וכוס תה')).toContain('תה');      // ושניהם יחד
  });

  it('קובנה ולחוח מקבלים הערות שונות — זה כל העניין', () => {
    const k = hilaReview('קובנה בארוחת בוקר').notes.join(' ');
    const l = hilaReview('לחוח בארוחת בוקר').notes.join(' ');
    expect(k).toContain('מאפה חמאה');
    expect(l).toContain('קמח ומים');
    expect(k).not.toContain('קמח ומים');
  });

  it('הגרסאות התימניות לא נבלעות בקטגוריית הפחמימה הגנרית', () => {
    expect(found('פיתה תימנית')).not.toContain('פחמימה');
    expect(found('לחם תימני')).not.toContain('פחמימה');
    expect(found('פיתה רגילה')).toContain('פחמימה');
  });
});

describe("ג'ל דבש — התווית מול ארגון הבריאות", () => {
  it('מהתווית: 60 קק"ל ו-15 גרם סוכר בשקית', () => {
    const t = est("ג'ל דבש").total;
    expect(t.kcal).toBe(60);
    expect(t.c).toBe(16);
    expect(t.sugar).toBe(15);
  });

  it('⚠️ התווית אומרת "אפס מוסף" — והמסד סופר 15 חופשי', () => {
    // ב-FDA דבש שנמכר כדבש אינו "added sugar". לפי ארגון הבריאות הוא
    // סוכר חופשי במפורש. זה בדיוק ההבדל שהשדה freeSugar נבנה בשבילו.
    expect(est("ג'ל דבש").total.freeSugar).toBe(15);
  });

  it('שקית אחת היא יותר מחצי מהיעד היומי של סוכר חופשי', () => {
    expect(est("ג'ל דבש").total.freeSugar / 27).toBeGreaterThan(0.5);
  });

  it("'דבש' לבד נשאר כפית, והג'ל גובר עליו", () => {
    expect(names("ג'ל דבש")).toEqual(["ג'ל דבש"]);
    expect(names('ג׳ל דבש')).toEqual(["ג'ל דבש"]);
    expect(names('כפית דבש')).toEqual(['דבש']);
  });
});

describe('ארוחת ההמבורגר של אבי', () => {
  it('הזיגוג כבר בתוך הכנפיים — רוטב בנפרד אינו נספר פעמיים', () => {
    // הכנפיים במסד הן מזוגגות (8 גר' סוכר ל-100, כולו חופשי). רוטב
    // טריאקי כשורה נפרדת הוסיף 48 קק"ל ו-10 גר' סוכר חופשי שכבר נספרו.
    expect(est('6 כנפיים ברוטב טריאקי').total.kcal).toBe(est('6 כנפיים').total.kcal);
    expect(est('6 כנפיים ברוטב טריאקי').total.freeSugar).toBe(est('6 כנפיים').total.freeSugar);
  });

  it('רוטב טריאקי לבדו עדיין נספר', () => {
    expect(est('רוטב טריאקי 30 גרם').total.kcal).toBeGreaterThan(0);
  });

  it('קערית ציפס היא מנה, לא חופן', () => {
    expect(names('קערית ציפס')).toEqual(['קערית ציפס']);
    expect(est('קערית ציפס').total.kcal).toBe(est('ציפס 150 גרם').total.kcal);
    expect(est('קערית ציפס').total.kcal).toBeGreaterThan(est('ציפס').total.kcal * 2);
  });

  it('הארוחה המלאה מתפרקת לארבע שורות נכונות', () => {
    const r = est('המבורגר 250 גרם, לחמנייה, קערית ציפס, 6 כנפיים');
    expect(r.lines.map(l => l.name)).toEqual(['המבורגר', 'לחמנייה', 'קערית ציפס', 'כנפיים']);
    expect(r.suspect).toEqual([]);
  });
});

describe('נס קפה בריסטה', () => {
  it('"בריסטה" הוא קפה שחור — שם קו מוצר, לא תערובת ממותקת', () => {
    expect(names('כוס קפה בריסטה')).toEqual(['קפה שחור']);
    expect(est('כוס קפה בריסטה').total.freeSugar).toBe(0);
  });

  it('הכיסוי מלא, ולכן זו כבר לא התרעת שווא בתור', () => {
    const q = [{ date: '2026-12-05', text: 'כוס קפה בריסטה' }] as never;
    expect(partialMatches(q, foods).some(p => p.text.includes('בריסטה'))).toBe(false);
  });

  it('נס עם חלב עדיין גובר — השם הארוך לא נבלע', () => {
    expect(names('נס קפה בחלב')).toEqual(['קפה בחלב']);
    expect(names('נס קפה')).toEqual(['קפה שחור']);
  });
});

describe('עגבניות שרי וזיתים', () => {
  it('שרי נספרת כ-15 גרם, לא כעגבנייה של 120', () => {
    expect(names('15 עגבניות שרי')).toEqual(['עגבניות שרי']);
    const kcal = est('15 עגבניות שרי').total.kcal;
    expect(kcal).toBeGreaterThan(30);
    expect(kcal).toBeLessThan(50); // לפני התיקון: 324
  });

  it('עגבנייה רגילה לא נבלעת ע"י שרי', () => {
    expect(names('עגבנייה')).toEqual(['עגבנייה']);
    expect(est('עגבנייה').total.kcal).toBe(22); // 120 גרם, מעוגל
  });

  it('זיתים נכנסו למסד — לא עוד תור "לא ידוע"', () => {
    expect(names('18 זיתי קלמטה')).toEqual(['זיתי קלמטה']);
    const q = [{ date: '2026-09-06', text: '18 זיתי קלמטה' }] as never;
    expect(unknownFoods(q, foods)).toEqual([]);
  });

  it("'זית' לא חוטף את 'שמן זית' — הארוך גובר", () => {
    expect(names('כף שמן זית')).toEqual(['שמן זית']);
  });
});

describe('תור המסד 25.12', () => {
  it("קערת צ'יפס בגרש היא מנה, לא 10 חתיכות", () => {
    expect(names("קערת צ'יפס")).toEqual(['קערית ציפס']);
    expect(est("קערת צ'יפס").total.kcal).toBe(est('קערית ציפס').total.kcal);
  });

  it('"ירקות קלויים" הם ירקות בתנור, לא סלט חי', () => {
    expect(names('ירקות קלויים')).toEqual(['ירקות בתנור']);
  });

  it('מלאווח, זום, זעתר, סחלב ומלפפון חמוץ נכנסו', () => {
    expect(names('150 גרם מלוואח')).toEqual(['מלאווח']);
    expect(names('2 קעריות זום')).toEqual(['מרק זום']);
    expect(names('זעתר')).toEqual(['זעתר']);
    expect(names('מלפפון חמוץ')).toEqual(['מלפפון חמוץ']);
  });

  it("'סחלב' גובר על 'חלב' — הארוך ראשון", () => {
    expect(names('סחלב חם')).toEqual(['סחלב']);
    expect(names('כוס חלב')).toEqual(['חלב']);
  });

  it('מיץ נספר כסוכר חופשי, ולא כפרי שלם', () => {
    expect(names('כוס מיץ תפוזים')).toEqual(['מיץ תפוזים']);
    const e = est('כוס מיץ תפוזים');
    expect(e.total.freeSugar).toBeGreaterThan(15);
    expect(names('תפוז')).toEqual(['תפוז']);
  });

  it('"חביתה משלוש ביצים" סופר שלוש — 34 רשומות ביומן תלויות בזה', () => {
    expect(est('חביתה משלוש ביצים').total.kcal).toBe(est('שלוש ביצים').total.kcal);
    expect(est('חביתה משתי ביצים').total.kcal).toBeLessThan(est('חביתה משלוש ביצים').total.kcal);
  });
});

describe('לחם כוסמין — תווית אנג׳ל', () => {
  it('"לחם כוסמין" מקבל את התווית, לא את הלחם הגנרי', () => {
    expect(names('שתי פרוסות לחם כוסמין')).toEqual(['פרוסת לחם כוסמין']);
    expect(names('שתי פרוסות לחם')).toEqual(['פרוסת לחם']);
  });

  it('ללא תוספת סוכר — אפס סוכר חופשי', () => {
    expect(est('שתי פרוסות לחם כוסמין').total.freeSugar).toBe(0);
    expect(est('שתי פרוסות לחם').total.freeSugar).toBeGreaterThan(0);
  });

  it('הפרוסה גדולה מהגנרית, ולכן המנה כבדה יותר למרות שהלחם רזה יותר', () => {
    expect(est('שתי פרוסות לחם כוסמין').total.kcal)
      .toBeGreaterThan(est('שתי פרוסות לחם').total.kcal);
    expect(est('שתי פרוסות לחם כוסמין').total.fiber).toBeCloseTo(6.2, 0); // 6.2 לכל 100 גר', מעוגל
  });
});
