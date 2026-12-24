# תכנון אנליטיקה

**כלי:** אין כלי חיצוני ואין שרת. כל האירועים נשמרים ביומן בטאבלט (IndexedDB, `lib/storage.ts`), המדדים מחושבים ממנו (`lib/kpi.ts`) ומוצגים במסך ההורה מאחורי השער. היומן נכנס לקובץ הגיבוי.

## שאלות עסקיות
1. האם רני רוצה לשחק? (חוזר כמעט כל יום, נשאר 15–20 דקות, מבקש לבד)
2. האם הוא לומד את האותיות בקצב של חודש?
3. האם הוא לומד מספרים וחיבור?
4. האם השליטה בעט משתפרת?
5. האם הוא לומד מילים באנגלית?
6. אילו משחקים הוא אוהב, ואילו הוא נוטש או מדלג?
7. האם הכלכלה מאוזנת? (קנייה כמעט בכל סשן, רמה כל ~3 סשנים)

## מדדים (KPI)
| מדד | הגדרה ונוסחה | חלון זמן | יעד | שאלה |
|---|---|---|---|---|
| ימי משחק | מספר ימים (Asia/Jerusalem) עם `session_started` | שבועי | ≥ 5 | 1 |
| אורך סשן | חציון `session_ended.duration_s` | שבועי | 15–20 דק' | 1 |
| ביקש לשחק | ספירת `parent_asked_to_play` | שבועי | עולה | 1 |
| אותיות ידועות | מספר אותיות שהמצב האחרון שלהן ב־`mastery_changed` הוא `known` | מצטבר | 22/22 תוך 30 יום | 2 |
| קצב אותיות | אותיות שעברו ל־`known` השבוע | שבועי | ≥ 5 | 2 |
| מספרים ידועים | כמו אותיות, למספרים 1–10 | מצטבר | 10/10 תוך 30 יום | 3 |
| דיוק חיבור | `item_answered` בחיבור עם `correct` ו־`attempt=1` ÷ כל הניסיונות הראשונים | 7 ימים מתגלגלים | ≥ 80% | 3 |
| דיוק מסלול | ממוצע `track_completed.accuracy` של 5 האחרונים | מתגלגל | עולה | 4 |
| ציון כתיבה | ממוצע `trace_completed.score` ברמה 3, לפי שבוע | שבועי | עולה | 4 |
| מילים ידועות | מילים באנגלית במצב `known` | מצטבר | ~32 | 5 |
| משחקים אהובים | חלוקת `mission_finished` לפי `game` | שבועי | – | 6 |
| נטישה | `mission_abandoned` ÷ `mission_started`, לפי `game` | שבועי | < 15% | 6 |
| זמן לעולם | סכום משך המשימות לפי `world` | שבועי | – | 6 |
| קניות לסשן | `item_purchased` ÷ סשנים | שבועי | ~1 | 7 |
| סשנים לרמה | סשנים בין שני `level_up` של אותו גיבור | מתגלגל | ~3 | 7 |

## אירועים
| אירוע | מתי נשלח | צד | מאפיינים | איפה בקוד |
|---|---|---|---|---|
| `session_started` | אחרי הברכה | לקוח | `session_id`, `hero_id` | `lib/session` |
| `session_ended` | סיכום / חוסר פעילות / סגירה | לקוח | `session_id`, `duration_s`, `missions`, `reason` | `lib/session` |
| `world_entered` | נגיעה שנייה על מקום בעיר | לקוח | `world` | `app/(play)/city` |
| `mission_started` | תחילת משימה | לקוח | `mission_id`, `world`, `game`, `item_id`, `level`, `golden` | מסגרת המשימה |
| `mission_finished` | אחרי הפריט האחרון | לקוח | `mission_id`, `stars`, `coins`, `duration_s` | מסגרת המשימה |
| `mission_abandoned` | יציאה באמצע (בית / סוף סשן) | לקוח | `mission_id`, `items_done` | מסגרת המשימה |
| `item_answered` | כל תשובה | לקוח | `mission_id`, `item_id`, `correct`, `attempt`, `ms` | מסגרת המשימה |
| `trace_completed` | סוף עקיבה | לקוח | `item_id`, `stage`, `level`, `score`, `result` | משחק הכתיבה |
| `track_completed` | סוף מסלול | לקוח | `track_id`, `accuracy`, `duration_ms` | `lib/games/track` |
| `mastery_changed` | מעבר מצב | לקוח | `item_id`, `from`, `to` | `lib/learning` (נקרא מהמסגרת) |
| `golden_completed` | סוף משימת זהב | לקוח | `world`, `item_id` | מסגרת המשימה |
| `quiz_started` | כניסה לבוחן | לקוח | `quiz_id`, `item_id` | `components/Quiz.tsx` |
| `quiz_stage_finished` | סוף שלב בבוחן | לקוח | `quiz_id`, `stage`, `mistakes`, `passed` | `components/Quiz.tsx` |
| `quiz_finished` | סוף 8 השלבים | לקוח | `quiz_id`, `item_id`, `correct`, `passed` | `components/Quiz.tsx` |
| `quiz_abandoned` | יציאה באמצע הבוחן | לקוח | `quiz_id`, `stages_done` | `components/Quiz.tsx` |
| `level_up` | עליית רמה | לקוח | `hero_id`, `level` | `lib/economy` (נקרא מהמסגרת) |
| `item_purchased` | קנייה הצליחה | לקוח | `item_id`, `price`, `balance_after` | `components/Shop.tsx` |
| `parent_asked_to_play` | לחיצה במסך ההורה | לקוח | – | `components/Parent.tsx` |

כל אירוע נושא `id` ייחודי ו־`at` (UTC; המדדים מחושבים ב־Asia/Jerusalem). שחזור מגיבוי לא יוצר כפילויות לפי `id`.

## משפכים
1. **סשן:** `session_started` → `world_entered` → `mission_started` → `mission_finished` → `session_ended` עם `reason=soft_limit` (סשן "מלא").
2. **משימה:** `mission_started` → פריט 1 → … → `mission_finished`; איפה יוצאים (`mission_abandoned.items_done`).
3. **אות:** `new` → `practicing` → `known`; כמה ימים כל מעבר לוקח, לפי אות.
4. **כלכלה:** `mission_finished` → ברקים מספיקים → `item_purchased`.

## פרטיות
- בלי שם, תמונה, קול או טקסט חופשי באירועים. שם הילד רק בקובצי הקול.
- אין מזהה ילד ואין חשבון: הנתונים לא יוצאים מהטאבלט.
- חריג אחד: נקודות קו של ניסיון כתיבה אחד לאות לשבוע (S20), בטבלה נפרדת.
- הסכמה: ההורה הוא המשתמש היחיד ובעל הנתונים; אין משתמשים חיצוניים ולכן אין טופס הסכמה.
- שמירה: עד שההורה מוחק. "מחק הכול" מוחק אירועים, התקדמות ונקודות כתיבה.
- אם האפליקציה תיפתח למשפחות אחרות: צריך מדיניות פרטיות, הסכמת הורה מפורשת ובדיקה מול חוק הגנת הפרטיות ו־COPPA. לא בגרסה הזו.

## כלי ודשבורד
- אין כלי חיצוני. השאילתות ב־`lib/kpi` (פונקציות שמקבלות אירועים ומחזירות מדדים; עם בדיקות יחידה).
- מסך ההורה מציג את כל המדדים מהטבלה למעלה, עם היעד לידם.
- גישה: ההורה בלבד.
