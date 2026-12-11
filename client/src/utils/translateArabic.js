// Instant English -> Arabic travel, tourism & invoicing translator
// Curated exact phrases (lowercase normalized keys)
const PHRASE_MAP = {
  // Core template services
  'tours': 'الجولات السياحية',
  'tour': 'جولة سياحية',
  'tickets': 'تذاكر السفر',
  'ticket': 'تذكرة سفر',
  'visa services': 'خدمات التأشيرات',
  'visa service': 'خدمة التأشيرة',

  // Tours & excursions
  'city tour': 'جولة في المدينة',
  'dubai city tour': 'جولة في مدينة دبي',
  'abu dhabi city tour': 'جولة في مدينة أبوظبي',
  'sharjah city tour': 'جولة في مدينة الشارقة',
  'half day tour': 'جولة نصف يوم',
  'full day tour': 'جولة يوم كامل',
  'private tour': 'جولة خاصة',
  'group tour': 'جولة جماعية',
  'sightseeing': 'جولة سياحية',
  'sightseeing tour': 'جولة لمشاهدة المعالم السياحية',
  'desert safari': 'سفاري الصحراء',
  'evening desert safari': 'سفاري الصحراء المسائي',
  'morning desert safari': 'سفاري الصحراء الصباحي',
  'vip desert safari': 'سفاري الصحراء لكبار الشخصيات',
  'dhow cruise': 'رحلة بحرية',
  'marina dhow cruise': 'رحلة بحرية في دبي مارينا',
  'creek dhow cruise': 'رحلة بحرية في خور دبي',
  'yacht rental': 'تأجير يخت',
  'private yacht': 'يخت خاص',
  'cruise': 'رحلة بحرية',
  'excursion': 'رحلة ترفيهية',
  'theme park': 'مدينة ترفيهية',
  'water park': 'حديقة مائية',
  'burj khalifa': 'برج خليفة',
  'burj khalifa ticket': 'تذكرة برج خليفة',
  'museum of the future': 'متحف المستقبل',
  'global village': 'القرية العالمية',
  'miracle garden': 'حديقة الزهور',
  'dubai frame': 'برواز دبي',
  'ferrari world': 'عالم فيراري',
  'warner bros': 'عالم وارنر براذرز',
  'atlantis aquaventure': 'أتلانتس أكوافنتشر',
  'tour guide': 'مرشد سياحي',

  // Flights & tickets
  'air ticket': 'تذكرة طيران',
  'air tickets': 'تذاكر طيران',
  'flight ticket': 'تذكرة طيران',
  'flight tickets': 'تذاكر طيران',
  'airline ticket': 'تذكرة طيران',
  'airline tickets': 'تذاكر طيران',
  'flight booking': 'حجز طيران',
  'flight': 'رحلة طيران',
  'flights': 'رحلات طيران',
  'return ticket': 'تذكرة ذهاب وعودة',
  'round trip ticket': 'تذكرة ذهاب وعودة',
  'round trip': 'ذهاب وعودة',
  'one way ticket': 'تذكرة ذهاب فقط',
  'one way': 'ذهاب فقط',
  'economy class': 'الدرجة السياحية',
  'business class': 'درجة رجال الأعمال',
  'first class': 'الدرجة الأولى',
  'extra baggage': 'أمتعة إضافية',
  'baggage': 'أمتعة',
  'seat selection': 'اختيار المقعد',
  'ticket change': 'تعديل تذكرة',
  'ticket cancellation': 'إلغاء تذكرة',
  'date change': 'تغيير الموعد',
  'date change fee': 'رسوم تغيير الموعد',
  'train ticket': 'تذكرة قطار',
  'bus ticket': 'تذكرة حافلة',

  // Visas
  'visa': 'تأشيرة',
  'visas': 'تأشيرات',
  'tourist visa': 'تأشيرة سياحية',
  'visit visa': 'تأشيرة زيارة',
  'transit visa': 'تأشيرة عبور',
  'business visa': 'تأشيرة عمل',
  'family visa': 'تأشيرة عائلية',
  'umrah visa': 'تأشيرة عمرة',
  'hajj visa': 'تأشيرة حج',
  'schengen visa': 'تأشيرة شنغن',
  'visa renewal': 'تجديد التأشيرة',
  'visa extension': 'تمديد التأشيرة',
  'visa processing': 'معالجة التأشيرة',
  'visa fee': 'رسوم التأشيرة',
  '30 days visa': 'تأشيرة 30 يوماً',
  '60 days visa': 'تأشيرة 60 يوماً',
  '30 days tourist visa': 'تأشيرة سياحية 30 يوماً',
  '60 days tourist visa': 'تأشيرة سياحية 60 يوماً',

  // Hotels & accommodation
  'hotel': 'حجز فندقي',
  'hotels': 'حجوزات فندقية',
  'hotel booking': 'حجز فندقي',
  'hotel reservation': 'حجز فندقي',
  'hotel stay': 'إقامة فندقية',
  'hotel room': 'غرفة فندقية',
  'accommodation': 'الإقامة الفندقية',
  'resort': 'منتجع سياحي',
  'breakfast included': 'شامل الإفطار',
  'half board': 'إقامة مع وجبتين',
  'full board': 'إقامة كاملة',
  'all inclusive': 'شامل كلياً',
  'check in': 'تسجيل الوصول',
  'check out': 'تسجيل المغادرة',

  // Transfers & transport
  'airport transfer': 'نقل من وإلى المطار',
  'airport pickup': 'استقبال من المطار',
  'airport pick up': 'استقبال من المطار',
  'airport drop': 'توصيل إلى المطار',
  'airport drop off': 'توصيل إلى المطار',
  'pickup and drop': 'توصيل ذهاباً وإياباً',
  'transfer': 'خدمة النقل',
  'transfers': 'خدمات النقل',
  'transportation': 'المواصلات',
  'car rental': 'تأجير سيارات',
  'rent a car': 'تأجير سيارة',
  'chauffeur service': 'خدمة سائق خاص',
  'limousine service': 'خدمة ليموزين',

  // Packages & fees
  'holiday package': 'باقة عطلات',
  'tour package': 'باقة سياحية',
  'travel package': 'باقة سفر',
  'package': 'باقة سياحية',
  'honeymoon package': 'باقة شهر العسل',
  'family package': 'باقة عائلية',
  'umrah package': 'باقة العمرة',
  'hajj package': 'باقة الحج',
  'travel insurance': 'تأمين السفر',
  'health insurance': 'تأمين صحي',
  'insurance': 'تأمين',
  'vip service': 'خدمة كبار الشخصيات',
  'meet and greet': 'خدمة الاستقبال والترحيب',
  'marhaba service': 'خدمة مرحبا',
  'service charge': 'رسوم الخدمة',
  'service fee': 'رسوم الخدمة',
  'booking fee': 'رسوم الحجز',
  'processing fee': 'رسوم المعالجة',
  'admin fee': 'رسوم إدارية',
  'cancellation fee': 'رسوم الإلغاء',
  'consultation fee': 'رسوم الاستشارة',
  'passport renewal': 'تجديد جواز السفر',
  'document attestation': 'تصديق المستندات',
}

// Word-level fallback dictionary for instant local composition
const WORD_MAP = {
  tour: 'جولة',
  tours: 'جولات',
  ticket: 'تذكرة',
  tickets: 'تذاكر',
  visa: 'تأشيرة',
  visas: 'تأشيرات',
  service: 'خدمة',
  services: 'خدمات',
  hotel: 'فندق',
  hotels: 'فنادق',
  booking: 'حجز',
  reservation: 'حجز',
  flight: 'طيران',
  flights: 'رحلات طيران',
  air: 'جوي',
  airline: 'شركة طيران',
  airlines: 'خطوط جوية',
  airport: 'المطار',
  transfer: 'نقل',
  transfers: 'تنقلات',
  pickup: 'استقبال',
  drop: 'توصيل',
  car: 'سيارة',
  cars: 'سيارات',
  bus: 'حافلة',
  train: 'قطار',
  rental: 'تأجير',
  private: 'خاص',
  shared: 'مشترك',
  vip: 'كبار الشخصيات',
  luxury: 'فاخر',
  standard: 'قياسي',
  economy: 'سياحية',
  business: 'رجال الأعمال',
  first: 'الأولى',
  class: 'درجة',
  tourist: 'سياحية',
  tourism: 'سياحة',
  visit: 'زيارة',
  transit: 'عبور',
  family: 'عائلية',
  group: 'مجموعة',
  adult: 'بالغ',
  adults: 'بالغين',
  child: 'طفل',
  children: 'أطفال',
  infant: 'رضيع',
  day: 'يوم',
  days: 'أيام',
  night: 'ليلة',
  nights: 'ليالٍ',
  week: 'أسبوع',
  weeks: 'أسابيع',
  month: 'شهر',
  months: 'أشهر',
  room: 'غرفة',
  rooms: 'غرف',
  single: 'مفردة',
  double: 'مزدوجة',
  triple: 'ثلاثية',
  suite: 'جناح',
  bed: 'سرير',
  breakfast: 'إفطار',
  dinner: 'عشاء',
  lunch: 'غداء',
  bbq: 'مشويات',
  cruise: 'رحلة بحرية',
  yacht: 'يخت',
  boat: 'قارب',
  safari: 'سفاري',
  desert: 'صحراء',
  city: 'مدينة',
  beach: 'شاطئ',
  park: 'حديقة',
  water: 'مائية',
  museum: 'متحف',
  mall: 'مول',
  tower: 'برج',
  package: 'باقة',
  packages: 'باقات',
  holiday: 'عطلة',
  holidays: 'عطلات',
  vacation: 'إجازة',
  trip: 'رحلة',
  honeymoon: 'شهر العسل',
  umrah: 'عمرة',
  hajj: 'حج',
  insurance: 'تأمين',
  travel: 'سفر',
  fee: 'رسوم',
  fees: 'رسوم',
  charge: 'رسوم',
  charges: 'رسوم',
  extra: 'إضافي',
  additional: 'إضافي',
  baggage: 'أمتعة',
  luggage: 'أمتعة',
  seat: 'مقعد',
  upgrade: 'ترقية',
  return: 'عودة',
  round: 'ذهاب وعودة',
  one: 'واحد',
  way: 'اتجاه',
  renewal: 'تجديد',
  extension: 'تمديد',
  cancellation: 'إلغاء',
  change: 'تغيير',
  modification: 'تعديل',
  processing: 'معالجة',
  guide: 'مرشد',
  driver: 'سائق',
  passport: 'جواز سفر',
  document: 'مستند',
  documents: 'مستندات',
  new: 'جديد',
  full: 'كامل',
  half: 'نصف',
  morning: 'صباحي',
  evening: 'مسائي',
  nighttime: 'ليلي',
  included: 'شامل',
  including: 'يشمل',
  without: 'بدون',
  near: 'بالقرب من',
  star: 'نجوم',
  stars: 'نجوم',
  dubai: 'دبي',
  abu: 'أبو',
  dhabi: 'ظبي',
  sharjah: 'الشارقة',
  ajman: 'عجمان',
  ras: 'رأس',
  khaimah: 'الخيمة',
  fujairah: 'الفجيرة',
  uae: 'الإمارات',
  emirates: 'الإمارات',
  london: 'لندن',
  paris: 'باريس',
  istanbul: 'إسطنبول',
  turkey: 'تركيا',
  cairo: 'القاهرة',
  egypt: 'مصر',
  riyadh: 'الرياض',
  jeddah: 'جدة',
  makkah: 'مكة',
  madinah: 'المدينة',
  saudi: 'السعودية',
  doha: 'الدوحة',
  qatar: 'قطر',
  muscat: 'مسقط',
  oman: 'عُمان',
  bahrain: 'البحرين',
  kuwait: 'الكويت',
  jordan: 'الأردن',
  amman: 'عمّان',
  india: 'الهند',
  mumbai: 'مومباي',
  delhi: 'دلهي',
  pakistan: 'باكستان',
  bangkok: 'بانكوك',
  thailand: 'تايلاند',
  bali: 'بالي',
  malaysia: 'ماليزيا',
  singapore: 'سنغافورة',
  maldives: 'المالديف',
  georgia: 'جورجيا',
  baku: 'باكو',
  azerbaijan: 'أذربيجان',
  europe: 'أوروبا',
  with: 'مع',
  and: 'و',
  or: 'أو',
  to: 'إلى',
  from: 'من',
  in: 'في',
  at: 'في',
  on: 'على',
  for: 'لـ',
  per: 'لكل',
  person: 'شخص',
  persons: 'أشخاص',
  guest: 'ضيف',
  guests: 'ضيوف',
}

/**
 * Translates an English description into Arabic locally.
 * Returns { text, exact } where `exact` is true only when the full string
 * matched a curated entry in PHRASE_MAP.
 */
export function translateEnglishToArabicLocal(input) {
  const trimmed = (input || '').trim()
  if (!trimmed) return { text: '', exact: true }

  // If user already typed Arabic directly, keep it as-is
  if (/[\u0600-\u06FF]/.test(trimmed) && !/[a-zA-Z]/.test(trimmed)) {
    return { text: trimmed, exact: true }
  }

  const normalized = trimmed.toLowerCase().replace(/\s+/g, ' ')
  if (PHRASE_MAP[normalized]) {
    return { text: PHRASE_MAP[normalized], exact: true }
  }

  const rawWords = trimmed.split(/\s+/)
  const words = normalized.split(' ')
  const replacedTokens = []
  let i = 0

  while (i < words.length) {
    let matchedPhrase = false

    for (const span of [4, 3, 2]) {
      if (i + span <= words.length) {
        const candidate = words.slice(i, i + span).join(' ')
        if (PHRASE_MAP[candidate]) {
          replacedTokens.push(PHRASE_MAP[candidate])
          i += span
          matchedPhrase = true
          break
        }
      }
    }
    if (matchedPhrase) continue

    const rawWord = words[i]
    const cleanWord = rawWord.replace(/^[^a-z0-9]+|[^a-z0-9]+$/gi, '')

    if (!cleanWord) {
      i++
      continue
    }

    if (/^\d+$/.test(cleanWord)) {
      replacedTokens.push(cleanWord)
    } else if (WORD_MAP[cleanWord]) {
      replacedTokens.push(WORD_MAP[cleanWord])
    } else if (PHRASE_MAP[cleanWord]) {
      replacedTokens.push(PHRASE_MAP[cleanWord])
    } else {
      replacedTokens.push(rawWords[i] || rawWord)
    }
    i++
  }

  return {
    text: replacedTokens.join(' '),
    exact: false,
  }
}

async function fetchWithTimeout(url, timeoutMs = 2500) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await fetch(url, { signal: controller.signal })
  } finally {
    clearTimeout(timer)
  }
}

/**
 * Translates arbitrary English text into natural Arabic:
 * 1. Returns curated local translation immediately if exact match.
 * 2. Tries local service `/api/translate` (if running).
 * 3. Tries browser-direct Google Translate public endpoint / MyMemory fallback.
 * 4. Always falls back cleanly to local word/phrase translation if offline.
 */
export async function translateEnglishToArabicRemote(input) {
  const text = (input || '').trim()
  if (!text) return ''

  const local = translateEnglishToArabicLocal(text)
  if (local.exact) {
    return local.text
  }

  // 1. Try local backend service endpoint first
  try {
    const res = await fetchWithTimeout(
      `/api/translate?q=${encodeURIComponent(text)}`,
      2200
    )
    if (res.ok) {
      const data = await res.json()
      if (data?.translatedText && /[\u0600-\u06FF]/.test(data.translatedText)) {
        return data.translatedText
      }
    }
  } catch {
    // Backend may not be running; try browser-direct fallback
  }

  // 2. Try Google Translate public gtx endpoint directly from browser
  try {
    const res = await fetchWithTimeout(
      `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=ar&dt=t&q=${encodeURIComponent(text)}`,
      2500
    )
    if (res.ok) {
      const data = await res.json()
      const translated = Array.isArray(data?.[0])
        ? data[0].map((part) => part?.[0] || '').join('').trim()
        : ''
      if (translated && /[\u0600-\u06FF]/.test(translated)) {
        return translated
      }
    }
  } catch {
    // Ignore if blocked/offline
  }

  // 3. Try MyMemory public API directly from browser
  try {
    const res = await fetchWithTimeout(
      `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=en|ar`,
      2500
    )
    if (res.ok) {
      const data = await res.json()
      const candidate = data?.responseData?.translatedText || ''
      if (
        data?.responseStatus === 200 &&
        candidate &&
        !/MYMEMORY WARNING/i.test(candidate) &&
        /[\u0600-\u06FF]/.test(candidate)
      ) {
        return candidate
      }
    }
  } catch {
    // Offline fallback
  }

  return local.text
}
