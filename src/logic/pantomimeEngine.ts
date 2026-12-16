export type PantomimeDifficulty = 3 | 5 | 7 | 30;

export type PantomimeCategoryId =
  | 'cinema'
  | 'proverbs'
  | 'jobs'
  | 'objects'
  | 'animals'
  | 'sports'
  | 'places'
  | 'funny'
  | 'tech'
  | 'music'
  | 'history'
  | 'emotions'
  | 'science'
  | 'food';

export interface PantomimeCategoryMeta {
  id: PantomimeCategoryId;
  title: string;
  subtitle: string;
  accentHex: string;
}

export const PANTOMIME_CATEGORIES: PantomimeCategoryMeta[] = [
  {
    id: 'cinema',
    title: 'فیلم و سریال',
    subtitle: 'سینمای ایران، جهان و سریال‌های ماندگار',
    accentHex: '#f43f5e',
  },
  {
    id: 'proverbs',
    title: 'ضرب‌المثل و اصطلاح',
    subtitle: 'مثل‌ها و کنایه‌های شیرین فارسی',
    accentHex: '#f59e0b',
  },
  {
    id: 'jobs',
    title: 'شغل و حرفه',
    subtitle: 'مشاغل روزمره تا تخصص‌های سخت',
    accentHex: '#0ea5e9',
  },
  {
    id: 'objects',
    title: 'اشیا و ابزارها',
    subtitle: 'وسایل خانه، ابزارهای فنی و اشیای جالب',
    accentHex: '#10b981',
  },
  {
    id: 'food',
    title: 'آشپزی و خوراکی',
    subtitle: 'غذاهای محبوب، شیرینی‌ها و ماجراهای آشپزخانه',
    accentHex: '#fb923c',
  },
  {
    id: 'animals',
    title: 'حیوانات و طبیعت',
    subtitle: 'جانوران، پدیده‌ها و شگفتی‌های طبیعت',
    accentHex: '#22c55e',
  },
  {
    id: 'sports',
    title: 'ورزش و تفریح',
    subtitle: 'رشته‌های ورزشی و فعالیت‌های هیجانی',
    accentHex: '#6366f1',
  },
  {
    id: 'places',
    title: 'مکان‌ها و مشاهیر',
    subtitle: 'دیدنی‌های معروف و چهره‌های شناخته‌شده',
    accentHex: '#ec4899',
  },
  {
    id: 'tech',
    title: 'فناوری و گیم',
    subtitle: 'اپلیکیشن‌ها، گجت‌ها و بازی‌های دیجیتال',
    accentHex: '#38bdf8',
  },
  {
    id: 'music',
    title: 'موسیقی و ساز',
    subtitle: 'سازهای ایرانی و جهانی، ریتم و اجرا',
    accentHex: '#c084fc',
  },
  {
    id: 'history',
    title: 'تاریخ و اساطیر',
    subtitle: 'شاهنامه، افسانه‌ها و رخدادهای تاریخی',
    accentHex: '#eab308',
  },
  {
    id: 'emotions',
    title: 'احساسات و رفتار',
    subtitle: 'حالات روحی، واکنش‌ها و موقعیت‌های انسانی',
    accentHex: '#fb7185',
  },
  {
    id: 'science',
    title: 'علم و فضا',
    subtitle: 'آزمایشگاه، نجوم، فیزیک و کشفیات',
    accentHex: '#2dd4bf',
  },
  {
    id: 'funny',
    title: 'ترکیب عجیب و خنده‌دار',
    subtitle: 'جملات غیرمنتظره مخصوص خنده جمع!',
    accentHex: '#a855f7',
  },
];

export const STANDARD_DIFFICULTIES: Array<3 | 5 | 7> = [3, 5, 7];

export const PANTOMIME_DIFFICULTY_META: Record<
  PantomimeDifficulty,
  {
    score: PantomimeDifficulty;
    title: string;
    subtitle: string;
    bonusSeconds: number;
    accentClass: string;
  }
> = {
  3: {
    score: 3,
    title: 'ساده · ۳ امتیاز',
    subtitle: 'اجرای سریع و روان با کلمات آشنا',
    bonusSeconds: 0,
    accentClass: 'from-emerald-600/35 to-emerald-950/60 border-emerald-400/50 text-emerald-200',
  },
  5: {
    score: 5,
    title: 'متوسط · ۵ امتیاز',
    subtitle: 'چالش متعادل + ۱۵ ثانیه زمان بیشتر',
    bonusSeconds: 15,
    accentClass: 'from-amber-600/35 to-amber-950/60 border-amber-400/50 text-amber-200',
  },
  7: {
    score: 7,
    title: 'حرفه‌ای · ۷ امتیاز',
    subtitle: 'اجرای هیجانی و چندبخشی + ۳۰ ثانیه زمان بیشتر',
    bonusSeconds: 30,
    accentClass: 'from-rose-600/35 to-fuchsia-950/60 border-rose-400/55 text-rose-200',
  },
  30: {
    score: 30,
    title: 'موضوع طلایی · ۳۰ امتیاز',
    subtitle: 'چالش ویژه و سخت یک‌باره (+۶۰ ثانیه زمان برای اجرا)',
    bonusSeconds: 60,
    accentClass: 'from-amber-400/35 via-yellow-600/30 to-amber-950/80 border-amber-300 text-amber-200',
  },
};

export const PANTOMIME_GOLDEN_WORDS: string[] = [
  'سیندرلا و کفش شیشه‌ای',
  'فرود فضانورد روی ماه',
  'چارلی چاپلین با عصا و کلاه',
  'جراحی قلب باز',
  'حمل پیانو از پله',
  'تعویض لاستیک پنچر زیر باران',
  'پیدا کردن گنج با نقشه قدیمی',
  'شرلوک هلمز با پیپ و ذره‌بین',
  'اسب چوبی تروا',
  'شکارچی روح در خانه متروکه',
  'روبوت که عاشق شده است',
  'پینوکیو وقتی دروغ می‌گوید',
  'غواصی دنبال مروارید در کف دریا',
  'مسابقه آشپزی با چشم بسته',
  'بستن کراوات جلوی آینه شکسته',
  'آلیس در سرزمین عجایب',
  'دزد و پلیس در موزه لیزری',
  'دونده ماراتن در خط پایان',
];

export const PANTOMIME_WORDS: Record<
  PantomimeCategoryId,
  Record<3 | 5 | 7, string[]>
> = {
  cinema: {
    3: [
      'مرد عنکبوتی',
      'بتمن',
      'تایتانیک',
      'کلاه قرمزی',
      'پایتخت',
      'هری پاتر',
      'شرک',
      'سوپرمن',
      'تام و جری',
      'سیندرلا',
      'باب اسفنجی',
      'پینوکیو',
    ],
    5: [
      'مختارنامه',
      'شب‌های برره',
      'اخراجی‌ها',
      'عصر یخبندان',
      'فروزن (یخ‌زده)',
      'پدرخوانده',
      'ماتریکس',
      'یوسف پیامبر',
      'جوکر',
      'شکرستان',
      'مرد آهنی',
      'دزدان دریایی کارائیب',
    ],
    7: [
      'جدایی نادر از سیمین',
      'ارباب حلقه‌ها',
      'جنگ ستارگان',
      'آژانس شیشه‌ای',
      'مارمولک',
      'هزاردستان',
      'در میان ستارگان',
      'خانه کاغذی',
      'پارک ژوراسیک',
      'تنها در خانه',
      'آواتار',
      'ابد و یک روز',
    ],
  },
  proverbs: {
    3: [
      'یک دست صدا ندارد',
      'دیوار موش دارد',
      'پا از گلیم درازتر',
      'شتر دیدی ندیدی',
      'مرغ یک پا دارد',
      'چوب دو سر طلا',
      'نان به نرخ روز',
      'دست روی دست گذاشتن',
      'سنگ روی یخ',
      'آب در هاون کوبیدن',
    ],
    5: [
      'باد آورده را باد می‌برد',
      'از ماست که بر ماست',
      'مرغ همسایه غاز است',
      'سنگ بزرگ علامت نزدن است',
      'تا تنور داغ است نان بچسبان',
      'دیگ به دیگ می‌گه روت سیاه',
      'آشپز که دوتا شد',
      'هر که بامش بیش برفش بیشتر',
      'کاچی به از هیچی',
      'از چاله درآمده به چاه افتادن',
    ],
    7: [
      'شتر در خواب بیند پنبه دانه',
      'از هول حلیم تو دیگ افتادن',
      'مار گزیده از ریسمان می‌ترسد',
      'دندان اسب پیشکشی را نمی‌شمرند',
      'نوشدارو بعد از مرگ سهراب',
      'گربه دستش به گوشت نمی‌رسه',
      'کوه به کوه نمی‌رسه آدم به آدم می‌رسه',
      'سالی که نکوست از بهارش پیداست',
      'جوجه را آخر پاییز می‌شمرند',
      'تخم مرغ دزد شتر دزد می‌شود',
    ],
  },
  jobs: {
    3: [
      'آتش‌نشان',
      'نانوا',
      'دکتر',
      'معلم',
      'پلیس',
      'آشپز',
      'عکاس',
      'آرایشگر',
      'نقاش',
      'خیاط',
      'باغبان',
      'نجار',
    ],
    5: [
      'دندانپزشک',
      'خلبان',
      'غواص',
      'شعبده‌باز',
      'داور فوتبال',
      'راننده تاکسی',
      'پیک موتوری',
      'مکانیک',
      'خواننده',
      'بازیکن فوتبال',
      'معمار',
      'فضانورد',
    ],
    7: [
      'کارآگاه خصوصی',
      'جراح مغز',
      'رهبر ارکستر',
      'گزارشگر فوتبال',
      'باستان‌شناس',
      'نجات غریق',
      'ساعت‌ساز',
      'برق‌کار روی تیر',
      'مربی دلفین',
      'مجری تلویزیون',
      'بدلکار سینما',
      'شیشه‌گر',
    ],
  },
  objects: {
    3: [
      'چتر',
      'مسواک',
      'دوچرخه',
      'عینک',
      'بالش',
      'قیچی',
      'جاروبرقی',
      'اتو',
      'چراغ قوه',
      'ساعت',
      'کلید',
      'آینه',
    ],
    5: [
      'سماور',
      'نردبان',
      'سشوار',
      'تلفن همراه',
      'تفنگ آب‌پاش',
      'چکش و میخ',
      'بادبادک',
      'دمبل',
      'تلسکوپ',
      'چرخ خیاطی',
      'دوربین عکاسی',
      'کمربند ایمنی',
    ],
    7: [
      'زودپز',
      'ساعت شنی',
      'قطب‌نما',
      'آکاردئون',
      'دستگاه اسپرسو',
      'منگنه کاغذ',
      'قفل رمزدار',
      'سنگ‌پا',
      'ترازو',
      'چراغ جادو',
      'متر نواری',
      'چتر نجات',
    ],
  },
  food: {
    3: [
      'پیتزا',
      'هندوانه',
      'بستنی قیفی',
      'تخم‌مرغ نیمرو',
      'سیب‌زمینی سرخ‌کرده',
      'اسپاگتی',
      'موز',
      'چای',
      'ذرت بو داده',
      'سوپ داغ',
      'کیک تولد',
      'پفک',
    ],
    5: [
      'کباب کوبیده',
      'قورمه‌سبزی',
      'ته‌دیگ زعفرانی',
      'پشمک',
      'سمبوسه',
      'آش رشته',
      'خوردن انار',
      'کش آمدن پنیر پیتزا',
      'باز کردن در شیشه مربا',
      'نوشابه تکان خورده',
    ],
    7: [
      'کوبیدن دیزی با گوشت‌کوب',
      'پختن فسنجان',
      'فوت کردن سوپ داغ',
      'پوست کندن پیاز با گریه',
      'چرخاندن خمیر پیتزا روی هوا',
      'هم زدن سفیده تخم‌مرغ',
      'خوردن فالوده با آبلیمو',
      'بردن سینی چای بدون ریختن',
      'آب انار گرفتن با دست',
      'تزیین کیک عروسی',
    ],
  },
  animals: {
    3: [
      'فیل',
      'میمون',
      'پنگوئن',
      'مار',
      'خرگوش',
      'شیر',
      'زرافه',
      'قورباغه',
      'طوطی',
      'خروس',
      'سگ',
      'گربه',
    ],
    5: [
      'کانگورو',
      'لاک‌پشت',
      'اختاپوس',
      'عقاب',
      'جغد',
      'فلامینگو',
      'خفاش',
      'پاندا',
      'خرچنگ',
      'دلفین',
      'اسب آبی',
      'جوجه تیغی',
    ],
    7: [
      'آفتاب‌پرست',
      'کوسه',
      'کرگدن',
      'شترمرغ',
      'سنجاب پرنده',
      'عروس دریایی',
      'مورچه‌خوار',
      'تنبلی روی درخت',
      'ماهی بادکنکی',
      'کرم شب‌تاب',
      'کبوتر نامه بر',
      'خرس قطبی',
    ],
  },
  sports: {
    3: [
      'فوتبال',
      'شنا',
      'بوکس',
      'بسکتبال',
      'والیبال',
      'دوچرخه‌سواری',
      'پینگ‌پنگ',
      'کشتی',
      'اسکی',
      'بولینگ',
      'تنیس',
      'دویدن',
    ],
    5: [
      'شمشیربازی',
      'وزنه‌برداری',
      'تیراندازی با کمان',
      'گلف',
      'بیلیارد',
      'شیرجه در استخر',
      'صخره‌نوردی',
      'طناب‌کشی',
      'ژیمناستیک',
      'بدمینتون',
      'اسکیت',
      'قایقرانی',
    ],
    7: [
      'هاکی روی یخ',
      'پرتاب نیزه',
      'موج‌سواری',
      'پاراگلایدر',
      'دارت',
      'دو با مانع',
      'اسکی پرش',
      'واترپلو',
      'پرتاب دیسک',
      'مسابقه اتومبیل‌رانی',
      'کاراته',
      'چتربازی',
    ],
  },
  places: {
    3: [
      'ساحل دریا',
      'شهربازی',
      'کتابخانه',
      'پمپ بنزین',
      'داروخانه',
      'رستوران',
      'باغ‌وحش',
      'سینما',
      'برج ایفل',
      'ایستگاه مترو',
      'آرایشگاه',
      'مدرسه',
    ],
    5: [
      'تخت جمشید',
      'برج آزادی',
      'اهرام مصر',
      'برج پیزا',
      'کوه دماوند',
      'فرودگاه',
      'مطب دندانپزشک',
      'باغ ارم',
      'استخر موج',
      'پاساژ شلوغ',
      'موزه',
      'کارواش',
    ],
    7: [
      'جنگل آمازون',
      'مثلث برمودا',
      'دیوار بزرگ چین',
      'قطب جنوب',
      'آبشار نیاگارا',
      'اتاق فرار ترسناک',
      'آکواریوم زیر دریا',
      'سینما چهاربعدی',
      'حمام عمومی قدیمی',
      'کارخانه شکلات‌سازی',
      'چرخ‌وفلک بزرگ',
      'کشتی کروز',
    ],
  },
  tech: {
    3: [
      'گوشی موبایل',
      'اینستاگرام',
      'وای‌فای',
      'هدفون',
      'سلفی گرفتن',
      'تایپ کردن',
      'شارژر موبایل',
      'اسنپ گرفتن',
      'بازی مار',
      'ارسال ویس',
    ],
    5: [
      'پلی‌استیشن',
      'اسکرین‌شات',
      'پاوربانک',
      'ربات جاروبرقی',
      'پهپاد فیلم‌بردار',
      'عینک سه‌بعدی',
      'فراموشی رمز گوشی',
      'باز کردن قفل با چهره',
      'تماس تصویری',
      'تعمیرکار موبایل',
    ],
    7: [
      'هوش مصنوعی',
      'ماینکرفت',
      'لگ داشتن وسط بازی',
      'چاپگر سه‌بعدی',
      'ویروس کامپیوتری',
      'قطع و وصل بلوتوث',
      'پشتیبانی تلفنی اینترنت',
      'تایپ ده انگشتی سریع',
      'هکر پشت لپ‌تاپ',
      'سفارش غذای آنلاین',
    ],
  },
  music: {
    3: [
      'گیتار',
      'پیانو',
      'طبل',
      'میکروفون',
      'فلوت',
      'ویولن',
      'سوت زدن',
      'دست زدن',
      'خواننده',
      'هدفون',
    ],
    5: [
      'سنتور',
      'تار ایرانی',
      'دف نوازی',
      'تمبک',
      'دی‌جی عروسی',
      'رهبر ارکستر',
      'ساکسیفون',
      'خواندن زیر دوش',
      'کنسرت راک',
      'سازدهنی',
    ],
    7: [
      'نواختن پیانو با چشم بسته',
      'خواننده اپرا',
      'پاره شدن سیم گیتار',
      'گروه سرود مدرسه',
      'ضبط آهنگ در استودیو',
      'زدن درام با قاشق و قابلمه',
      'کوک کردن تار',
      'نوازنده خیابانی',
      'رقص باله روی پنجه',
      'کنسرت زیر باران',
    ],
  },
  history: {
    3: [
      'رستم',
      'دزد دریایی',
      'پادشاه',
      'مومیایی',
      'شوالیه',
      'تیر و کمان',
      'گنج پنهان',
      'کشتی بادبانی',
      'هفت‌سین',
      'شمشیر',
    ],
    5: [
      'آرش کمانگیر',
      'تاج‌گذاری',
      'کلئوپاترا',
      'غارنشین',
      'شکار ماموت',
      'کشف آتش',
      'قلعه قدیمی',
      'سوارکار باستانی',
      'خط میخی',
      'تخت جمشید',
    ],
    7: [
      'نبرد رستم و سهراب',
      'کشتی نوح در طوفان',
      'منجنیق قلعه',
      'ساخت اهرام مصر',
      'کاروان شتر در کویر',
      'کاوه آهنگر',
      'ساعت شنی قدیمی',
      'پیک اسب‌سوار',
      'حفر تونل گنج',
      'گلادیاتور در میدان',
    ],
  },
  emotions: {
    3: [
      'خمیازه',
      'سکسکه',
      'خنده شدید',
      'ترسیدن',
      'گریه',
      'عصبانیت',
      'خواب‌آلودگی',
      'تعجب',
      'لرزیدن از سرما',
      'عطسه',
    ],
    5: [
      'چرت زدن سر کلاس',
      'حرص خوردن در ترافیک',
      'ذوق‌مرگ شدن',
      'لجبازی',
      'انتظار در صف طولانی',
      'ترس از آمپول',
      'شرمنده شدن',
      'خارش کمر',
      'فراموش کردن کلید',
      'تردید در خرید',
    ],
    7: [
      'تلاش برای نخندیدن',
      'فراموش کردن اسم دوست',
      'افتادن گوشی از دست',
      'دیدن سوسک در آشپزخانه',
      'باز کردن کارنامه امتحان',
      'پشیمانی بعد ارسال پیام',
      'تظاهر به خواب بودن',
      'خجالت کشیدن وسط جمع',
      'برق رفتن وسط فیلم',
      'یواشکی خوردن شیرینی',
    ],
  },
  science: {
    3: [
      'آهنربا',
      'میکروسکوپ',
      'موشک فضایی',
      'دایناسور',
      'آتشفشان',
      'برق و رعد',
      'واکسن',
      'ذره‌بین',
      'تلسکوپ',
      'روبات',
    ],
    5: [
      'جاذبه زمین',
      'خورشیدگرفتگی',
      'سیاه‌چاله',
      'آزمایش شیمی',
      'زمین‌لرزه',
      'رنگین‌کمان',
      'ماهواره',
      'بادکنک الکتریکی',
      'چرخ‌دنده',
      'نصف‌کردن اتم',
    ],
    7: [
      'پرتاب موشک به مریخ',
      'سقوط سیب روی سر نیوتن',
      'انفجار لوله آزمایش',
      'کشف فسیل دایناسور',
      'راه رفتن در بی‌وزنی',
      'اختراع لامپ توسط ادیسون',
      'جوش آمدن آب در آزمایشگاه',
      'گردش زمین به دور خورشید',
      'انعکاس نور در آینه',
      'شکار شهاب‌سنگ',
    ],
  },
  funny: {
    3: [
      'گربه عینکی',
      'نوزاد شیطون',
      'آدم سرماخورده',
      'راننده عجول',
      'پیرمرد فراموشکار',
      'دزد دست‌وپاچلفتی',
      'عروسک کوکی',
      'ماهی خواب‌آلو',
      'بچه لوس',
      'مهمان پرحرف',
    ],
    5: [
      'فیل در حال اسکی',
      'کچل در آرایشگاه',
      'دزد در حال گرفتن سلفی',
      'زرافه با گردن‌درد',
      'بوکسور ترسو',
      'خرگوش توی صف نانوایی',
      'آشپز که پیاز خرد می‌کند',
      'پنگوئن با گوشی',
      'لاک‌پشت عجله‌ای',
      'مادرشوهر عصبانی',
    ],
    7: [
      'کشتی‌گیر که از آمپول می‌ترسد',
      'پیرزن گیمر در مسابقه',
      'پلیس که جریمه خودشو می‌نویسد',
      'شبح که از تاریکی می‌ترسد',
      'خفاش با عینک آفتابی',
      'خرس در مغازه عسل‌فروشی',
      'عروس در حال دویدن دنبال تاکسی',
      'دایناسور سر جلسه امتحان',
      'آدم برفی در کنار بخاری',
      'میمون در اتاق عمل',
    ],
  },
};

export const TEAM_COLOR_PALETTE = [
  '#f43f5e',
  '#0ea5e9',
  '#10b981',
  '#f59e0b',
];

export interface PantomimeTeam {
  id: string;
  name: string;
  colorHex: string;
  score: number;
  foulsCommitted: number;
  roundsWon: number;
  bestWordScore: number;
  goldenUsed: boolean;
}

export interface PantomimeTurnRecord {
  id: string;
  teamId: string;
  teamName: string;
  roundNumber: number;
  categoryId: PantomimeCategoryId | 'golden';
  difficulty: PantomimeDifficulty;
  word: string;
  pointsEarned: number;
  fouls: number;
  guessed: boolean;
  remainingSec: number;
}

export type PantomimePhase =
  | 'pick-category'
  | 'pick-difficulty'
  | 'ready-reveal'
  | 'acting'
  | 'round-result'
  | 'finished';

export interface PantomimeMatchConfig {
  teamNames: string[];
  roundsPerTeam: number;
  baseSeconds: number;
  enabledCategories: PantomimeCategoryId[];
}

export interface PantomimeMatchState {
  phase: PantomimePhase;
  teams: PantomimeTeam[];
  activeTeamIdx: number;
  currentRound: number;
  totalRounds: number;
  baseSeconds: number;
  enabledCategories: PantomimeCategoryId[];
  selectedCategory: PantomimeCategoryId | 'golden' | null;
  selectedDifficulty: PantomimeDifficulty | null;
  currentWord: string | null;
  wordRevealed: boolean;
  swapsLeft: number;
  turnFouls: number;
  turnDurationSec: number;
  remainingSec: number;
  usedWords: string[];
  history: PantomimeTurnRecord[];
  lastTurn: PantomimeTurnRecord | null;
  isTieBreaker: boolean;
}

export function getTimeForDifficulty(
  baseSeconds: number,
  difficulty: PantomimeDifficulty
): number {
  return baseSeconds + PANTOMIME_DIFFICULTY_META[difficulty].bonusSeconds;
}

export function getRemainingWordCount(
  categoryId: PantomimeCategoryId,
  difficulty: 3 | 5 | 7,
  usedWords: string[]
): number {
  const pool = PANTOMIME_WORDS[categoryId][difficulty];
  const usedSet = new Set(usedWords);
  const fresh = pool.filter((w) => !usedSet.has(w)).length;
  return fresh > 0 ? fresh : pool.length;
}

export function createInitialPantomimeMatch(
  config: PantomimeMatchConfig
): PantomimeMatchState {
  const cleanNames = config.teamNames
    .map((n, i) => n.trim() || `تیم ${i + 1}`)
    .slice(0, 4);
  const finalNames = cleanNames.length >= 2 ? cleanNames : ['تیم قرمز', 'تیم آبی'];

  const enabled =
    config.enabledCategories.length > 0
      ? config.enabledCategories
      : PANTOMIME_CATEGORIES.map((c) => c.id);

  const teams: PantomimeTeam[] = finalNames.map((name, idx) => ({
    id: `team-${idx + 1}`,
    name,
    colorHex: TEAM_COLOR_PALETTE[idx % TEAM_COLOR_PALETTE.length],
    score: 0,
    foulsCommitted: 0,
    roundsWon: 0,
    bestWordScore: 0,
    goldenUsed: false,
  }));

  return {
    phase: 'pick-category',
    teams,
    activeTeamIdx: 0,
    currentRound: 1,
    totalRounds: Math.max(1, Math.min(8, config.roundsPerTeam)),
    baseSeconds: Math.max(30, Math.min(180, config.baseSeconds)),
    enabledCategories: enabled,
    selectedCategory: null,
    selectedDifficulty: null,
    currentWord: null,
    wordRevealed: false,
    swapsLeft: 1,
    turnFouls: 0,
    turnDurationSec: config.baseSeconds,
    remainingSec: config.baseSeconds,
    usedWords: [],
    history: [],
    lastTurn: null,
    isTieBreaker: false,
  };
}

export function selectPantomimeCategory(
  state: PantomimeMatchState,
  categoryId: PantomimeCategoryId
): PantomimeMatchState {
  if (state.phase !== 'pick-category') return state;
  return {
    ...state,
    phase: 'pick-difficulty',
    selectedCategory: categoryId,
    selectedDifficulty: null,
    currentWord: null,
    wordRevealed: false,
    turnFouls: 0,
  };
}

function drawFromPool(
  pool: string[],
  usedWords: string[],
  rng: () => number = Math.random
): { word: string; nextUsed: string[] } {
  const usedSet = new Set(usedWords);
  const fresh = pool.filter((w) => !usedSet.has(w));
  const candidates = fresh.length > 0 ? fresh : pool;
  const idx = Math.floor(rng() * candidates.length);
  const word = candidates[Math.max(0, Math.min(candidates.length - 1, idx))];
  return {
    word,
    nextUsed: usedSet.has(word) ? usedWords : [...usedWords, word],
  };
}

export function selectGoldenChallenge(
  state: PantomimeMatchState,
  rng: () => number = Math.random
): PantomimeMatchState {
  if (state.phase !== 'pick-category') return state;
  const activeTeam = state.teams[state.activeTeamIdx];
  if (!activeTeam || activeTeam.goldenUsed) return state;

  const { word, nextUsed } = drawFromPool(PANTOMIME_GOLDEN_WORDS, state.usedWords, rng);
  const duration = getTimeForDifficulty(state.baseSeconds, 30);

  return {
    ...state,
    phase: 'ready-reveal',
    teams: state.teams.map((t, idx) =>
      idx === state.activeTeamIdx ? { ...t, goldenUsed: true } : t
    ),
    selectedCategory: 'golden',
    selectedDifficulty: 30,
    currentWord: word,
    wordRevealed: false,
    swapsLeft: 0, // High-stakes all-or-nothing Golden 30 card has no swap
    turnFouls: 0,
    turnDurationSec: duration,
    remainingSec: duration,
    usedWords: nextUsed,
  };
}

export function selectPantomimeDifficulty(
  state: PantomimeMatchState,
  difficulty: 3 | 5 | 7,
  rng: () => number = Math.random
): PantomimeMatchState {
  if (
    state.phase !== 'pick-difficulty' ||
    !state.selectedCategory ||
    state.selectedCategory === 'golden'
  ) {
    return state;
  }
  const { word, nextUsed } = drawFromPool(
    PANTOMIME_WORDS[state.selectedCategory][difficulty],
    state.usedWords,
    rng
  );
  const duration = getTimeForDifficulty(state.baseSeconds, difficulty);
  return {
    ...state,
    phase: 'ready-reveal',
    selectedDifficulty: difficulty,
    currentWord: word,
    wordRevealed: false,
    swapsLeft: 1,
    turnFouls: 0,
    turnDurationSec: duration,
    remainingSec: duration,
    usedWords: nextUsed,
  };
}

export function swapPantomimeWord(
  state: PantomimeMatchState,
  rng: () => number = Math.random
): PantomimeMatchState {
  if (
    state.phase !== 'ready-reveal' ||
    state.swapsLeft <= 0 ||
    !state.selectedCategory ||
    state.selectedCategory === 'golden' ||
    !state.selectedDifficulty ||
    state.selectedDifficulty === 30
  ) {
    return state;
  }
  const { word, nextUsed } = drawFromPool(
    PANTOMIME_WORDS[state.selectedCategory][state.selectedDifficulty],
    state.usedWords,
    rng
  );
  return {
    ...state,
    currentWord: word,
    swapsLeft: state.swapsLeft - 1,
    usedWords: nextUsed,
  };
}

export function revealPantomimeWord(state: PantomimeMatchState): PantomimeMatchState {
  if (state.phase !== 'ready-reveal') return state;
  return {
    ...state,
    wordRevealed: true,
  };
}

export function startPantomimeActing(state: PantomimeMatchState): PantomimeMatchState {
  if (state.phase !== 'ready-reveal' || !state.currentWord) return state;
  return {
    ...state,
    phase: 'acting',
    wordRevealed: false,
  };
}

export function getFoulPenaltyPerFoul(difficulty: PantomimeDifficulty): number {
  return difficulty === 30 ? 5 : 1;
}

export function computePotentialPantomimePoints(
  difficulty: PantomimeDifficulty,
  fouls: number
): number {
  const penalty = fouls * getFoulPenaltyPerFoul(difficulty);
  return Math.max(0, difficulty - penalty);
}

export function addPantomimeFoul(state: PantomimeMatchState): PantomimeMatchState {
  if (state.phase !== 'acting' || !state.selectedDifficulty) return state;
  const maxFouls = state.selectedDifficulty === 30 ? 6 : state.selectedDifficulty;
  if (state.turnFouls >= maxFouls) return state;
  return {
    ...state,
    turnFouls: state.turnFouls + 1,
  };
}

export function resolvePantomimeTurn(
  state: PantomimeMatchState,
  guessed: boolean,
  remainingSec: number
): PantomimeMatchState {
  if (
    state.phase !== 'acting' ||
    !state.selectedCategory ||
    !state.selectedDifficulty ||
    !state.currentWord
  ) {
    return state;
  }

  const activeTeam = state.teams[state.activeTeamIdx];
  const pointsEarned = guessed
    ? computePotentialPantomimePoints(state.selectedDifficulty, state.turnFouls)
    : 0;

  const record: PantomimeTurnRecord = {
    id: `turn-${state.history.length + 1}`,
    teamId: activeTeam.id,
    teamName: activeTeam.name,
    roundNumber: state.currentRound,
    categoryId: state.selectedCategory,
    difficulty: state.selectedDifficulty,
    word: state.currentWord,
    pointsEarned,
    fouls: state.turnFouls,
    guessed,
    remainingSec: Math.max(0, remainingSec),
  };

  const nextTeams = state.teams.map((team, idx) => {
    if (idx !== state.activeTeamIdx) return team;
    return {
      ...team,
      score: team.score + pointsEarned,
      foulsCommitted: team.foulsCommitted + state.turnFouls,
      roundsWon: team.roundsWon + (guessed && pointsEarned > 0 ? 1 : 0),
      bestWordScore: Math.max(team.bestWordScore, pointsEarned),
    };
  });

  return {
    ...state,
    phase: 'round-result',
    teams: nextTeams,
    remainingSec: Math.max(0, remainingSec),
    history: [record, ...state.history],
    lastTurn: record,
  };
}

export function advanceNextPantomimeTurn(
  state: PantomimeMatchState
): PantomimeMatchState {
  if (state.phase !== 'round-result') return state;

  const nextTeamIdx = state.activeTeamIdx + 1;
  if (nextTeamIdx < state.teams.length) {
    return {
      ...state,
      phase: 'pick-category',
      activeTeamIdx: nextTeamIdx,
      selectedCategory: null,
      selectedDifficulty: null,
      currentWord: null,
      wordRevealed: false,
      turnFouls: 0,
    };
  }

  const nextRound = state.currentRound + 1;
  if (nextRound <= state.totalRounds) {
    return {
      ...state,
      phase: 'pick-category',
      activeTeamIdx: 0,
      currentRound: nextRound,
      selectedCategory: null,
      selectedDifficulty: null,
      currentWord: null,
      wordRevealed: false,
      turnFouls: 0,
    };
  }

  return {
    ...state,
    phase: 'finished',
    selectedCategory: null,
    selectedDifficulty: null,
    currentWord: null,
    wordRevealed: false,
    turnFouls: 0,
  };
}

export function hasTopScoreTie(teams: PantomimeTeam[]): boolean {
  if (teams.length < 2) return false;
  const maxScore = Math.max(...teams.map((t) => t.score));
  return teams.filter((t) => t.score === maxScore).length > 1;
}

export function startTieBreakerRound(
  state: PantomimeMatchState
): PantomimeMatchState {
  if (state.phase !== 'finished') return state;
  return {
    ...state,
    phase: 'pick-category',
    activeTeamIdx: 0,
    currentRound: state.totalRounds + 1,
    totalRounds: state.totalRounds + 1,
    isTieBreaker: true,
    selectedCategory: null,
    selectedDifficulty: null,
    currentWord: null,
    wordRevealed: false,
    turnFouls: 0,
  };
}

export function getPantomimeRankings(teams: PantomimeTeam[]): PantomimeTeam[] {
  return [...teams].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.roundsWon !== a.roundsWon) return b.roundsWon - a.roundsWon;
    return a.foulsCommitted - b.foulsCommitted;
  });
}
