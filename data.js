/* ==========================================================================
   Dr.Share Lecture Hub — sample content + guideline source of truth
   Everything clinical lives here (GUIDE) or in the admin-editable store (SEED).
   ========================================================================== */

/* ---------- Guideline source of truth (read by the calculators) ----------
   Values for GOLD come from Dr.Share's GOLD 2027 video script / deck notes
   (GOLD 2026 v1.3, GOLD 2027 v1.1). status:"verify" = Dr. Davin must check
   against the full report before publishing. */
window.GUIDE = {
  gold: {
    version: "GOLD 2027 v1.1", status: "verify",
    source: "GOLD 2027 Report v1.1, as summarised in the Dr.Share COPD GOLD 2027 video script. Add page numbers.",
    ratioCut: 0.70, ratioGrey: [0.60, 0.80],
    mmrcHigh: 2, symptomCut: 10, eosCut: 300,
    grades: [
      { g: 1, label: "GOLD 1 · Mild", min: 80 },
      { g: 2, label: "GOLD 2 · Moderate", min: 50 },
      { g: 3, label: "GOLD 3 · Severe", min: 30 },
      { g: 4, label: "GOLD 4 · Very severe", min: 0 }
    ],
    groups: {
      A: "Fewer symptoms (mMRC 0–1 or CAAT <10) and no moderate/severe exacerbation in the last year.",
      B: "More symptoms (mMRC ≥2 or CAAT ≥10) and no moderate/severe exacerbation in the last year.",
      E: "≥1 moderate or severe exacerbation in the last year, regardless of symptom score."
    },
    initial: {
      A: "LAMA (new in GOLD 2027). A short-acting bronchodilator only if a LAMA is unavailable.",
      B: "LABA + LAMA.",
      E: "LABA + LAMA. Consider initial triple therapy (LABA + LAMA + ICS) if blood eosinophils ≥300 cells/µL."
    },
    always: "Every patient: short-acting rescue bronchodilator, smoking-cessation support, vaccinations, inhaler-technique teaching, written action plan, pulmonary rehabilitation where indicated. If asthma is present, include an ICS."
  },
  curb65: {
    version: "CURB-65 (BTS)", status: "ok",
    source: "Lim WS et al., Thorax 2003;58:377–82. BTS pneumonia guideline.",
    ureaMmol: 7, ureaBun: 19, rr: 30, sbp: 90, dbp: 60, age: 65,
    bands: [
      { max: 1, label: "Low risk", text: "Score 0–1: low 30-day mortality. Consider home treatment if clinically appropriate and safe." },
      { max: 2, label: "Moderate risk", text: "Score 2: consider short-stay inpatient or hospital-supervised outpatient treatment." },
      { max: 5, label: "High risk", text: "Score 3–5: severe pneumonia. Manage as inpatient; assess for ICU (especially score 4–5)." }
    ]
  },
  asthma: {
    version: "GINA 2026 (adults & adolescents ≥12 y)", status: "verify",
    source: "GINA strategy report. Built from the GINA stepwise figure; verify against the current report before publishing.",
    track1: [
      "Steps 1–2: as-needed low-dose ICS-formoterol",
      "Step 3: low-dose maintenance ICS-formoterol (+ as-needed ICS-formoterol)",
      "Step 4: medium-dose maintenance ICS-formoterol (+ as-needed)",
      "Step 5: add-on LAMA; refer for phenotypic assessment ± anti-IgE, anti-IL5/5R, anti-IL4Rα, anti-TSLP"
    ],
    track2: [
      "Step 1: low-dose ICS whenever SABA is taken",
      "Step 2: daily low-dose ICS (or ICS whenever SABA is taken)",
      "Step 3: low-dose ICS-LABA",
      "Step 4: medium/high-dose ICS-LABA",
      "Step 5: add-on LAMA; refer for phenotypic assessment ± biologic"
    ],
    checkFirst: "Before stepping up: check inhaler technique, adherence, trigger exposure, comorbidities (rhinitis, GERD, obesity, anxiety) and confirm the diagnosis."
  },
  spiro: {
    version: "ATS/ERS + GOLD", status: "ok",
    source: "Post-bronchodilator FEV1/FVC <0.70 (GOLD); reversibility >12% and >200 mL (ATS/ERS, GINA).",
    revPct: 12, revMl: 200
  },
  oxygen: {
    version: "BTS oxygen guideline", status: "ok",
    source: "BTS Guideline for oxygen use in adults, Thorax 2017.",
    general: "94–98%", hypercapnicRisk: "88–92%"
  }
};

/* ---------- UI text ---------- */
window.I18N = {
  en: {
    home: "Home", lectures: "Lectures", practice: "Practice", tools: "Tools", me: "Me",
    live: "Live", resources: "Resources", ask: "Ask the Doctor", about: "About", admin: "Admin",
    search: "Search lectures, questions, tools…", startLearning: "Start learning", joinLive: "Join next live",
    continue: "Continue where you left off", newLectures: "New lectures", featured: "Featured series",
    dailyQ: "Daily question", upcoming: "Upcoming live session", seeAll: "See all", comingSoon: "Coming soon",
    quiz: "Quiz bank", cases: "Clinical cases", flash: "Flashcards", lecturesCount: "lectures",
    keyPoints: "Key points", slides: "Slides", infographic: "Infographic", references: "References",
    quickQuiz: "Quick quiz", related: "Related lectures", notes: "My notes", transcript: "Transcript",
    chapters: "Chapters", markDone: "Mark complete", done: "Completed", bookmark: "Bookmark", saved: "Saved",
    next: "Next", back: "Back", submit: "Submit", save: "Save", cancel: "Cancel", delete: "Delete", edit: "Edit", add: "Add", close: "Close",
    start: "Start", finish: "Finish", retry: "Try again", result: "Result", score: "Score", correct: "Correct", wrong: "Incorrect",
    explanation: "Explanation", practiceMode: "Practice", examMode: "Exam (timed)", dailyMode: "Daily question", weakMode: "Weak topics",
    allTopics: "All topics", questionsN: "Number of questions", minutes: "min",
    progress: "My progress", streak: "day streak", badges: "Badges", certificates: "Certificates", getCert: "Get certificate",
    download: "Download", print: "Print / Save as PDF", yourName: "Your name", askPlaceholder: "Type your question (no patient names or photos)…",
    send: "Send question", sent: "Thank you — your question was sent to Dr. Davin.",
    disclaimer: "For medical education only. Not a substitute for clinical judgement, local protocols or specialist advice.",
    noPatientData: "No patient names, photos or identifiers. This is education, not personal medical advice.",
    verifyBadge: "Source to be verified", sourceLabel: "Source", language: "Language", theme: "Theme", install: "Install app",
    level: "Level", topic: "Topic", type: "Type", all: "All", video: "Video", audio: "Audio",
    student: "Student", resident: "Resident", gp: "GP / Nurse", hostRole: "Pulmonologist",
    calculate: "Calculate", reset: "Reset", copyResult: "Copy result", share: "Share", copied: "Copied",
    adminLogin: "Admin sign-in", password: "Password", setPassword: "Create admin password", signIn: "Sign in", signOut: "Sign out",
    publish: "Published", draft: "Draft", live2: "LIVE NOW", startsIn: "Starts in", addToCal: "Add to calendar", join: "Join", replay: "Replay",
    faq: "Frequently asked", noResults: "Nothing found.", selfTest: "Self-test", sampleNotice: "Sample content — replace in Admin.",
    contact: "Contact", biography: "Biography", resumeFrom: "Resume", chaptersEmpty: "No chapters yet.",
    again: "Again", hard: "Hard", good: "Good", easy: "Easy", showAnswer: "Show answer", dueToday: "due today", cardsLeft: "cards left",
    masteryByTopic: "Mastery by topic", history: "Score history", attempts: "attempts", reviewWrong: "Review wrong answers",
    premium: "Premium", premiumAccess: "Premium access", unlock: "Unlock", accessCode: "Access code", enterCode: "Enter your access code", unlocked: "Unlocked! Enjoy the lecture.",
    howToBuy: "How to get access", messageToBuy: "Message to buy", copyMessage: "Copy message", allPremium: "All premium content", series: "Series", lecture: "Lecture",
    payNote: "Payment is made outside this app (bank, KHQR or wallet). Never send card numbers or bank passwords in a chat.", premiumInside: "What is inside", keyPointsInside: "key points", myUnlocks: "My unlocked content", expires: "Expires", noUnlocks: "Nothing unlocked on this device yet.", needAllCode: "Needs an “All premium content” code",
    attachments: "Files & downloads", view: "View", watch: "Watch", openLink: "Open", askAi: "Ask AI about this lecture", ai: "AI Tools", aiTools: "AI Tools", aiTask: "What should the AI do?",
    openIn: "Open in", copyPrompt: "Copy prompt", promptCopied: "Prompt copied. Paste it into the AI.", aiNote: "This opens an outside AI site and sends it only the lecture notes shown in the prompt. AI can be wrong: check every answer against the guideline.",
    studyHelper: "AI study helper", promptLibrary: "Prompt library", chooseLecture: "Choose a lecture", aiToolsList: "AI tools", onlyThisDevice: "Stored on this device only", fileMissing: "This file is stored on another device or was removed.",
    quizSet: "Quiz set", lectureQuiz: "Lecture quiz", questionsCount: "questions", passMark: "Pass mark", passed: "Passed", notPassed: "Not passed yet", takeQuiz: "Take the quiz",
    register: "Register & pay", askPrice: "Ask for price", haveAccount: "Have an account?", account: "My account", username: "Username", signedInAs: "Signed in as", signedOutDone: "Signed out", loginWrong: "Username or password is not correct.", loginExpired: "This account has expired. Ask Dr. Davin to renew it.", loginNeedsHttps: "Sign-in needs a secure (https) page.", loginHint: "Dr. Davin sends your username and password after payment.", accountSignIn: "Sign in to your account", registerPay: "Register and pay to use the app", choosePlan: "1 · Choose your plan", yourDetails: "2 · Your details", payHow: "3 · Pay", sendReq: "4 · Send your request",
    contactField: "Phone or Telegram", emailOptional: "Email (optional)", paymentMethod: "Payment method", payRef: "Payment reference (optional for now)", createRequest: "Create my request",
    requestCode: "Request code", requestReady: "Your request is ready. Send it to Dr. Davin together with your payment receipt.", sendVia: "Send via", copyRequest: "Copy request",
    myRequests: "My requests", haveCode: "Already have your access code?", days: "days", lifetime: "Lifetime", validFor: "Valid for", fromFirstUse: "from first use", planPrice: "Price",
    noPlans: "No plans yet.", regPrivacy: "Your details are not stored online. They only go in the message you send.",
    regIntro: "Pick a plan, pay by bank, KHQR or wallet, send your request and receipt, then type the access code you receive.", payTo: "Pay to", noteRef: "Write your request code in the payment note.",
    requestSaved: "Request saved on this device.", fillRequired: "Please enter your name and your phone or Telegram.", statusSent: "Sent, waiting for payment check"
  },
  km: {
    home: "ទំព័រដើម", lectures: "មេរៀន", practice: "ហ្វឹកហាត់", tools: "ឧបករណ៍", me: "ខ្ញុំ",
    live: "ផ្សាយផ្ទាល់", resources: "ឯកសារ", ask: "សួរគ្រូពេទ្យ", about: "អំពី", admin: "អ្នកគ្រប់គ្រង",
    search: "ស្វែងរកមេរៀន សំណួរ ឧបករណ៍…", startLearning: "ចាប់ផ្តើមរៀន", joinLive: "ចូលផ្សាយផ្ទាល់បន្ទាប់",
    continue: "បន្តពីកន្លែងដែលអ្នកឈប់", newLectures: "មេរៀនថ្មី", featured: "ស៊េរីពិសេស",
    dailyQ: "សំណួរប្រចាំថ្ងៃ", upcoming: "ការផ្សាយផ្ទាល់ខាងមុខ", seeAll: "មើលទាំងអស់", comingSoon: "ឆាប់ៗនេះ",
    quiz: "កម្រងសំណួរ", cases: "ករណីព្យាបាល", flash: "កាតចងចាំ", lecturesCount: "មេរៀន",
    keyPoints: "ចំណុចសំខាន់ៗ", slides: "ស្លាយ", infographic: "រូបភាពសង្ខេប", references: "ឯកសារយោង",
    quickQuiz: "សំណួរខ្លីៗ", related: "មេរៀនពាក់ព័ន្ធ", notes: "កំណត់ចំណាំរបស់ខ្ញុំ", transcript: "ប្រតិចារិក",
    chapters: "ជំពូក", markDone: "សម្គាល់ថាបានចប់", done: "បានចប់", bookmark: "ចំណាំទុក", saved: "បានរក្សាទុក",
    next: "បន្ទាប់", back: "ត្រឡប់ក្រោយ", submit: "បញ្ជូន", save: "រក្សាទុក", cancel: "បោះបង់", delete: "លុប", edit: "កែប្រែ", add: "បន្ថែម", close: "បិទ",
    start: "ចាប់ផ្តើម", finish: "បញ្ចប់", retry: "ព្យាយាមម្តងទៀត", result: "លទ្ធផល", score: "ពិន្ទុ", correct: "ត្រូវ", wrong: "ខុស",
    explanation: "ការពន្យល់", practiceMode: "ហ្វឹកហាត់", examMode: "ប្រឡង (កំណត់ពេល)", dailyMode: "សំណួរប្រចាំថ្ងៃ", weakMode: "ប្រធានបទខ្សោយ",
    allTopics: "គ្រប់ប្រធានបទ", questionsN: "ចំនួនសំណួរ", minutes: "នាទី",
    progress: "វឌ្ឍនភាពរបស់ខ្ញុំ", streak: "ថ្ងៃជាប់គ្នា", badges: "ស្លាកសញ្ញា", certificates: "វិញ្ញាបនបត្រ", getCert: "ទទួលវិញ្ញាបនបត្រ",
    download: "ទាញយក", print: "បោះពុម្ព / រក្សាទុកជា PDF", yourName: "ឈ្មោះរបស់អ្នក", askPlaceholder: "វាយសំណួររបស់អ្នក (មិនត្រូវមានឈ្មោះ ឬរូបភាពអ្នកជំងឺ)…",
    send: "ផ្ញើសំណួរ", sent: "អរគុណ — សំណួររបស់អ្នកត្រូវបានផ្ញើជូនលោកវេជ្ជបណ្ឌិត។",
    disclaimer: "សម្រាប់ការអប់រំវេជ្ជសាស្ត្រប៉ុណ្ណោះ។ មិនជំនួសការវិនិច្ឆ័យគ្លីនិក ពិធីសារក្នុងស្រុក ឬយោបល់អ្នកឯកទេសឡើយ។",
    noPatientData: "កុំដាក់ឈ្មោះ រូបថត ឬព័ត៌មានសម្គាល់អ្នកជំងឺ។ នេះជាការអប់រំ មិនមែនជាយោបល់វេជ្ជសាស្ត្រផ្ទាល់ខ្លួនទេ។",
    verifyBadge: "ត្រូវផ្ទៀងផ្ទាត់ប្រភព", sourceLabel: "ប្រភព", language: "ភាសា", theme: "ស្បែកកម្មវិធី", install: "ដំឡើងកម្មវិធី",
    level: "កម្រិត", topic: "ប្រធានបទ", type: "ប្រភេទ", all: "ទាំងអស់", video: "វីដេអូ", audio: "សំឡេង",
    student: "និស្សិត", resident: "គ្រូពេទ្យលេខាធិការ", gp: "គ្រូពេទ្យទូទៅ / គិលានុបដ្ឋាក", hostRole: "គ្រូពេទ្យឯកទេសសួត",
    calculate: "គណនា", reset: "កំណត់ឡើងវិញ", copyResult: "ចម្លងលទ្ធផល", share: "ចែករំលែក", copied: "បានចម្លង",
    adminLogin: "ចូលជាអ្នកគ្រប់គ្រង", password: "ពាក្យសម្ងាត់", setPassword: "បង្កើតពាក្យសម្ងាត់អ្នកគ្រប់គ្រង", signIn: "ចូល", signOut: "ចាកចេញ",
    publish: "បានផ្សាយ", draft: "ព្រាង", live2: "កំពុងផ្សាយ", startsIn: "ចាប់ផ្តើមក្នុង", addToCal: "បន្ថែមទៅប្រតិទិន", join: "ចូលរួម", replay: "មើលឡើងវិញ",
    faq: "សំណួរដែលសួរញឹកញាប់", noResults: "រកមិនឃើញទេ។", selfTest: "តេស្តខ្លួនឯង", sampleNotice: "មាតិកាគំរូ — ជំនួសក្នុងផ្នែកអ្នកគ្រប់គ្រង។",
    contact: "ទំនាក់ទំនង", biography: "ប្រវត្តិរូប", resumeFrom: "បន្ត", chaptersEmpty: "មិនទាន់មានជំពូកទេ។",
    again: "ម្តងទៀត", hard: "ពិបាក", good: "ល្អ", easy: "ងាយ", showAnswer: "បង្ហាញចម្លើយ", dueToday: "ត្រូវរំលឹកថ្ងៃនេះ", cardsLeft: "កាតនៅសល់",
    masteryByTopic: "កម្រិតជំនាញតាមប្រធានបទ", history: "ប្រវត្តិពិន្ទុ", attempts: "ដង", reviewWrong: "ពិនិត្យចម្លើយខុស",
    premium: "ពិសេស (បង់ប្រាក់)", premiumAccess: "សិទ្ធិចូលប្រើមាតិកាពិសេស", unlock: "ដោះសោ", accessCode: "លេខកូដចូលប្រើ", enterCode: "បញ្ចូលលេខកូដចូលប្រើរបស់អ្នក", unlocked: "ដោះសោរួចរាល់! សូមរីករាយនឹងមេរៀន។",
    howToBuy: "របៀបទទួលបានសិទ្ធិ", messageToBuy: "ផ្ញើសារដើម្បីទិញ", copyMessage: "ចម្លងសារ", allPremium: "មាតិកាពិសេសទាំងអស់", series: "ស៊េរី", lecture: "មេរៀន",
    payNote: "ការបង់ប្រាក់ធ្វើនៅក្រៅកម្មវិធីនេះ (ធនាគារ KHQR ឬកាបូបអេឡិចត្រូនិក)។ កុំផ្ញើលេខកាត ឬពាក្យសម្ងាត់ធនាគារក្នុងការសន្ទនា។", premiumInside: "អ្វីដែលមាននៅខាងក្នុង", keyPointsInside: "ចំណុចសំខាន់", myUnlocks: "មាតិកាដែលខ្ញុំបានដោះសោ", expires: "ផុតកំណត់", noUnlocks: "មិនទាន់មានមាតិកាដោះសោលើឧបករណ៍នេះទេ។", needAllCode: "ត្រូវការលេខកូដ «មាតិកាពិសេសទាំងអស់»",
    attachments: "ឯកសារ និងការទាញយក", view: "មើល", watch: "មើលវីដេអូ", openLink: "បើក", askAi: "សួរ AI អំពីមេរៀននេះ", ai: "ឧបករណ៍ AI", aiTools: "ឧបករណ៍ AI", aiTask: "តើអ្នកចង់ឱ្យ AI ធ្វើអ្វី?",
    openIn: "បើកក្នុង", copyPrompt: "ចម្លងសំណួរ", promptCopied: "បានចម្លងសំណួរ។ សូមបិទភ្ជាប់ក្នុង AI។", aiNote: "វានឹងបើកគេហទំព័រ AI ខាងក្រៅ ហើយផ្ញើតែកំណត់ត្រាមេរៀនក្នុងសំណួរប៉ុណ្ណោះ។ AI អាចខុស៖ សូមផ្ទៀងផ្ទាត់ជាមួយគោលការណ៍ណែនាំ។",
    studyHelper: "ជំនួយការសិក្សា AI", promptLibrary: "បណ្ណាល័យសំណួរ", chooseLecture: "ជ្រើសរើសមេរៀន", aiToolsList: "ឧបករណ៍ AI", onlyThisDevice: "រក្សាទុកលើឧបករណ៍នេះប៉ុណ្ណោះ", fileMissing: "ឯកសារនេះនៅលើឧបករណ៍ផ្សេង ឬត្រូវបានលុប។",
    quizSet: "ឈុតកម្រងសំណួរ", lectureQuiz: "កម្រងសំណួរមេរៀន", questionsCount: "សំណួរ", passMark: "ពិន្ទុជាប់", passed: "ជាប់", notPassed: "មិនទាន់ជាប់", takeQuiz: "ធ្វើកម្រងសំណួរ",
    register: "ចុះឈ្មោះ និងបង់ប្រាក់", askPrice: "សួរតម្លៃ", haveAccount: "មានគណនីហើយឬនៅ?", account: "គណនីរបស់ខ្ញុំ", username: "ឈ្មោះអ្នកប្រើ", signedInAs: "បានចូលជា", signedOutDone: "បានចាកចេញ", loginWrong: "ឈ្មោះអ្នកប្រើ ឬពាក្យសម្ងាត់មិនត្រឹមត្រូវ។", loginExpired: "គណនីនេះបានផុតកំណត់។ សូមសុំលោកវេជ្ជបណ្ឌិត Davin ដើម្បីបន្ត។", loginNeedsHttps: "ការចូលត្រូវការទំព័រសុវត្ថិភាព (https)។", loginHint: "លោកវេជ្ជបណ្ឌិត Davin ផ្ញើឈ្មោះអ្នកប្រើ និងពាក្យសម្ងាត់ជូនអ្នក បន្ទាប់ពីបង់ប្រាក់។", accountSignIn: "ចូលទៅក្នុងគណនីរបស់អ្នក", registerPay: "ចុះឈ្មោះ និងបង់ប្រាក់ដើម្បីប្រើកម្មវិធី", choosePlan: "១ · ជ្រើសរើសគម្រោង", yourDetails: "២ · ព័ត៌មានរបស់អ្នក", payHow: "៣ · បង់ប្រាក់", sendReq: "៤ · ផ្ញើសំណើរបស់អ្នក",
    contactField: "លេខទូរស័ព្ទ ឬ Telegram", emailOptional: "អ៊ីមែល (ស្រេចចិត្ត)", paymentMethod: "វិធីបង់ប្រាក់", payRef: "លេខយោងការបង់ប្រាក់ (មិនចាំបាច់ឥឡូវ)", createRequest: "បង្កើតសំណើរបស់ខ្ញុំ",
    requestCode: "លេខកូដសំណើ", requestReady: "សំណើរបស់អ្នករួចរាល់។ សូមផ្ញើទៅលោកវេជ្ជបណ្ឌិត Davin ជាមួយបង្កាន់ដៃបង់ប្រាក់។", sendVia: "ផ្ញើតាម", copyRequest: "ចម្លងសំណើ",
    myRequests: "សំណើរបស់ខ្ញុំ", haveCode: "មានលេខកូដចូលប្រើហើយឬនៅ?", days: "ថ្ងៃ", lifetime: "ជារៀងរហូត", validFor: "មានសុពលភាព", fromFirstUse: "ចាប់ពីថ្ងៃប្រើដំបូង", planPrice: "តម្លៃ",
    noPlans: "មិនទាន់មានគម្រោងទេ។", regPrivacy: "ព័ត៌មានរបស់អ្នកមិនត្រូវបានរក្សាទុកលើអ៊ីនធឺណិតទេ។ វាមានតែក្នុងសារដែលអ្នកផ្ញើប៉ុណ្ណោះ។",
    regIntro: "ជ្រើសរើសគម្រោង បង់ប្រាក់តាមធនាគារ KHQR ឬកាបូប ផ្ញើសំណើ និងបង្កាន់ដៃ រួចវាយលេខកូដចូលប្រើដែលអ្នកទទួលបាន។", payTo: "បង់ទៅ", noteRef: "សូមសរសេរលេខកូដសំណើរបស់អ្នកក្នុងកំណត់សម្គាល់ការបង់ប្រាក់។",
    requestSaved: "បានរក្សាទុកសំណើលើឧបករណ៍នេះ។", fillRequired: "សូមបញ្ចូលឈ្មោះ និងលេខទូរស័ព្ទ ឬ Telegram របស់អ្នក។", statusSent: "បានផ្ញើ កំពុងរង់ចាំការផ្ទៀងផ្ទាត់"
  },
  fr: {
    home: "Accueil", lectures: "Cours", practice: "Pratique", tools: "Outils", me: "Moi",
    live: "En direct", resources: "Ressources", ask: "Demander au médecin", about: "À propos", admin: "Admin",
    search: "Rechercher cours, questions, outils…", startLearning: "Commencer à apprendre", joinLive: "Rejoindre le prochain direct",
    continue: "Reprendre là où vous en étiez", newLectures: "Nouveaux cours", featured: "Séries à la une",
    dailyQ: "Question du jour", upcoming: "Prochaine séance en direct", seeAll: "Tout voir", comingSoon: "Bientôt",
    quiz: "Banque de QCM", cases: "Cas cliniques", flash: "Fiches de révision", lecturesCount: "cours",
    keyPoints: "Points clés", slides: "Diaporama", infographic: "Infographie", references: "Références",
    quickQuiz: "Quiz rapide", related: "Cours associés", notes: "Mes notes", transcript: "Transcription",
    chapters: "Chapitres", markDone: "Marquer comme terminé", done: "Terminé", bookmark: "Favori", saved: "Enregistré",
    next: "Suivant", back: "Retour", submit: "Envoyer", save: "Enregistrer", cancel: "Annuler", delete: "Supprimer", edit: "Modifier", add: "Ajouter", close: "Fermer",
    start: "Commencer", finish: "Terminer", retry: "Réessayer", result: "Résultat", score: "Score", correct: "Correct", wrong: "Incorrect",
    explanation: "Explication", practiceMode: "Entraînement", examMode: "Examen (chronométré)", dailyMode: "Question du jour", weakMode: "Points faibles",
    allTopics: "Tous les sujets", questionsN: "Nombre de questions", minutes: "min",
    progress: "Ma progression", streak: "jours de suite", badges: "Badges", certificates: "Certificats", getCert: "Obtenir le certificat",
    download: "Télécharger", print: "Imprimer / Enregistrer en PDF", yourName: "Votre nom", askPlaceholder: "Écrivez votre question (sans nom ni photo de patient)…",
    send: "Envoyer la question", sent: "Merci : votre question a été envoyée au Dr Davin.",
    disclaimer: "À des fins d'enseignement médical uniquement. Ne remplace ni le jugement clinique, ni les protocoles locaux, ni l'avis d'un spécialiste.",
    noPatientData: "Aucun nom, photo ni identifiant de patient. Ceci est de l'enseignement, pas un avis médical personnel.",
    verifyBadge: "Source à vérifier", sourceLabel: "Source", language: "Langue", theme: "Thème", install: "Installer l'appli",
    level: "Niveau", topic: "Sujet", type: "Type", all: "Tous", video: "Vidéo", audio: "Audio",
    student: "Étudiant", resident: "Interne", gp: "Généraliste / Infirmier", hostRole: "Pneumologue",
    calculate: "Calculer", reset: "Réinitialiser", copyResult: "Copier le résultat", share: "Partager", copied: "Copié",
    adminLogin: "Connexion admin", password: "Mot de passe", setPassword: "Créer le mot de passe admin", signIn: "Se connecter", signOut: "Se déconnecter",
    publish: "Publié", draft: "Brouillon", live2: "EN DIRECT", startsIn: "Début dans", addToCal: "Ajouter au calendrier", join: "Rejoindre", replay: "Replay",
    faq: "Questions fréquentes", noResults: "Rien trouvé.", selfTest: "Auto-test", sampleNotice: "Contenu d'exemple : à remplacer dans Admin.",
    contact: "Contact", biography: "Biographie", resumeFrom: "Reprendre", chaptersEmpty: "Pas encore de chapitres.",
    again: "Encore", hard: "Difficile", good: "Bien", easy: "Facile", showAnswer: "Voir la réponse", dueToday: "à revoir aujourd'hui", cardsLeft: "fiches restantes",
    masteryByTopic: "Maîtrise par sujet", history: "Historique des scores", attempts: "essais", reviewWrong: "Revoir les erreurs",
    premium: "Premium", premiumAccess: "Accès premium", unlock: "Débloquer", accessCode: "Code d'accès", enterCode: "Saisissez votre code d'accès", unlocked: "Débloqué ! Bon cours.",
    howToBuy: "Comment obtenir l'accès", messageToBuy: "Écrire pour acheter", copyMessage: "Copier le message", allPremium: "Tout le contenu premium", series: "Série", lecture: "Cours",
    payNote: "Le paiement se fait en dehors de cette appli (banque, KHQR ou portefeuille). N'envoyez jamais de numéro de carte ni de mot de passe bancaire dans un message.",
    premiumInside: "Ce que contient le cours", keyPointsInside: "points clés", myUnlocks: "Mes contenus débloqués", expires: "Expire le", noUnlocks: "Rien n'est encore débloqué sur cet appareil.",
    needAllCode: "Demande un code « Tout le contenu premium »",
    attachments: "Fichiers et téléchargements", view: "Voir", watch: "Regarder", openLink: "Ouvrir", askAi: "Interroger une IA sur ce cours", ai: "Outils IA", aiTools: "Outils IA", aiTask: "Que doit faire l'IA ?",
    openIn: "Ouvrir dans", copyPrompt: "Copier la consigne", promptCopied: "Consigne copiée. Collez-la dans l'IA.",
    aiNote: "Cela ouvre un site d'IA externe et ne lui envoie que les notes du cours contenues dans la consigne. L'IA peut se tromper : vérifiez chaque réponse avec la recommandation.",
    studyHelper: "Assistant d'étude IA", promptLibrary: "Bibliothèque de consignes", chooseLecture: "Choisir un cours", aiToolsList: "Outils IA",
    onlyThisDevice: "Stocké sur cet appareil uniquement", fileMissing: "Ce fichier est sur un autre appareil ou a été supprimé.",
    quizSet: "Série de QCM", lectureQuiz: "Quiz du cours", questionsCount: "questions", passMark: "Seuil de réussite", passed: "Réussi", notPassed: "Non réussi", takeQuiz: "Faire le quiz",
    register: "S'inscrire et payer", askPrice: "Prix sur demande", haveAccount: "Vous avez déjà un compte ?", account: "Mon compte", username: "Nom d'utilisateur", signedInAs: "Connecté en tant que", signedOutDone: "Déconnecté", loginWrong: "Nom d'utilisateur ou mot de passe incorrect.", loginExpired: "Ce compte a expiré. Demandez au Dr Davin de le renouveler.", loginNeedsHttps: "La connexion nécessite une page sécurisée (https).", loginHint: "Le Dr Davin vous envoie votre nom d'utilisateur et votre mot de passe après le paiement.", accountSignIn: "Connectez-vous à votre compte", registerPay: "S'inscrire et payer pour utiliser l'appli", choosePlan: "1 · Choisissez votre formule", yourDetails: "2 · Vos informations", payHow: "3 · Payer", sendReq: "4 · Envoyez votre demande",
    contactField: "Téléphone ou Telegram", emailOptional: "E-mail (facultatif)", paymentMethod: "Moyen de paiement", payRef: "Référence du paiement (facultatif pour l'instant)", createRequest: "Créer ma demande",
    requestCode: "Code de demande", requestReady: "Votre demande est prête. Envoyez-la au Dr Davin avec votre reçu de paiement.", sendVia: "Envoyer par", copyRequest: "Copier la demande",
    myRequests: "Mes demandes", haveCode: "Vous avez déjà votre code d'accès ?", days: "jours", lifetime: "À vie", validFor: "Valable", fromFirstUse: "dès la première utilisation", planPrice: "Prix",
    noPlans: "Aucune formule pour le moment.", regPrivacy: "Vos informations ne sont pas stockées en ligne. Elles figurent uniquement dans le message que vous envoyez.",
    regIntro: "Choisissez une formule, payez par banque, KHQR ou portefeuille, envoyez votre demande et votre reçu, puis saisissez le code d'accès reçu.", payTo: "Payer à", noteRef: "Écrivez votre code de demande dans la note du paiement.",
    requestSaved: "Demande enregistrée sur cet appareil.", fillRequired: "Veuillez saisir votre nom et votre téléphone ou Telegram.", statusSent: "Envoyée, en attente de vérification"
  }
};

/* Topic labels */
window.TOPICS = {
  copd: { en: "COPD", km: "ជំងឺស្ទះសួតរ៉ាំរ៉ៃ (COPD)", fr: "BPCO" },
  asthma: { en: "Asthma", km: "ជំងឺហឺត", fr: "Asthme" },
  abg: { en: "ABG", km: "ឧស្ម័នឈាម (ABG)", fr: "Gaz du sang (GDS)" },
  spiro: { en: "Spirometry", km: "ស្ពីរ៉ូម៉ែត្រ", fr: "Spirométrie" },
  inhal: { en: "Inhalers", km: "ឧបករណ៍ស្រូប", fr: "Inhalateurs" },
  pneumonia: { en: "Pneumonia", km: "ជំងឺរលាកសួត", fr: "Pneumonie" },
  tb: { en: "Tuberculosis", km: "របេង", fr: "Tuberculose" },
  sepsis: { en: "Sepsis", km: "ការឆ្លងមេរោគក្នុងឈាម", fr: "Sepsis" },
  physio: { en: "Physiology", km: "សរីរវិទ្យាផ្លូវដង្ហើម", fr: "Physiologie respiratoire" },
  history: { en: "History", km: "ប្រវត្តិសាស្ត្រ", fr: "Histoire" }
};

/* ---------- Sample content (editable in Admin; stored in the browser) ---------- */
function _nextSaturday(h) {
  var d = new Date(); d.setHours(h, 0, 0, 0);
  var add = (6 - d.getDay() + 7) % 7; if (add === 0 && d < new Date()) add = 7;
  d.setDate(d.getDate() + add); return d.toISOString();
}

window.SEED = {
  version: 5,
  settings: {
    appName: "Dr.Share Lecture Hub",
    bookName: "Medical Lecture Book",
    tagline: "Learn Medicine. Practise Smarter.",
    hostName: "Dr. KHOEURN Davin",
    hostRole: "Pulmonologist",
    channel: "Dr.Share",
    hospital: "[add hospital / clinic]",
    bio: "Dr. KHOEURN Davin is a pulmonologist and medical educator who teaches COPD, asthma, ABG interpretation, spirometry, respiratory physiology and many other medical topics to students, residents, GPs and nurses. [Add qualifications, training, hospital and interests in Admin → Settings.]",
    facebook: "", telegram: "", youtube: "", email: "",
    certNote: "Certificate of completion — not CME-accredited"
  },

  series: [
    { id: "s-copd", topic: "copd", title_en: "COPD — GOLD 2027", title_km: "ជំងឺស្ទះសួតរ៉ាំរ៉ៃ — GOLD 2027", title_fr: "BPCO — GOLD 2027", blurb: "Diagnosis, ABE groups, initial therapy, rehabilitation and exacerbations.", level: "resident" },
    { id: "s-asthma", topic: "asthma", title_en: "Asthma — GINA 2026", title_km: "ជំងឺហឺត — GINA 2026", title_fr: "Asthme — GINA 2026", blurb: "From diagnosis to stepwise treatment and severe asthma.", level: "resident" },
    { id: "s-abg", topic: "abg", title_en: "ABG Made Easy", title_km: "ABG ងាយៗ", title_fr: "Les gaz du sang simplement", blurb: "A five-step method for acid-base and oxygenation.", level: "student" },
    { id: "s-spiro", topic: "spiro", title_en: "Spirometry Patterns", title_km: "លំនាំស្ពីរ៉ូម៉ែត្រ", title_fr: "Profils de spirométrie", blurb: "Normal, obstructive and restrictive curves.", level: "student" },
    { id: "s-inhal", topic: "inhal", title_en: "Inhaler Devices", title_km: "ឧបករណ៍ស្រូប", title_fr: "Dispositifs d'inhalation", blurb: "Choosing the right device and teaching the technique.", level: "gp" },
    { id: "s-pneu", topic: "pneumonia", title_en: "Pneumonia & CURB-65", title_km: "ជំងឺរលាកសួត និង CURB-65", title_fr: "Pneumonie et CURB-65", blurb: "Severity scoring and where to treat.", level: "gp" },
    { id: "s-tb", topic: "tb", title_en: "Tuberculosis", title_km: "របេង", title_fr: "Tuberculose", blurb: "Diagnosis and treatment pathways.", level: "gp" },
    { id: "s-sepsis", topic: "sepsis", title_en: "Sepsis", title_km: "ការឆ្លងមេរោគក្នុងឈាម", title_fr: "Sepsis", blurb: "Time is life: recognise and treat early.", level: "gp" },
    { id: "s-physio", topic: "physio", title_en: "Respiratory Physiology", title_km: "សរីរវិទ្យាផ្លូវដង្ហើម", title_fr: "Physiologie respiratoire", blurb: "A 10-episode animated series.", level: "student" },
    { id: "s-history", topic: "history", title_en: "History of Pulmonology", title_km: "ប្រវត្តិសាស្ត្រជំនាញសួត", title_fr: "Histoire de la pneumologie", blurb: "How we came to understand the lung.", level: "student" },
    { id: "s-premium", topic: "copd", title_en: "Premium workshops (sample)", title_km: "សិក្ខាសាលាពិសេស (គំរូ)", title_fr: "Ateliers premium (exemple)", blurb: "Sample paid series. Replace with your own premium content.", level: "resident", premium: true }
  ],

  lectures: [
    {
      id: "l-copd-6min", series: "s-copd", quizId: "qz-copd", status: "published", date: "2026-11-20",
      title_en: "COPD GOLD 2027 in 6 minutes", title_km: "COPD GOLD 2027 ក្នុង ៦ នាទី", title_fr: "BPCO GOLD 2027 en 6 minutes",
      summary: "A narrated walk-through of GOLD 2027: diagnosis by spirometry, grade versus ABE group, initial therapy, rehabilitation, exacerbations and comorbidities, ending with a worked case.",
      level: "resident", lang: "EN", type: "video", min: 6.5,
      video: { kind: "none" }, captions: "COPD_EN",
      chapters: [
        { t: 0, label: "A breathless patient" }, { t: 17, label: "Why COPD matters" }, { t: 40, label: "What is new in GOLD 2027" },
        { t: 68, label: "Diagnosis: spirometry" }, { t: 103, label: "Assessment: grade and ABE groups" }, { t: 149, label: "Initial therapy" },
        { t: 179, label: "Follow-up: review, assess, adjust" }, { t: 205, label: "Non-drug care" }, { t: 226, label: "Pulmonary rehabilitation" },
        { t: 254, label: "Exacerbations" }, { t: 290, label: "Comorbidities" }, { t: 314, label: "Worked case" }, { t: 358, label: "Three habits" }
      ],
      keyPoints: [
        "Spirometry confirms COPD: post-bronchodilator FEV1/FVC <0.70 in a compatible clinical picture. If the ratio is 0.60–0.80, repeat on another occasion.",
        "GOLD grade 1–4 describes airflow obstruction (FEV1 % predicted); treatment depends on symptoms, exacerbations and eosinophils.",
        "Group A: mMRC 0–1 or CAAT <10, no exacerbation. Group B: more symptoms. Group E: ≥1 moderate or severe exacerbation in the last year.",
        "Initial therapy: A = LAMA (new in 2027), B = LABA+LAMA, E = LABA+LAMA — consider triple if eosinophils ≥300 cells/µL.",
        "Pulmonary rehabilitation adds about 44 m to 6-minute walk distance (clinically important difference 25–30 m).",
        "Exacerbation: prednisone-equivalent 40 mg/day for 5 days; antibiotics for purulent sputum, a prior positive culture or ventilatory support."
      ],
      slides: null, infographic: "media/infographics/copd_gold_abe.png",
      refs: ["GOLD 2027 Report v1.1 (global strategy for COPD) — add page numbers", "Dr.Share video script: COPD_GOLD_2027_VO_Script"],
      quizTopic: "copd", related: ["l-copd-abe", "l-spiro"]
    },
    {
      id: "l-copd-abe", series: "s-copd", status: "published", date: "2026-11-27",
      title_en: "The ABE groups on one page", title_km: "ក្រុម A B E ក្នុងទំព័រតែមួយ", title_fr: "Les groupes A, B et E sur une page",
      summary: "A one-page picture of GOLD 2027 groups A, B and E with the initial treatment for each, plus what changed from GOLD 2026.",
      level: "resident", lang: "EN", type: "infographic", min: 3,
      video: { kind: "none" }, captions: null, chapters: [],
      keyPoints: [
        "Group E replaces the old exacerbation arm: any ≥1 moderate or severe exacerbation in the previous year.",
        "Symptoms are read with mMRC or CAAT (A: mMRC 0–1 / CAAT <10; B: mMRC ≥2 / CAAT ≥10).",
        "Group A now starts on a LAMA; short-acting bronchodilator only if a LAMA is not available.",
        "Group E with eosinophils ≥300 cells/µL: consider triple therapy from the start."
      ],
      slides: null, infographic: "media/infographics/gold_2027_whats_new.png",
      attachments: [{ kind: "link", title: "GOLD report website (goldcopd.org)", src: "https://goldcopd.org/" }],
      refs: ["GOLD 2027 Report v1.1 — add page numbers"], quizTopic: "copd", related: ["l-copd-6min"]
    },
    {
      id: "l-asthma-reel", series: "s-asthma", status: "published", date: "2026-11-12",
      title_en: "Bronchial asthma — animated overview", title_km: "ជំងឺហឺតតាមរយៈគំនូរជីវចល", title_fr: "L'asthme en animation",
      summary: "A short animation of what happens in the airway of a person with asthma: inflammation, bronchoconstriction and mucus.",
      level: "student", lang: "EN", type: "video", min: null,
      video: { kind: "none" }, captions: null, chapters: [],
      keyPoints: [
        "Asthma = chronic airway inflammation with variable expiratory airflow limitation.",
        "Typical symptoms: wheeze, shortness of breath, chest tightness and cough that vary over time and in intensity.",
        "Common triggers: viral infections, allergens, exercise, smoke and cold air.",
        "Treatment aims for symptom control and fewer exacerbations — not reliever-only treatment."
      ],
      slides: null, infographic: null, refs: ["GINA Global Strategy for Asthma Management and Prevention"], quizTopic: "asthma", related: ["l-asthma-steps"]
    },
    {
      id: "l-asthma-steps", series: "s-asthma", status: "published", date: "2026-12-01",
      title_en: "Asthma vs COPD, and stepwise treatment", title_km: "ជំងឺហឺត ប្រៀបធៀប COPD និងការព្យាបាលជាជំហាន", title_fr: "Asthme vs BPCO et traitement par paliers",
      summary: "How to tell asthma from COPD at the bedside, then the GINA stepwise approach with ICS-formoterol.",
      level: "resident", lang: "EN", type: "infographic", min: 4,
      video: { kind: "none" }, captions: null, chapters: [],
      keyPoints: [
        "Favours asthma: variable symptoms, night/early-morning waking, atopy, onset in childhood, reversible obstruction.",
        "Favours COPD: smoking or exposure history, onset after 40, persistent progressive breathlessness, post-bronchodilator ratio <0.70.",
        "Preferred reliever: low-dose ICS-formoterol (Track 1) — SABA-only treatment is no longer recommended.",
        "Before stepping up: check inhaler technique, adherence, triggers and comorbidities."
      ],
      slides: null, infographic: "media/infographics/asthma_stepwise.png",
      attachments: [{ kind: "link", title: "GINA reports (ginasthma.org)", src: "https://ginasthma.org/reports/" }],
      refs: ["GINA 2026 — verify against the current report"], quizTopic: "asthma", related: ["l-asthma-reel"]
    },
    {
      id: "l-abg5", series: "s-abg", quizId: "qz-abg", status: "published", date: "2026-11-30",
      title_en: "ABG in five steps", title_km: "ABG ក្នុង ៥ ជំហាន", title_fr: "Les gaz du sang en 5 étapes",
      summary: "pH → PaCO₂ → HCO₃⁻ → compensation → anion gap and oxygenation. A repeatable bedside method.",
      level: "student", lang: "EN", type: "infographic", min: 5,
      video: { kind: "none" }, captions: null, chapters: [],
      keyPoints: [
        "Step 1: is the pH acidaemic (<7.35) or alkalaemic (>7.45)?",
        "Step 2–3: which of PaCO₂ and HCO₃⁻ moves the pH in that direction?",
        "Step 4: is compensation appropriate? Winter's: expected PaCO₂ = 1.5 × HCO₃⁻ + 8 (±2).",
        "Step 5: anion gap = Na − (Cl + HCO₃⁻); correct for albumin. Then oxygenation: A–a gradient and P/F ratio."
      ],
      slides: null, infographic: "media/infographics/abg_quick.png",
      refs: ["Standard acid–base teaching (Winter's formula; Berlin definition for P/F)"], quizTopic: "abg", related: ["l-abg-tool"]
    },
    {
      id: "l-abg-tool", series: "s-abg", status: "published", date: "2026-12-02",
      title_en: "Try it: the ABG interpreter", title_km: "សាកល្បង៖ ឧបករណ៍បកស្រាយ ABG", title_fr: "À vous : l'interpréteur de GDS",
      summary: "Practise the five steps with the built-in interpreter in the Tools tab, then test yourself in the ABG quiz.",
      level: "student", lang: "EN", type: "slides", min: 5, video: { kind: "none" }, captions: null, chapters: [],
      keyPoints: ["Open Tools → ABG interpreter.", "Enter pH, PaCO₂, HCO₃⁻ (and Na, Cl, albumin, PaO₂, FiO₂ for the gap and oxygenation).", "Read each step, then check yourself with the ABG quiz."],
      slides: null, infographic: null, refs: [], quizTopic: "abg", related: ["l-abg5"]
    },
    {
      id: "l-spiro", series: "s-spiro", status: "published", date: "2026-11-25",
      title_en: "Spirometry patterns", title_km: "លំនាំស្ពីរ៉ូម៉ែត្រ", title_fr: "Profils de spirométrie",
      summary: "Recognise normal, obstructive and restrictive patterns on the flow–volume loop and the numbers.",
      level: "student", lang: "EN", type: "infographic", min: 4, video: { kind: "none" }, captions: null, chapters: [],
      keyPoints: [
        "Obstructive: FEV1/FVC <0.70 post-bronchodilator; scooped (concave) expiratory limb.",
        "Restrictive pattern: ratio preserved, FVC reduced — confirm with TLC before calling it restriction.",
        "GOLD grade uses FEV1 % predicted: ≥80, 50–79, 30–49, <30.",
        "Reversibility supports asthma: FEV1 rise >12% and >200 mL."
      ],
      slides: null, infographic: "media/infographics/spirometry_patterns.png", refs: ["ATS/ERS spirometry standards; GOLD report"], quizTopic: "spiro", related: []
    },
    {
      id: "l-inhal", series: "s-inhal", status: "published", date: "2026-11-26",
      title_en: "Inhaler types at a glance", title_km: "ប្រភេទឧបករណ៍ស្រូបមើលភ្លាមៗ", title_fr: "Les inhalateurs en un coup d'œil",
      summary: "pMDI, spacer, dry-powder inhaler, soft-mist inhaler and nebuliser: who each one suits.",
      level: "gp", lang: "EN", type: "infographic", min: 3, video: { kind: "none" }, captions: null, chapters: [],
      keyPoints: [
        "pMDI needs hand–breath coordination: add a spacer when coordination is poor.",
        "DPIs need a fast, deep inhalation — not suitable if inspiratory flow is weak.",
        "Soft-mist inhalers give a slow mist and need less flow and coordination.",
        "Always check technique at every visit before changing the drug."
      ],
      slides: null, infographic: "media/infographics/inhaler_types.png", refs: ["GOLD / GINA inhaler-choice tables"], quizTopic: "inhal", related: []
    },
    {
      id: "l-physio-1", series: "s-physio", status: "published", date: "2026-10-30",
      title_en: "EP 1 — The Air Highway", title_km: "ភាគ ១ — ផ្លូវខ្យល់", title_fr: "Épisode 1 — L'autoroute de l'air",
      summary: "The airway tree from nose to alveolus: conducting versus respiratory zones.",
      level: "student", lang: "EN", type: "video", min: null,
      video: { kind: "none" }, captions: null, chapters: [],
      keyPoints: [
        "Conducting zone (trachea to terminal bronchioles) moves air; the respiratory zone (respiratory bronchioles to alveoli) exchanges gas.",
        "The airway divides about 23 times from trachea to alveolar sacs.",
        "Anatomical dead space is roughly 150 mL in an adult (about 2 mL/kg).",
        "Edit these key points to match your episode."
      ],
      slides: null, infographic: null, refs: ["West JB, Respiratory Physiology: The Essentials"], quizTopic: null, related: ["l-physio-2"]
    },
    {
      id: "l-physio-2", series: "s-physio", status: "draft", date: "2026-12-10",
      title_en: "EP 2 — Breathe In, Breathe Out", title_km: "ភាគ ២ — ស្រូប និងដកដង្ហើមចេញ", title_fr: "Épisode 2 — Inspirer, expirer",
      summary: "Draft: add the episode video in Admin, then publish.",
      level: "student", lang: "EN", type: "video", min: null, video: { kind: "none" }, captions: null, chapters: [],
      keyPoints: [], slides: null, infographic: null, refs: [], quizTopic: null, related: ["l-physio-1"]
    },
    {
      id: "l-premium-sample", series: "s-premium", status: "published", date: "2026-12-04", premium: true,
      title_en: "COPD case workshop — premium sample", title_km: "សិក្ខាសាលាករណី COPD — គំរូពិសេស", title_fr: "Atelier de cas BPCO — exemple premium",
      summary: "SAMPLE of a paid lecture: three worked COPD cases (Group A, B and E) with decisions step by step. Replace this text, the video and the key points with your own premium content.",
      level: "resident", lang: "EN", type: "slides", min: 20, video: { kind: "none" }, captions: null,
      chapters: [{ t: 0, label: "Case 1 — Group A" }, { t: 420, label: "Case 2 — Group B" }, { t: 840, label: "Case 3 — Group E with eosinophils ≥300" }],
      keyPoints: [
        "Case 1: mMRC 1, no exacerbation → Group A → start a LAMA.",
        "Case 2: CAAT 16, no exacerbation → Group B → LABA + LAMA.",
        "Case 3: one moderate exacerbation, eosinophils 340 → Group E → LABA + LAMA, consider triple therapy."
      ],
      slides: null, infographic: null, refs: ["GOLD 2027 Report v1.1 — add page numbers"], quizTopic: "copd", related: ["l-copd-6min"]
    }
  ],

  /* topic, level 1–3, q, options, answer index, explanation, reference */
  questions: [
    /* ---- COPD (GOLD 2027 as in the Dr.Share video) ---- */
    { id: "q-c01", quiz: "qz-copd", topic: "copd", lvl: 1, q: "Persistent airflow obstruction in COPD is confirmed by:", o: ["Post-bronchodilator FEV1/FVC <0.70 in a compatible clinical picture", "Pre-bronchodilator FEV1 <80% predicted", "Hyperinflation on chest X-ray", "Peak-flow variability >20%"], a: 0, why: "Symptoms and exposure raise suspicion; quality spirometry before and after a bronchodilator measures obstruction.", ref: "GOLD 2027 — diagnosis" },
    { id: "q-c02", quiz: "qz-copd", topic: "copd", lvl: 2, q: "In the GOLD 2027 summary, a post-bronchodilator ratio between 0.60 and 0.80 should prompt you to:", o: ["Diagnose COPD immediately", "Exclude COPD", "Repeat spirometry on another occasion before deciding", "Start triple therapy"], a: 2, why: "A single borderline result can vary; repeat before labelling the patient.", ref: "GOLD 2027 — diagnosis" },
    { id: "q-c03", quiz: "qz-copd", topic: "copd", lvl: 2, q: "Which patient is GOLD 2027 Group E?", o: ["mMRC 3, no exacerbations", "mMRC 0, one moderate exacerbation last year", "CAAT 12, no exacerbations", "CAAT 5, no exacerbations"], a: 1, why: "Group E = ≥1 moderate or severe exacerbation in the previous year, regardless of symptom score.", ref: "GOLD 2027 — ABE" },
    { id: "q-c04", quiz: "qz-copd", topic: "copd", lvl: 1, q: "Initial maintenance therapy recommended for GOLD 2027 Group A:", o: ["LAMA", "LABA + LAMA", "LABA + LAMA + ICS", "ICS alone"], a: 0, why: "New in GOLD 2027: Group A starts on a LAMA (short-acting only if a LAMA is unavailable).", ref: "GOLD 2027 — initial therapy" },
    { id: "q-c05", quiz: "qz-copd", topic: "copd", lvl: 2, q: "Group E, blood eosinophils 340 cells/µL. Best initial approach?", o: ["SABA only", "LABA + LAMA, and consider triple therapy (add ICS)", "Long-term oral corticosteroids", "Theophylline alone"], a: 1, why: "Group E starts on LABA+LAMA; eosinophils ≥300 favour considering initial triple therapy.", ref: "GOLD 2027 — initial therapy" },
    { id: "q-c06", quiz: "qz-copd", topic: "copd", lvl: 1, q: "The GOLD grade (1–4) describes:", o: ["Symptom burden", "Exacerbation risk", "Severity of airflow obstruction by FEV1 % predicted", "Blood eosinophil count"], a: 2, why: "Grade = airflow limitation. Treatment decisions depend on symptoms, exacerbations and eosinophils.", ref: "GOLD 2027 — assessment" },
    { id: "q-c07", quiz: "qz-copd", topic: "copd", lvl: 2, q: "On average, pulmonary rehabilitation improves 6-minute walk distance by about (clinically important difference 25–30 m):", o: ["10 m", "44 m", "100 m", "It does not change"], a: 1, why: "About 44 m on average — well above the minimal clinically important difference.", ref: "GOLD 2027 — rehabilitation" },
    { id: "q-c08", quiz: "qz-copd", topic: "copd", lvl: 2, q: "Systemic corticosteroid for a significant COPD exacerbation (GOLD):", o: ["Prednisone-equivalent 40 mg/day for 5 days", "10 mg/day for 3 weeks", "100 mg/day for 14 days", "Not recommended"], a: 0, why: "Short course: 40 mg prednisone-equivalent daily for 5 days.", ref: "GOLD 2027 — exacerbations" },
    { id: "q-c09", quiz: "qz-copd", topic: "copd", lvl: 2, q: "Antibiotics in a COPD exacerbation are indicated for:", o: ["Any cough", "Purulent sputum, a prior positive culture, or need for ventilatory support", "Wheeze only", "A normal chest X-ray"], a: 1, why: "Use antibiotics when sputum is purulent, a previous culture was positive, or ventilatory support is needed.", ref: "GOLD 2027 — exacerbations" },
    { id: "q-c10", quiz: "qz-copd", topic: "copd", lvl: 1, q: "Which set belongs in the care of every COPD patient?", o: ["Smoking-cessation support, vaccinations, inhaler-technique teaching, written action plan", "Long-term azithromycin", "A home nebuliser", "Oral theophylline"], a: 0, why: "Medication is only half the plan; also give a short-acting rescue bronchodilator.", ref: "GOLD 2027 — non-drug care" },

    /* ---- Asthma (GINA) ---- */
    { id: "q-a01", topic: "asthma", lvl: 1, q: "The hallmark of asthma is:", o: ["Fixed airflow limitation", "Variable expiratory airflow limitation with respiratory symptoms", "Emphysema on CT", "Low DLCO"], a: 1, why: "Symptoms and airflow limitation vary over time and in intensity.", ref: "GINA — definition" },
    { id: "q-a02", topic: "asthma", lvl: 2, q: "Bronchodilator reversibility supports asthma in adults when FEV1 rises by:", o: [">12% and >200 mL", ">5%", ">30%", ">50 mL"], a: 0, why: "ATS/ERS and GINA: >12% and >200 mL from baseline.", ref: "GINA — diagnosis" },
    { id: "q-a03", topic: "asthma", lvl: 1, q: "Which is no longer recommended as sole treatment for adults and adolescents with asthma?", o: ["SABA-only treatment", "Low-dose ICS-formoterol as needed", "Daily low-dose ICS", "ICS-LABA"], a: 0, why: "SABA-only leaves airway inflammation untreated and raises exacerbation risk.", ref: "GINA — treatment" },
    { id: "q-a04", topic: "asthma", lvl: 1, q: "The preferred reliever in GINA Track 1 is:", o: ["SABA", "Low-dose ICS-formoterol", "Oral prednisolone", "Montelukast"], a: 1, why: "Track 1 uses as-needed low-dose ICS-formoterol as the reliever.", ref: "GINA — Track 1" },
    { id: "q-a05", topic: "asthma", lvl: 2, q: "A typical GINA Track 1 Step 3 regimen for adults is:", o: ["As-needed SABA", "Low-dose maintenance ICS-formoterol plus as-needed ICS-formoterol", "High-dose ICS alone", "Oral steroid daily"], a: 1, why: "Steps 1–2 as-needed; Step 3 adds low-dose maintenance.", ref: "GINA — stepwise (verify)" },
    { id: "q-a06", topic: "asthma", lvl: 2, q: "Which finding indicates a severe acute asthma attack?", o: ["Speaks in sentences, RR 20", "Speaks in words, RR >30, pulse >120, SpO₂ <90%", "Mild cough only", "PEF 85% predicted"], a: 1, why: "Severe attack: talks in words, agitated, RR >30, accessory muscles, pulse >120, SpO₂ <90%, PEF ≤50%.", ref: "GINA — exacerbations" },
    { id: "q-a07", topic: "asthma", lvl: 1, q: "Which feature favours asthma over COPD?", o: ["Variable symptoms with night waking and atopy", "40 pack-years", "Onset after 40 with progressive breathlessness", "Fixed obstruction on spirometry"], a: 0, why: "Variability, atopy, early onset and reversibility favour asthma.", ref: "GINA / GOLD overlap" },
    { id: "q-a08", topic: "asthma", lvl: 2, q: "Aspirin-exacerbated respiratory disease is the triad of asthma, nasal polyps and:", o: ["Eczema", "Aspirin/NSAID sensitivity", "Gastro-oesophageal reflux", "Sleep apnoea"], a: 1, why: "NSAID-triggered bronchospasm with chronic rhinosinusitis and polyps.", ref: "GINA — special populations" },
    { id: "q-a09", topic: "asthma", lvl: 1, q: "Using a spacer with a pMDI:", o: ["Reduces oropharyngeal deposition and eases coordination", "Increases systemic absorption", "Is only for children", "Replaces the need to rinse the mouth"], a: 0, why: "A spacer improves delivery and reduces throat deposition; rinsing after ICS is still advised.", ref: "GINA — inhaler technique" },
    { id: "q-a10", topic: "asthma", lvl: 2, q: "Average daily diurnal PEF variability suggestive of asthma in adults is:", o: [">2%", ">10%", ">30%", ">50%"], a: 1, why: "GINA uses >10% average daily diurnal variability in adults.", ref: "GINA — diagnosis" },

    /* ---- ABG ---- */
    { id: "q-b01", quiz: "qz-abg", topic: "abg", lvl: 1, q: "pH 7.25, PaCO₂ 60, HCO₃⁻ 26. The primary disorder is:", o: ["Acute respiratory acidosis", "Chronic respiratory acidosis", "Metabolic acidosis", "Metabolic alkalosis"], a: 0, why: "Acidaemia with high PaCO₂; HCO₃⁻ has risen only ~2 (about 1 per 10 mmHg acutely).", ref: "Acid–base basics" },
    { id: "q-b02", quiz: "qz-abg", topic: "abg", lvl: 1, q: "pH 7.50, PaCO₂ 30, HCO₃⁻ 22 is:", o: ["Acute respiratory alkalosis", "Metabolic alkalosis", "Metabolic acidosis", "Normal"], a: 0, why: "Alkalaemia with low PaCO₂; acute compensation lowers HCO₃⁻ ~2 per 10 mmHg.", ref: "Acid–base basics" },
    { id: "q-b03", quiz: "qz-abg", topic: "abg", lvl: 1, q: "The anion gap is calculated as:", o: ["Na − (Cl + HCO₃⁻)", "Na + Cl − HCO₃⁻", "K − Cl", "Cl − HCO₃⁻"], a: 0, why: "Normal about 8–12 mEq/L (without potassium).", ref: "Acid–base basics" },
    { id: "q-b04", quiz: "qz-abg", topic: "abg", lvl: 2, q: "Which cause produces a normal-anion-gap metabolic acidosis?", o: ["Diabetic ketoacidosis", "Lactic acidosis", "Severe diarrhoea", "Methanol poisoning"], a: 2, why: "Bicarbonate loss with chloride retention (hyperchloraemic). The others are high-gap.", ref: "Acid–base basics" },
    { id: "q-b05", quiz: "qz-abg", topic: "abg", lvl: 3, q: "pH 7.10, PaCO₂ 40, HCO₃⁻ 12. By Winter's formula the expected PaCO₂ is 26 ± 2. Interpretation?", o: ["Metabolic acidosis with appropriate compensation", "Metabolic acidosis with inadequate respiratory compensation (concurrent respiratory acidosis)", "Pure respiratory acidosis", "Metabolic alkalosis"], a: 1, why: "A PaCO₂ of 40 is higher than the expected 26 ± 2, so the lungs are not compensating.", ref: "Winter's formula" },
    { id: "q-b06", quiz: "qz-abg", topic: "abg", lvl: 1, q: "Type 2 respiratory failure is hypoxaemia with:", o: ["Hypocapnia", "Hypercapnia", "Normal PaCO₂", "Metabolic alkalosis"], a: 1, why: "Ventilatory (type 2) failure raises PaCO₂ (above about 45–50 mmHg).", ref: "Respiratory failure" },
    { id: "q-b07", quiz: "qz-abg", topic: "abg", lvl: 2, q: "PaO₂ 80 mmHg on FiO₂ 40%. The P/F ratio is:", o: ["32", "100", "200", "320"], a: 2, why: "80 ÷ 0.40 = 200.", ref: "Oxygenation" },
    { id: "q-b08", quiz: "qz-abg", topic: "abg", lvl: 2, q: "Each 1 g/dL fall in serum albumin lowers the anion gap by about:", o: ["0.5", "2.5", "5", "10"], a: 1, why: "Corrected AG = AG + 2.5 × (4.0 − albumin g/dL).", ref: "Anion gap" },
    { id: "q-b09", quiz: "qz-abg", topic: "abg", lvl: 3, q: "Metabolic alkalosis with low urinary chloride (<20 mmol/L) suggests:", o: ["Primary hyperaldosteronism", "Vomiting or diuretic use", "Renal artery stenosis", "Bartter syndrome"], a: 1, why: "Chloride-responsive alkalosis: vomiting, nasogastric loss, remote diuretic use.", ref: "Acid–base basics" },
    { id: "q-b10", quiz: "qz-abg", topic: "abg", lvl: 2, q: "Expected A–a gradient on room air for a 60-year-old (age/4 + 4):", o: ["9 mmHg", "19 mmHg", "40 mmHg", "60 mmHg"], a: 1, why: "60 ÷ 4 + 4 = 19 mmHg.", ref: "Oxygenation" },

    /* ---- Extras ---- */
    { id: "q-p01", topic: "pneumonia", lvl: 1, q: "CURB-65 includes all of the following EXCEPT:", o: ["Confusion", "Urea above 7 mmol/L", "Temperature above 38.5 °C", "Respiratory rate ≥30"], a: 2, why: "C, U, R, B (SBP <90 or DBP ≤60) and age ≥65. Fever is not scored.", ref: "CURB-65" },
    { id: "q-p02", topic: "pneumonia", lvl: 2, q: "A 70-year-old is confused; RR 24, BP 120/80, urea 6 mmol/L. CURB-65 score?", o: ["1", "2", "3", "4"], a: 1, why: "Confusion (1) + age ≥65 (1) = 2: consider hospital-supervised treatment.", ref: "CURB-65" },
    { id: "q-i01", topic: "inhal", lvl: 1, q: "Which statement about dry-powder inhalers is correct?", o: ["They need a fast, deep inhalation", "They need a spacer", "They are best for very weak patients", "They need no inspiratory effort"], a: 0, why: "DPIs depend on the patient's own inspiratory flow to disperse the powder.", ref: "Inhaler technique" },
    { id: "q-s01", topic: "spiro", lvl: 2, q: "FEV1/FVC 0.85 with FVC 60% predicted. The pattern is:", o: ["Obstructive", "Possible restriction — confirm with TLC", "Normal", "Mixed obstructive–restrictive"], a: 1, why: "A preserved ratio with low FVC suggests restriction, but lung volumes (TLC) are needed to confirm.", ref: "Spirometry interpretation" }
  ],

  cases: [
    {
      id: "c-copd", topic: "copd", title: "The breathless ex-smoker", level: "resident",
      intro: "Mr S is 65, a current smoker (about 40 pack-years). He is breathless daily when climbing stairs and has a chronic morning cough.",
      steps: [
        { q: "What is the most appropriate next investigation?", o: ["Spirometry before and after a bronchodilator", "Chest X-ray only", "Trial of oral prednisolone", "Peak-flow diary only"], a: 0, fb: "Spirometry confirms or excludes persistent airflow obstruction. A chest X-ray may help exclude other disease but cannot diagnose COPD.", reveal: "Post-bronchodilator FEV1/FVC 0.62 and FEV1 62% predicted. CAAT score 14. One moderate exacerbation last year. Blood eosinophils 340 cells/µL." },
        { q: "Which GOLD grade and ABE group fit?", o: ["GOLD 2, Group E", "GOLD 2, Group B", "GOLD 3, Group E", "GOLD 1, Group A"], a: 0, fb: "FEV1 62% = GOLD 2. One moderate exacerbation in the last year = Group E, whatever the symptom score." },
        { q: "Best initial inhaled therapy?", o: ["LABA + LAMA, and consider triple therapy", "LAMA alone", "SABA only", "ICS alone"], a: 0, fb: "Group E starts on LABA+LAMA. Eosinophils ≥300 favour considering initial triple therapy (add ICS)." },
        { q: "Which plan is most complete?", o: ["Tobacco treatment, inhaler technique, vaccines, written action plan and pulmonary rehabilitation", "Inhaler only", "Inhaler plus antibiotics for all cold symptoms", "Review in 5 years"], a: 0, fb: "Medication is only half the plan." }
      ],
      teach: ["Confirm with spirometry.", "Separate airflow grade from symptoms and exacerbation risk.", "Review the whole plan at every visit."]
    },
    {
      id: "c-asthma", topic: "asthma", title: "Night cough in a young woman", level: "resident",
      intro: "A 24-year-old woman has night cough, wheeze after exercise and around cats. She had eczema as a child. She has never smoked.",
      steps: [
        { q: "Which finding best supports asthma?", o: ["Variable symptoms with FEV1 rising >12% and >200 mL after a bronchodilator", "Post-bronchodilator FEV1/FVC fixed at 0.60", "Clubbing", "Unilateral crackles"], a: 0, fb: "Variability and reversibility support the diagnosis.", reveal: "Spirometry: FEV1 rises 14% (320 mL) after salbutamol." },
        { q: "Initial approach for mild, infrequent symptoms (adult/adolescent)?", o: ["As-needed low-dose ICS-formoterol", "SABA only", "Daily oral prednisolone", "Montelukast alone"], a: 0, fb: "GINA Steps 1–2 favour as-needed low-dose ICS-formoterol. SABA-only is no longer recommended." },
        { q: "Three months later she still wakes at night weekly. What first?", o: ["Check inhaler technique, adherence, triggers and comorbidities", "Immediately add oral steroids", "Stop all treatment", "Start antibiotics"], a: 0, fb: "Most poor control is explained by technique, adherence, triggers or comorbidity. Then step up." }
      ],
      teach: ["Asthma = variable symptoms + variable airflow limitation.", "Avoid reliever-only treatment.", "Check the basics before stepping up."]
    },
    {
      id: "c-abg", topic: "abg", title: "Drowsy on the ward", level: "resident",
      intro: "A 72-year-old with known COPD is drowsy during an exacerbation. Room-air ABG: pH 7.28, PaCO₂ 68 mmHg, HCO₃⁻ 31 mmol/L, PaO₂ 52 mmHg.",
      steps: [
        { q: "Best interpretation?", o: ["Acute-on-chronic respiratory acidosis with hypoxaemia", "Pure acute respiratory acidosis", "Metabolic acidosis", "Normal compensated state"], a: 0, fb: "For PaCO₂ 68 the expected HCO₃⁻ is ≈26.8 if acute and ≈33.8 if chronic. The actual 31 lies between: acute on chronic." },
        { q: "What oxygen saturation target is appropriate?", o: ["88–92% with controlled oxygen", "100%", "94–98%", "No oxygen"], a: 0, fb: "Patients at risk of hypercapnic failure: target 88–92%." },
        { q: "pH stays <7.35 and PaCO₂ >45 after an hour of optimal medical therapy. Next?", o: ["Consider non-invasive ventilation", "Stop oxygen", "Give a sedative", "Discharge"], a: 0, fb: "Persistent acidosis with hypercapnia despite medical therapy is an indication for NIV." }
      ],
      teach: ["Use expected-compensation rules.", "Controlled oxygen in hypercapnic risk.", "Acidosis that persists → NIV."]
    }
  ],

  cards: [
    { id: "f01", deck: "copd", f: "Spirometric definition of COPD", b: "Post-bronchodilator FEV1/FVC <0.70 with a compatible clinical picture. If 0.60–0.80, repeat on another occasion." },
    { id: "f02", deck: "copd", f: "GOLD 2027 Group E", b: "≥1 moderate or severe exacerbation in the previous year, regardless of symptoms." },
    { id: "f03", deck: "copd", f: "Group A: symptoms and first therapy", b: "mMRC 0–1 or CAAT <10, no exacerbation. Start LAMA (new in 2027)." },
    { id: "f04", deck: "copd", f: "Group B: symptoms and first therapy", b: "mMRC ≥2 or CAAT ≥10, no exacerbation. Start LABA + LAMA." },
    { id: "f05", deck: "copd", f: "Group E first therapy", b: "LABA + LAMA; consider triple (add ICS) if eosinophils ≥300 cells/µL." },
    { id: "f06", deck: "copd", f: "COPD exacerbation steroid course", b: "Prednisone-equivalent 40 mg/day for 5 days." },
    { id: "f07", deck: "copd", f: "Antibiotics in exacerbation: when?", b: "Purulent sputum, prior positive culture, or need for ventilatory support." },
    { id: "f08", deck: "copd", f: "Pulmonary rehabilitation effect", b: "Adds ≈44 m to 6MWD on average (MCID 25–30 m)." },
    { id: "f09", deck: "asthma", f: "Asthma in one line", b: "Chronic airway inflammation with variable expiratory airflow limitation and variable symptoms." },
    { id: "f10", deck: "asthma", f: "Reversibility threshold (adult)", b: "FEV1 increase >12% and >200 mL." },
    { id: "f11", deck: "asthma", f: "Preferred reliever (GINA Track 1)", b: "Low-dose ICS-formoterol. SABA-only treatment is not recommended." },
    { id: "f12", deck: "asthma", f: "Before stepping up asthma treatment", b: "Check inhaler technique, adherence, triggers, comorbidities; confirm the diagnosis." },
    { id: "f13", deck: "asthma", f: "Aspirin-exacerbated respiratory disease", b: "Asthma + nasal polyps + aspirin/NSAID sensitivity." },
    { id: "f14", deck: "abg", f: "Winter's formula", b: "Expected PaCO₂ = 1.5 × HCO₃⁻ + 8 (±2) in metabolic acidosis." },
    { id: "f15", deck: "abg", f: "Anion gap", b: "Na − (Cl + HCO₃⁻); normal ≈8–12. Correct: +2.5 per 1 g/dL albumin below 4." },
    { id: "f16", deck: "abg", f: "Acute respiratory acidosis compensation", b: "HCO₃⁻ rises ≈1 per 10 mmHg PaCO₂ rise (chronic ≈3.5–4)." },
    { id: "f17", deck: "abg", f: "A–a gradient (room air)", b: "= 150 − PaCO₂/0.8 − PaO₂ (at sea level). Normal ≈ age/4 + 4." },
    { id: "f18", deck: "abg", f: "P/F ratio", b: "PaO₂ ÷ FiO₂ (as fraction). <300 impaired oxygenation." },
    { id: "f19", deck: "pneumonia", f: "CURB-65", b: "Confusion, Urea >7 mmol/L, RR ≥30, BP (SBP <90 or DBP ≤60), age ≥65. 0–1 low; 2 moderate; ≥3 severe." },
    { id: "f20", deck: "inhal", f: "DPI technique key", b: "Fast, deep, forceful inhalation. Never exhale into the device." }
  ],

  live: [
    { id: "lv1", title: "Live Q&A: COPD GOLD 2027 and your cases", at: _nextSaturday(20), platform: "Facebook Live", link: "", note: "Bring your questions. Replay will be added to the library.", status: "published" }
  ],

  resources: [
    { id: "r02", title: "GOLD A / B / E — one page", kind: "infographic", file: "media/infographics/copd_gold_abe.png", topic: "copd" },
    { id: "r03", title: "GOLD 2027 — what's new", kind: "infographic", file: "media/infographics/gold_2027_whats_new.png", topic: "copd" },
    { id: "r04", title: "Asthma vs COPD", kind: "infographic", file: "media/infographics/asthma_vs_copd.png", topic: "asthma" },
    { id: "r05", title: "Asthma stepwise treatment", kind: "infographic", file: "media/infographics/asthma_stepwise.png", topic: "asthma" },
    { id: "r06", title: "GINA 2026 — what's new", kind: "infographic", file: "media/infographics/gina_2026_whats_new.png", topic: "asthma" },
    { id: "r07", title: "ABG quick method", kind: "infographic", file: "media/infographics/abg_quick.png", topic: "abg" },
    { id: "r08", title: "Inhaler types", kind: "infographic", file: "media/infographics/inhaler_types.png", topic: "inhal" },
    { id: "r09", title: "Spirometry patterns", kind: "infographic", file: "media/infographics/spirometry_patterns.png", topic: "spiro" },
  ],

  faq: [
    { id: "fq1", q: "Can I use these tools to treat a patient?", a: "They are for education and decision support only. Always apply clinical judgement, local protocols and current product information." },
    { id: "fq2", q: "Are the certificates CME-accredited?", a: "No. They are certificates of completion from this learning hub. They are not CME-accredited unless the host announces an accrediting body." },
    { id: "fq3", q: "Where do the clinical numbers come from?", a: "Each tool and lecture lists its guideline name, version and page. Items marked “source to be verified” are awaiting the host's check against the full report." }
  ],

  quizzes: [
    { id: "qz-copd", title_en: "COPD GOLD 2027 — lecture quiz", title_km: "កម្រងសំណួរ COPD GOLD 2027", title_fr: "Quiz BPCO GOLD 2027", topic: "copd", lecture: "l-copd-6min", pass: 70, status: "published" },
    { id: "qz-abg", title_en: "ABG in five steps — quiz", title_km: "កម្រងសំណួរ ABG ក្នុង ៥ ជំហាន", title_fr: "Quiz : les gaz du sang en 5 étapes", topic: "abg", lecture: "l-abg5", pass: 70, status: "published" }
  ],
  plans: [
    { id: "pl-month", name_en: "Monthly — all premium", name_km: "ប្រចាំខែ — មាតិកាពិសេសទាំងអស់", name_fr: "Mensuel — tout le premium", price: "[set price]", scope: "all", days: 30, status: "published" },
    { id: "pl-year", name_en: "Yearly — all premium", name_km: "ប្រចាំឆ្នាំ — មាតិកាពិសេសទាំងអស់", name_fr: "Annuel — tout le premium", price: "[set price]", scope: "all", days: 365, status: "published" },
    { id: "pl-life", name_en: "Lifetime — all premium", name_km: "ជារៀងរហូត — មាតិកាពិសេសទាំងអស់", name_fr: "À vie — tout le premium", price: "[set price]", scope: "all", days: 0, status: "published" }
  ],
  registrations: [], members: [], membersRemoved: [],
  inbox: [],
  aitools: [
    { id: "ai-chatgpt", name: "ChatGPT", url: "https://chatgpt.com/", note: "General assistant. Paste a prompt from the library below." },
    { id: "ai-claude", name: "Claude", url: "https://claude.ai/", note: "Good for long notes, explanations and writing quizzes." },
    { id: "ai-gemini", name: "Gemini", url: "https://gemini.google.com/", note: "Google's assistant. Works well with Google Drive files." },
    { id: "ai-notebooklm", name: "NotebookLM", url: "https://notebooklm.google.com/", note: "Upload a PDF or slides, then ask questions about that file only. Can make an audio summary." },
    { id: "ai-perplexity", name: "Perplexity", url: "https://www.perplexity.ai/", note: "Search that shows its sources, useful for finding the original paper or guideline." },
    { id: "ai-copilot", name: "Microsoft Copilot", url: "https://copilot.microsoft.com/", note: "Free assistant inside Windows and Edge." }
  ],
  prompts: [
    { id: "pr-quiz", title: "Quiz me", text: "Quiz me on [TOPIC] for a [student / resident / GP]. Ask one multiple-choice question at a time. After my answer, say if I am right, explain why, then ask the next question." },
    { id: "pr-simple", title: "Explain it simply", text: "Explain [TOPIC] in simple words for a medical student. Use one everyday analogy. Then list 3 things I must remember." },
    { id: "pr-case", title: "Clinical case", text: "Give me a short clinical case about [TOPIC] with 3 step-by-step questions. Wait for my answer to each one before you continue." },
    { id: "pr-flash", title: "Flashcards from my notes", text: "Make 15 flashcards (front and back) from the text below, as a table. Use only this text.\n\nTEXT:\n[PASTE YOUR NOTES]" },
    { id: "pr-compare", title: "Compare two conditions", text: "Compare [CONDITION A] and [CONDITION B] in a table: definition, symptoms, key tests, treatment, and the one feature that tells them apart." },
    { id: "pr-pdf", title: "Summarise my PDF", text: "I uploaded a PDF about [TOPIC]. Summarise it in 10 bullet points, then write 5 questions I could be asked in an exam, with answers." },
    { id: "pr-khmer", title: "Explain in Khmer", text: "Explain [TOPIC] in simple Khmer. After each medical term, add the English term in brackets." },
    { id: "pr-mistakes", title: "Common exam mistakes", text: "List the 10 most common exam mistakes about [TOPIC] and how to avoid each one." },
    { id: "pr-patient", title: "Patient leaflet", text: "Write a one-page patient information leaflet about [TOPIC] in plain language (reading age 12) with clear warning signs. I will check it before using it." }
  ],
  codes: [],
  premium: {
    enabled: true,
    price: "[set your price, e.g. $9 / 36,000 ៛]",
    how: "1. Pay by ABA / KHQR / Wing (scan the QR below).\n2. Send your name and the payment receipt to Dr. Davin on Telegram.\n3. You receive an access code within 24 hours.\n4. Type the code in the box and tap Unlock.",
    contact: "",
    qr: "media/pay-qr.png",
    methods: "KHQR (Bakong or any Cambodian bank app): scan the QR code on this page. Account name: KHOEURN DAVIN"
  }
};
