export interface Condition {
  name: { ar: string; en: string }
  confidence: number
  specialty: { ar: string; en: string }
  specialtyKey: string
}

export interface SymptomResult {
  conditions: Condition[]
  topSpecialty: { ar: string; en: string }
  topSpecialtyKey: string
  urgencyLevel: 'low' | 'medium' | 'high' | 'emergency'
  urgencyMessage: { ar: string; en: string }
  followUpQuestion?: { ar: string; en: string }
}

interface Rule {
  keywords: string[]
  condition: { ar: string; en: string }
  specialty: { ar: string; en: string }
  specialtyKey: string
  weight: number
  urgency?: 'low' | 'medium' | 'high' | 'emergency'
  redFlags?: string[]  // keywords that escalate urgency to emergency
}

// Emergency override keywords — always trigger emergency regardless of specialty
const EMERGENCY_KEYWORDS = [
  'crushing chest', 'can\'t breathe', 'stroke', 'سكتة', 'انتحار', 'suicide',
  'unconscious', 'فاقد الوعي', 'bleeding heavily', 'نزيف شديد',
  'severe allergic', 'تورم الحلق', 'throat swelling', 'anaphylaxis',
  'overdose', 'جرعة زائدة', 'seizure ongoing', 'تشنج مستمر',
  'heart attack', 'نوبة قلبية',
]

const RULES: Rule[] = [
  // ── Cardiology ─────────────────────────────────────────────
  {
    keywords: [
      'chest pain', 'ألم الصدر', 'ألم في الصدر',
      'heart', 'قلب', 'palpitation', 'خفقان', 'palpitations',
      'shortness of breath', 'ضيق التنفس', 'صعوبة التنفس',
      'pressure chest', 'ضغط الصدر',
      'irregular heartbeat', 'ضربات قلب غير منتظمة',
      'tachycardia', 'تسارع القلب', 'bradycardia', 'بطء القلب',
      'heart racing', 'قلبي يدق بسرعة',
      'arrhythmia', 'اضطراب نظم القلب',
      'angina', 'ذبحة صدرية',
    ],
    condition: { ar: 'حالة قلبية', en: 'Cardiac Condition' },
    specialty: { ar: 'أمراض القلب', en: 'Cardiology' },
    specialtyKey: 'cardiology',
    weight: 4,
    urgency: 'high',
    redFlags: ['chest pain', 'ألم الصدر', 'heart attack', 'نوبة قلبية', 'crushing'],
  },

  // ── Neurology ──────────────────────────────────────────────
  {
    keywords: [
      'headache', 'صداع', 'migraine', 'شقيقة',
      'dizziness', 'دوخة', 'vertigo', 'دوار',
      'numbness', 'تنميل', 'خدر', 'weakness', 'ضعف',
      'seizure', 'تشنج', 'epilepsy', 'صرع',
      'memory loss', 'فقدان الذاكرة', 'نسيان',
      'confusion', 'تشوش', 'ارتباك',
      'tremor', 'رعشة', 'رعاش',
      'paralysis', 'شلل', 'tingling', 'وخز',
      'vision blurred', 'رؤية ضبابية', 'double vision', 'ازدواج الرؤية',
      'balance problems', 'مشاكل في التوازن',
      'slurred speech', 'تعثر الكلام',
    ],
    condition: { ar: 'اضطراب عصبي', en: 'Neurological Disorder' },
    specialty: { ar: 'طب الأعصاب', en: 'Neurology' },
    specialtyKey: 'neurology',
    weight: 3,
    urgency: 'medium',
    redFlags: ['paralysis', 'شلل', 'slurred speech', 'تعثر الكلام', 'seizure ongoing'],
  },

  // ── Dermatology ────────────────────────────────────────────
  {
    keywords: [
      'rash', 'طفح', 'حساسية جلد',
      'itching', 'حكة', 'حكك',
      'skin', 'جلد', 'acne', 'حب الشباب',
      'eczema', 'أكزيما', 'psoriasis', 'صدفية',
      'hives', 'شرى', 'urticaria',
      'dry skin', 'جلد جاف', 'scaling', 'تقشر',
      'blisters', 'بثور', 'رقع',
      'wound', 'جرح', 'infection skin', 'التهاب جلد',
      'hair loss', 'تساقط الشعر', 'alopecia', 'ثعلبة',
      'nail', 'ظفر', 'fungal', 'فطريات',
      'mole', 'شامة', 'spot', 'بقعة',
    ],
    condition: { ar: 'مشكلة جلدية', en: 'Skin Condition' },
    specialty: { ar: 'الأمراض الجلدية', en: 'Dermatology' },
    specialtyKey: 'dermatology',
    weight: 3,
    urgency: 'low',
  },

  // ── General Medicine ────────────────────────────────────────
  {
    keywords: [
      'fever', 'حمى', 'ارتفاع الحرارة', 'temperature',
      'cough', 'سعال', 'كحة',
      'cold', 'زكام', 'رشح',
      'flu', 'إنفلونزا', 'influenza',
      'sore throat', 'التهاب الحلق', 'ألم الحلق',
      'fatigue', 'تعب', 'إرهاق', 'tired',
      'body ache', 'ألم الجسم', 'وجع جسم',
      'runny nose', 'سيلان الأنف', 'nasal congestion',
      'general checkup', 'كشف عام', 'فحص عام',
      'diabetes', 'سكري', 'high blood pressure', 'ضغط الدم',
      'pressure', 'hypertension', 'weight', 'وزن',
    ],
    condition: { ar: 'حالة طبية عامة', en: 'General Medical Condition' },
    specialty: { ar: 'الطب العام', en: 'General Medicine' },
    specialtyKey: 'general',
    weight: 2,
    urgency: 'low',
  },

  // ── Gastroenterology ───────────────────────────────────────
  {
    keywords: [
      'stomach', 'معدة', 'abdominal pain', 'ألم البطن', 'ألم المعدة',
      'nausea', 'غثيان', 'vomiting', 'قيء', 'استفراغ',
      'diarrhea', 'إسهال', 'constipation', 'إمساك',
      'bloating', 'انتفاخ', 'indigestion', 'عسر هضم',
      'heartburn', 'حرقة المعدة', 'acid reflux', 'ارتداد حمضي',
      'IBS', 'القولون العصبي', 'colon', 'القولون',
      'ulcer', 'قرحة', 'colitis', 'التهاب القولون',
      'liver', 'كبد', 'jaundice', 'يرقان', 'اصفرار',
      'blood in stool', 'دم في البراز', 'black stool', 'براز أسود',
      'gas', 'غازات', 'appetite loss', 'فقدان الشهية',
    ],
    condition: { ar: 'اضطراب هضمي', en: 'Gastrointestinal Disorder' },
    specialty: { ar: 'أمراض الجهاز الهضمي', en: 'Gastroenterology' },
    specialtyKey: 'gastroenterology',
    weight: 3,
    urgency: 'medium',
    redFlags: ['blood in stool', 'دم في البراز', 'black stool', 'براز أسود'],
  },

  // ── Orthopedics ────────────────────────────────────────────
  {
    keywords: [
      'joint pain', 'ألم المفاصل', 'وجع المفاصل',
      'back pain', 'ألم الظهر', 'وجع الظهر',
      'bone', 'عظم', 'fracture', 'كسر',
      'arthritis', 'التهاب مفاصل', 'rheumatism', 'روماتيزم',
      'spine', 'عمود فقري', 'disc', 'غضروف', 'انزلاق غضروفي',
      'knee', 'ركبة', 'knee pain', 'ألم الركبة',
      'shoulder', 'كتف', 'shoulder pain', 'ألم الكتف',
      'neck pain', 'ألم الرقبة', 'تصلب الرقبة',
      'hip', 'مفصل الورك', 'wrist', 'معصم', 'elbow', 'مرفق',
      'muscle pain', 'ألم العضلات', 'cramp', 'تقلص',
      'sports injury', 'إصابة رياضية', 'sprain', 'التواء',
      'swollen joint', 'تورم المفصل',
    ],
    condition: { ar: 'مشكلة عظمية مفصلية', en: 'Musculoskeletal Condition' },
    specialty: { ar: 'جراحة العظام', en: 'Orthopedics' },
    specialtyKey: 'orthopedics',
    weight: 3,
    urgency: 'medium',
  },

  // ── Psychiatry ─────────────────────────────────────────────
  {
    keywords: [
      'anxiety', 'قلق', 'depression', 'اكتئاب', 'حزن شديد',
      'stress', 'ضغط نفسي', 'توتر',
      'insomnia', 'أرق', 'نوم', 'sleep problems', 'مشاكل النوم',
      'mood', 'مزاج', 'mood swings', 'تقلبات المزاج',
      'panic', 'ذعر', 'panic attack', 'نوبة هلع',
      'mental', 'نفسي', 'psychological',
      'phobia', 'رهاب', 'fear', 'خوف',
      'obsessive', 'وسواس', 'OCD',
      'PTSD', 'صدمة نفسية',
      'eating disorder', 'اضطراب الأكل',
      'self-harm', 'إيذاء النفس',
      'hallucination', 'هلوسة',
      'bipolar', 'ثنائي القطب',
    ],
    condition: { ar: 'اضطراب نفسي', en: 'Mental Health Condition' },
    specialty: { ar: 'الطب النفسي', en: 'Psychiatry' },
    specialtyKey: 'psychiatry',
    weight: 3,
    urgency: 'medium',
    redFlags: ['self-harm', 'إيذاء النفس', 'suicide', 'انتحار'],
  },

  // ── Ophthalmology ──────────────────────────────────────────
  {
    keywords: [
      'eye', 'عين', 'عيون', 'vision', 'بصر', 'رؤية',
      'blurry', 'ضبابية', 'blurred vision', 'رؤية ضبابية',
      'redness eye', 'احمرار العين', 'conjunctivitis', 'رمد',
      'eye pain', 'ألم العين', 'وجع العين',
      'floaters', 'بقع عائمة', 'flashes of light', 'وميض',
      'cataracts', 'كتاراكت', 'ماء أبيض', 'glaucoma', 'جلوكوما', 'ماء أزرق',
      'dry eyes', 'جفاف العين', 'itchy eyes', 'حكة العين',
      'eyelid', 'جفن', 'stye', 'شعيرة',
      'contact lens', 'عدسات',
      'night blindness', 'عمى الألوان',
    ],
    condition: { ar: 'مشكلة في العيون', en: 'Eye Condition' },
    specialty: { ar: 'طب العيون', en: 'Ophthalmology' },
    specialtyKey: 'ophthalmology',
    weight: 3,
    urgency: 'low',
  },

  // ── ENT ────────────────────────────────────────────────────
  {
    keywords: [
      'ear', 'أذن', 'nose', 'أنف', 'throat', 'حلق',
      'hearing loss', 'فقدان السمع', 'صمم', 'صمت',
      'nasal', 'أنفي', 'nasal congestion', 'احتقان الأنف',
      'tonsil', 'لوزتين', 'tonsillitis', 'التهاب اللوزتين',
      'ear pain', 'ألم الأذن', 'وجع الأذن', 'earache',
      'ear infection', 'التهاب الأذن',
      'ringing ears', 'طنين', 'tinnitus',
      'sinusitis', 'التهاب الجيوب الأنفية', 'جيوب أنفية',
      'snoring', 'شخير', 'sleep apnea', 'انقطاع التنفس',
      'nosebleed', 'نزيف الأنف', 'رعاف',
      'voice hoarse', 'بحة', 'صوت أجش',
    ],
    condition: { ar: 'مشكلة في الأنف والأذن والحنجرة', en: 'ENT Condition' },
    specialty: { ar: 'الأنف والأذن والحنجرة', en: 'ENT' },
    specialtyKey: 'ent',
    weight: 3,
    urgency: 'low',
  },

  // ── Pediatrics ─────────────────────────────────────────────
  {
    keywords: [
      'child', 'طفل', 'baby', 'رضيع', 'infant', 'مولود',
      'pediatric', 'أطفال', 'growth', 'نمو',
      'vaccination', 'تطعيم', 'لقاح',
      'my child', 'ابني', 'ابنتي', 'طفلي',
      'toddler', 'طفل صغير', 'newborn', 'حديث الولادة',
      'school age', 'سن المدرسة', 'teenager', 'مراهق',
      'fever in child', 'حمى عند الطفل',
      'teething', 'تسنين',
    ],
    condition: { ar: 'صحة الأطفال', en: 'Pediatric Concern' },
    specialty: { ar: 'طب الأطفال', en: 'Pediatrics' },
    specialtyKey: 'pediatrics',
    weight: 3,
    urgency: 'medium',
  },

  // ── Urology ────────────────────────────────────────────────
  {
    keywords: [
      'urinary', 'بول', 'مسالك بولية', 'kidney', 'كلية', 'كلى',
      'urine', 'بول', 'burning urine', 'حرقة البول',
      'UTI', 'التهاب المسالك البولية',
      'kidney stone', 'حصى الكلى', 'حصوة',
      'prostate', 'بروستات', 'incontinence', 'سلس البول',
      'blood in urine', 'دم في البول',
      'frequent urination', 'تكرار التبول', 'كثرة التبول',
    ],
    condition: { ar: 'مشكلة في المسالك البولية', en: 'Urological Condition' },
    specialty: { ar: 'المسالك البولية', en: 'Urology' },
    specialtyKey: 'urology',
    weight: 3,
    urgency: 'medium',
    redFlags: ['blood in urine', 'دم في البول'],
  },

  // ── Endocrinology ──────────────────────────────────────────
  {
    keywords: [
      'thyroid', 'غدة درقية', 'hormones', 'هرمونات',
      'sugar high', 'سكر مرتفع', 'diabetes type', 'سكري نوع',
      'insulin', 'أنسولين',
      'weight gain sudden', 'زيادة وزن مفاجئة', 'weight loss sudden', 'نقصان وزن مفاجئ',
      'excessive thirst', 'عطش شديد', 'excessive hunger', 'جوع شديد',
      'adrenal', 'كظرية',
    ],
    condition: { ar: 'اضطراب غدي هرموني', en: 'Endocrine Disorder' },
    specialty: { ar: 'الغدد الصماء', en: 'Endocrinology' },
    specialtyKey: 'endocrinology',
    weight: 3,
    urgency: 'medium',
  },
]

function detectUrgency(input: string, matchedRules: Rule[]): 'low' | 'medium' | 'high' | 'emergency' {
  const lower = input.toLowerCase()

  // Check global emergency keywords
  for (const kw of EMERGENCY_KEYWORDS) {
    if (lower.includes(kw.toLowerCase())) return 'emergency'
  }

  // Check rule-specific red flags
  for (const rule of matchedRules) {
    if (rule.redFlags) {
      for (const flag of rule.redFlags) {
        if (lower.includes(flag.toLowerCase())) return 'emergency'
      }
    }
  }

  // Determine max urgency from matched rules
  const urgencyOrder: Record<string, number> = { low: 0, medium: 1, high: 2, emergency: 3 }
  let maxUrgency: 'low' | 'medium' | 'high' | 'emergency' = 'low'
  for (const rule of matchedRules) {
    if (rule.urgency && urgencyOrder[rule.urgency] > urgencyOrder[maxUrgency]) {
      maxUrgency = rule.urgency
    }
  }
  return maxUrgency
}

const URGENCY_MESSAGES = {
  low:       { ar: 'يمكن زيارة الطبيب في وقت مناسب.',          en: 'You can visit a doctor at your convenience.' },
  medium:    { ar: 'يُنصح بزيارة الطبيب خلال أسبوع.',           en: 'It is recommended to see a doctor within a week.' },
  high:      { ar: '⚠️ يُنصح بزيارة الطبيب في أقرب وقت ممكن.', en: '⚠️ Please seek medical attention as soon as possible.' },
  emergency: { ar: '🚨 هذه أعراض طارئة! اتصل بالإسعاف فوراً: 911', en: '🚨 These are emergency symptoms! Call 911 immediately.' },
}

const FOLLOW_UP_QUESTIONS: { trigger: string[]; question: { ar: string; en: string } }[] = [
  {
    trigger: ['headache', 'صداع'],
    question: {
      ar: 'هل الصداع في جهة واحدة أم كلا الجانبين؟ وهل يصاحبه غثيان أو حساسية للضوء؟',
      en: 'Is the headache on one side or both? Is it accompanied by nausea or sensitivity to light?',
    },
  },
  {
    trigger: ['chest pain', 'ألم الصدر'],
    question: {
      ar: 'هل الألم ينتشر إلى الذراع أو الرقبة؟ وهل يزداد عند الجهد؟',
      en: 'Does the pain spread to your arm or neck? Does it worsen with exertion?',
    },
  },
  {
    trigger: ['stomach', 'معدة', 'abdominal', 'بطن'],
    question: {
      ar: 'أين بالضبط يقع الألم؟ وهل هو مستمر أم يأتي ويذهب؟',
      en: 'Where exactly is the pain located? Is it constant or does it come and go?',
    },
  },
  {
    trigger: ['fever', 'حمى'],
    question: {
      ar: 'كم درجة الحرارة؟ وهل تصاحبها قشعريرة أو طفح جلدي؟',
      en: 'What is your temperature? Is it accompanied by chills or a rash?',
    },
  },
  {
    trigger: ['back pain', 'ألم الظهر'],
    question: {
      ar: 'هل الألم في أسفل الظهر أم الأعلى؟ وهل ينتشر إلى الساقين؟',
      en: 'Is the pain in the lower or upper back? Does it radiate to your legs?',
    },
  },
]

function getFollowUpQuestion(input: string): { ar: string; en: string } | undefined {
  const lower = input.toLowerCase()
  for (const fq of FOLLOW_UP_QUESTIONS) {
    for (const trigger of fq.trigger) {
      if (lower.includes(trigger.toLowerCase())) {
        return fq.question
      }
    }
  }
  return undefined
}

export function analyzeSymptoms(input: string): SymptomResult {
  const lower = input.toLowerCase()

  const scores: Map<string, { rule: Rule; score: number }> = new Map()

  for (const rule of RULES) {
    let score = 0
    for (const kw of rule.keywords) {
      if (lower.includes(kw.toLowerCase())) {
        score += rule.weight
      }
    }
    if (score > 0) {
      const existing = scores.get(rule.specialtyKey)
      if (!existing || existing.score < score) {
        scores.set(rule.specialtyKey, { rule, score })
      }
    }
  }

  if (scores.size === 0) {
    return {
      conditions: [{
        name: { ar: 'حالة طبية عامة', en: 'General Medical Condition' },
        confidence: 55,
        specialty: { ar: 'الطب العام', en: 'General Medicine' },
        specialtyKey: 'general',
      }],
      topSpecialty: { ar: 'الطب العام', en: 'General Medicine' },
      topSpecialtyKey: 'general',
      urgencyLevel: 'low',
      urgencyMessage: URGENCY_MESSAGES.low,
      followUpQuestion: {
        ar: 'هل يمكنك وصف أعراضك بمزيد من التفصيل؟ مثلاً: متى بدأت، وهل هناك أعراض مصاحبة؟',
        en: 'Could you describe your symptoms in more detail? For example: when did they start, and are there any accompanying symptoms?',
      },
    }
  }

  const sorted = Array.from(scores.values()).sort((a, b) => b.score - a.score)
  const maxScore = sorted[0].score

  const conditions: Condition[] = sorted.slice(0, 3).map(({ rule, score }) => ({
    name: rule.condition,
    confidence: Math.min(95, Math.round((score / (maxScore * 1.1)) * 100)),
    specialty: rule.specialty,
    specialtyKey: rule.specialtyKey,
  }))

  const matchedRules = sorted.map(s => s.rule)
  const urgencyLevel = detectUrgency(input, matchedRules)

  return {
    conditions,
    topSpecialty: sorted[0].rule.specialty,
    topSpecialtyKey: sorted[0].rule.specialtyKey,
    urgencyLevel,
    urgencyMessage: URGENCY_MESSAGES[urgencyLevel],
    followUpQuestion: getFollowUpQuestion(input),
  }
}
