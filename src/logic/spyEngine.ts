export interface SpyLocation {
  id: string;
  name: string;
  category: string;
  roles: string[];
  /** Authentic citizen answers to tactical interrogation questions */
  citizenClues: Record<SpyQuestionId, string>;
  /** Slightly vague / slightly mismatched answers a Spy might slip up with */
  spySlips: Record<SpyQuestionId, string>;
}

export type SpyQuestionId =
  | 'atmosphere'
  | 'equipment'
  | 'dresscode'
  | 'noise'
  | 'routine'
  | 'crowd';

export interface SpyQuestion {
  id: SpyQuestionId;
  prompt: string;
  shortLabel: string;
}

export interface SpySuspect {
  id: string;
  name: string;
  trait: string;
  isSpy: boolean;
  eliminated: boolean;
  lastAnswer: string | null;
  askedQuestionIds: SpyQuestionId[];
}

export interface SoloSpyMatchState {
  location: SpyLocation;
  suspects: SpySuspect[];
  spySuspectId: string;
  questionsLeft: number;
  maxQuestions: number;
  selectedSuspectId: string;
  log: Array<{
    id: string;
    suspectName: string;
    question: string;
    answer: string;
  }>;
  phase: 'investigating' | 'won' | 'lost';
  resultText: string | null;
}

export interface PartySpySeat {
  seatIndex: number;
  name: string;
  isSpy: boolean;
  secretRole: string;
  revealed: boolean;
}

export const SPY_QUESTIONS: readonly SpyQuestion[] = [
  { id: 'atmosphere', prompt: 'هوای اینجا و حال‌وهوای فضا چطوره؟', shortLabel: 'حال‌وهوا و دما' },
  { id: 'equipment', prompt: 'مهم‌ترین وسیله‌ای که دوروبرت می‌بینی چیه؟', shortLabel: 'وسایل اطراف' },
  { id: 'dresscode', prompt: 'مردم اینجا معمولاً چه تیپ و لباسی دارن؟', shortLabel: 'نوع پوشش' },
  { id: 'noise', prompt: 'صدای محیط اینجا بیشتر شبیه چیه؟', shortLabel: 'صدای محیط' },
  { id: 'routine', prompt: 'الان دقیقاً مشغول چه کاری هستی؟', shortLabel: 'کار فعلی' },
  { id: 'crowd', prompt: 'این ساعت از روز چقدر شلوغه؟', shortLabel: 'میزان شلوغی' },
];

export const SPY_LOCATIONS: readonly SpyLocation[] = [
  {
    id: 'airport',
    name: 'فرودگاه بین‌المللی',
    category: 'سفر',
    roles: ['خلبان', 'مسافر', 'مأمور گمرک', 'مهماندار', 'مسئول تحویل بار', 'مأمور امنیت'],
    citizenClues: {
      atmosphere: 'سالن بزرگ و خنکه و همه مدام ساعت و تابلو پروازها رو نگاه می‌کنن.',
      equipment: 'چرخ‌دستی چمدون‌ها، گیت بازرسی و مانیتورهای ساعت پرواز همه‌جا هست.',
      dresscode: 'بعضیا یونیفرم خلبانی و مهمانداری دارن، بقیه با کوله و چمدون اومدن.',
      noise: 'صدای بلندگو برای اعلام شماره گیت و غرش موتور هواپیما از بیرون میاد.',
      routine: 'در صف تحویل بار ایستادم و بلیت پرواز رو آماده نگه داشتم.',
      crowd: 'قبل از پروازهای صبح و شب خیلی شلوغ و پررفت‌وآمد میشه.',
    },
    spySlips: {
      atmosphere: 'فکر کنم یه جای تمیز و مرتبه که خیلی‌ها میان کارشون رو راه بندازن برن.',
      equipment: 'چند تا میز پذیرش و صندلی انتظار این اطراف می‌بینم.',
      dresscode: 'اکثراً لباس روزمره پوشیدن، چیز خاصی یادم نمیاد.',
      noise: 'همهمه عادی مردم میاد ولی خیلی دقت نکردم صدا از کجاست.',
      routine: 'دارم یه فرم عادی پر می‌کنم و منتظر صدام بزنن.',
      crowd: 'معمولاً یه عده میان و میرن ولی ساعت خاصش رو نمی‌دونم.',
    },
  },
  {
    id: 'metro',
    name: 'ایستگاه مترو',
    category: 'شهری',
    roles: ['راننده قطار', 'مسافر عجول', 'فروشنده بلیت', 'مأمور سکو', 'دانشجو', 'نوازنده خیابانی'],
    citizenClues: {
      atmosphere: 'زیر زمینه و هر چند دقیقه یک باد خنک از داخل تونل به سکو می‌زنه.',
      equipment: 'گیت‌های کارت بلیت، نقشه خط‌های رنگی و خط زرد لبه سکو اینجاست.',
      dresscode: 'همه تیپ شهری و اداری با هدفون و کیف کار یا کوله دانشجویی دارن.',
      noise: 'صدای سوت نزدیک شدن واگن‌ها و اعلام نام ایستگاه بعدی توی فضا می‌پیچه.',
      routine: 'پشت خط ایمنی منتظر توقف قطار خط یک هستم تا سوار بشم.',
      crowd: 'ساعت‌های اوج صبح و عصر جای سوزن انداختن نیست!',
    },
    spySlips: {
      atmosphere: 'هوا بد نیست، فقط یکم حس بسته بودن داره ولی دقیق نمی‌دونم کجاییم.',
      equipment: 'تابلوهای راهنما و چند تا نیمکت فلزی اینجا هست.',
      dresscode: 'لباس‌ها کاملاً معمولیه، هیچ یونیفرم مشخصی ندیدم.',
      noise: 'یه صدای همهمه ممتد میاد انگار ماشین‌ها دارن رد میشن.',
      routine: 'همین‌جا کنار نرده‌ها ایستادم تا دوستم از راه برسه.',
      crowd: 'الان خلوته و بعیده اینجا هیچ‌وقت خیلی شلوغ بشه.',
    },
  },
  {
    id: 'hospital',
    name: 'بیمارستان',
    category: 'درمان',
    roles: ['پزشک جراح', 'پرستار', 'داروساز', 'مراجعه‌کننده', 'اپراتور رادیولوژی', 'منشی پذیرش'],
    citizenClues: {
      atmosphere: 'بوی مواد ضدعفونی‌کننده میاد و راهروها کاملاً روشن و ساکت نگه داشته شدن.',
      equipment: 'برانکارد، دستگاه فشارسنج، سرم و پرونده‌های پزشکی کنار ایستگاه پرستاریه.',
      dresscode: 'خیلی‌ها روپوش سفید یا اسکراب آبی و سبز پوشیدن و ماسک دارن.',
      noise: 'صدای پیج آرام پزشکان و بوق منظم دستگاه مانیتور علائم حیاتی میاد.',
      routine: 'منتظرم شماره پرونده‌ام صدا زده بشه تا جواب آزمایش رو نشون بدم.',
      crowd: 'صبح‌ها بخش درمانگاه شلوغه و اورژانس همیشه فعاله.',
    },
    spySlips: {
      atmosphere: 'یه جای تمیز با نور زیاده که همه حواسشون به کار خودشه.',
      equipment: 'میز و کامپیوتر برای ثبت اطلاعات زیاده، وسیله خاصی ندیدم.',
      dresscode: 'تقریباً همه لباس عادی یا کت‌وشلوار تمیز تنشونه.',
      noise: 'صدای زنگ گوشی‌ها و صحبت آروم مردم میاد.',
      routine: 'دارم نوبت می‌گیرم تا کار اداری‌ام سریع‌تر تموم بشه.',
      crowd: 'معمولاً آخر هفته‌ها شلوغ‌تر از روزهای عادی میشه.',
    },
  },
  {
    id: 'cafe',
    name: 'کافه دنج',
    category: 'تفریح',
    roles: ['باریستا', 'مشتری با لپ‌تاپ', 'حسابدار کافه', 'عکاس', 'نوازنده گیتار', 'تست‌کننده قهوه'],
    citizenClues: {
      atmosphere: 'بوی قهوه تازه‌آسیاب‌شده و کیک گرم توی فضا پیچیده و نور گرم و ملایمه.',
      equipment: 'دستگاه اسپرسوساز بخاردار، آسیاب قهوه و فنجون‌های سرامیکی روی باره.',
      dresscode: 'پیشبند پارچه‌ای باریستا و تیپ کژوال مشتری‌ها با لپ‌تاپ و کتاب.',
      noise: 'صدای بخار شیر، کوبیدن پورتافیلتر و یه موسیقی جاز ملایم پخش میشه.',
      routine: 'سفارش لاته و چیزکیک دادم و دارم با لپ‌تاپ کار می‌کنم.',
      crowd: 'عصرها همه میزهای کنار پنجره پر میشن.',
    },
    spySlips: {
      atmosphere: 'فضای راحتیه ولی بوی خاصی به مشامم نمی‌رسه.',
      equipment: 'چند تا میز چوبی و منوی کاغذی اینجاست، دستگاه خاصی پشت پیشخوان نیست.',
      dresscode: 'همه خیلی رسمی اومدن و لباس اداری پوشیدن.',
      noise: 'صدای بلندگو برای اعلام شماره سفارشات مثل فست‌فود میاد.',
      routine: 'روی نیمکت نشستم و منتظر آماده شدن بسته پستی‌ام هستم.',
      crowd: 'فقط ۶ صبح خیلی شلوغه و بعدش کاملاً خالی میشه.',
    },
  },
  {
    id: 'stadium',
    name: 'استادیوم آزادی',
    category: 'ورزش',
    roles: ['دروازه‌بان', 'گزارشگر ورزشی', 'داور چهارم', 'تماشاگر پرشور', 'عکاس کنار زمین', 'مربی'],
    citizenClues: {
      atmosphere: 'فضای باز بزرگ با نورافکن‌های غول‌پیکر و بوی چمن تازه زیر آسمان شب.',
      equipment: 'تور دروازه‌ها، اسکوربورد بزرگ دیجیتال و دوربین‌های تلویزیونی کنار خط طولی.',
      dresscode: 'پیراهن ورزشی تیم‌ها، شال‌گردن هواداری و کاور عکاسی.',
      noise: 'تشویق یکصدا و موج مکزیکی هزاران تماشاگر و سوت داور!',
      routine: 'از روی سکو دارم گرم کردن بازیکن‌ها رو قبل از شروع سوت بازی می‌بینم.',
      crowd: 'در بازی‌های حساس ده‌ها هزار نفر سکوها رو پر می‌کنن.',
    },
    spySlips: {
      atmosphere: 'یه سالن سرپوشیده با سقف بلنده که کولرش خیلی قویه.',
      equipment: 'تخته‌های تمرین و چند تا ردیف صندلی تاشو گذاشته شده.',
      dresscode: 'مردم اکثراً کت و پالتوی زمستونی و رسمی پوشیدن.',
      noise: 'همه باید ساکت باشن و فقط صدای گوینده از سالن میاد.',
      routine: 'بلیت ردیف جلو خریدم تا فیلم رو راحت‌تر ببینم.',
      crowd: 'فقط ۵۰ نفر ظرفیت داره و همیشه خیلی دنج و ساکته.',
    },
  },
  {
    id: 'library',
    name: 'کتابخانه مرکزی',
    category: 'فرهنگ',
    roles: ['کتابدار', 'دانشجوی ارشد', 'پژوهشگر تاریخ', 'مسئول آرشیو', 'داوطلب مطالعه', 'مرمت‌گر کتاب'],
    citizenClues: {
      atmosphere: 'آرامش عمیق و بوی کاغذ کتاب‌های قدیمی زیر نور چراغ‌های مطالعه.',
      equipment: 'قفسه‌های بلند چوبی، برچسب‌های رده‌بندی موضوعی و چراغ مطالعه رومیزی.',
      dresscode: 'تیپ ساده و راحت، خیلی‌ها عینک مطالعه به چشم دارن.',
      noise: 'تقریباً سکوت مطلقه؛ فقط صدای ورق زدن صفحات و تایپ خیلی آرام.',
      routine: 'فیش امانت گرفتم و دارم منابع پایان‌پژوهش رو یادداشت می‌کنم.',
      crowd: 'فصل امتحانات صندلی خالی به سختی پیدا میشه.',
    },
    spySlips: {
      atmosphere: 'یه فضای پرهیجان با نورپردازی رنگی و نئونی برای عکاسیه.',
      equipment: 'ویترین‌های شیشه‌ای پر از کالا و صندوق خرید داره.',
      dresscode: 'همه لباس ورزشی و کتونی مخصوص دویدن پوشیدن.',
      noise: 'صدای بلندگو و خنده و بحث آزاد همیشه توی سالن بلنده.',
      routine: 'اومدم با صدای بلند تمرین آواز کنم و برم.',
      crowd: 'هیچ‌وقت کسی برای مطالعه یا درس خوندن اینجا نمیاد.',
    },
  },
  {
    id: 'cinema',
    name: 'سینما',
    category: 'تفریح',
    roles: ['آپاراتچی', 'بلیت‌فروش', 'تماشاگر با پاپ‌کورن', 'منتقد فیلم', 'راهنمای سالن', 'مسئول بوفه'],
    citizenClues: {
      atmosphere: 'سالن تاریکه و فقط نور بزرگ پرده و چراغ‌های ردیف پله دیده میشه.',
      equipment: 'پرده عریض نمایش، پروژکتور بالا و صندلی‌های مخملی شیب‌دار.',
      dresscode: 'کاملاً آزاد و راحت؛ خیلی‌ها لیوان نوشابه و سطل پاپ‌کورن دستشونه.',
      noise: 'سیستم صدای دالبی فراگیر با افکت‌های کوبنده و موسیقی متن.',
      routine: 'عینک سه‌بعدی رو گذاشتم و منتظر تموم شدن تیزرها هستم.',
      crowd: 'اکران‌های شب آخر هفته معمولاً همه بلیت‌هاش فروش میره.',
    },
    spySlips: {
      atmosphere: 'نور آفتاب مستقیم از پنجره‌های بزرگ می‌تابه داخل سالن.',
      equipment: 'میزهای پینگ‌پنگ و قفسه‌های تجهیزات ورزشی چیده شده.',
      dresscode: 'همه یونیفرم کارگاهی و دستکش ایمنی پوشیدن.',
      noise: 'سکوت کامل حاکمه و هیچ صدایی پخش نمیشه.',
      routine: 'اومدم فرم ثبت‌نام بانکی رو پر کنم.',
      crowd: 'فقط ساعت ۷ صبح قبل از طلوع باز میشه.',
    },
  },
  {
    id: 'cruise',
    name: 'کشتی کروز',
    category: 'سفر',
    roles: ['کاپیتان', 'ملوان عرشه', 'سرآشپز کشتی', 'گردشگر', 'افسر مخابرات', 'نجات‌غریق استخر'],
    citizenClues: {
      atmosphere: 'نسیم شور دریا، افق بی‌پایان آب از چهار طرف و تکان خیلی ملایم موج‌ها.',
      equipment: 'قایق‌های نجات نارنجی، قطب‌نما روی پل فرماندهی و عرشه استخر روباز.',
      dresscode: 'لباس ساحلی و عینک آفتابی برای مسافرا و یونیفرم سفید کاپیتان.',
      noise: 'صدای بوق بم کشتی، برخورد موج به بدنه و موسیقی زنده عرشه.',
      routine: 'روی عرشه بالایی کنار نرده‌ها غروب وسط اقیانوس رو تماشا می‌کنم.',
      crowd: 'موقع شام بوفه اصلی و شب‌ها روی عرشه خیلی سرزنده‌ست.',
    },
    spySlips: {
      atmosphere: 'ترافیک و دود ماشین‌های شهری از پنجره کاملاً معلومه.',
      equipment: 'چراغ راهنمایی و خط‌کشی عابر پیاده روبروی در ورودیه.',
      dresscode: 'همه پالتوی ضخیم اسکی و کلاه ایمنی برفی دارن.',
      noise: 'صدای بوق تاکسی و قطار شهری از بیرون میاد.',
      routine: 'پشت فرمان ماشینم نشستم و منتظر سبز شدن چراغ هستم.',
      crowd: 'یه فضای کوچیک زیرزمینیه که هیچ پنجره و هوای آزادی نداره.',
    },
  },
  {
    id: 'space-station',
    name: 'ایستگاه فضایی',
    category: 'علمی',
    roles: ['فرمانده مأموریت', 'خلبان شاتل', 'مهندس رباتیک', 'زیست‌شناس فضایی', 'متخصص پیاده‌روی فضایی', 'اپراتور مخابرات'],
    citizenClues: {
      atmosphere: 'بی‌وزنی مطلق! خودکار و بطری‌ها توی هوا معلق می‌مونن و زمین آبی از پنجره پیداست.',
      equipment: 'پنل‌های خورشیدی بزرگ بیرون، ماژول‌های استوانه‌ای و لباس فشار بالا.',
      dresscode: 'لباس یکسره فضانوردی با نشان مأموریت و جوراب‌های چسبان.',
      noise: 'صدای یکنواخت سیستم تهویه، پمپ اکسیژن و ارتباط رادیویی با زمین.',
      routine: 'از کیسه خواب دیواری اومدم بیرون و داده‌های آزمایش بیوزن رو ثبت می‌کنم.',
      crowd: 'تعداد خدمه خیلی محدوده، معمولاً ۶ تا ۷ نفر هم‌زمان اینجان.',
    },
    spySlips: {
      atmosphere: 'باد شدیدی می‌وزه و برگ درخت‌ها همه جا ریخته.',
      equipment: 'سبد خرید فلزی و ترازوی میوه‌فروشی اینجاست.',
      dresscode: 'همه کفش پاشنه‌بلند یا صندل ساحلی پوشیدن.',
      noise: 'صدای مرغ دریایی و موج ساحل میاد.',
      routine: 'دارم پیاده‌روی عصرانه توی پارک محله می‌رم.',
      crowd: 'روزهای تعطیل هزاران خانواده برای پیک‌نیک میان اینجا.',
    },
  },
  {
    id: 'bank',
    name: 'شعبه مرکزی بانک',
    category: 'شهری',
    roles: ['رئیس شعبه', 'تحویل‌دار باجه', 'نگهبان مسلح', 'کارشناس وام', 'مشتری انتقال وجه', 'حسابرس'],
    citizenClues: {
      atmosphere: 'فضای رسمی، دوربین‌های امنیتی در تمام زوایا و شیشه‌های ضخیم باجه.',
      equipment: 'دستگاه نوبت‌دهی، اسکناس‌شمار سریع، گاوصندوق مرکزی و کارت‌خوان‌ها.',
      dresscode: 'کارمندان با پیراهن یکدست رسمی و کراوات یا مقنعه فرم.',
      noise: 'صدای تق‌تق اسکناس‌شمار و اعلام شماره نوبت بعدی با زنگ ملایم.',
      routine: 'برگه نوبت گرفتم تا چک رمزدار رو به حساب واریز کنم.',
      crowd: 'ساعت ۱۰ تا ۱۲ ظهر باجه‌ها شلوغ‌ترین وضعیت رو دارن.',
    },
    spySlips: {
      atmosphere: 'بوی ذغال کباب و دیزی توی حیاط باصفا پیچیده.',
      equipment: 'منقل و تخت سنتی چوبی با قالیچه قرمز زیر پا.',
      dresscode: 'همه با تیشرت و شلوارک ورزشی اومدن تمرین کنن.',
      noise: 'صدای سوت مربی و برخورد توپ به دیوار میاد.',
      routine: 'دارم روی تردمیل با سرعت بالا می‌دوم.',
      crowd: 'نصفه‌شب‌ها تا ساعت ۳ صبح اوج شلوغیشه.',
    },
  },
  {
    id: 'museum',
    name: 'موزه تاریخ و هنر',
    category: 'فرهنگ',
    roles: ['راهنمای موزه', 'باستان‌شناس', 'نگهبان گالری', 'گردشگر خارجی', 'نقاش', 'مرمت‌کار آثار'],
    citizenClues: {
      atmosphere: 'نورهای متمرکز روی آثار باستانی داخل سالن‌های ساکت و باوقار.',
      equipment: 'ویترین‌های شیشه‌ای دزدگیر، پلاک معرفی آثار و نوار فاصله‌گذار قرمز.',
      dresscode: 'راهنما با کارت آویز و بازدیدکننده‌ها با دوربین عکاسی بدون فلاش.',
      noise: 'صحبت آروم راهنمای تور و قدم زدن آهسته روی کف سنگی.',
      routine: 'دارم کتیبه‌های چند هزار ساله و سفال‌های لعاب‌دار رو بررسی می‌کنم.',
      crowd: 'روزهای تعطیل و تورهای دانش‌آموزی سالن‌ها پر میشه.',
    },
    spySlips: {
      atmosphere: 'بوی کلر استخر و بخار گرم سونا فضا رو پر کرده.',
      equipment: 'سشوار دیواری، مایو و کمد رختکن فلزی کنار دره.',
      dresscode: 'همه کلاه شنا و عینک آبی زدن.',
      noise: 'صدای شیرجه زدن توی آب و سوت نجات‌غریق میاد.',
      routine: 'دارم کرال سینه تمرین می‌کنم.',
      crowd: 'همیشه فقط یک نفر اجازه ورود داره.',
    },
  },
  {
    id: 'gym',
    name: 'باشگاه بدنسازی',
    category: 'ورزش',
    roles: ['مربی بدنسازی', 'ورزشکار حرفه‌ای', 'متصدی پذیرش', 'کاربر تردمیل', 'فیزیوتراپ', 'مربی کراس‌فیت'],
    citizenClues: {
      atmosphere: 'انرژی بالا، آینه‌های قدی تمام دیوارها و بوی کفپوش لاستیکی.',
      equipment: 'هالتر، دمبل‌های رنگی ردیف‌شده، تردمیل و دستگاه سیم‌کش.',
      dresscode: 'تیشرت ورزشی، مچ‌بند، کفش رانینگ و بطری آب شیکر.',
      noise: 'موسیقی ریتمیک پرانرژی و صدای برخورد صفحه‌های وزنه.',
      routine: 'ست سوم پرس سینه رو تموم کردم و الان وقت استراحت ۳۰ ثانیه‌ایه.',
      crowd: 'از ساعت ۵ عصر تا ۹ شب دستگاه‌ها نوبتی میشن.',
    },
    spySlips: {
      atmosphere: 'فضای خیلی خنک و آرومیه که باید همه‌اش به تابلوها نگاه کنی و حرف نزنی.',
      equipment: 'صندلی‌های ردیفی روبروی تخته سیاه و گچ رنگی.',
      dresscode: 'همه با کت‌وشلوار رسمی و کیف اداری نشستن.',
      noise: 'سکوت کامل حاکمه و هر کسی بلنده بریده بشه اخراج میشه.',
      routine: 'دارم سوپ داغ سفارش می‌دم تا سر میز بخورم.',
      crowd: 'فقط برای خواب شبانه مسافرها طراحی شده.',
    },
  },
];

export function createSoloSpyMatch(forcedLocationId?: string): SoloSpyMatchState {
  const pool = [...SPY_LOCATIONS];
  const location = forcedLocationId
    ? pool.find((l) => l.id === forcedLocationId) || pool[0]
    : pool[Math.floor(Math.random() * pool.length)];

  const profiles = [
    { id: 's1', name: 'آرمان', trait: 'دقیق و نکته‌بین' },
    { id: 's2', name: 'سارا', trait: 'خونسرد و کم‌حرف' },
    { id: 's3', name: 'کیان', trait: 'پرانرژی و سریع' },
    { id: 's4', name: 'نیلوفر', trait: 'محتاط و تیزهوش' },
  ];

  const spyIdx = Math.floor(Math.random() * profiles.length);
  const suspects: SpySuspect[] = profiles.map((p, idx) => ({
    id: p.id,
    name: p.name,
    trait: p.trait,
    isSpy: idx === spyIdx,
    eliminated: false,
    lastAnswer: null,
    askedQuestionIds: [],
  }));

  return {
    location,
    suspects,
    spySuspectId: suspects[spyIdx].id,
    questionsLeft: 6,
    maxQuestions: 6,
    selectedSuspectId: suspects[0].id,
    log: [],
    phase: 'investigating',
    resultText: null,
  };
}

export function askSoloSpySuspect(
  state: SoloSpyMatchState,
  suspectId: string,
  questionId: SpyQuestionId
): { nextState: SoloSpyMatchState; error?: string } {
  if (state.phase !== 'investigating') {
    return { nextState: state, error: 'پرونده بسته شده است.' };
  }
  if (state.questionsLeft <= 0) {
    return { nextState: state, error: 'تعداد سوالات شما تمام شده! الان باید مظنون اصلی را متهم کنید.' };
  }

  const suspect = state.suspects.find((s) => s.id === suspectId);
  const question = SPY_QUESTIONS.find((q) => q.id === questionId);
  if (!suspect || !question) {
    return { nextState: state, error: 'مظنون یا سوال نامعتبر است.' };
  }
  if (suspect.eliminated) {
    return { nextState: state, error: 'این مظنون قبلاً از لیست مشکوک‌ها خط خورده است.' };
  }

  const answer = suspect.isSpy
    ? state.location.spySlips[questionId]
    : state.location.citizenClues[questionId];

  const nextSuspects = state.suspects.map((s) =>
    s.id === suspectId
      ? {
          ...s,
          lastAnswer: answer,
          askedQuestionIds: s.askedQuestionIds.includes(questionId)
            ? s.askedQuestionIds
            : [...s.askedQuestionIds, questionId],
        }
      : s
  );

  return {
    nextState: {
      ...state,
      suspects: nextSuspects,
      questionsLeft: state.questionsLeft - 1,
      selectedSuspectId: suspectId,
      log: [
        {
          id: `${Date.now()}-${state.log.length}`,
          suspectName: suspect.name,
          question: question.prompt,
          answer,
        },
        ...state.log,
      ],
    },
  };
}

export function toggleEliminateSuspect(
  state: SoloSpyMatchState,
  suspectId: string
): SoloSpyMatchState {
  if (state.phase !== 'investigating') return state;
  return {
    ...state,
    suspects: state.suspects.map((s) =>
      s.id === suspectId ? { ...s, eliminated: !s.eliminated } : s
    ),
  };
}

export function accuseSoloSpySuspect(
  state: SoloSpyMatchState,
  suspectId: string
): { nextState: SoloSpyMatchState; won: boolean } {
  if (state.phase !== 'investigating') {
    return { nextState: state, won: state.phase === 'won' };
  }
  const accused = state.suspects.find((s) => s.id === suspectId);
  const realSpy = state.suspects.find((s) => s.isSpy);
  if (!accused || !realSpy) return { nextState: state, won: false };

  const won = accused.id === realSpy.id;
  return {
    won,
    nextState: {
      ...state,
      phase: won ? 'won' : 'lost',
      resultText: won
        ? `آفرین کارآگاه! «${realSpy.name}» واقعاً جاسوس بود و با جواب‌های مشکوکش لو رفت!`
        : `اشتباه شد! «${accused.name}» شهروند عادی بود و جاسوس واقعی یعنی «${realSpy.name}» فرار کرد.`,
    },
  };
}

export function createPartySpyRound(
  playerNames: string[],
  spyCount: number
): { location: SpyLocation; seats: PartySpySeat[] } {
  const safeCount = Math.max(3, Math.min(10, playerNames.length));
  const clampedSpies = Math.max(1, Math.min(Math.floor(safeCount / 3) || 1, spyCount));
  const location = SPY_LOCATIONS[Math.floor(Math.random() * SPY_LOCATIONS.length)];

  const spyIndices = new Set<number>();
  while (spyIndices.size < clampedSpies) {
    spyIndices.add(Math.floor(Math.random() * safeCount));
  }

  const seats: PartySpySeat[] = playerNames.slice(0, safeCount).map((name, idx) => {
    const isSpy = spyIndices.has(idx);
    const role = location.roles[idx % location.roles.length];
    return {
      seatIndex: idx,
      name: name.trim() || `بازیکن ${idx + 1}`,
      isSpy,
      secretRole: isSpy ? 'جاسوس مخفی' : role,
      revealed: false,
    };
  });

  return { location, seats };
}
