// מסד תזונה אישי — ערכים אמיתיים פר-100-גרם (מקור: Open Food Facts / USDA / תווית),
// זיהוי כמויות מהטקסט החופשי, ותחשיב קלורי מדויק. הטבלה מקומית, מסתנכרנת, וגדלה (שלב 2 — ברקוד).
//
// ====================================================================
// חוזה הפרסר — לקרוא לפני הוספת כינוי. חמש מלכודות, כולן התממשו בפועל.
// ====================================================================
//
// 1. כינוי קצר יושב בתוך מילה אחרת. ההתאמה היא לפי הכלה, וזה בכוונה — כך
//    'קישוא' תופס 'קישואים'. לכן אי אפשר לדרוש גבול מילה, וכל כינוי בן 2-3
//    אותיות מסוכן: 'שוק' בתוך 'שוקולד', 'דג' בתוך 'דגנים', 'תה' בתוך 'פיתה',
//    'חלב' בתוך 'חלבון'. לאחרון יש חריג ב-ALIAS_TRAPS; לשאר — פשוט לא להוסיף.
//
// 2. כינוי שמכיל מפריד לא ייתפס לעולם. splitSegments רץ לפני המטצ'ר, אז כינוי
//    עם פסיק, נקודה, וא"ו חיבור או ' עם ' הוא קוד מת בלי שום סימן חיצוני.
//    הבדיקה "אף כינוי אינו מכיל מפריד" כבר תפסה שלושה כאלה.
//
// 3. שם מורכב חייב להיות ארוך מהשם הבלוע בתוכו — המטצ'ר בוחר את הארוך ביותר.
//    בלי הכינוי 'עוגיות שוקולד' נתפסים גם 'עוגיות' וגם 'שוקולד', ונוספת חפיסה
//    שלמה שלא הייתה שם.
//
// 4. names[0] הוא שם התצוגה: הצורה הכללית ('עוגיות'), לא הכינוי הארוך.
//
// 5. ערכים ממותגים לא ממציאים. בלי תווית — הפריט נשאר בתור. מספר שגוי במסד
//    גרוע ממאכל חסר, כי הוא שקט.
//
// שני תורים, והשני מסוכן יותר: unknownFoods מוצא מה שלא נתפס כלל;
// partialMatches מוצא מה שנתפס לא נכון, וזה לא מופיע באף מקום אחר.
// partialMatches הוא רשימה לבדיקה בשיקול דעת ולא התרעה למשתמש — הוא מכיל
// התרעות שווא במכוון (ראו התיעוד שלו למטה).
//
// הערכים הם לדג/בשר נא, כמו USDA. הריפו ציבורי: אפס נתוני בריאות אישיים
// בקוד, בבדיקות או בהודעות קומיט.

export interface FoodItem {
  id: string;
  names: string[];                              // כינויים בעברית — התאמה לפי הכלה; הכי ספציפי מנצח
  per100: [number, number, number, number];     // קק"ל, חלבון, פחמ', שומן — פר 100 גר' (או 100 מ"ל למשקאות)
  sugar: number;                                 // סוכר כולל (גר' ל-100) — חלק מהפחמימות, לא תוספת להן
  fluid: number;                                 // מ"ל נוזל ל-100 גר' — רק משקאות ומרקים.
  //   תה וקפה נספרים במלואם: הרעיון שקפאין מייבש בצריכה רגילה אינו נכון,
  //   והם נוזל לכל דבר. מאכל מוצק הוא 0 גם כשיש בו מים — מלפפון אינו שתייה.
  freeSugar: number;                             // מתוכו חופשי: מוסף, דבש ומיץ. לפי ארגון הבריאות
  //   סוכר של פרי שלם, ירק, חלב ופרי מיובש אינו חופשי. זו ההבחנה שקובעת:
  //   תמר וקולה נראים זהים ב-sugar, ורק כאן הם נפרדים.
  fiber: number;                                 // סיבים (גר' ל-100) — גם הם חלק מהפחמימות
  // השניים חובה ולא אופציונליים בכוונה: כך הקומפיילר מכריח כל מאכל חדש להצהיר
  // עליהם. ערך חסר שנקרא כאפס הוא בדיוק הטעות השקטה שהמסד הזה נלחם בה.
  unit: 'g' | 'unit';                            // g = גרמים; unit = יחידה בדידה (ביצה/פיתה/כף/כוס)
  unitGrams?: number;                            // גרם ליחידה (לפריטי unit) — למתמטיקה ולתצוגה
  unitLabel?: string;                            // תווית יחידה: 'יח' | 'כף' | 'כוס' | 'פרוסה'
  def: number;                                   // כמות ברירת-מחדל כשלא נכתב מספר (גרם ל-g; יחידות ל-unit)
  gout?: 'high' | 'ok';                          // דגל גאוט להערת הילה
  src?: string;                                  // 'OFF' | 'USDA' | 'תווית' | 'הערכה'
  includes?: string[];                           // מזהי מאכלים שכבר ספורים בתוך המנה הזו.
  //   ' עם ' הוא מפריד, ולכן "פיצה לבנה עם פטריות" מגיע כשתי שורות נפרדות
  //   והפטריות נספרות פעמיים. מי שמופיע כאן מוסר כששורת המנה המורכבת קיימת.
}

// ~35 הקבועים של אבי. ערכים ממותגים ששלפנו מ-OFF מסומנים; השאר USDA/תווית מבוססים.
export const SEED_FOODS: FoodItem[] = [
  // ---- חלבון / חלב ----
  { id: 'pro', names: ['יוגורט פרו'], per100: [59, 9, 4, 1], sugar: 3.4, freeSugar: 1.5, fluid: 0, fiber: 0, unit: 'g', def: 200, gout: 'ok', src: 'תווית' }, // לא 'פרו' בודד — מתנגש עם "פרוסות"
  { id: 'ski', names: ['גבינת סקי', 'סקי'], per100: [100, 6, 5, 5], sugar: 4, freeSugar: 0, fluid: 0, fiber: 0, unit: 'g', def: 150, gout: 'ok', src: 'הערכה' },
  { id: 'cottage', names: ['קוטג'], per100: [95, 11, 1.5, 5], sugar: 1.5, freeSugar: 0, fluid: 0, fiber: 0, unit: 'g', def: 125, gout: 'ok', src: 'OFF' },
  { id: 'white5', names: ['גבינה לבנה', 'לבנה 5', 'לבנה 3', 'לבנה 9', 'גבינה רזה', 'גבינה 5', 'גבינה 3', 'גבינה 9', 'גבינה'], per100: [98, 9, 4.3, 5], sugar: 4, freeSugar: 0, fluid: 0, fiber: 0, unit: 'g', def: 100, gout: 'ok', src: 'OFF' },
  { id: 'bulgarit', names: ['גבינה בולגרית', 'גבינה צפתית', 'בולגרית', 'פטה', 'צפתית', 'פטא'], per100: [130, 11, 2, 9], sugar: 2, freeSugar: 0, fluid: 0, fiber: 0, unit: 'g', def: 50, gout: 'ok', src: 'תווית' },
  { id: 'yellow', names: ['גבינה צהובה', 'צהובה', 'עמק', 'גאודה', 'מוצרלה', 'קשקבל', "גבינת צ'דר", "צ'דר", 'צדר', 'פרמזן'], per100: [350, 25, 1, 27], sugar: 1, freeSugar: 0, fluid: 0, fiber: 0, unit: 'g', def: 30, gout: 'ok', src: 'USDA' },
  { id: 'egg', names: ['ביצה', 'ביצים', 'חביתה', 'אומלט'], per100: [143, 13, 0.7, 10], sugar: 0, freeSugar: 0, fluid: 0, fiber: 0, unit: 'unit', unitGrams: 50, unitLabel: 'ביצה', def: 2, gout: 'ok', src: 'USDA' },
  // אבי ביקש גמישות: סלמון ושוקולד הם חלק מהתוכנית, לא חריגה ממנה — אז הם במאגר
  { id: 'salmon', names: ['סלמון'], per100: [208, 22, 0, 13], sugar: 0, freeSugar: 0, fluid: 0, fiber: 0, unit: 'g', def: 150, gout: 'ok', src: 'USDA' },
  // מוליפופ (מהתווית שאבי צילם): סוכריה 8.3 גר' = 25 קק"ל · 6 פחמ' · 10 מ"ג קפאין
  { id: 'lollipop', names: ['סוכריה על מקל', 'סוכרייה על מקל', 'מוליפופ', 'mollipop'], per100: [301, 0, 72, 0], sugar: 72, freeSugar: 72, fluid: 0, fiber: 0, unit: 'unit', unitGrams: 8.3, unitLabel: 'סוכריה', def: 1, gout: 'ok', src: 'תווית' },
  { id: 'darkchoc', names: ['שוקולד מריר'], per100: [598, 7.8, 46, 43], sugar: 24, freeSugar: 24, fluid: 0, fiber: 11, unit: 'g', def: 25, src: 'USDA' },
  { id: 'choc', names: ['שוקולד חלב', 'שוקולד'], per100: [535, 7.6, 59, 30], sugar: 52, freeSugar: 52, fluid: 0, fiber: 3.4, unit: 'g', def: 25, src: 'USDA' },
  // מזונות נפח — הרבה שובע במעט קלוריות, הפתרון לרעב שמוביל לשטויות
  { id: 'vegsoup', names: ['מרק ירקות', 'מרק צח', 'צלחת מרק', 'קערת מרק', 'מרק'], per100: [35, 1.5, 6, 0.8], sugar: 2.5, freeSugar: 0, fluid: 90, fiber: 1.2, unit: 'g', def: 300, gout: 'ok', src: 'הערכה' },
  { id: 'popcorn', names: ['פופקורן'], per100: [387, 13, 78, 4], sugar: 0.5, freeSugar: 0, fluid: 0, fiber: 15, unit: 'g', def: 30, src: 'USDA' },
  { id: 'tuna', names: ['טונה'], per100: [116, 26, 0, 1], sugar: 0, freeSugar: 0, fluid: 0, fiber: 0, unit: 'g', def: 100, gout: 'ok', src: 'USDA' },
  // אמנון (טילפיה) — היחס הטוב ביותר במסד: 4.8 קק"ל לכל גרם חלבון, טוב מחזה עוף
  // ומאבקת חלבון. פורינים נמוכים-בינוניים, בניגוד לסרדינים/אנשובי. ערכים לדג נא,
  // כמו שאר המסד. פילה 'נתח גדול 7-9' (אונקיות) = ~200-255 גרם.
  { id: 'tilapia', names: ['פילה אמנון', 'אמנון', 'טילפיה', 'מושט'], per100: [96, 20, 0, 1.7], sugar: 0, freeSugar: 0, fluid: 0, fiber: 0, unit: 'g', def: 200, gout: 'ok', src: 'USDA' },
  // דגים לבנים נפוצים — כדי שלא ייפלו לתור של הילה. אין כינוי 'דג' בודד:
  // הוא תת-מחרוזת של 'דגנים'.
  { id: 'whitefish', names: ['פילה דג', 'דג לבן', 'דניס', 'לברק', 'בורי', 'מוסר ים'], per100: [110, 20, 0, 3], sugar: 0, freeSugar: 0, fluid: 0, fiber: 0, unit: 'g', def: 200, gout: 'ok', src: 'USDA' },
  { id: 'chicken', names: ['חזה עוף', 'עוף', 'פרגיות', 'פרגית', 'פרגי', 'שניצל'], per100: [165, 31, 0, 3.6], sugar: 0, freeSugar: 0, fluid: 0, fiber: 0, unit: 'g', def: 150, gout: 'ok', src: 'USDA' },
  // ירך/שוק/כרעיים עם העור — פי ~1.4 קלוריות מחזה. 'ירך עוף' ארוך מ'עוף' ולכן גובר במטצ'ר.
  // אין כינוי 'שוק' בודד: הוא תת-מחרוזת של 'שוקולד'.
  // פולקע = שוק עוף ('ההליקופטר') — הקטן, לא הכרע השלמה. שוק טיפוסי נותן
  // 70-85 גרם בשר+עור מבושל בלי העצם; 75 הוא האמצע.
  // נקניקיית עוף/הודו — לא נתח עוף. בלי זה "4 נקניקיות פרגית" נספר כ-600 גרם חזה.
  { id: 'sausage', names: ['נקניקיות', 'נקניקייה', 'נקניקיה', 'נקניק', 'נקניקיות פרגית', 'נקניקיות עוף', 'נקניקיות הודו'], per100: [250, 14, 2, 21], sugar: 2, freeSugar: 1, fluid: 0, fiber: 0, unit: 'unit', unitGrams: 50, unitLabel: 'יח', def: 2, gout: 'high', src: 'USDA' },
  // מרק עוף הוא ציר עם ירקות, לא 150 גרם חזה.
  { id: 'chickensoup', names: ['מרק עוף', 'ציר עוף', 'מרק קניידלך'], per100: [40, 3, 3, 1.5], sugar: 1, freeSugar: 0, fluid: 90, fiber: 0.5, unit: 'g', def: 300, gout: 'ok', src: 'USDA' },
  { id: 'drumstick', names: ['פולקע', 'פולקעס', 'פולקה'], per100: [216, 27, 0, 11], sugar: 0, freeSugar: 0, fluid: 0, fiber: 0, unit: 'unit', unitGrams: 75, unitLabel: 'יח', def: 2, gout: 'ok', src: 'USDA' },
  { id: 'chicken_thigh', names: ['ירך עוף', 'ירכיים', 'ירך', 'שוק עוף', 'שוקיים', 'כרעיים', 'כרעי עוף', 'כרעי', 'כרע עוף', 'כרע', 'רביע עוף', 'עוף בתנור', 'עוף צלוי', 'עוף אפוי'], per100: [232, 23, 0, 15], sugar: 0, freeSugar: 0, fluid: 0, fiber: 0, unit: 'g', def: 150, gout: 'ok', src: 'USDA' },
  { id: 'whey', names: ['אבקת חלבון', 'שייק חלבון', 'וויי', 'פרוטאין', 'סקופ'], per100: [380, 75, 8, 6], sugar: 8, freeSugar: 8, fluid: 0, fiber: 0, unit: 'unit', unitGrams: 30, unitLabel: 'מנה', def: 1, gout: 'ok', src: 'תווית' },
  // משקה חלבון מוכן (מולר פרוטאין וכו', 1.5% שומן): בקבוק 400 מ"ל = 25 גר' חלבון. per100 = פר 100 מ"ל, הערכה.
  { id: 'proteindrink', names: ['משקה חלבון', 'מולר פרוטאין', 'müller protein'], per100: [51, 6.3, 3, 1.5], sugar: 2, freeSugar: 2, fluid: 90, fiber: 0, unit: 'unit', unitGrams: 400, unitLabel: 'בקבוק', def: 1, gout: 'ok', src: 'הערכה' },
  // ---- חלבון זול ודל-פורינים (הפתרון לשילוב גאוט + תקציב) ----
  // קטניות: הפורינים הצמחיים אינם מעלים סיכון גאוט, והחלבון הזול ביותר לשקל.
  { id: 'lentils', names: ['עדשים כתומות', 'עדשים', 'מרק עדשים'], per100: [116, 9, 20, 0.4], sugar: 1.8, freeSugar: 0, fluid: 0, fiber: 8, unit: 'g', def: 200, gout: 'ok', src: 'USDA' }, // מבושל
  // מהתווית (יחין, גרגירי חומוס בקופסה) — ל-100 גרם מסונן. היה כאן ערך USDA
  // של חומוס מבושל מיבש, 164 ל-100 גרם: המשומר לח יותר ב-25%, ועל קופסה
  // שלמה זה הפרש של 92 קק"ל. קופסה = 280 גרם מסונן (21 גרם חלבון חלקי 7.5).
  // פורינים צמחיים — לא מעלים גאוט. פרווה, ולכן עובד גם אחרי ארוחה בשרית.
  { id: 'chickpeas', names: ['גרגרי חומוס', 'חומוס גרגרים', 'גרגירי חומוס'], per100: [131, 7.5, 19, 1.9], sugar: 0, freeSugar: 0, fluid: 0, fiber: 4.1, unit: 'g', def: 150, gout: 'ok', src: 'תווית' },
  { id: 'edamame', names: ['אדממה'], per100: [121, 12, 9, 5], sugar: 2.2, freeSugar: 0, fluid: 0, fiber: 5, unit: 'g', def: 100, gout: 'ok', src: 'USDA' },
  { id: 'tofu', names: ['טופו'], per100: [76, 8, 1.9, 4.8], sugar: 0.6, freeSugar: 0, fluid: 0, fiber: 0.3, unit: 'g', def: 150, gout: 'ok', src: 'USDA' },
  { id: 'turkey', names: ['חזה הודו', 'שניצל הודו', 'הודו'], per100: [135, 29, 0, 1], sugar: 0, freeSugar: 0, fluid: 0, fiber: 0, unit: 'g', def: 150, gout: 'ok', src: 'USDA' },
  { id: 'milk', names: ['חלב'], per100: [60, 3.4, 4.7, 3.3], sugar: 4.7, freeSugar: 0, fluid: 90, fiber: 0, unit: 'unit', unitGrams: 240, unitLabel: 'כוס', def: 1, gout: 'ok', src: 'USDA' },
  { id: 'milk1', names: ['חלב 1%', 'חלב דל שומן', 'חלב רזה'], per100: [42, 3.4, 5, 1], sugar: 5, freeSugar: 0, fluid: 90, fiber: 0, unit: 'unit', unitGrams: 240, unitLabel: 'כוס', def: 1, gout: 'ok', src: 'USDA' },
  // תחליפי חלב: חלב סויה הוא היחיד עם חלבון אמיתי. 'חלב שקדים' ארוך מ'שקדים' ולכן גובר.
  { id: 'soymilk', names: ['חלב סויה', 'סויה'], per100: [33, 2.9, 1.5, 1.8], sugar: 1, freeSugar: 0, fluid: 90, fiber: 0.4, unit: 'unit', unitGrams: 240, unitLabel: 'כוס', def: 1, gout: 'ok', src: 'USDA' },
  { id: 'almondmilk', names: ['חלב שקדים', 'חלב שיבולת שועל', 'חלב קוקוס'], per100: [20, 0.6, 1.5, 1.4], sugar: 1, freeSugar: 0, fluid: 90, fiber: 0.3, unit: 'unit', unitGrams: 240, unitLabel: 'כוס', def: 1, gout: 'ok', src: 'USDA' },
  { id: 'ricotta', names: ['ריקוטה'], per100: [138, 11, 5, 8], sugar: 5, freeSugar: 0, fluid: 0, fiber: 0, unit: 'g', def: 100, gout: 'ok', src: 'USDA' },
  // זרעים: מקור שומן וסיבים, לא מקור חלבון. ~30 קק"ל לכל גרם חלבון — גרוע מחמאת בוטנים.
  { id: 'chia', names: ['זרעי צ\'יה', 'זרעי צ׳יה', 'צ\'יה', 'צ׳יה', 'צייה'], per100: [486, 16.5, 42, 31], sugar: 0, freeSugar: 0, fluid: 0, fiber: 34, unit: 'unit', unitGrams: 12, unitLabel: 'כף', def: 1, gout: 'ok', src: 'USDA' },
  { id: 'flax', names: ['זרעי פשתן', 'פשתן'], per100: [534, 18, 29, 42], sugar: 1.6, freeSugar: 0, fluid: 0, fiber: 27, unit: 'unit', unitGrams: 10, unitLabel: 'כף', def: 1, gout: 'ok', src: 'USDA' },
  { id: 'hempseed', names: ['זרעי המפ', 'זרעי קנבוס', 'המפ'], per100: [553, 32, 8.7, 49], sugar: 1.5, freeSugar: 0, fluid: 0, fiber: 4, unit: 'unit', unitGrams: 10, unitLabel: 'כף', def: 1, gout: 'ok', src: 'USDA' },
  { id: 'cocoa', names: ['אבקת קקאו', 'קקאו'], per100: [228, 20, 58, 14], sugar: 1.8, freeSugar: 0, fluid: 0, fiber: 33, unit: 'unit', unitGrams: 5, unitLabel: 'כפית', def: 1, gout: 'ok', src: 'USDA' },
  { id: 'silkentofu', names: ['טופו משי'], per100: [55, 5, 2, 3], sugar: 0.6, freeSugar: 0, fluid: 0, fiber: 0.2, unit: 'g', def: 100, gout: 'ok', src: 'USDA' },
  // שייק חלבון ביתי: 250 ג' קוטג' + 150 מ"ל חלב 3% + כף חמאת בוטנים + כפית קקאו
  // = 433 קק"ל · 38 ח'. הבסיס היה סקיר (353 קק"ל), אבל סקיר לא קיים במדף.
  // קוטג' מנצח את כל מה שכן קיים: 8.6 קק"ל לגרם חלבון מול 11.7 ביווני 6.5%
  // ומול מחיר כפול בפרו. חלב רגיל ולא 1%: ההפרש 27 קק"ל בלבד.
  // הכינוי ארוך מ'שייק חלבון' (שהוא אבקת ווי) ולכן גובר — אחרת נספר כסקופ אבקה.
  { id: 'homeshake', names: ['שייק חלבון ביתי', 'משקה חלבון ביתי', 'שייק ביתי', 'השייק שלי'], per100: [103, 9, 4, 6.4], sugar: 3.5, freeSugar: 0, fluid: 80, fiber: 1, unit: 'unit', unitGrams: 421, unitLabel: 'כוס', def: 1, gout: 'ok', src: 'הערכה' },
  // 'סלט יווני' הכיל גם 'סלט' וגם 'יווני' — ונספר כסלט ועוד 150 ג' יוגורט יווני,
  // 95 קק"ל ו-17 גרם חלבון שלא היו שם. ירקות + פטה, בלי רוטב.
  // סלטי מסעדה שנפלו ל'סלט ירקות' של 50 קק"ל. שם הסלט חייב להיות ארוך מ'סלט',
  // אחרת צלחת של 550 נספרת כקערת ירקות — המאכל "זוהה", פשוט לא הנכון.
  // הוינגרט הוא המרכיב הגדול בכולם: 150-200 קק"ל שלא נראים בצלחת.
  { id: 'salad_nicoise', names: ['סלט ניסואז', 'ניסואז'], per100: [145, 9, 8, 9], sugar: 2, freeSugar: 0, fluid: 0, fiber: 2, unit: 'unit', unitGrams: 380, unitLabel: 'מנה', def: 1, gout: 'ok', src: 'הערכה' },
  // רוטב קיסר הוא מיונז, והקרוטונים לחם מטוגן. החלבון כמעט אפסי.
  { id: 'salad_caesar', names: ['סלט קיסר', 'סלט הקיסרים'], per100: [193, 4, 10, 15], sugar: 2, freeSugar: 1, fluid: 0, fiber: 1.5, unit: 'unit', unitGrams: 300, unitLabel: 'מנה', def: 1, gout: 'ok', src: 'הערכה' },
  // חציל קלוי סופג שמן, והבולגרית מוסיפה שומן ומלח. 'סלט ים תיכוני' ארוך
  // מ'ים תיכוני' (היוגורט) ולכן גובר עליו.
  { id: 'salad_med', names: ['סלט ים תיכוני'], per100: [163, 4.5, 11, 11], sugar: 4, freeSugar: 1, fluid: 0, fiber: 3.5, unit: 'unit', unitGrams: 400, unitLabel: 'מנה', def: 1, gout: 'ok', src: 'הערכה' },
  { id: 'greeksalad', names: ['סלט יווני'], per100: [95, 4, 4, 7], sugar: 2.5, freeSugar: 0, fluid: 0, fiber: 1.5, unit: 'g', def: 250, gout: 'ok', src: 'הערכה' },
  // סקיר 0.2% לא קיים במדף שאבי קונה בו. הכינוי 'יוגורט יווני' הועבר מכאן
  // לפריט ה-6.5%, כי זה מה שבמקרר: עד עכשיו כל "יוגורט יווני" נספר 63 במקום
  // 117 — חסר של 54 ל-100 גרם, ובמנה של 250 זה 135 שנעלמו בשקט.
  { id: 'skyr', names: ['סקיר'], per100: [63, 11, 4, 0.2], sugar: 4, freeSugar: 0, fluid: 0, fiber: 0, unit: 'g', def: 150, gout: 'ok', src: 'תווית' },
  // מהתווית שאבי צילם (גד): יוגורט ים תיכוני מחלב בקר מלא 6.5% שומן.
  // חלבון מצוין (10 ג'), אבל השומן מכפיל את הקלוריות מול יווני 0%:
  // 11.7 קק"ל לגרם חלבון מול 5.7. פריט נפרד — אסור שייבלע לתוך 'יוגורט יווני'.
  // מנה 200 ג' = 7 כפות (27.5 ג' בכף). אין כינוי 'יוגורט יווני 6.5':
  // הנקודה ב-6.5 היא מפריד, והכינוי לא היה נתפס לעולם.
  { id: 'greekfull', names: ['יוגורט יווני', 'יוגורט ים תיכוני', 'ים תיכוני', 'יוגורט מלא', 'יוגורט שמן', 'יווני'], per100: [117, 10, 4.5, 6.5], sugar: 4.5, freeSugar: 0, fluid: 0, fiber: 0, unit: 'g', def: 200, gout: 'ok', src: 'תווית' },
  // שייק פירות על טחינה, לכוס אחת. הקנקן: חצי כוס טחינה (120 ג'), 4 בננות,
  // 4 תמרים ומים — 1231 קק"ל ל-4 כוסות, כלומר 308 ו-6.5 ח' לכוס.
  // חצי כוס טחינה מתחלקת ל-2 כפות בכוס, והן 179 מתוך 308: 58% מהמשקה הוא
  // טחינה, וכף אחת פחות או יותר מזיזה 90 לכוס. הפירות הם המרכיב הקטן.
  // 47 קק"ל לגרם חלבון — הגרוע במסד למשקה. זה משקה שומן, לא משקה חלבון:
  // על בסיס מים אין כאן חלבון כמעט, והטחינה לא מספקת אותו.
  // 'שייק פירות' הוא השם שאבי משתמש בו, ולכן הוא הכינוי הראשי. יש לו חריג
  // ב-ALIAS_TRAPS מול "שייק פירות יער", שהוא גרסה בתפריט ולא המשקה הזה.
  { id: 'tahinishake', names: ['שייק פירות', 'שייק טחינה', 'שייק פירות טחינה', 'שייק פירות על בסיס טחינה', 'שייק פירות על טחינה', 'שייק על טחינה'], per100: [123, 2.6, 15.9, 6.6], sugar: 11, freeSugar: 0, fluid: 85, fiber: 2.5, unit: 'unit', unitGrams: 250, unitLabel: 'כוס', def: 1, gout: 'ok', src: 'הערכה' },
  { id: 'shakshuka', names: ['שקשוקה'], per100: [95, 6, 4, 6], sugar: 2.5, freeSugar: 0, fluid: 0, fiber: 1.5, unit: 'g', def: 250, gout: 'ok', src: 'הערכה' },
  { id: 'steak', names: ['סטייק', 'סטיק', 'אנטריקוט', 'בשר בקר', 'בקר'], per100: [271, 25, 0, 19], sugar: 0, freeSugar: 0, fluid: 0, fiber: 0, unit: 'g', def: 150, gout: 'high', src: 'USDA' },
  // קבב = בשר אדום → דגל גאוט. 'קבבונים' חייב להיות כינוי נפרד: 'קבבון' נגמר בנו"ן סופית
  // ולכן אינו תת-מחרוזת של 'קבבונים'. קבבון טיפוסי ~50 ג' מבושל.
  // אסאדו/שפונדרה — צלע קצרה, הנתח השמן ביותר על הצלחת. 'צלעות בקר' ארוך
  // מ'בקר' ולכן גובר, אחרת הוא נספר כסטייק רזה יותר ב-90 קק"ל ל-100 גרם.
  // פורינים גבוהים כמו כל בקר, ועם שומן רווי כפול מאנטריקוט.
  { id: 'shortrib', names: ['אסאדו', 'שפונדרה', 'צלעות בקר', 'צלעות קצרות', 'פלאנקן'], per100: [360, 15, 0, 33], sugar: 0, freeSugar: 0, fluid: 0, fiber: 0, unit: 'g', def: 150, gout: 'high', src: 'USDA' },
  // כנפיים מזוגגות במסעדה — טריאקי, צ'ילי מתוק או ברביקיו. כנף קטנה היא 28 גר'
  // כולל עצם. הזיגוג הוא סירופ סוכר: 8 גר' ל-100, כולו חופשי, וזה מה שמבדיל
  // אותן מכל עוף אחר במסד. 'כנפי עוף' ארוך מ'עוף' ולכן גובר.
  { id: 'wings', names: ['כנפיים', 'כנפי עוף', 'כנפיים בטריאקי', 'כנפי עוף בטריאקי', 'כנף עוף'], per100: [300, 24, 8, 19], sugar: 8, freeSugar: 8, fluid: 0, fiber: 0, unit: 'unit', unitGrams: 28, unitLabel: 'יח', def: 6, gout: 'ok', src: 'הערכה', includes: ['bbqsauce'] },
  { id: 'kebab', names: ['קבבונים', 'קבבון', 'קבב'], per100: [265, 17, 3, 21], sugar: 1, freeSugar: 0.5, fluid: 0, fiber: 0.2, unit: 'unit', unitGrams: 50, unitLabel: 'יח', def: 2, gout: 'high', src: 'USDA' },
  // גרסת עוף/הודו — בלי דגל גאוט, ורזה בהרבה. נפרד כי ההבדל מהותי לאבי.
  { id: 'kebab_poultry', names: ['קבבוני הודו', 'קבבוני עוף', 'קבב הודו', 'קבב עוף'], per100: [170, 20, 3, 9], sugar: 1, freeSugar: 0.5, fluid: 0, fiber: 0.2, unit: 'unit', unitGrams: 50, unitLabel: 'יח', def: 2, gout: 'ok', src: 'USDA' },
  // מהתווית שאבי צילם: גביע 200 גר' = 134 קק"ל · 10.4 חלבון · 6 שומן · 9.6 פחמ' (הכל לקטוז) · 500 מ"ג סידן
  { id: 'bioyog', names: ['יוגורט ביו', 'ביו 3%'], per100: [67, 5.2, 4.8, 3], sugar: 4.8, freeSugar: 0, fluid: 0, fiber: 0, unit: 'unit', unitGrams: 200, unitLabel: 'גביע', def: 1, gout: 'ok', src: 'תווית' },
  { id: 'multiyog', names: ['יוגורט מולטי', 'מולטי', 'יוגורט'], per100: [71, 6.5, 4.6, 3], sugar: 4.6, freeSugar: 0, fluid: 0, fiber: 0, unit: 'g', def: 150, gout: 'ok', src: 'תווית' },

  // ---- פחמימות ----
  // ---- לחמים תימניים ----
  // אין להם טבלה אמינה, ולכן הערכים נגזרים מהמתכון — מה שגם חוזה המסד דורש:
  // מספר שגוי גרוע ממאכל חסר, כי הוא שקט. כל שלושתם מסומנים 'הערכה'.
  //
  // קובנה: ק"ג קמח, 350 גר' חמאה/סמנה, 30 גר' סוכר, 600 מ"ל מים. אפייה לילה
  // שלם. החמאה היא התרגיל כולו — היא מה שמבדיל קובנה מכל לחם אחר, והיא 40%
  // מהקלוריות. 1980 גר' בצק יורדים ל~1750 אפוי, ומכאן 355 ל-100.
  // יש מתכונים עם חצי ק"ג חמאה; שם זה כבר 400+. זו הגרסה הנפוצה.
  { id: 'kubaneh', names: ['קובנה', 'קובאנה', 'כובנה'], per100: [355, 6, 45, 17], sugar: 1.7, freeSugar: 1.7, fluid: 0, fiber: 1.5, unit: 'g', def: 150, gout: 'ok', src: 'הערכה' },
  // לחוח: קמח ומים בלבד, בלי שמן, על מחבת יבשה ומצד אחד. הבצק נוזלי
  // (1.4 ליטר מים לק"ג קמח) והתוצאה ספוגית ולחה, ולכן 190 בלבד ל-100 —
  // הנמוך בין הלחמים כאן. אצל הילה הוא סווג 'מאפה מלוח' עם 13 גר' שומן;
  // אין בו שומן כמעט בכלל, וזה תוקן.
  { id: 'lachuch', names: ['לחוח', 'לחוחים', 'לחוך'], per100: [190, 5.3, 40, 0.5], sugar: 0.5, freeSugar: 0, fluid: 0, fiber: 1.4, unit: 'unit', unitGrams: 100, unitLabel: 'לחוח', def: 1, gout: 'ok', src: 'הערכה' },
  // סלוף / פיתה תימנית: אפוי בטבון, קמח-מים-שמרים ומעט שמן אם בכלל.
  // קרוב לפיתה רגילה אבל בלי הסוכר המוסף שיש במסחרית, ולח יותר. גדול
  // מפיתה רגילה: 130 גר' מול 60. 'פיתה תימנית' ארוך מ'פיתה' ולכן גובר.
  { id: 'saluf', names: ['פיתה תימנית', 'סלוף', 'סאלוף', 'לחם תימני', 'פיתת טבון תימנית'], per100: [265, 8.5, 53, 1.5], sugar: 1, freeSugar: 0, fluid: 0, fiber: 2, unit: 'unit', unitGrams: 130, unitLabel: 'פיתה', def: 1, gout: 'ok', src: 'הערכה' },
  { id: 'pita', names: ['פיתה', 'פיתת מחמצת', 'פיתה מחמצת', 'פיתת', 'פיתות'], per100: [275, 9, 55, 1.2], sugar: 5, freeSugar: 3, fluid: 0, fiber: 2.4, unit: 'unit', unitGrams: 60, unitLabel: 'פיתה', def: 1, src: 'USDA' },
  // מהתווית שאבי צילם (אסם, קרקר מקמח מלא 89%): 100 ג' = 396 קק"ל · 11.5 ח' ·
  // 10.6 סיבים · 400 מ"ג נתרן. מנה 28.8 ג' = ~3 יחידות, ולכן ~9.6 ג' ליחידה.
  // 396 ל-100 גרם מול 247 בלחם — הקרקר יבש, הלחם מכיל מים.
  // מהתווית שאבי צילם (פריכיות בוסמת 99.5% + מלח): 100 ג' = 383 קק"ל · 13.4 ח' ·
  // 9.3 סיבים · 210 מ"ג נתרן. יחידה = 7.6 ג' (29 קק"ל) — כמעט הכל אוויר.
  { id: 'ricecake', names: ['פריכיות', 'פריכית'], per100: [383, 13.4, 70, 3.4], sugar: 1, freeSugar: 0, fluid: 0, fiber: 3, unit: 'unit', unitGrams: 7.6, unitLabel: 'יח', def: 3, gout: 'ok', src: 'תווית' },
  { id: 'cracker', names: ['קרקר', 'קרקרים', 'קרוקר'], per100: [396, 11.5, 67.1, 6.7], sugar: 4, freeSugar: 2, fluid: 0, fiber: 3, unit: 'unit', unitGrams: 9.6, unitLabel: 'יח', def: 3, gout: 'ok', src: 'תווית' },
  { id: 'bread', names: ['פרוסת לחם', 'לחם מלא', 'לחם', 'מחמצת', 'פרוסה'], per100: [247, 13, 41, 3.4], sugar: 5, freeSugar: 3, fluid: 0, fiber: 4, unit: 'unit', unitGrams: 30, unitLabel: 'פרוסה', def: 2, src: 'USDA' },
  { id: 'homebread', names: ['לחם ביתי'], per100: [265, 8, 49, 3.5], sugar: 4, freeSugar: 2, fluid: 0, fiber: 2.5, unit: 'unit', unitGrams: 85, unitLabel: 'פרוסה', def: 2, src: 'תווית' },
  { id: 'challah', names: ['חלה', 'בריוש'], per100: [290, 9, 50, 5.5], sugar: 9, freeSugar: 7, fluid: 0, fiber: 2, unit: 'unit', unitGrams: 40, unitLabel: 'פרוסה', def: 2, src: 'USDA' },
  { id: 'rice', names: ['אורז'], per100: [130, 2.7, 28, 0.3], sugar: 0.1, freeSugar: 0, fluid: 0, fiber: 0.4, unit: 'g', def: 150, src: 'USDA' },
  // אורז שהתבשל בתוך הבשר סופג את השומן והרוטב — ~פי 1.35 מאורז לבן מבושל במים.
  // הכינוי המורכב ארוך מ'אורז' ולכן גובר במטצ'ר. אין כינוי שמכיל ' עם ':
  // estimateFood מפצל את הסגמנט על 'עם' עוד לפני המטצ'ר, ולכן כינוי כזה לא יכול להיתפס.
  { id: 'rice_meat', names: ['אורז מהתבשיל', 'אורז בתנור', 'אורז מהסיר', 'אורז בתוך הבשר', 'מילוי אורז', 'אורז שומני'], per100: [175, 4, 29, 5], sugar: 0.3, freeSugar: 0, fluid: 0, fiber: 0.4, unit: 'g', def: 150, gout: 'ok', src: 'הערכה' },
  // אטריות אורז מוקפצות בשמן, ביצה, בוטנים וסוכר תמרהינדי. לא 'אטריות'.
  // המנה כולה: פסטה מבושלת + רוטב בשר בקר. 'ספגטי בולונז' ארוך מ'ספגטי' ולכן גובר,
  // אחרת צלחת שלמה נספרת כפסטה יבשה בלי הרוטב ובלי הבשר.
  // ברירת המחדל 320 ג' = צלחת מרק מלאה, הכלי שבו אבי מגיש.
  // משולש מפיצה משפחתית ~125 ג'. per100 של פיצת גבינה על בצק רגיל.
  // פיצה לבנה נפוליטנית אישית — מצילום של אבי מ-Zitto, 19.11, עם סכו"ם
  // בפריים לקנה מידה. קוטר ~28-30 ס"מ (מזלג 20 ס"מ = 675 פיקסל, הפיצה
  // ~1000; תוקן ב-7% כלפי מטה כי היא על מעמד מוגבה וקרובה יותר למצלמה).
  //
  // היא שונה מהותית מ'פיצה' הרגילה במסד בשני כיוונים מנוגדים: אין רוטב
  // עגבניות אלא בסיס ריקוטה/שמנת, ולכן שומן גבוה יותר וסוכר חופשי אפס —
  // זה כמעט הקינוח-שאינו-קינוח היחיד במסד בלי סוכר מוסף. מצד שני הבצק
  // הנפוליטני דק במרכז, ולכן ל-100 גרם היא לא רחוקה מפיצה רגילה.
  //
  // הפירוק: בצק אפוי ~230 גר' · מוצרלה ~120 · ריקוטה ~70 · פרמזן ~20 ·
  // פטריות ~60 · שמן זית ~8. סך הכול ~480 גר' ו-~1250 קק"ל.
  // פטריות הן פורין בינוני מהצומח, ופורינים מהצומח אינם מעלים סיכון לגאוט.
  { id: 'whitepizza', names: ['פיצה לבנה', 'פיצה נפוליטנית', 'פיצה פטריות', 'פיצה אישית'], per100: [260, 12, 25, 12], sugar: 2, freeSugar: 0, fluid: 0, fiber: 1.5, unit: 'unit', unitGrams: 480, unitLabel: 'פיצה', def: 1, gout: 'ok', src: 'הערכה', includes: ['mushroom', 'yellow', 'white5'] },
  // משולש מהפיצה הלבנה: 480 חלקי 8 = 60 גרם. ספירת החיתוכים בצילום נקבעה
  // קודם ל-6 וזו הייתה טעות קריאה; אבי ספר שמונה. משקל הפיצה עצמו נגזר
  // מהקוטר ולא מהחלוקה, ולכן הוא לא השתנה — רק גודל המשולש.
  // הכינוי ארוך גם מ'משולש פיצה' וגם מ'פיצה לבנה' ולכן גובר על שניהם.
  { id: 'whitepizzaslice', names: ['משולש פיצה לבנה', 'משולשי פיצה לבנה'], per100: [260, 12, 25, 12], sugar: 2, freeSugar: 0, fluid: 0, fiber: 1.5, unit: 'unit', unitGrams: 60, unitLabel: 'משולש', def: 1, gout: 'ok', src: 'הערכה', includes: ['mushroom', 'yellow', 'white5'] },
  // מגש שלם. בלעדיו "מגש פיצה" היה נתפס כ'פיצה' ונספר כמשולש אחד — 333
  // במקום 2900. זו מחלקת השגיאה השלישית: המאכל זוהה נכון והכמות שקרה.
  // הגזירה: פיצה משפחתית היא 36 ס"מ, כלומר 1018 סמ"ר, ובצפיפות של כ-1 גרם
  // לסמ"ר יוצא ~1000 גר' ל-8 משולשים — מה שמאשר את 125 הגרם למשולש שכבר
  // במסד. מגש מלבני גדול מזה ולרוב נחתך ל-12, ולכן 1100 כאומדן אמצע.
  // מי שיודע כמה משולשים אכל — עדיף שירשום משולשים. זה מספר ולא הערכה.
  { id: 'pizzatray', names: ['מגש פיצה', 'פיצה משפחתית', 'מגש משפחתי', 'מגש פיצה משפחתי'], per100: [266, 11, 33, 10], sugar: 3.6, freeSugar: 1, fluid: 0, fiber: 2.3, unit: 'unit', unitGrams: 1100, unitLabel: 'מגש', def: 1, gout: 'ok', src: 'הערכה' },
  { id: 'pizza', names: ['משולש פיצה', 'משולשי פיצה', 'פיצה'], per100: [266, 11, 33, 10], sugar: 3.6, freeSugar: 1, fluid: 0, fiber: 2.3, unit: 'unit', unitGrams: 125, unitLabel: 'משולש', def: 1, gout: 'ok', src: 'USDA' },
  { id: 'bolognese', names: ['ספגטי בולונז', 'פסטה בולונז', 'ספגטי בולונייז', 'בולונז', 'בולונייז', 'ספגטי ברוטב בשר'], per100: [140, 7, 17, 4.5], sugar: 3, freeSugar: 1, fluid: 0, fiber: 2, unit: 'g', def: 320, gout: 'high', src: 'הערכה' },
  { id: 'burger', names: ['המבורגר', 'בורגר', 'קציצת המבורגר'], per100: [265, 19, 0, 21], sugar: 0, freeSugar: 0, fluid: 0, fiber: 0, unit: 'g', def: 180, gout: 'high', src: 'USDA' },
  // מנה שלמה במסעדה: קציצה 250 גרם נא, לחמנייה, אייולי ומנת צ'יפס אחת.
  // המשקל כאן הוא של מה שמגיע לצלחת — 500 גרם: הקציצה יורדת ל-205 גרם בצלייה
  // ומאבדת שומן שנוטף. החלבון לא הולך לאיבוד, רק מתרכז. הערכה מתפריט.
  { id: 'burger_meal', names: ['מנת המבורגר', 'המבורגר במסעדה', 'המבורגר מהמעשנה'], per100: [316, 12, 22, 20], sugar: 5, freeSugar: 3, fluid: 0, fiber: 2, unit: 'unit', unitGrams: 500, unitLabel: 'מנה', def: 1, gout: 'high', src: 'הערכה' },
  { id: 'bun', names: ['לחמנייה', 'לחמניה', 'לחמנית'], per100: [290, 9, 50, 5], sugar: 6, freeSugar: 4, fluid: 0, fiber: 2, unit: 'unit', unitGrams: 90, unitLabel: 'יח', def: 1, src: 'USDA' },
  { id: 'sweetfries', names: ["צ'יפס בטטה", 'צ׳יפס בטטה', 'ציפס בטטה'], per100: [190, 2, 25, 9], sugar: 7, freeSugar: 0, fluid: 0, fiber: 3.5, unit: 'g', def: 100, gout: 'ok', src: 'USDA' },
  // רוטב ברביקיו / טריאקי / צ'ילי מתוק — שלושתם סירופ סוכר בבסיסם. רובו חופשי.
  { id: 'bbqsauce', names: ['רוטב ברביקיו', 'ברביקיו', 'רוטב טריאקי', 'טריאקי', "צ'ילי מתוק", 'צילי מתוק'], per100: [160, 1, 38, 0.5], sugar: 33, freeSugar: 31, fluid: 0, fiber: 0.5, unit: 'g', def: 30, gout: 'ok', src: 'USDA' },
  { id: 'aioli', names: ['אייולי', 'איולי', 'אייולי שום'], per100: [680, 1, 3, 74], sugar: 1, freeSugar: 1, fluid: 0, fiber: 0, unit: 'g', def: 35, gout: 'ok', src: 'USDA' },
  { id: 'padthai', names: ['פד תאי', 'פאד תאי', 'פד צאי', 'פאד צאי', 'פדתאי'], per100: [180, 8, 23, 6], sugar: 6, freeSugar: 5, fluid: 0, fiber: 1.5, unit: 'g', def: 250, gout: 'ok', src: 'הערכה' },
  { id: 'pasta', names: ['פסטה', 'אטריות', 'נודל', 'ספגטי', 'ספגטני'], per100: [157, 5.8, 31, 0.9], sugar: 0.6, freeSugar: 0, fluid: 0, fiber: 1.8, unit: 'g', def: 150, src: 'USDA' },
  // unit (לא g): כותבים "2 תפוחי אדמה" = 2 יחידות. משקל מפורש ("200 גרם") עדיין גובר דרך parseQty.
  { id: 'potato', names: ['תפוח אדמה', 'תפוחי אדמה', 'תפו"א', 'תפוא'], per100: [87, 1.9, 20, 0.1], sugar: 0.8, freeSugar: 0, fluid: 0, fiber: 2.2, unit: 'unit', unitGrams: 150, unitLabel: 'יח', def: 1, src: 'USDA' },
  { id: 'sweetpotato', names: ['בטטה'], per100: [90, 2, 21, 0.1], sugar: 4.2, freeSugar: 0, fluid: 0, fiber: 3, unit: 'unit', unitGrams: 130, unitLabel: 'יח', def: 1, src: 'USDA' },
  // ניוקי ארוז, כפי שנמכר ומבושל — הוא כבר לח ולא סופג מים כמו פסטה יבשה.
  // גבוה מפסטה (157) כי יש בו קמח, תפוח אדמה ולרוב ביצה. בלי תווית זו הערכה,
  // והטווח בין ארוז לתוצרת בית הוא 165-200. מנה עיקרית: 200 גרם ולא 150.
  // הרוטב הוא הנעלם הגדול כאן — שמנת או חמאה מכפילים את המנה.
  // תפוחי אדמה בתנור סופגים שמן ומאבדים מים — פי 1.7 מתפוח אדמה מבושל.
  // הכינוי חייב להיות ארוך מ'תפוחי אדמה', אחרת מנה שלמה נספרת כתפו"א רגיל.
  { id: 'roastpotato', names: ['תפוחי אדמה בתנור', 'תפוח אדמה בתנור', 'תפוחי אדמה צלויים', 'תפוחי אדמה אפויים', 'תפוא בתנור', 'תפוחי אדמה קטנים'], per100: [150, 2.5, 25, 5], sugar: 1.5, freeSugar: 0, fluid: 0, fiber: 2.5, unit: 'g', def: 200, gout: 'ok', src: 'הערכה' },
  { id: 'gnocchi', names: ['ניוקי', 'נוקי', 'גנוקי', 'ניוקים'], per100: [165, 4.5, 33, 1.5], sugar: 1, freeSugar: 0, fluid: 0, fiber: 2, unit: 'g', def: 200, gout: 'ok', src: 'הערכה' },
  { id: 'couscous', names: ['קוסקוס', 'פתיתים', 'פתית'], per100: [112, 3.8, 23, 0.2], sugar: 0.1, freeSugar: 0, fluid: 0, fiber: 1.4, unit: 'g', def: 150, src: 'USDA' },
  { id: 'oats', names: ['שיבולת שועל', 'קוואקר', 'דייסה'], per100: [389, 17, 66, 7], sugar: 1, freeSugar: 0, fluid: 0, fiber: 10, unit: 'g', def: 40, src: 'USDA' },

  // ---- שומנים / ממרחים ----
  { id: 'tahini', names: ['טחינה'], per100: [595, 17, 21, 54], sugar: 0.5, freeSugar: 0, fluid: 0, fiber: 9, unit: 'unit', unitGrams: 15, unitLabel: 'כף', def: 2, gout: 'ok', src: 'USDA' },
  { id: 'hummus', names: ['חומוס'], per100: [177, 8, 20, 9], sugar: 0.3, freeSugar: 0, fluid: 0, fiber: 6, unit: 'unit', unitGrams: 15, unitLabel: 'כף', def: 3, gout: 'ok', src: 'USDA' },
  { id: 'avocado', names: ['אבוקדו', 'גוואקמול', 'גואקמול'], per100: [160, 2, 9, 15], sugar: 0.7, freeSugar: 0, fluid: 0, fiber: 7, unit: 'g', def: 100, src: 'USDA' },
  { id: 'oliveoil', names: ['שמן זית', 'שמן'], per100: [884, 0, 0, 100], sugar: 0, freeSugar: 0, fluid: 0, fiber: 0, unit: 'unit', unitGrams: 13.5, unitLabel: 'כף', def: 1, src: 'USDA' },
  { id: 'peanutbutter', names: ['חמאת בוטנים'], per100: [588, 25, 20, 50], sugar: 9, freeSugar: 6, fluid: 0, fiber: 6, unit: 'unit', unitGrams: 16, unitLabel: 'כף', def: 1, src: 'USDA' },
  // שקית ג'ל דבש — You Again, מהתווית שאבי צילם באמצע אימון B.
  // 21 גר', 60 קק"ל, 16 פחמ', 15 סוכר, 250 מ"ג נתרן, אפס שומן ואפס חלבון.
  // מרכיבים: דבש פראי גולמי ומלח הימלאיה. זה הכול.
  //
  // ⚠️ התווית אומרת "Added Sugars 0g" וזה נכון רגולטורית: ב-FDA דבש שנמכר
  // כדבש אינו "מוסף". לפי ארגון הבריאות, שהוא ההגדרה שהמסד הזה עובד לפיה,
  // דבש הוא סוכר חופשי במפורש — ראו ההערה על freeSugar בראש הקובץ.
  // לכן 15 גר' חופשי מול 0 בתווית. זה בדיוק ההבדל שהשדה נבנה בשבילו.
  { id: 'honeygel', names: ["ג'ל דבש", 'ג׳ל דבש', 'שקית דבש', "ג'ל אנרגיה", 'ג׳ל אנרגיה'], per100: [286, 0, 76, 0], sugar: 71, freeSugar: 71, fluid: 0, fiber: 0, unit: 'unit', unitGrams: 21, unitLabel: 'שקית', def: 1, gout: 'ok', src: 'תווית' },
  { id: 'honey', names: ['דבש'], per100: [304, 0.3, 82, 0], sugar: 82, freeSugar: 82, fluid: 0, fiber: 0.2, unit: 'unit', unitGrams: 7, unitLabel: 'כפית', def: 1, gout: 'ok', src: 'USDA' },   // כפית = 7 גר'; "כף דבש" מומר ל-3 כפיות
  { id: 'nuts', names: ['שקדים', 'אגוזים', 'קשיו', 'בוטנים', 'פיסטוק', 'שקד', 'אגוז', 'פיצוחים', 'פיצוח', 'גרעינים', 'גרעיני חמניה'], per100: [579, 21, 22, 50], sugar: 4.4, freeSugar: 0, fluid: 0, fiber: 12.5, unit: 'g', def: 28, src: 'USDA' },
  // פקאן ומלך שמנוניים בהרבה מהשקד (691/654 מול 579) — שם ספציפי גובר על 'אגוז' הכללי
  { id: 'pecan', names: ['אגוזי פקאן', 'אגוז פקאן', 'פקאנים', 'פקאן'], per100: [691, 9.2, 14, 72], sugar: 4, freeSugar: 0, fluid: 0, fiber: 9.6, unit: 'g', def: 28, gout: 'ok', src: 'USDA' },
  { id: 'walnut', names: ['אגוזי מלך', 'אגוז מלך'], per100: [654, 15, 14, 65], sugar: 2.6, freeSugar: 0, fluid: 0, fiber: 6.7, unit: 'g', def: 28, gout: 'ok', src: 'USDA' },

  // ---- ירקות / פירות ----
  // ההרכב בפועל: מלפפון ועגבנייה כבסיס, פלפל אדום, גזר, מלפפון חמוץ, ולפעמים
  // סלק, קולורבי ובצל. תיבול: מלח ולימון בלבד. חישוב התערובת נתן 24.8 ל-100
  // גרם — ולכן הערך כאן נשאר 25. מה שקובע את המספר הזה הוא שאין שמן: כף שמן
  // זית מוסיפה 119 קק"ל לקערה ומכפילה אותה, וטחינה עוד יותר. סלט מסעדה אינו
  // הפריט הזה.
  { id: 'salad', names: ['סלט ירקות', 'סלט', 'ירקות'], per100: [25, 1, 5, 0.2], sugar: 3, freeSugar: 0, fluid: 0, fiber: 1.5, unit: 'g', def: 200, src: 'USDA' },
  { id: 'coleslaw', names: ['קולסלאו', 'כרוב במיונז'], per100: [150, 1, 13, 11], sugar: 9, freeSugar: 5, fluid: 0, fiber: 1.5, unit: 'g', def: 100, gout: 'ok', src: 'USDA' },
  { id: 'tomato', names: ['עגבנייה', 'עגבניה', 'עגבניות'], per100: [18, 0.9, 3.9, 0.2], sugar: 2.6, freeSugar: 0, fluid: 0, fiber: 1.2, unit: 'unit', unitGrams: 120, unitLabel: 'יח', def: 1, src: 'USDA' },
  // שרי היא 15 גרם, עגבנייה רגילה 120. בלי פריט נפרד '15 עגבניות שרי' נספרו כ-1.8 ק"ג עגבניות.
  { id: 'cherrytomato', names: ['עגבניות שרי', 'עגבנייה שרי', 'עגבניה שרי', 'עגבניות שרי מיובשות'], per100: [18, 0.9, 3.9, 0.2], sugar: 2.6, freeSugar: 0, fluid: 0, fiber: 1.2, unit: 'unit', unitGrams: 15, unitLabel: 'יח', def: 10, gout: 'ok', src: 'USDA' },
  // 'זית' קצר מ'שמן זית' ולכן הארוך גובר — אין צורך במלכודת כינוי.
  { id: 'olive', names: ['זיתי קלמטה', 'זיתים קלמטה', 'זיתים ירוקים', 'זיתים שחורים', 'זיתים מגולענים', 'קלמטה', 'זיתים', 'זית'], per100: [150, 1, 4, 15], sugar: 0.5, freeSugar: 0, fluid: 0, fiber: 3.2, unit: 'unit', unitGrams: 5, unitLabel: 'זית', def: 10, gout: 'ok', src: 'הערכה' },
  // תור המסד 25.12: מאכלים שהופיעו ביומן ולא היו קיימים.
  { id: 'malawach', names: ['מלאווח', 'מלוואח', 'מלווח'], per100: [400, 6, 40, 24], sugar: 1, freeSugar: 0.5, fluid: 0, fiber: 1.5, unit: 'g', def: 100, gout: 'ok', src: 'הערכה' },
  { id: 'zoom', names: ['מרק זום', 'קערית זום', 'קערת זום', 'זום'], per100: [70, 5, 5, 3.5], sugar: 1, freeSugar: 0, fluid: 85, fiber: 0.8, unit: 'unit', unitGrams: 300, unitLabel: 'קערה', def: 1, gout: 'high', src: 'הערכה' },
  { id: 'zaatar', names: ['זעתר', 'זעטר'], per100: [300, 10, 30, 15], sugar: 1, freeSugar: 0, fluid: 0, fiber: 15, unit: 'unit', unitGrams: 5, unitLabel: 'כף', def: 1, gout: 'ok', src: 'הערכה' },
  { id: 'sahlab', names: ['סחלב', 'סחלאב'], per100: [100, 3, 15, 3], sugar: 12, freeSugar: 11, fluid: 85, fiber: 0.5, unit: 'unit', unitGrams: 250, unitLabel: 'כוס', def: 1, gout: 'ok', src: 'הערכה' },
  // מיץ = סוכר חופשי לפי WHO, גם סחוט. בלי דגל פורינים — פרוקטוז הוא מנגנון אחר.
  { id: 'orangejuice', names: ['מיץ תפוזים', 'מיץ תפוז', 'מיץ סחוט', 'מיץ'], per100: [45, 0.7, 10.4, 0.2], sugar: 8.4, freeSugar: 8.4, fluid: 100, fiber: 0.2, unit: 'unit', unitGrams: 240, unitLabel: 'כוס', def: 1, src: 'USDA' },
  { id: 'pickle', names: ['מלפפון חמוץ', 'מלפפונים חמוצים', 'חמוצים'], per100: [12, 0.5, 2.3, 0.2], sugar: 1.1, freeSugar: 0, fluid: 0, fiber: 0.8, unit: 'g', def: 100, gout: 'ok', src: 'USDA' },
  { id: 'apple', names: ['תפוח עץ', 'תפוח '], per100: [52, 0.3, 14, 0.2], sugar: 10, freeSugar: 0, fluid: 0, fiber: 2.4, unit: 'unit', unitGrams: 180, unitLabel: 'יח', def: 1, src: 'USDA' },
  { id: 'banana', names: ['בננה', 'בננות'], per100: [89, 1.1, 23, 0.3], sugar: 12, freeSugar: 0, fluid: 0, fiber: 2.6, unit: 'unit', unitGrams: 120, unitLabel: 'יח', def: 1, src: 'USDA' },
  { id: 'date', names: ['תמר', 'תמרים'], per100: [282, 2.5, 75, 0.4], sugar: 63, freeSugar: 0, fluid: 0, fiber: 8, unit: 'unit', unitGrams: 8, unitLabel: 'יח', def: 3, src: 'USDA' },
  { id: 'blueberry', names: ['אוכמניות', 'אוכמנית', 'בלוברי'], per100: [57, 0.7, 14, 0.3], sugar: 10, freeSugar: 0, fluid: 0, fiber: 2.4, unit: 'g', def: 100, gout: 'ok', src: 'USDA' },

  // ---- פירות (מדף מלא) ----
  { id: 'nectarine', names: ['נקטרינה', 'נקטרינ'], per100: [44, 1.1, 11, 0.3], sugar: 8, freeSugar: 0, fluid: 0, fiber: 1.7, unit: 'unit', unitGrams: 150, unitLabel: 'יח', def: 1, src: 'USDA' },
  { id: 'peach', names: ['אפרסק'], per100: [39, 0.9, 10, 0.3], sugar: 8, freeSugar: 0, fluid: 0, fiber: 1.5, unit: 'unit', unitGrams: 150, unitLabel: 'יח', def: 1, src: 'USDA' },
  { id: 'plum', names: ['שזיף'], per100: [46, 0.7, 11, 0.3], sugar: 10, freeSugar: 0, fluid: 0, fiber: 1.4, unit: 'unit', unitGrams: 65, unitLabel: 'יח', def: 2, src: 'USDA' },
  { id: 'apricot', names: ['משמש'], per100: [48, 1.4, 11, 0.4], sugar: 9, freeSugar: 0, fluid: 0, fiber: 2, unit: 'unit', unitGrams: 35, unitLabel: 'יח', def: 3, src: 'USDA' },
  { id: 'pear', names: ['אגס'], per100: [57, 0.4, 15, 0.1], sugar: 10, freeSugar: 0, fluid: 0, fiber: 3.1, unit: 'unit', unitGrams: 180, unitLabel: 'יח', def: 1, src: 'USDA' },
  { id: 'orange', names: ['תפוז'], per100: [47, 0.9, 12, 0.1], sugar: 9, freeSugar: 0, fluid: 0, fiber: 2.4, unit: 'unit', unitGrams: 140, unitLabel: 'יח', def: 1, src: 'USDA' },
  { id: 'clementine', names: ['קלמנטינה', 'מנדרינה', 'קלמנטינ', 'מנדרינ'], per100: [53, 0.8, 13, 0.3], sugar: 11, freeSugar: 0, fluid: 0, fiber: 1.8, unit: 'unit', unitGrams: 75, unitLabel: 'יח', def: 2, src: 'USDA' },
  { id: 'grapefruit', names: ['אשכולית', 'אשכולי'], per100: [42, 0.8, 11, 0.1], sugar: 7, freeSugar: 0, fluid: 0, fiber: 1.6, unit: 'unit', unitGrams: 230, unitLabel: 'יח', def: 0.5, src: 'USDA' },
  { id: 'mango', names: ['מנגו'], per100: [60, 0.8, 15, 0.4], sugar: 13.4, freeSugar: 0, fluid: 0, fiber: 1.6, unit: 'g', def: 200, src: 'USDA' },
  { id: 'pineapple', names: ['אננס'], per100: [50, 0.5, 13, 0.1], sugar: 10, freeSugar: 0, fluid: 0, fiber: 1.4, unit: 'g', def: 150, src: 'USDA' },
  { id: 'kiwi', names: ['קיווי'], per100: [61, 1.1, 15, 0.5], sugar: 9, freeSugar: 0, fluid: 0, fiber: 3, unit: 'unit', unitGrams: 75, unitLabel: 'יח', def: 2, src: 'USDA' },
  { id: 'pomegranate', names: ['רימון'], per100: [83, 1.7, 19, 1.2], sugar: 14, freeSugar: 0, fluid: 0, fiber: 4, unit: 'unit', unitGrams: 180, unitLabel: 'יח', def: 1, src: 'USDA' },
  { id: 'grapes', names: ['ענבים', 'ענב'], per100: [69, 0.7, 18, 0.2], sugar: 16, freeSugar: 0, fluid: 0, fiber: 0.9, unit: 'g', def: 100, src: 'USDA' },
  { id: 'watermelon', names: ['אבטיח'], per100: [30, 0.6, 8, 0.2], sugar: 6, freeSugar: 0, fluid: 0, fiber: 0.4, unit: 'g', def: 200, src: 'USDA' },
  { id: 'melon', names: ['מלון'], per100: [34, 0.8, 8, 0.2], sugar: 7.1, freeSugar: 0, fluid: 0, fiber: 0.9, unit: 'g', def: 200, src: 'USDA' },
  { id: 'strawberry', names: ['תות שדה', 'תות'], per100: [32, 0.7, 8, 0.3], sugar: 4.9, freeSugar: 0, fluid: 0, fiber: 2, unit: 'g', def: 150, src: 'USDA' },
  { id: 'berries', names: ['פירות יער', 'פירות קפואים', 'תערובת פירות יער'], per100: [45, 0.9, 11, 0.4], sugar: 7, freeSugar: 0, fluid: 0, fiber: 4, unit: 'g', def: 100, gout: 'ok', src: 'USDA' },
  { id: 'raspberry', names: ['פטל'], per100: [52, 1.2, 12, 0.7], sugar: 4.4, freeSugar: 0, fluid: 0, fiber: 6.5, unit: 'g', def: 100, src: 'USDA' },
  { id: 'cherry', names: ['דובדבן'], per100: [63, 1, 16, 0.2], sugar: 13, freeSugar: 0, fluid: 0, fiber: 2.1, unit: 'g', def: 100, src: 'USDA' },
  { id: 'persimmon', names: ['אפרסמון'], per100: [70, 0.6, 18, 0.2], sugar: 13, freeSugar: 0, fluid: 0, fiber: 3.6, unit: 'unit', unitGrams: 170, unitLabel: 'יח', def: 1, src: 'USDA' },
  { id: 'fig', names: ['תאנה', 'תאנ'], per100: [74, 0.8, 19, 0.3], sugar: 16, freeSugar: 0, fluid: 0, fiber: 2.9, unit: 'unit', unitGrams: 50, unitLabel: 'יח', def: 3, src: 'USDA' },
  { id: 'papaya', names: ['פפאיה'], per100: [43, 0.5, 11, 0.3], sugar: 8, freeSugar: 0, fluid: 0, fiber: 1.7, unit: 'g', def: 150, src: 'USDA' },
  { id: 'guava', names: ['גויאבה'], per100: [68, 2.6, 14, 1], sugar: 9, freeSugar: 0, fluid: 0, fiber: 5.4, unit: 'unit', unitGrams: 55, unitLabel: 'יח', def: 1, src: 'USDA' },
  { id: 'lychee', names: ["ליצ'י", 'ליצי'], per100: [66, 0.8, 17, 0.4], sugar: 15, freeSugar: 0, fluid: 0, fiber: 1.3, unit: 'unit', unitGrams: 10, unitLabel: 'יח', def: 6, src: 'USDA' },
  { id: 'loquat', names: ['שסק'], per100: [47, 0.4, 12, 0.2], sugar: 9, freeSugar: 0, fluid: 0, fiber: 1.7, unit: 'unit', unitGrams: 15, unitLabel: 'יח', def: 4, src: 'USDA' },

  // ---- ירקות (מדף מלא) ----
  { id: 'onion', names: ['בצל סגול', 'בצל ירוק', 'בצל'], per100: [40, 1.1, 9, 0.1], sugar: 4.2, freeSugar: 0, fluid: 0, fiber: 1.7, unit: 'g', def: 50, gout: 'ok', src: 'USDA' },
  { id: 'cucumber', names: ['מלפפון'], per100: [15, 0.7, 3.6, 0.1], sugar: 1.7, freeSugar: 0, fluid: 0, fiber: 0.5, unit: 'g', def: 100, src: 'USDA' },
  { id: 'carrot', names: ['גזר'], per100: [41, 0.9, 10, 0.2], sugar: 4.7, freeSugar: 0, fluid: 0, fiber: 2.8, unit: 'g', def: 100, src: 'USDA' },
  { id: 'pepper', names: ['פלפל'], per100: [31, 1, 6, 0.3], sugar: 4.2, freeSugar: 0, fluid: 0, fiber: 2.1, unit: 'g', def: 100, src: 'USDA' },
  { id: 'lettuce', names: ['חסה'], per100: [15, 1.4, 2.9, 0.2], sugar: 0.8, freeSugar: 0, fluid: 0, fiber: 1.3, unit: 'g', def: 50, src: 'USDA' },
  { id: 'cabbage', names: ['כרוב'], per100: [25, 1.3, 6, 0.1], sugar: 3.2, freeSugar: 0, fluid: 0, fiber: 2.5, unit: 'g', def: 100, src: 'USDA' },
  { id: 'cauliflower', names: ['כרובית'], per100: [25, 1.9, 5, 0.3], sugar: 1.9, freeSugar: 0, fluid: 0, fiber: 2, unit: 'g', def: 100, src: 'USDA' },
  { id: 'broccoli', names: ['ברוקולי'], per100: [34, 2.8, 7, 0.4], sugar: 1.7, freeSugar: 0, fluid: 0, fiber: 2.6, unit: 'g', def: 100, src: 'USDA' },
  { id: 'zucchini', names: ['קישוא', 'קוסא', 'כוסא'], per100: [17, 1.2, 3.1, 0.3], sugar: 2.5, freeSugar: 0, fluid: 0, fiber: 1, unit: 'g', def: 100, src: 'USDA' },
  { id: 'eggplant', names: ['חציל'], per100: [25, 1, 6, 0.2], sugar: 3.5, freeSugar: 0, fluid: 0, fiber: 3, unit: 'g', def: 100, src: 'USDA' },
  { id: 'spinach', names: ['תרד'], per100: [23, 2.9, 3.6, 0.4], sugar: 0.4, freeSugar: 0, fluid: 0, fiber: 2.2, unit: 'g', def: 100, src: 'USDA' },
  { id: 'beet', names: ['סלק'], per100: [43, 1.6, 10, 0.2], sugar: 7, freeSugar: 0, fluid: 0, fiber: 2.8, unit: 'g', def: 100, src: 'USDA' },
  { id: 'radish', names: ['צנונית', 'צנון'], per100: [16, 0.7, 3.4, 0.1], sugar: 1.9, freeSugar: 0, fluid: 0, fiber: 1.6, unit: 'g', def: 50, src: 'USDA' },
  { id: 'pumpkin', names: ['דלעת'], per100: [26, 1, 6.5, 0.1], sugar: 2.8, freeSugar: 0, fluid: 0, fiber: 0.5, unit: 'g', def: 150, src: 'USDA' },
  { id: 'butternut', names: ['דלורית'], per100: [45, 1, 12, 0.1], sugar: 2.2, freeSugar: 0, fluid: 0, fiber: 2, unit: 'g', def: 150, src: 'USDA' },
  { id: 'kohlrabi', names: ['קולורבי'], per100: [27, 1.7, 6, 0.1], sugar: 2.6, freeSugar: 0, fluid: 0, fiber: 3.6, unit: 'g', def: 100, src: 'USDA' },
  { id: 'greenbeans', names: ['שעועית ירוקה', 'שעועית ירוק'], per100: [31, 1.8, 7, 0.2], sugar: 3.3, freeSugar: 0, fluid: 0, fiber: 2.7, unit: 'g', def: 100, src: 'USDA' },
  { id: 'peas', names: ['אפונה'], per100: [81, 5, 14, 0.4], sugar: 5.7, freeSugar: 0, fluid: 0, fiber: 5, unit: 'g', def: 100, src: 'USDA' },
  { id: 'okra', names: ['במיה'], per100: [33, 1.9, 7, 0.2], sugar: 1.5, freeSugar: 0, fluid: 0, fiber: 3.2, unit: 'g', def: 100, src: 'USDA' },
  { id: 'sesame', names: ['שומשום', 'זרעי שומשום'], per100: [573, 17.7, 23, 50], sugar: 0.3, freeSugar: 0, fluid: 0, fiber: 11.8, unit: 'unit', unitGrams: 9, unitLabel: 'כף', def: 1, gout: 'ok', src: 'USDA' },
  { id: 'garlic', names: ['שיני שום', 'שן שום', 'שום'], per100: [149, 6.4, 33, 0.5], sugar: 1, freeSugar: 0, fluid: 0, fiber: 2.1, unit: 'unit', unitGrams: 3, unitLabel: 'שן', def: 2, gout: 'ok', src: 'USDA' },
  // רוטב פטריות-בצל-שום, מוקפץ: 100 ג' פטריות, 50 בצל, 2 שיני שום ו-1.5 כף
  // שמן זית. 234 קק"ל, שמהם 177 הם השמן. הירקות עצמם הם 57 — כלומר הרוטב
  // הזה הוא בעיקר שמן, גם כשאין בו שמנת, וזה המספר שקל להחמיץ.
  // אין כינוי 'רוטב פטריות ובצל': ' ו' הוא מפריד והכינוי היה קוד מת.
  { id: 'mushroomsauce', names: ['רוטב פטריות', 'רוטב פטריות שום', 'רוטב פטריות מוקפץ'], per100: [130, 2.4, 4.4, 11.5], sugar: 2, freeSugar: 0, fluid: 0, fiber: 1.5, unit: 'g', def: 180, gout: 'ok', src: 'הערכה' },
  { id: 'mushroom', names: ['פטריות', 'פטרייה', 'פטרי'], per100: [22, 3.1, 3.3, 0.3], sugar: 2, freeSugar: 0, fluid: 0, fiber: 1, unit: 'g', def: 100, src: 'USDA' },
  { id: 'artichoke', names: ['ארטישוק'], per100: [47, 3.3, 11, 0.2], sugar: 1, freeSugar: 0, fluid: 0, fiber: 5.4, unit: 'g', def: 100, src: 'USDA' },
  { id: 'asparagus', names: ['אספרגוס'], per100: [20, 2.2, 3.9, 0.1], sugar: 1.9, freeSugar: 0, fluid: 0, fiber: 2.1, unit: 'g', def: 100, src: 'USDA' },
  { id: 'celery', names: ['סלרי'], per100: [16, 0.7, 3, 0.2], sugar: 1.3, freeSugar: 0, fluid: 0, fiber: 1.6, unit: 'g', def: 100, src: 'USDA' },
  { id: 'fennel', names: ['שומר'], per100: [31, 1.2, 7, 0.2], sugar: 3.9, freeSugar: 0, fluid: 0, fiber: 3.1, unit: 'g', def: 100, src: 'USDA' },
  { id: 'arugula', names: ['רוקט'], per100: [25, 2.6, 3.7, 0.7], sugar: 2, freeSugar: 0, fluid: 0, fiber: 1.6, unit: 'g', def: 50, src: 'USDA' },
  { id: 'brussels', names: ['כרוב ניצנים', 'ניצנים'], per100: [43, 3.4, 9, 0.3], sugar: 2.2, freeSugar: 0, fluid: 0, fiber: 3.8, unit: 'g', def: 100, src: 'USDA' },
  { id: 'sprouts', names: ['נבטים', 'נבט'], per100: [30, 3, 6, 0.2], sugar: 1.5, freeSugar: 0, fluid: 0, fiber: 1.8, unit: 'g', def: 50, src: 'USDA' },

  // ---- מנות אתניות / מוכנות ----
  { id: 'laffa', names: ['פיתת לאפה', 'לאפה'], per100: [270, 8, 53, 2.5], sugar: 4, freeSugar: 2, fluid: 0, fiber: 2.5, unit: 'unit', unitGrams: 100, unitLabel: 'לאפה', def: 1, src: 'הערכה' },
  // "קערית ציפס" נספרה כ-10 יחידות = 70 גר'. קערה במסעדה היא מנה, לא חופן.
  // מחלקת השגיאה השלישית שוב: המאכל נכון, הכמות שקרה, ואף תור לא רואה.
  { id: 'friesbowl', names: ['קערית ציפס', "קערית צ'יפס", 'מנת ציפס', "מנת צ'יפס", 'קערת ציפס', "קערת צ'יפס", 'קערת צ׳יפס'], per100: [312, 3.4, 41, 15], sugar: 0.3, freeSugar: 0, fluid: 0, fiber: 3.8, unit: 'unit', unitGrams: 150, unitLabel: 'מנה', def: 1, gout: 'ok', src: 'הערכה' },
  { id: 'fries', names: ["צ'יפס", 'צ׳יפס', 'ציפס'], per100: [312, 3.4, 41, 15], sugar: 0.3, freeSugar: 0, fluid: 0, fiber: 3.8, unit: 'unit', unitGrams: 7, unitLabel: 'יח', def: 10, src: 'USDA' },
  { id: 'plov', names: ['פלאוו', 'פלאו', 'פלוב', 'פילאף'], per100: [200, 6, 26, 8], sugar: 3, freeSugar: 1, fluid: 0, fiber: 2, unit: 'g', def: 200, gout: 'high', src: 'הערכה' },
  { id: 'dushpara', names: ['דושפרה', 'דושפרא', 'דושברה', 'דושפארה'], per100: [250, 10, 22, 14], sugar: 2, freeSugar: 0, fluid: 0, fiber: 1.5, unit: 'unit', unitGrams: 60, unitLabel: 'יח', def: 1, gout: 'high', src: 'הערכה' },
  { id: 'khachapuri', names: ["חצ'פורי", 'חצ׳פורי', 'חצפורי', 'קובדארי'], per100: [275, 11, 28, 13], sugar: 2, freeSugar: 1, fluid: 0, fiber: 1.5, unit: 'unit', unitGrams: 180, unitLabel: 'יח', def: 1, src: 'הערכה' },
  { id: 'shawarma', names: ['שווארמה', 'שוורמה', 'שווארמא', 'שווארמ'], per100: [230, 24, 1, 15], sugar: 0, freeSugar: 0, fluid: 0, fiber: 0, unit: 'g', def: 130, gout: 'high', src: 'USDA' }, // אנטריקוט עגל
  { id: 'shawarma_pita', names: ['פיתה שווארמה', 'פיתת שווארמה', 'פיתה שוורמה', 'פיתת שוורמה'], per100: [235, 16, 20, 11], sugar: 3, freeSugar: 1, fluid: 0, fiber: 2, unit: 'unit', unitGrams: 260, unitLabel: 'פיתה', def: 1, gout: 'high', src: 'הערכה' }, // פיתה+~130ג' בשר+טחינה+סלט
  { id: 'knafeh', names: ['כנאפה', 'קנאפה', 'כנאפ'], per100: [370, 6, 47, 18], sugar: 30, freeSugar: 30, fluid: 0, fiber: 1, unit: 'g', def: 150, gout: 'ok', src: 'הערכה' },
  // ממולאים = ירק + אורז + בשר. הכינוי המורכב ('קישואים ממולאים') ארוך מ'קישוא' ומ'ממולאים' → גובר,
  // ולכן ממולא לא נספר יותר כירק ריק של 17 קק"ל. ממולא טיפוסי במסעדה ~120 גר'.
  { id: 'stuffed', names: ['ממולאים', 'ממולא', 'קישואים ממולאים', 'קישוא ממולא', 'קישואים במילוי', 'כרוב ממולא', 'כרובים ממולאים', 'פלפל ממולא', 'פלפלים ממולאים', 'חציל ממולא'], per100: [140, 7, 14, 6], sugar: 3, freeSugar: 1, fluid: 0, fiber: 2.5, unit: 'unit', unitGrams: 120, unitLabel: 'יח', def: 2, gout: 'high', src: 'הערכה' },
  { id: 'vineleaves', names: ['עלי גפן', 'עלי גפן ממולאים', 'ורק ענב', 'ורק דוואלי'], per100: [180, 3, 20, 10], sugar: 2, freeSugar: 0, fluid: 0, fiber: 3, unit: 'unit', unitGrams: 25, unitLabel: 'יח', def: 4, gout: 'ok', src: 'הערכה' },
  // סלט סלק מסעדתי — סלק מבושל עם שמן ולימון, פי 2 מסלק חי.
  { id: 'beetsalad', names: ['סלט סלק', 'סלט סלקים'], per100: [90, 1.5, 11, 4], sugar: 8, freeSugar: 3, fluid: 0, fiber: 2.5, unit: 'g', def: 100, gout: 'ok', src: 'הערכה' },
  { id: 'schug', names: ['סחוג', 'זחוג'], per100: [230, 3, 8, 21], sugar: 3, freeSugar: 0, fluid: 0, fiber: 4, unit: 'unit', unitGrams: 15, unitLabel: 'כף', def: 1, gout: 'ok', src: 'הערכה' },
  // ירק בתנור אינו ירק חי: מסעדה מוסיפה 5-7 גר' שמן ל-100 גר', והמים מתאדים.
  // הכינוי המורכב ('קישואים בתנור') ארוך מ'קישוא' ולכן גובר — אחרת ירק אפוי נספר כ-17 קק"ל.
  // ירקות שורש מאודים אינם 'סלט ירקות' ואינם ירקות בתנור: אין שמן ולכן לא 95,
  // אבל גזר/סלק/תפו"א מבושלים הם פחמימה ולא 25.
  { id: 'vegsteam', names: ['ירקות שורש מאודים', 'ירקות שורש', 'ירקות מאודים', 'ירקות מבושלים', 'ירקות בסיר'], per100: [55, 1.5, 12, 0.2], sugar: 4.5, freeSugar: 0, fluid: 0, fiber: 2.5, unit: 'g', def: 200, gout: 'ok', src: 'USDA' },
  // תירס גמדי הוא ירק, לא פחמימה: 9 גרם ליחידה, 26 קק"ל ל-100.
  { id: 'babycorn', names: ['תירס גמדי', 'תירסים גמדיים'], per100: [26, 2.1, 5.2, 0.2], sugar: 2.7, freeSugar: 0, fluid: 0, fiber: 1.4, unit: 'unit', unitGrams: 9, unitLabel: 'יח', def: 4, gout: 'ok', src: 'USDA' },
  { id: 'vegroast', names: ['ירקות בתנור', 'ירקות אפויים', 'ירקות צלויים', 'ירקות קלויים', 'ירקות בגריל', 'קישואים בתנור', 'קישוא בתנור', 'קישואים אפויים', 'קישוא אפוי', 'כרוב בתנור', 'כרוב אפוי', 'כרוב צלוי', 'חציל בתנור', 'חציל אפוי'], per100: [95, 2, 11, 5], sugar: 4, freeSugar: 0, fluid: 0, fiber: 3, unit: 'g', def: 200, gout: 'ok', src: 'הערכה' },

  // ---- חטיפים / שתייה ----
  { id: 'bamba', names: ['במבה', 'במבות'], per100: [530, 13, 49, 33], sugar: 5, freeSugar: 3, fluid: 0, fiber: 4, unit: 'g', def: 50, src: 'תווית' },
  // טעמי הביסלי חייבים להיות כינויים: 'ביסלי פיצה' מכיל גם 'ביסלי' וגם 'פיצה',
  // ובלי הכינוי המורכב שקית ביסלי הייתה מקבלת משולש פיצה בתוספת.
  { id: 'bisli', names: ['ביסלי', 'ביסלי פיצה', 'ביסלי פלאפל', 'ביסלי גריל', 'ביסלי בצל', 'ביסלי ברביקיו'], per100: [483, 9, 63, 22], sugar: 2, freeSugar: 1, fluid: 0, fiber: 3, unit: 'unit', unitGrams: 55, unitLabel: 'שקית', def: 1, src: 'הערכה' },
  // מאפה מתוק (רוגלך/עוגה/בורקס מתוק): שם ספציפי יותר מ"לחם" → גובר במטצ'ר. הערכה לחתיכה ~80 גר'.
  // 'עוגת' אינו 'עוגה' — תי"ו מול ה"א, ולכן כל צירוף "עוגת X" פספס את הפריט
  // הזה לגמרי. "עוגת שוקולד" נספרה כחפיסת שוקולד של 134 במקום פרוסת עוגה של
  // 380. לכל מילוי שהוא מאכל בפני עצמו יש כינוי מורכב שגובר על שניהם, ו'עוגת'
  // לבדו תופס את השאר. אותה משפחה כמו שום/שומן וצנון/צנונית.
  { id: 'pastry', names: ['מאפה מתוק', 'מאפה', 'רוגלך', 'עוגה', 'עוגת', 'עוגת שוקולד', 'עוגת גבינה', 'עוגת תפוחים', 'עוגת גזר', 'עוגת דבש', 'עוגת תמרים', 'עוגת בננות'], per100: [380, 6, 52, 16], sugar: 24, freeSugar: 24, fluid: 0, fiber: 2, unit: 'unit', unitGrams: 80, unitLabel: 'יח', def: 1, src: 'הערכה' },
  // עוגת ביסקוויטים — שכבות ביסקוויט וקרם, בלי אפייה. צפופה יותר מעוגה רגילה
  // ופרוסה שלה גדולה יותר: 100 גרם ולא 80.
  { id: 'biscuitcake', names: ['עוגת ביסקוויטים', 'עוגת ביסקוויט', 'עוגת הביסקוויטים'], per100: [420, 5, 50, 23], sugar: 32, freeSugar: 32, fluid: 0, fiber: 1.5, unit: 'unit', unitGrams: 100, unitLabel: 'פרוסה', def: 1, gout: 'ok', src: 'הערכה' },
  // 'בריסטה' הוא שם קו מוצר של נס קפה ולא תערובת ממותקת — אבי צילם את
  // הצנצנת: "קפה נמס מיובש בהקפאה", וזה כל הרכיבים. בלי הכינויים האלה
  // "כוס קפה בריסטה" הופיע שוב ושוב בתור partialMatches עם כיסוי 0.33,
  // כלומר התרעת שווא חוזרת על ערך שהיה נכון מלכתחילה.
  { id: 'coffee', names: ['קפה שחור', 'קפה', 'אספרסו', 'נס ', 'נס קפה', 'קפה נמס', 'בריסטה', 'קפה בריסטה', "טייסטרס צ'ויס"], per100: [2, 0.1, 0, 0], sugar: 0, freeSugar: 0, fluid: 100, fiber: 0, unit: 'unit', unitGrams: 240, unitLabel: 'כוס', def: 1, src: 'USDA' },
  // בלי 'תה' לבד — הוא יושב בתוך "חביתה" והפך חביתה לכוס תה. רק צירופים מלאים.
  { id: 'tea', names: ['תה חם', 'כוס תה', 'תה צמחים', 'תה ירוק', 'תה שחור', 'תה נענע'], per100: [1, 0, 0, 0], sugar: 0, freeSugar: 0, fluid: 100, fiber: 0, unit: 'unit', unitGrams: 240, unitLabel: 'כוס', def: 1, src: 'USDA' },
  // 'גלידת פיסטוק' חייב להיות ארוך מ'פיסטוק' — אחרת הוא נבלע ע"י האגוזים ונספר 162 קק"ל במקום ~300
  // מילקשייק ביתי: 2 כפות גלידה (130 ג') ו-180 מ"ל חלב 3' = 377 קק"ל, 310 גרם.
  // הגלידה היא 269 מתוך 377. מילקשייק קנוי בבית קפה או בפאסט-פוד הוא כוס
  // גדולה יותר ועשירה יותר — 500-550 — ולכן זה פריט לגרסה הביתית. אין כינוי
  // 'שייק חלב': 'חלב' בתוכו, והוא עצמו בתוך 'שייק חלבון'.
  { id: 'milkshake', names: ['מילקשייק', 'מילק שייק'], per100: [122, 3.5, 12.7, 6.5], sugar: 12, freeSugar: 12, fluid: 75, fiber: 0.3, unit: 'unit', unitGrams: 310, unitLabel: 'כוס', def: 1, gout: 'ok', src: 'הערכה' },
  { id: 'icecream', names: ['גלידה', 'גלידת פיסטוק', 'גלידת שוקולד', 'גלידת וניל', 'גלידת'], per100: [207, 3.5, 24, 11], sugar: 21, freeSugar: 21, fluid: 0, fiber: 0.7, unit: 'g', def: 140, src: 'USDA' },
  // 'עוגיות תמרים' חייב להיות ארוך מ'תמר' — אחרת חמש עוגיות נספרו כחמישה תמרים (113 במקום ~500)
  { id: 'datecookie', names: ['עוגיות תמרים', 'עוגיית תמרים', 'עוגיות תמר', 'עוגיית תמר', 'מעמול'], per100: [420, 5, 62, 17], sugar: 35, freeSugar: 35, fluid: 0, fiber: 4, unit: 'unit', unitGrams: 24, unitLabel: 'יח', def: 1, src: 'הערכה' },
  // 'עוגיות שוקולד' חייב להיות כינוי (ולא ראשון — הוא לא שם התצוגה): אחרת
  // המטצ'ר תופס גם 'עוגיות' וגם
  // 'שוקולד', ומוסיף 134 קק"ל של חפיסת שוקולד שלא הייתה שם.
  { id: 'cookie', names: ['עוגיות', 'עוגייה', 'עוגיה', 'ביסקוויטים', 'ביסקוויט', 'פתיבר', 'עוגיות שוקולד', 'עוגיית שוקולד', 'עוגית שוקולד'], per100: [470, 5, 65, 21], sugar: 36, freeSugar: 36, fluid: 0, fiber: 2, unit: 'unit', unitGrams: 20, unitLabel: 'יח', def: 1, src: 'USDA' },
  // קראנץ בוטנים, מהתווית שאבי צילם (30.9): 385 קק"ל, 26.2 שומן (15 רווי), 31.2 פחמ' (28.5 סוכר), 7 חלבון — ל-100 ג'.
  // 'חטיף בוטנים' ארוך מ'בוטנים' (כינוי של אגוזים) ולכן מנצח אותו בהתאמה.
  { id: 'pbbar', names: ['קראנץ בוטנים', 'קראנץ', 'קרנץ', 'חטיף שוקולד בוטנים', 'חטיף בוטנים', 'חטיף שוקולד'], per100: [385, 7, 31.2, 26.2], sugar: 24, freeSugar: 24, fluid: 0, fiber: 3, unit: 'unit', unitGrams: 79, unitLabel: 'חטיף', def: 1, gout: 'ok', src: 'תווית' },
  // נס קפה עם טיפת חלב ~50 מ"ל. בלי הפריט הזה ה'חלב' נספר ככוס מלאה —
  // 144 קק"ל במקום 35, ואבי שותה 3-5 כאלה ביום.
  { id: 'coffee_splash', names: ['קפה בחלב', 'נס קפה בחלב', 'נס בחלב', 'קפה חלב', 'נס קפה חלב'], per100: [12, 0.6, 0.9, 0.6], sugar: 0.9, freeSugar: 0, fluid: 100, fiber: 0, unit: 'unit', unitGrams: 290, unitLabel: 'כוס', def: 1, gout: 'ok', src: 'הערכה' },
  // "קפה לבן" הוא תערובת קלייה בהירה, לרוב עם תירס או חיטה קלויים, ושותים אותה
  // עם מים רותחים בלבד. באבקה היבשה יש 300-360 ל-100 גרם, אבל האבקה לא נאכלת:
  // מבשלים ומסננים, והכוס עצמה אפסית. אין גרסת חלב — זה לא משקה שקיים.
  { id: 'coffee_white', names: ['קפה לבן'], per100: [2, 0.1, 0, 0], sugar: 0, freeSugar: 0, fluid: 100, fiber: 0, unit: 'unit', unitGrams: 250, unitLabel: 'כוס', def: 1, gout: 'ok', src: 'הערכה' },
  { id: 'coffeemilk', names: ['קפה הפוך', 'הפוך', 'קפוצ\'ינו', 'לאטה'], per100: [45, 2.4, 3.4, 1.6], sugar: 3.4, freeSugar: 0, fluid: 100, fiber: 0, unit: 'unit', unitGrams: 200, unitLabel: 'כוס', def: 1, src: 'הערכה' },
  { id: 'cola', names: ['קולה', 'קוקה', 'ספרייט', 'פאנטה'], per100: [42, 0, 10.6, 0], sugar: 10.6, freeSugar: 10.6, fluid: 100, fiber: 0, unit: 'unit', unitGrams: 330, unitLabel: 'פחית', def: 1, src: 'USDA' },
  { id: 'coladiet', names: ['זירו', 'דיאט', 'לייט'], per100: [0.4, 0, 0, 0], sugar: 0, freeSugar: 0, fluid: 100, fiber: 0, unit: 'unit', unitGrams: 330, unitLabel: 'פחית', def: 1, src: 'USDA' },
];

// מיזוג: הטבלה של אבי + כל פריט-זרע שעוד לא קיים אצלו (לפי id). לא דורס עריכות שלו.
/**
 * מיזוג מסד התזונה: פריטי-הזרע תמיד בגרסה העדכנית, ומה שאבי הוסיף בעצמו נשמר.
 *
 * עד כה הפונקציה הוסיפה רק פריטים *חדשים* ולא נגעה בקיימים — וזה אומר שכל תיקון
 * לפריט קיים (כינוי חדש, ערך מתוקן) לעולם לא הגיע למכשיר של מי שכבר התקין את
 * האפליקציה: הטבלה שנשמרה אצלו נשארה מהיום שבו נזרעה. אין מסך לעריכת מאכלים,
 * אז אין מה לשמר בפריטי-זרע — הזרע מנצח, ופריטים שאינם בזרע (תוספות של אבי)
 * נשארים כמו שהם.
 */
export function mergeFoods(userFoods: FoodItem[] | undefined): FoodItem[] {
  const seedIds = new Set(SEED_FOODS.map(s => s.id));
  const mine = (Array.isArray(userFoods) ? userFoods : []).filter(f => f && f.id && !seedIds.has(f.id));
  return [...SEED_FOODS, ...mine];
}

export interface FoodLine { id: string; name: string; qty: number; qtyLabel: string; macro: [number, number, number, number]; sugar: number; freeSugar: number; fiber: number;
  /** פי כמה מהמנה הרגילה של המאכל. 1 = מנה אחת. ראו suspect. */
  servings: number;
  /** מ"ל נוזל בשורה הזו. על השורה ולא במפה לפי מאכל: ארבע כוסות תה הן
   *  ארבע שורות של אותו id, ומפה הייתה סופרת את המצטבר פעם לכל שורה. */
  fluidMl: number }
export interface FoodEstimate {
  lines: FoodLine[];
  total: { kcal: number; p: number; c: number; f: number; sugar: number; freeSugar: number; fiber: number; fluidMl: number };
  notInDB: string[];
  /** שורות שהמספר בהן חורג מכל סביר לפריט אחד. ראו IMPLAUSIBLE_KCAL. */
  suspect: string[];
}

// מחלקת השגיאה השלישית — מאכל נכון, כמות שגויה — אינה מופיעה באף תור, כי
// שני התורים בודקים זיהוי ולא כמות. זו ההגנה הכללית עליה: לא משנה איזה
// כינוי חסר ישבור את זה בפעם הבאה, מכפיל שגוי ייתפס.
//
// שני תנאים ביחד, ובכוונה. קלוריות לבדן פוסלות מגש פיצה אמיתי, שהוא 2,926
// ולגיטימי לחלוטין; מנות לבדן פוסלות עשר עגבניות. החשד הוא מכפיל גדול
// *וגם* תוצאה שחורגת מיעד יומי שלם — וזה בדיוק מה שקורה כשמילת מנה נבלעת
// והמספר מוכפל בפריט השלם במקום במנה שלו.
export const IMPLAUSIBLE_KCAL = 2500;
export const IMPLAUSIBLE_SERVINGS = 4;

const FILLER = ['עם', 'של', 'ללא', 'בלי', 'סוכר', 'מלח', 'קינמון', 'וניל', 'נענע', 'מנטה', 'קרח', 'כורכום', 'תמצית', 'שמן', 'בבוקר', 'בערב', 'בצהריים', 'קופסא', 'קופסה', 'גרם', 'גר', "ג'", 'כוס', 'בקבוק', 'מים', 'קצת', 'הרבה', 'ועוד', 'גדול', 'קטן', 'שומן', 'שמן זית', 'לימון'];

// מספרים במילים — "שתי במבות", "חביתה משתי ביצים". סדר: הארוך קודם (שתיים לפני שתי).
const WORD_NUM: Record<string, number> = {
  'שתיים': 2, 'שניים': 2, 'שלושה': 3, 'שלוש': 3, 'ארבעה': 4, 'ארבע': 4, 'חמישה': 5, 'חמש': 5,
  'שישה': 6, 'שש': 6, 'שבעה': 7, 'שבע': 7, 'שמונה': 8, 'תשעה': 9, 'תשע': 9, 'עשרה': 10, 'עשר': 10,
  'שתי': 2, 'שני': 2, 'אחת': 1, 'אחד': 1,
};
// מילות-יחידה: מסמנות שהמספר סופר מנות ולא גרמים
const UNIT_WORD = /פרוס|כפות|כפית|כף|כוס|קערי|קערה|צלחת|חופן|שקית|יחיד|חתיכ|נתח|קופס/;
// גודל הכף שנכתב מול גודל הכף של הפריט. כף = 3 כפיות — ובלי זה "כפית טחינה"
// נספרה ככף שלמה (89 קק"ל במקום 30), ו"כף דבש" ככפית (21 במקום 64).
const TBSP = /(?:^|\s)[מובכלה]?(?:כף|כפות)(?=\s|$)/;
const TSP = /(?:^|\s)[מובכלה]?(?:כפית|כפיות)(?=\s|$)/;
// כוס של מאכל שנמדד בכפות היא 240 מ"ל, לא כף אחת. "חצי כוס טחינה" היא 120 גרם
// ו-714 קק"ל, ולא כף אחת ו-89 — פער של 625 בדיווח אחד. זו מחלקה שלישית של
// טעות שקטה: המאכל נתפס נכון והכמות לא, ולכן לא unknownFoods ולא partialMatches
// רואים אותה — 'כוס' יושבת ב-FILLER והכיסוי יוצא מלא.
const CUP = /(?:^|\s)[מובכלה]?(?:כוס|כוסות|ספל)(?=\s|$)/;
const CUP_ML = 240;
const isSpoon = (f: FoodItem) => f.unitLabel === 'כף' || f.unitLabel === 'כפית';
function spoonScale(seg: string, food: FoodItem): number {
  if (isSpoon(food) && food.unitGrams && CUP.test(seg)) return CUP_ML / food.unitGrams;
  if (food.unitLabel === 'כף' && TSP.test(seg)) return 1 / 3;
  if (food.unitLabel === 'כפית' && TBSP.test(seg)) return 3;
  return 1;
}
const WORD_NUM_RE = new RegExp(`(?:^|\\s)[מובכלה]?(${Object.keys(WORD_NUM).join('|')})(?=\\s|$)`);

// כמה מהפריט הזה — מספר, "x2", "2 מנות", מספר במילים, או "חצי"; אחרת ברירת-המחדל.
// grams=true כשנכתב "גרם"/"גר'" במפורש → המספר הוא גרמים, גם לפריטי-יחידה.
// nameAt = איפה שם המאכל יושב בתוך הקטע, כדי להבדיל בין ספירה למשקל (ראה למטה).
function parseQty(seg: string, food: FoodItem, nameAt = -1): { qty: number; grams: boolean } {
  // כשנכתבה כף או כפית במפורש, היחידה הטבעית היא כף אחת — לא מנת ברירת-המחדל.
  // "כף טחינה" זו כף אחת, גם אם מנת ברירת-המחדל של טחינה היא שתי כפות.
  const spoonNamed = isSpoon(food) && (TSP.test(seg) || TBSP.test(seg) || CUP.test(seg));
  const r = parseQtyRaw(seg, food, nameAt, spoonNamed ? 1 : food.def);
  // "200 גרם" זה משקל מפורש — גודל הכף לא רלוונטי לו
  return r.grams ? r : { qty: r.qty * spoonScale(seg, food), grams: false };
}

function parseQtyRaw(seg: string, food: FoodItem, nameAt = -1, def = food.def): { qty: number; grams: boolean } {
  // מנקה אחוזי שומן ("5%", "5 אחוז") שלא ייחשבו ככמות — ברווחים, כדי לא להזיז מיקומים
  const s = seg.replace(/\d+(\.\d+)?\s*(?:%|אחוז)/g, m => ' '.repeat(m.length));
  // "מנה" = היחידה הטבעית של הפריט: לפריט-גרמים זו מנת ברירת-המחדל, לפריט-יחידה זו יחידה אחת.
  // בלי זה "3 חזה עוף" נספר כ-3 גרם (5 קק"ל) במקום 3 מנות.
  const portions = (n: number) => ({ qty: food.unit === 'g' ? n * def : n, grams: false });
  const mult = s.match(/[x×X]\s*(\d+(\.\d+)?)/);
  const dishes = s.match(/(\d+(\.\d+)?)\s*מנ(?:ה|ות)/);
  const times = mult ? parseFloat(mult[1]) : (dishes ? parseFloat(dishes[1]) : 1);
  // משקל מפורש: המספר הצמוד ל"גרם/גר'" הוא הגרמים (לא המספר הראשון במשפט), כפול מספר המנות.
  const gramNum = s.match(/(\d+(\.\d+)?)\s*(?:גרם|גר['׳])/);
  if (gramNum) return { qty: parseFloat(gramNum[1]) * times, grams: true };
  if (mult) return portions(parseFloat(mult[1]));
  if (dishes) return portions(parseFloat(dishes[1]));
  const word = s.match(WORD_NUM_RE);
  if (word) return portions(WORD_NUM[word[1]]);
  const num = s.match(/(\d+(\.\d+)?)/);
  if (num) {
    const n = parseFloat(num[1]);
    // מספר *לפני* השם הוא ספירה ("3 חזה עוף" = 3 מנות); *אחרי* השם הוא משקל ("חזה עוף 200").
    // מספר גדול לפני השם הוא עדיין משקל ("50 במבה") — אף אחד לא אוכל 50 מנות.
    // ספירה רק כשיש מה לספור: מנה מלאה (50 גר'+) או מילת-יחידה לפני השם ("2 פרוסות
    // גבינה צהובה"). אחרת "10 שקדים" היה הופך ל-10 חופנים במקום 10 שקדים.
    const countable = def >= 50 || UNIT_WORD.test(s.slice(0, nameAt < 0 ? 0 : nameAt));
    if (nameAt >= 0 && (num.index ?? 0) < nameAt && n <= 10 && countable) return portions(n);
    // פריט-יחידה עם מספר גדול אחריו = משקל, לא ספירה: "פיתת מחמצת 150" זה 150 גרם,
    // לא 150 פיתות (11,000 קק"ל). אף אחד לא אוכל 25 פיתות או 25 ביצים.
    if (food.unit !== 'g' && n >= 25) return { qty: n, grams: true };
    return { qty: n, grams: false };
  }
  if (/חצי/.test(seg)) return { qty: def * 0.5, grams: false };
  if (/(?:^|\s)רבע/.test(seg)) return { qty: def * 0.25, grams: false };
  return { qty: def, grams: false };
}

const PLURAL: Record<string, string> = { 'כף': 'כפות', 'כפית': 'כפיות', 'כוס': 'כוסות', 'פרוסה': 'פרוסות', 'מנה': 'מנות' };
function qtyLabel(food: FoodItem, qty: number): string {
  const n = Math.round(qty * 10) / 10;
  if (food.unit === 'g') return `${n}ג'`;
  // פחות מיחידה שלמה — "0.3 כף" לא אומר כלום. מציגים גרמים.
  if (n > 0 && n < 1 && food.unitGrams) return `${Math.round(qty * food.unitGrams * 10) / 10}ג'`;
  const lab = food.unitLabel;
  // 'יח', או תווית שכפולה בשם הפריט (פיתה/ביצה) → פשוט ×n
  if (!lab || lab === 'יח' || food.names[0].includes(lab)) return `×${n}`;
  return `${n} ${n === 1 ? lab : (PLURAL[lab] || lab)}`;
}

interface Hit { food: FoodItem; start: number; end: number }

// כל המאכלים שמופיעים בסגמנט אחד — לא רק אחד. "חזה עוף 200 גרם שעועית ירוקה 100 גרם"
// זה שני מאכלים גם בלי פסיק ביניהם. חפיפה → השם הספציפי מנצח ("שעועית ירוקה" לא "שעועית").
// פיצול הטקסט למקטעים. מוגדר פעם אחת — גם estimateFood וגם partialMatches משתמשים בו,
// ואסור שהם יתפצלו אחרת זה מזה.
// 'נס קפה עם חלב' הוא פריט אחד, אבל ' עם ' הוא מפריד — מכווצים לפני הפיצול.
// צורות רבים של מילות מנה. "7 משולשים פיצה לבנה" החזיר 8,736 קק"ל: המילה
// 'משולשים' לא הייתה כינוי, הפרסר התעלם ממנה, וה-7 הוכפל בפיצה *שלמה*.
// זו מחלקת השגיאה השלישית במלוא עוצמתה — המאכל זוהה נכון והכמות שיקרה,
// והיא אינה מופיעה לא ב-unknownFoods ולא ב-partialMatches.
// הנרמול מאחד את הצורות לצורת הסמיכות, שהיא הצורה שבכינויים.
// "7 משולשים של פיצה לבנה" נפל חזרה לפיצה שלמה כי 'של' חצץ בין מילת המנה
// לשם. אין כינוי אחד במסד שמכיל 'של' — יש בדיקה — ולכן אפשר להסיר אותו.
const PLURALS: [RegExp, string][] = [
  [/\s+של\s+/g, ' '],
  [/משולשים(?=\s)/g, 'משולשי'],
  [/פרוסות(?=\s)/g, 'פרוסת'],
  [/כוסות(?=\s)/g, 'כוסות'],
];
export const normalize = (text: string): string =>
  PLURALS.reduce((acc, [re, to]) => acc.replace(re, to),
    (text || '').replace(/קפה(?:\s+שחור)?\s+עם\s+חלב/g, 'קפה בחלב'));

export function splitSegments(t: string): string[] {
  return t.split(/[\n,·;]+|\.(?!\d)|\s+ו(?!ניל|ופל|יטמין|רוד|רק\s)|\s+עם\s+/).map(x => x.trim()).filter(x => x.length > 1);
}

// כינוי שיושב בתוך מילה עברית אחרת לגמרי. אי אפשר לדרוש גבול מילה גורף —
// ההתאמה לפי הכלה היא מה שמאפשר 'קישוא' לתפוס 'קישואים'. רשימה מפורשת וקצרה.
const ALIAS_TRAPS: { alias: string; inside: RegExp }[] = [
  { alias: 'חלב', inside: /^חלבו[נן]/ },                 // "משקה חלבון" → כוס חלב של 144 קק"ל
  { alias: 'שייק פירות', inside: /^שייק פירות\s+יער/ },   // "שייק פירות יער" → שייק הטחינה
  // 'שומן' מכיל 'שום' ולכן "חלב 3% שומן" הוסיף שיני שום. החריג בודק קדימה בלבד,
  // ולכן הוא לא עוזר ב'שומשום': שם ההתאמה נופלת על שלוש האותיות האחרונות (מ"ם
  // סופית), ואין מה לבדוק אחריהן. הפתרון שם הוא פריט 'שומשום' שגובר באורך.
  { alias: 'שום', inside: /^שומ[ןנ]/ },
];

function findHits(seg: string, foods: FoodItem[]): Hit[] {
  const all: Hit[] = [];
  for (const f of foods) for (const a of f.names) {
    const i = seg.indexOf(a);
    if (i === -1) continue;
    if (ALIAS_TRAPS.some(t => t.alias === a && t.inside.test(seg.slice(i)))) continue;
    all.push({ food: f, start: i, end: i + a.length });
  }
  all.sort((x, y) => (y.end - y.start) - (x.end - x.start)); // הארוך (הספציפי) ראשון
  const kept: Hit[] = [];
  for (const h of all) {
    if (kept.some(k => h.start < k.end && k.start < h.end)) continue; // חופף לשם ספציפי יותר
    if (kept.some(k => k.food.id === h.food.id)) continue;            // אותו מאכל בשני כינויים
    kept.push(h);
  }
  return kept.sort((a, b) => a.start - b.start);
}

// מספר "יתום" שצמוד לשם הבא ("...100 גרם **חצי** תפוח אדמה") שייך למאכל הבא, לא לקודם.
// כמות עם יחידה מפורשת ("200 גרם") נשארת אצל המאכל שלפניה — ככה כותבים בעברית.
const QTY_TAIL = /(?:^|\s)(\d+(?:\.\d+)?|חצי|רבע|שליש|שתי|שני|שלוש|שלושה|ארבע|ארבעה)\s*$/;

// חיתוך הסגמנט לפי המאכלים שנמצאו: כל מאכל מקבל את השם שלו ואת מה שנכתב אחריו
// (והראשון גם את מה שלפניו), כדי שכל אחד יקבל את הכמות שלו ולא של השכן.
function sliceBy(seg: string, hits: Hit[]): { text: string; nameAt: number }[] {
  let carry = '';
  return hits.map((h, i) => {
    const from = i === 0 ? 0 : h.start;
    const to = i + 1 < hits.length ? hits[i + 1].start : seg.length;
    const nameAt = carry.length + (h.start - from);
    let part = carry + seg.slice(from, to);
    carry = '';
    if (i + 1 < hits.length) {
      const m = part.match(QTY_TAIL);
      if (m) { carry = m[1] + ' '; part = part.slice(0, part.length - m[0].length); }
    }
    return { text: part, nameAt };
  });
}

// תחשיב מלא: מפרק לטקסט → פריטים עם כמות → קלוריות/מאקרו אמיתיים
export function estimateFood(text: string, foods: FoodItem[]): FoodEstimate {
  const lines: FoodLine[] = [];
  const notInDB: string[] = [];
  const byId = new Map(foods.map(f => [f.id, f]));
  const total = { kcal: 0, p: 0, c: 0, f: 0, sugar: 0, freeSugar: 0, fiber: 0, fluidMl: 0 };
  // מפריד: פסיק/נקודה/שורה, וגם מילת החיבור "ו" (הו' תמיד תחילית — נבלעת עם המפריד).
  // "או" לא מפריד — הוא "או" (אותה מנה בשני שמות), כדי לא לספור כפול.
  // חריג לוא"ו החיבור: מילים עבריות שמתחילות בוא"ו הן מעטות, ובלעדיהן "גלידת וניל"
  // נחתך ל"גלידת" + "ניל" והכינוי המלא לא נתפס לעולם.
  // ' עם ' הוא מפריד (ראו למטה), ולכן "נס קפה עם חלב" נחתך ל"נס קפה" + "חלב"
  // וה'חלב' נספר ככוס מלאה. מכווצים את הצירוף הזה — ורק אותו — לפני הפיצול.
  const t = normalize(text);
  const segments = splitSegments(t);

  for (const seg of segments) {
    const hits = findHits(seg, foods);
    if (!hits.length) {
      const stripped = seg.split(/\s+/).filter(w => !FILLER.some(g => w.includes(g)) && !/^\d+['"%]?$/.test(w)).join(' ');
      if (stripped.replace(/[^֐-׿]/g, '').length > 2) notInDB.push(seg.length > 24 ? seg.slice(0, 24) + '…' : seg);
      continue;
    }
    const parts = sliceBy(seg, hits);
    hits.forEach((h, i) => {
      const food = h.food;
      const { qty, grams } = parseQty(parts[i].text, food, parts[i].nameAt);
      const gramsEq = grams ? qty : (food.unit === 'g' ? qty : qty * (food.unitGrams || 100));
      const macro = food.per100.map(v => Math.round(v * gramsEq / 100)) as [number, number, number, number];
      // סוכר וסיבים נצברים בעשירית הגרם ומעוגלים רק בסוף: עשרים פריטים של
      // 0.4 גרם סיבים הם 8 גרם, ולא אפס כפי שעיגול פר-שורה היה מראה.
      const sugar = Math.round(food.sugar * gramsEq) / 100;
      const freeSugar = Math.round(food.freeSugar * gramsEq) / 100;
      const fiber = Math.round(food.fiber * gramsEq) / 100;
      // פי כמה מהמנה הרגילה של המאכל. זה המדד לחשד, לא הקלוריות לבדן:
      // מגש פיצה שלם הוא מנה אחת ולגיטימי, ו"7 פיצה לבנה" הוא פי שבע.
      const servings = grams
        ? (food.unit === 'g' ? qty / (food.def || 100) : qty / ((food.unitGrams || 100) * (food.def || 1)))
        : qty / (food.def || 1);
      lines.push({ id: food.id, name: food.names[0], qty, qtyLabel: grams ? `${qty}ג'` : qtyLabel(food, qty), macro, sugar, freeSugar, fiber, servings, fluidMl: food.fluid * gramsEq / 100 });
    });
  }

  // מנה מורכבת בולעת את מרכיביה. ' עם ' הוא מפריד, ולכן "פיצה לבנה עם
  // פטריות" מגיע לכאן כשתי שורות — הפיצה השלמה, ועוד 100 גרם פטריות
  // שכבר ספורים בתוכה. הצבירה נעשית אחרי הסינון ולא תוך כדי, אחרת
  // הסכום כולל שורות שהוסרו.
  const swallowed = new Set(lines.flatMap(l => byId.get(l.id)?.includes ?? []));
  const kept = lines.filter(l => !swallowed.has(l.id));
  for (const l of kept) {
    total.kcal += l.macro[0]; total.p += l.macro[1]; total.c += l.macro[2]; total.f += l.macro[3];
    total.sugar += l.sugar; total.freeSugar += l.freeSugar; total.fiber += l.fiber;
    total.fluidMl += l.fluidMl;
  }

  total.sugar = Math.round(total.sugar);
  total.freeSugar = Math.round(total.freeSugar);
  total.fluidMl = Math.round(total.fluidMl / 10) * 10;   // לעשרת המ"ל — דיוק גבוה מזה מדומה
  total.fiber = Math.round(total.fiber);
  const suspect = kept
    .filter(l => l.macro[0] >= IMPLAUSIBLE_KCAL && l.servings >= IMPLAUSIBLE_SERVINGS)
    .map(l => `${l.name} · ${l.qtyLabel}`);
  return { lines: kept, total, notInDB: notInDB.slice(0, 4), suspect };
}

/* ---------- תור המאכלים שהילה לא מכירה ----------
   אבי, 1.10.26: "כשאני כותב ביומן משהו והיא לא יודעת — שתאסוף את זה
   בלי שאצטרך להגיע לכאן בכל פעם."
   התור נגזר מהיומן בכל טעינה, ולא נשמר בשום מקום. כלומר הוא מרפא את עצמו:
   ברגע שהמאכל נכנס למסד, הוא נעלם מהתור לבד — בלי מחיקה ובלי כתיבה לנתונים. */
export interface UnknownFood {
  text: string;        // הקטע שלא זוהה, כפי שנכתב
  firstSeen: string;   // התאריך הראשון שבו הופיע
  lastSeen: string;
  times: number;       // בכמה ימים שונים הופיע — מה שחוזר, דחוף יותר
}

// מילים שמתארות כמות או כלי קיבול — לא שם של מאכל. בלעדיהן "שתי ביצים קשות"
// נראה כאילו הפרסר הבין 42% ממנו, בזמן שהוא הבין את כל מה שחשוב.
const QTY_WORDS = [
  ...Object.keys(WORD_NUM),
  'פרוסה', 'פרוסת', 'פרוסות', 'קערית', 'קעריות', 'קערה', 'גביע', 'גביעים',
  'מנה', 'מנות', 'כפית', 'כפיות', 'כף', 'כפות', 'יחידה', 'יחידות', 'חתיכה', 'חתיכות',
  'חצי', 'רבע', 'שליש', 'שלם', 'שלמה', 'אחת', 'אחד', 'בערך', 'כמו',
];

export interface PartialMatch {
  text: string;        // המקטע כפי שנכתב
  matched: string;     // מה שהפרסר תפס בתוכו
  coverage: number;    // איזה חלק מהמקטע הובן, 0-1
  firstSeen: string;
  lastSeen: string;
  times: number;
}

/**
 * מקטעים שהפרסר הבין רק חלקית. זה הסוג המסוכן של פער: "קישואים בתנור" נתפס
 * כ"קישוא" (17 קק"ל במקום 95), "ירך עוף" נתפס כ"עוף" (חזה, 165 במקום 232).
 * הם לא מופיעים ב-unknownFoods, כי משהו כן נתפס — ולכן אף אחד לא יודע עליהם.
 * המדד: כמה מאותיות המקטע נבלעו בכינוי שנתפס. מתעלמים ממילות מילוי וממספרים,
 * כי "200 גרם" הוא כמות ולא שם של מאכל.
 */
export function partialMatches(
  entries: { date: string; text?: string }[] | undefined,
  foods: FoodItem[],
  since?: string,
  threshold = 0.6,
): PartialMatch[] {
  const byText = new Map<string, PartialMatch>();
  for (const e of entries || []) {
    if (!e?.date || !e.text?.trim()) continue;
    if (since && e.date < since) continue;
    for (const seg of splitSegments(normalize(e.text))) {
      const hits = findHits(seg, foods);
      if (!hits.length) continue;                       // זה כבר בתור הלא-מזוהים
      // כמה אותיות עבריות "אמיתיות" יש במקטע. מילות כמות ויחידה אינן שם של
      // מאכל — "שתי פרוסות לחם" הוא לחם, ובלי הסינון הזה כל כמות נראית כפער.
      const meaningful = seg.split(/\s+/)
        .filter(w => !FILLER.some(g => w.includes(g)) && !/^\d+['"%]?$/.test(w)
                  && !QTY_WORDS.some(g => w === g || w === 'ו' + g || w === 'מ' + g))
        .join('').replace(/[^֐-׿]/g, '').length;
      if (meaningful < 4) continue;                     // מילה אחת קצרה — אין מה לפספס
      const taken = hits.reduce((n, h) => n + seg.slice(h.start, h.end).replace(/[^֐-׿]/g, '').length, 0);
      const coverage = Math.min(1, taken / meaningful);
      if (coverage >= threshold) continue;
      const text = seg.length > 40 ? seg.slice(0, 40) + '…' : seg;
      const matched = hits.map(h => h.food.names[0]).join(' + ');
      const key = text + '|' + matched;
      const cur = byText.get(key);
      if (cur) {
        cur.times += 1;
        if (e.date < cur.firstSeen) cur.firstSeen = e.date;
        if (e.date > cur.lastSeen) cur.lastSeen = e.date;
      } else {
        byText.set(key, { text, matched, coverage: Math.round(coverage * 100) / 100, firstSeen: e.date, lastSeen: e.date, times: 1 });
      }
    }
  }
  // הכי פחות מובן קודם — שם הסיכון לטעות הגדולה
  return [...byText.values()].sort((a, b) => a.coverage - b.coverage || b.times - a.times);
}

export function unknownFoods(
  entries: { date: string; text?: string }[] | undefined,
  foods: FoodItem[],
  since?: string,
): UnknownFood[] {
  const byText = new Map<string, UnknownFood>();
  for (const e of entries || []) {
    if (!e?.date || !e.text?.trim()) continue;
    if (since && e.date < since) continue;
    for (const raw of estimateFood(e.text, foods).notInDB) {
      const text = raw.trim();
      if (!text) continue;
      const cur = byText.get(text);
      if (cur) {
        cur.times += 1;
        if (e.date < cur.firstSeen) cur.firstSeen = e.date;
        if (e.date > cur.lastSeen) cur.lastSeen = e.date;
      } else {
        byText.set(text, { text, firstSeen: e.date, lastSeen: e.date, times: 1 });
      }
    }
  }
  // מה שחוזר קודם, ובין שווים — החדש קודם
  return [...byText.values()].sort((a, b) => b.times - a.times || b.lastSeen.localeCompare(a.lastSeen));
}
