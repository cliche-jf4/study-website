# Quiz source format (`quiz-src/<id>.json`)

One JSON file per playable worksheet. `node tools/validate-quiz.mjs` checks every file and builds `js/quiz-data.js`.

```jsonc
{
  "id": "bio-ch5",                       // unique, kebab-case
  "subject": "biology",                  // biology | physics | chemistry | mathematics-b | further-pure-maths
  "title": "Chapter 5 · Blood & Circulation",
  "files": ["subjects/biology/blank-worksheets/....pdf"],   // blank/solved PDFs that launch this quiz (exact hrefs)
  "source": "subjects/biology/solved-worksheets/....pdf",   // where the answers came from
  "groups": [{
    "id": "1", "title": "Question 1",
    "context": "Shared stem text shown above all parts (plain text, \n allowed).",
    "figures": ["assets/quiz-img/bio-ch5-p1-i0.png"],        // shown with the group
    "declaredMarks": 8,                                      // the "(8 marks)" printed on the paper; validator checks the parts sum to it
    "parts": [ /* see below */ ]
  }]
}
```

## Parts (every part is ONE answer box)
Common: `id` (unique in file, e.g. `"1a"`, `"1b-i"`), `ref` (printed label, e.g. `"(a)"`, `"(b)(i)"`), `prompt` (the question text only —
**never include the answer**), `marks` (integer, as printed), `type`, optional `figures` (array of image paths),
`scheme` (the original mark-scheme text, shown to the student after marking — copy it faithfully).

| type | extra fields |
|---|---|
| `mcq` | `options:[{key:"A",text:"…"}]`, `answer:{key:"B"}` |
| `multi` (tick N boxes) | `options`, `answer:{keys:["A","C"]}` — marks split evenly |
| `short` (typed text) | `answer:{ mode:"all"\|"anyN", n?:number, points:[{ label?:"short name", alts:["phrase", "other wording"], marks?:1, reject?:["phrase that must NOT be present"] }] }` |
| `numeric` | `answer:{ value:30, tol?:0.5 (absolute) , rtol?:0.01 (relative, default 1%), alts?:[other acceptable values], units?:["ohm"], working?:[{alts:[...],marks?:1}] }` — correct value ⇒ full marks; otherwise working points score up to marks-1 |
| `table` | `table:{ headers:["Component","Function"], rows:[["Red blood cells",{"input":true,"answer":["transport oxygen","carry oxygen"]}], …] }`; cells that are plain strings are shown as given; `{input:true}` cells are typed answers; marks split evenly (or `cell.marks`) |
| `graph` | `graph:{ x:{label:"Time (months)"}, y:{label:"Haemoglobin (g/100 cm³)"}, expected:[[0,5],[1,7.6]], tol:{x:0.2,y:0.3}, checks:[{id:"S",type:"scale",marks:1,label:"scale over half grid"},{id:"A",type:"axes",marks:2,splitMarks:true,xAny:["time"],yAny:["haemoglobin","hemoglobin"],label:"axes labelled"},{id:"P",type:"points",marks:1},{id:"L",type:"line",mode:"join"\|"best",marks:1}] , expectedLine?:{m,c,tol} }` — check marks must sum to `marks` |
| `draw` / `selfmark` (draw a diagram, label a picture, anything not typable) | `answer:{ points:[{label:"…", alts:["…"], marks:1}] }` — student ticks the points they achieved; marks must sum to `marks` |

### Writing good `alts` (this is what decides the marking quality)
* Each **point** = one mark-scheme marking point. `alts` = every acceptable way to say it (copy the `/` alternatives from the mark scheme).
* Matching = all key words of an alternative present (order-free, plurals/UK-US spelling ignored; ≥80% of words for long phrases). So write
  alternatives as **short key phrases (2–6 words)**, not whole sentences, and add synonyms the examiners accept.
* `mode:"all"` — every point counts (sum of point marks = part marks). `mode:"anyN"` — "any 3 of" style, `n` = marks available.
* Use `reject` for "do not accept …" rules.
* If a question genuinely cannot be typed or matched (sketch, label positions), use `draw`.
* Never put answer text in `prompt`/`context`. Do not invent questions or answers: if the source is unclear, copy the source wording.
* Keep every question and every mark from the source — totals must equal the paper.
