// Xodimlar uchun qo'llanma matni (3 tilda). Raqamlar backend qoidalari bilan bir xil bo'lishi kerak:
// tasks/kpi.py (KPI, baho, ustama), tasks/ai_review.py (AI baholash), tasks/services.py (ogohlantirish bosqichlari,
// eslatmalar, hisobotni o'zgartirish soni), tasks/views.py (fayl qoidalari), bot/ (Telegram bot tugmalari).
// Blok turlari: p — matn, list — ro'yxat, steps — tartibli qadamlar, table — jadval, note — eslatma (tone: info|warn).

const uz = {
  title: "Xodimlar uchun qo'llanma",
  sub: "Telegram bot, topshiriqlar, baholash mezonlari, KPI va tushuntirish xatlari haqida qisqacha.",
  toc: 'Mundarija',
  sections: [
    {
      id: 'bot', title: 'Telegram bot',
      blocks: [
        { p: "Bot orqali topshiriq, ariza va murojaatlar bo'yicha barcha xabarlar telefoningizga darhol keladi. AKT xizmatiga murojaatni ham botdan yuborish mumkin." },
        { h: 'Botga qanday ulanish' },
        { steps: [
          "Saytda menyudan «Telegram bot» (yoki «Profil va parol») bo'limini oching.",
          "«Botga ulanish» tugmasini bosing — Telegram ochiladi.",
          "Telegram'da «Start» ni bosing. Hisobingiz avtomatik ulanadi va «✅ Hisobingiz botga ulandi!» xabari keladi.",
        ] },
        { note: "Boshqa yo'l: botda /start ni bosing, shartlarga rozilik bering va «📞 Telefon raqamni yuborish» tugmasini bosing. Raqamingiz tizimda bo'lsa, hisobingiz o'zi ulanadi.", tone: 'info' },
        { h: "Bot ismingizni ko'rsatmasa" },
        { note: "Ulangandan keyin bot sizni ismingiz bilan kutib olishi kerak. Ismingiz chiqmasa yoki bot sizdan familiya va ismingizni so'rasa — hisobingiz saytdagi hisobingizga ulanmagan. Shunda quyidagilarni bajaring:", tone: 'warn' },
        { steps: [
          "Saytda «Profil va parol» bo'limini oching, «Telefon» maydoniga Telegram'dagi telefon raqamingizni kiriting va «Saqlash» ni bosing.",
          "Telegram'da botni o'chiring: bot chatini oching, yuqoridagi menyudan chatni o'chiring (Delete chat / Удалить чат).",
          "Saytga qayting: «Telegram bot» → «Botga ulanish» tugmasini bosing va Telegram'da «Start» ni bosing.",
          "Bot ismingizni ko'rsatsa — hisobingiz to'g'ri ulandi.",
        ] },
        { h: 'Bot tugmalari' },
        { table: { head: ['Tugma', 'Nima qiladi'], rows: [
          ['📝 Murojaat yuborish', "AKT xizmatiga muammo haqida murojaat (turi, izoh, xona, rasm)"],
          ['📋 Murojaatlarim', "Yuborgan murojaatlaringiz va ularning holati"],
          ['👤 Profil', "Ismingiz, bo'limingiz va lavozimingiz"],
          ['/til', "Bot tilini o'zgartirish (o'zbekcha, ўзбекча, русский)"],
        ] } },
        { h: 'Botga qanday xabarlar keladi' },
        { list: [
          "Sizga yangi topshiriq berilganda.",
          "Topshiriq muddatiga 2 soat qolganda — eslatma.",
          "Muddat o'tib, topshiriq bajarilmaganda.",
          "Hisobotingiz qabul qilinganda yoki qayta ishlashga qaytarilganda (sababi bilan).",
          "Tushuntirish xati so'ralganda va intizomiy ogohlantirish yuborilganda.",
          "Ariza va AKT murojaatlaringiz holati o'zgarganda.",
        ] },
        { note: "Topshiriq hisobotini botdan emas, saytdagi «Topshiriqlar» bo'limidan yuborasiz. Botdan uzish: «Profil va parol» → «Botdan uzish».", tone: 'warn' },
      ],
    },
    {
      id: 'tasks', title: 'Topshiriq va hisobot',
      blocks: [
        { steps: [
          "«Topshiriqlar» bo'limida topshiriqni oching. Muddat va topshiriq fayllari shu yerda.",
          "Ishni boshlaganingizda «Bajarishni boshladim» ni bosing (ixtiyoriy) — rahbar ko'radi.",
          "Hisobot matnini yozing: nima qilindi, natija qanday.",
          "Natija faylini biriktiring (hujjat, jadval, bayonnoma, rasm).",
          "«Bajarildi — hisobot yuborish» ni bosing. Avval AI hisobotni tekshiradi, keyin u rahbarga boradi.",
        ] },
        { h: 'Fayl qoidalari' },
        { list: [
          "Faqat bitta fayl, hajmi 10 MB gacha.",
          "Turlari: Word, Excel, PDF, ZIP, RAR, rasm (JPG, PNG).",
          "Bir nechta fayl bo'lsa — ularni bitta ZIP yoki RAR arxivga joylang.",
          "Asl fayl 10 MB dan katta bo'lsa: faylning qisqa qismini (birinchi sahifalar, xulosa, jadval) biriktiring, «Asl fayl 10 MB dan katta» belgisini qo'ying va asl fayl qayerdaligini yozing (masalan, fleshda rahbarga topshirildi yoki Google Drive havolasi). Rahbar asl faylni ko'rib qabul qiladi — fayl hajmi ballingizga ta'sir qilmaydi.",
          "Oldin boshqa topshiriqqa (yoki o'tgan davrga) yuborilgan fayl yoki hisobot matnini qayta yuborib bo'lmaydi.",
        ] },
        { h: "Hisobotni o'zgartirish va qaytarish" },
        { list: [
          "Rahbar qabul qilgunga qadar hisobotni ko'pi bilan 2 marta o'zgartirishingiz mumkin. Har o'zgarishni AI qayta tekshiradi.",
          "AI vaqtincha ishlamasa, hisobot «AI tekshiruvini kutmoqda» holatida turadi. AI ishlagach o'zi tekshiriladi; kutmasdan topshiriqni ochib, «Qayta yuborish» ni bossangiz ham bo'ladi.",
          "Rahbar hisobotni qaytarsa, sababini o'qing, kamchilikni tuzating va qayta yuboring.",
          "Har bir qaytarish KPI ballingizni kamaytiradi, 2-qaytarishdan boshlab esa intizomiy ogohlantirish keladi.",
        ] },
      ],
    },
    {
      id: 'criteria', title: 'Baholash mezonlari',
      blocks: [
        { p: "Har bir hisobotni AI topshiriq matni va fayllari bilan solishtirib, 0 dan 100 gacha ball qo'yadi. Faqat ishning mazmuni va xatolari baholanadi; muddat KPI da alohida hisoblanadi. AI xulosasini topshiriq sahifasida ko'rasiz." },
        { table: { head: ['Ball', 'Baho', 'Qachon qo\'yiladi'], rows: [
          ['85–100', "A'lo", "Topshiriq to'liq bajarilgan, natija (xat, jadval, bayonnoma va h.k.) hisobot matnida yoki faylda bor"],
          ['70–84', 'Yaxshi', "Asosiy ish bajarilgan, kichik kamchiliklar bor"],
          ['50–69', 'Qoniqarli', "Ish shu topshiriq bo'yicha qilingan, lekin qisman yoki dalil yetarli emas"],
          ['0–49', 'Qoniqarsiz', "Hisobot bo'sh yoki ma'nosiz, boshqa ish haqida, oldingi hisobot nusxasi yoki boshqa davr ma'lumoti"],
        ] } },
        { h: 'Yuqori ball olish uchun' },
        { list: [
          "So'ralgan hujjatning o'zini biriktiring yoki hisobot matnida yozing — «bajarildi» degan so'z yetarli emas.",
          "Takroriy (kunlik, haftalik, oylik) topshiriqda aynan shu davr ma'lumotini yuboring: sanalar va raqamlar yangilangan bo'lsin.",
          "Oldingi hisobotni nusxalamang — faqat fayl nomi yoki sana o'zgartirilgani AI tomonidan aniqlanadi.",
          "Topshiriqdagi barcha bandlarni bajaring; bir qismi bajarilsa — «qisman» baho.",
        ] },
      ],
    },
    {
      id: 'kpi', title: 'KPI tizimi',
      blocks: [
        { p: "KPI — topshiriqlar ijrosi bo'yicha sizning ko'rsatkichingiz. Uni menyudagi «Mening KPI» bo'limida hafta, oy va kvartal bo'yicha ko'rasiz." },
        { h: 'Har bir topshiriq balli' },
        { table: { head: ['Holat', 'Ball'], rows: [
          ["Hisobot o'z vaqtida yuborilgan", 'AI bali'],
          ['Hisobot muddatdan kech yuborilgan', 'AI bali × 0,6'],
          ['Har bir qaytarish (qayta ishlashga)', '−10 ball (eng kami 0)'],
          ["Muddat o'tgan, hisobot yuborilmagan", '0'],
          ["«Asl fayl katta» belgisi bilan (rahbar qabul qilgach)", "100, kech bo'lsa 60 (qaytarish −10)"],
        ] } },
        { note: "AI bahosi bo'lmasa (AI o'chirilgan yoki xato): o'z vaqtida — 100, kech — 60, har qaytarish −10 (eng kami 30). Rahbarning qabul qilishi ballga ta'sir qilmaydi.", tone: 'info' },
        { h: 'KPI qanday hisoblanadi' },
        { list: [
          "KPI = davr ichidagi baholangan topshiriqlar ballarining o'rtachasi.",
          "Davrga muddati shu davrga to'g'ri keladigan topshiriqlar kiradi.",
          "Hali baholanmaydi: muddati kelmagan ochiq topshiriq va AI tekshiruvi tugamagan hisobot.",
          "Oylik KPI ga kundalik test qo'shimchasi qo'shiladi: KPI × 10% × o'tilgan testlar ulushi. KPI kamida 70%, ulush kamida 60% bo'lishi kerak, jami 100% dan oshmaydi.",
          "Topshirilmagan test o'tilmagan hisoblanadi, ishlamagan kunlaringiz hisobga olinmaydi.",
          "Kvartal KPI = 3 oyning har biridagi oylik KPI o'rtachasi (topshiriq bo'lmagan oy hisobga olinmaydi).",
        ] },
        { p: "Misol: AI 90 ball qo'ydi, hisobot kech yuborilgan — 90 × 0,6 = 54. O'z vaqtida yuborilgan, lekin 2 marta qaytarilgan — 90 − 20 = 70." },
        { h: 'Baho va oylik ustama' },
        { table: { head: ['KPI', 'Baho', 'Oylik ustama'], rows: [
          ['85–100%', "A'lo", '100%'],
          ['70–85%', 'Yaxshi', '50%'],
          ['50–70%', 'Qoniqarli', '30%'],
          ['50% dan past', 'Qoniqarsiz', '0%'],
        ] } },
      ],
    },
    {
      id: 'explain', title: 'Tushuntirish xatlari va ogohlantirishlar',
      blocks: [
        { p: "Tushuntirish xati ikki holatda so'raladi. Barcha ogohlantirishlaringiz menyudagi «Ogohlantirishlarim» bo'limida saqlanadi." },
        { list: [
          "Topshiriq muddatida bajarilmasa — rahbar tushuntirish xati so'raydi.",
          "Bitta topshiriq hisoboti qayta-qayta qaytarilsa — tizim avtomatik ogohlantirish yuboradi.",
        ] },
        { h: 'Hisobot qaytarilganda ogohlantirish bosqichlari' },
        { table: { head: ['Qaytarilish', 'Ogohlantirish', 'Asos'], rows: [
          ['1-marta', "Ogohlantirish yo'q", '—'],
          ['2-marta', 'Hayfsan', 'Mehnat kodeksi, 312-modda'],
          ['3-marta', "Jarima — o'rtacha oylik ish haqining 30%", 'Mehnat kodeksi, 312-modda'],
          ['4-marta', "Jarima — o'rtacha oylik ish haqining 50%", "312-modda; ichki mehnat tartibi qoidalari"],
          ['5-marta va keyin', 'Mehnat shartnomasini bekor qilish', 'Mehnat kodeksi, 161-modda 2-qism 4-band'],
        ] } },
        { note: "Qaytarishlar har bir topshiriq bo'yicha alohida sanaladi. Ogohlantirish — jazoning o'zi emas: chorani rahbar buyruq bilan qo'llaydi, tushuntirish xatingiz esa shunda hisobga olinadi.", tone: 'warn' },
        { h: 'Tushuntirish xatini qanday yozish' },
        { steps: [
          "«Ogohlantirishlarim» bo'limini oching (yoki bosh sahifadagi qizil blokni, Telegram xabarini bosing).",
          "Ogohlantirishni oching va sababini o'qing.",
          "Xat matnini yozing: nima sababdan muddatida bajarilmadi yoki nega hisobot qaytarildi, qachon tuzatasiz (kamida 10 ta belgi).",
          "«Rahbarga yuborish» ni bosing. Yuborilgan xatni rahbar qaytarmasa, o'zgartirib bo'lmaydi.",
        ] },
        { p: "Rahbar xatni qabul qiladi yoki sababini yozib qaytaradi. Qaytarilsa, xatni tuzatib qayta yuboring. Yozilmagan xatlar soni menyuda qizil raqam bilan ko'rinadi." },
      ],
    },
    {
      id: 'tips', title: 'Foydali maslahatlar',
      blocks: [
        { list: [
          "Telegram botga ulaning — muddat eslatmasi 2 soat oldin keladi.",
          "Hisobotni muddatdan oldin yuboring: kech yuborilgan hisobot balli 40% ga kamayadi.",
          "Hisobotda aniq natija va faylni bering — bu ham AI balini, ham KPI ni oshiradi.",
          "Tushuntirish xatini kechiktirmang: menyudagi qizil raqam yozilmagan xatlar sonini bildiradi.",
          "Savol yoki texnik muammo bo'lsa — «AKT murojaatlari» orqali yoki botdagi «📝 Murojaat yuborish» tugmasi bilan murojaat qiling.",
        ] },
      ],
    },
  ],
}

const cyrl = {
  title: 'Ходимлар учун қўлланма',
  sub: 'Telegram бот, топшириқлар, баҳолаш мезонлари, KPI ва тушунтириш хатлари ҳақида қисқача.',
  toc: 'Мундарижа',
  sections: [
    {
      id: 'bot', title: 'Telegram бот',
      blocks: [
        { p: 'Бот орқали топшириқ, ариза ва мурожаатлар бўйича барча хабарлар телефонингизга дарҳол келади. АКТ хизматига мурожаатни ҳам ботдан юбориш мумкин.' },
        { h: 'Ботга қандай уланиш' },
        { steps: [
          'Сайтда менюдан «Telegram бот» (ёки «Профиль ва пароль») бўлимини очинг.',
          '«Ботга уланиш» тугмасини босинг — Telegram очилади.',
          'Telegram\'да «Start» ни босинг. Ҳисобингиз автоматик уланади ва «✅ Ҳисобингиз ботга уланди!» хабари келади.',
        ] },
        { note: 'Бошқа йўл: ботда /start ни босинг, шартларга розилик беринг ва «📞 Телефон рақамни юбориш» тугмасини босинг. Рақамингиз тизимда бўлса, ҳисобингиз ўзи уланади.', tone: 'info' },
        { h: 'Бот исмингизни кўрсатмаса' },
        { note: 'Улангандан кейин бот сизни исмингиз билан кутиб олиши керак. Исмингиз чиқмаса ёки бот сиздан фамилия ва исмингизни сўраса — ҳисобингиз сайтдаги ҳисобингизга уланмаган. Шунда қуйидагиларни бажаринг:', tone: 'warn' },
        { steps: [
          'Сайтда «Профиль ва пароль» бўлимини очинг, «Телефон» майдонига Telegram\'даги телефон рақамингизни киритинг ва «Сақлаш» ни босинг.',
          'Telegram\'да ботни ўчиринг: бот чатини очинг, юқоридаги менюдан чатни ўчиринг (Delete chat / Удалить чат).',
          'Сайтга қайтинг: «Telegram бот» → «Ботга уланиш» тугмасини босинг ва Telegram\'да «Start» ни босинг.',
          'Бот исмингизни кўрсатса — ҳисобингиз тўғри уланди.',
        ] },
        { h: 'Бот тугмалари' },
        { table: { head: ['Тугма', 'Нима қилади'], rows: [
          ['📝 Мурожаат юбориш', 'АКТ хизматига муаммо ҳақида мурожаат (тури, изоҳ, хона, расм)'],
          ['📋 Мурожаатларим', 'Юборган мурожаатларингиз ва уларнинг ҳолати'],
          ['👤 Профиль', 'Исмингиз, бўлимингиз ва лавозимингиз'],
          ['/til', 'Бот тилини ўзгартириш (o\'zbekcha, ўзбекча, русский)'],
        ] } },
        { h: 'Ботга қандай хабарлар келади' },
        { list: [
          'Сизга янги топшириқ берилганда.',
          'Топшириқ муддатига 2 соат қолганда — эслатма.',
          'Муддат ўтиб, топшириқ бажарилмаганда.',
          'Ҳисоботингиз қабул қилинганда ёки қайта ишлашга қайтарилганда (сабаби билан).',
          'Тушунтириш хати сўралганда ва интизомий огоҳлантириш юборилганда.',
          'Ариза ва АКТ мурожаатларингиз ҳолати ўзгарганда.',
        ] },
        { note: 'Топшириқ ҳисоботини ботдан эмас, сайтдаги «Топшириқлар» бўлимидан юборасиз. Ботдан узиш: «Профиль ва пароль» → «Ботдан узиш».', tone: 'warn' },
      ],
    },
    {
      id: 'tasks', title: 'Топшириқ ва ҳисобот',
      blocks: [
        { steps: [
          '«Топшириқлар» бўлимида топшириқни очинг. Муддат ва топшириқ файллари шу ерда.',
          'Ишни бошлаганингизда «Бажаришни бошладим» ни босинг (ихтиёрий) — раҳбар кўради.',
          'Ҳисобот матнини ёзинг: нима қилинди, натижа қандай.',
          'Натижа файлини бириктиринг (ҳужжат, жадвал, баённома, расм).',
          '«Бажарилди — ҳисобот юбориш» ни босинг. Аввал AI ҳисоботни текширади, кейин у раҳбарга боради.',
        ] },
        { h: 'Файл қоидалари' },
        { list: [
          'Фақат битта файл, ҳажми 10 MB гача.',
          'Турлари: Word, Excel, PDF, ZIP, RAR, расм (JPG, PNG).',
          'Бир нечта файл бўлса — уларни битта ZIP ёки RAR архивга жойланг.',
          'Асл файл 10 MB дан катта бўлса: файлнинг қисқа қисмини (биринчи саҳифалар, хулоса, жадвал) бириктиринг, «Асл файл 10 MB дан катта» белгисини қўйинг ва асл файл қаердалигини ёзинг (масалан, флешда раҳбарга топширилди ёки Google Drive ҳаволаси). Раҳбар асл файлни кўриб қабул қилади — файл ҳажми балингизга таъсир қилмайди.',
          'Олдин бошқа топшириққа (ёки ўтган даврга) юборилган файл ёки ҳисобот матнини қайта юбориб бўлмайди.',
        ] },
        { h: 'Ҳисоботни ўзгартириш ва қайтариш' },
        { list: [
          'Раҳбар қабул қилгунга қадар ҳисоботни кўпи билан 2 марта ўзгартиришингиз мумкин. Ҳар ўзгаришни AI қайта текширади.',
          'AI вақтинча ишламаса, ҳисобот «AI текширувини кутмоқда» ҳолатида туради. AI ишлагач ўзи текширилади; кутмасдан топшириқни очиб, «Қайта юбориш» ни боссангиз ҳам бўлади.',
          'Раҳбар ҳисоботни қайтарса, сабабини ўқинг, камчиликни тузатинг ва қайта юборинг.',
          'Ҳар бир қайтариш KPI балингизни камайтиради, 2-қайтаришдан бошлаб эса интизомий огоҳлантириш келади.',
        ] },
      ],
    },
    {
      id: 'criteria', title: 'Баҳолаш мезонлари',
      blocks: [
        { p: 'Ҳар бир ҳисоботни AI топшириқ матни ва файллари билан солиштириб, 0 дан 100 гача балл қўяди. Фақат ишнинг мазмуни ва хатолари баҳоланади; муддат KPI да алоҳида ҳисобланади. AI хулосасини топшириқ саҳифасида кўрасиз.' },
        { table: { head: ['Балл', 'Баҳо', 'Қачон қўйилади'], rows: [
          ['85–100', 'Аъло', 'Топшириқ тўлиқ бажарилган, натижа (хат, жадвал, баённома ва ҳ.к.) ҳисобот матнида ёки файлда бор'],
          ['70–84', 'Яхши', 'Асосий иш бажарилган, кичик камчиликлар бор'],
          ['50–69', 'Қониқарли', 'Иш шу топшириқ бўйича қилинган, лекин қисман ёки далил етарли эмас'],
          ['0–49', 'Қониқарсиз', 'Ҳисобот бўш ёки маъносиз, бошқа иш ҳақида, олдинги ҳисобот нусхаси ёки бошқа давр маълумоти'],
        ] } },
        { h: 'Юқори балл олиш учун' },
        { list: [
          'Сўралган ҳужжатнинг ўзини бириктиринг ёки ҳисобот матнида ёзинг — «бажарилди» деган сўз етарли эмас.',
          'Такрорий (кунлик, ҳафталик, ойлик) топшириқда айнан шу давр маълумотини юборинг: саналар ва рақамлар янгиланган бўлсин.',
          'Олдинги ҳисоботни нусхаламанг — фақат файл номи ёки сана ўзгартирилгани AI томонидан аниқланади.',
          'Топшириқдаги барча бандларни бажаринг; бир қисми бажарилса — «қисман» баҳо.',
        ] },
      ],
    },
    {
      id: 'kpi', title: 'KPI тизими',
      blocks: [
        { p: 'KPI — топшириқлар ижроси бўйича сизнинг кўрсаткичингиз. Уни менюдаги «Менинг KPI» бўлимида ҳафта, ой ва квартал бўйича кўрасиз.' },
        { h: 'Ҳар бир топшириқ балли' },
        { table: { head: ['Ҳолат', 'Балл'], rows: [
          ['Ҳисобот ўз вақтида юборилган', 'AI балли'],
          ['Ҳисобот муддатдан кеч юборилган', 'AI балли × 0,6'],
          ['Ҳар бир қайтариш (қайта ишлашга)', '−10 балл (энг ками 0)'],
          ['Муддат ўтган, ҳисобот юборилмаган', '0'],
          ['«Асл файл катта» белгиси билан (раҳбар қабул қилгач)', '100, кеч бўлса 60 (қайтариш −10)'],
        ] } },
        { note: 'AI баҳоси бўлмаса (AI ўчирилган ёки хато): ўз вақтида — 100, кеч — 60, ҳар қайтариш −10 (энг ками 30). Раҳбарнинг қабул қилиши баллга таъсир қилмайди.', tone: 'info' },
        { h: 'KPI қандай ҳисобланади' },
        { list: [
          'KPI = давр ичидаги баҳоланган топшириқлар балларининг ўртачаси.',
          'Даврга муддати шу даврга тўғри келадиган топшириқлар киради.',
          'Ҳали баҳоланмайди: муддати келмаган очиқ топшириқ ва AI текшируви тугамаган ҳисобот.',
          'Ойлик KPI га кундалик тест қўшимчаси қўшилади: KPI × 10% × ўтилган тестлар улуши. KPI камида 70%, улуш камида 60% бўлиши керак, жами 100% дан ошмайди.',
          'Топширилмаган тест ўтилмаган ҳисобланади, ишламаган кунларингиз ҳисобга олинмайди.',
          'Квартал KPI = 3 ойнинг ҳар бирдаги ойлик KPI ўртачаси (топшириқ бўлмаган ой ҳисобга олинмайди).',
        ] },
        { p: 'Мисол: AI 90 балл қўйди, ҳисобот кеч юборилган — 90 × 0,6 = 54. Ўз вақтида юборилган, лекин 2 марта қайтарилган — 90 − 20 = 70.' },
        { h: 'Баҳо ва ойлик устама' },
        { table: { head: ['KPI', 'Баҳо', 'Ойлик устама'], rows: [
          ['85–100%', 'Аъло', '100%'],
          ['70–85%', 'Яхши', '50%'],
          ['50–70%', 'Қониқарли', '30%'],
          ['50% дан паст', 'Қониқарсиз', '0%'],
        ] } },
      ],
    },
    {
      id: 'explain', title: 'Тушунтириш хатлари ва огоҳлантиришлар',
      blocks: [
        { p: 'Тушунтириш хати икки ҳолатда сўралади. Барча огоҳлантиришларингиз менюдаги «Огоҳлантиришларим» бўлимида сақланади.' },
        { list: [
          'Топшириқ муддатида бажарилмаса — раҳбар тушунтириш хати сўрайди.',
          'Битта топшириқ ҳисоботи қайта-қайта қайтарилса — тизим автоматик огоҳлантириш юборади.',
        ] },
        { h: 'Ҳисобот қайтарилганда огоҳлантириш босқичлари' },
        { table: { head: ['Қайтарилиш', 'Огоҳлантириш', 'Асос'], rows: [
          ['1-марта', 'Огоҳлантириш йўқ', '—'],
          ['2-марта', 'Ҳайфсан', 'Меҳнат кодекси, 312-модда'],
          ['3-марта', 'Жарима — ўртача ойлик иш ҳақининг 30%', 'Меҳнат кодекси, 312-модда'],
          ['4-марта', 'Жарима — ўртача ойлик иш ҳақининг 50%', '312-модда; ички меҳнат тартиби қоидалари'],
          ['5-марта ва кейин', 'Меҳнат шартномасини бекор қилиш', 'Меҳнат кодекси, 161-модда 2-қисм 4-банд'],
        ] } },
        { note: 'Қайтаришлар ҳар бир топшириқ бўйича алоҳида саналади. Огоҳлантириш — жазонинг ўзи эмас: чорани раҳбар буйруқ билан қўллайди, тушунтириш хатингиз эса шунда ҳисобга олинади.', tone: 'warn' },
        { h: 'Тушунтириш хатини қандай ёзиш' },
        { steps: [
          '«Огоҳлантиришларим» бўлимини очинг (ёки бош саҳифадаги қизил блокни, Telegram хабарини босинг).',
          'Огоҳлантиришни очинг ва сабабини ўқинг.',
          'Хат матнини ёзинг: нима сабабдан муддатида бажарилмади ёки нега ҳисобот қайтарилди, қачон тузатасиз (камида 10 та белги).',
          '«Раҳбарга юбориш» ни босинг. Юборилган хатни раҳбар қайтармаса, ўзгартириб бўлмайди.',
        ] },
        { p: 'Раҳбар хатни қабул қилади ёки сабабини ёзиб қайтаради. Қайтарилса, хатни тузатиб қайта юборинг. Ёзилмаган хатлар сони менюда қизил рақам билан кўринади.' },
      ],
    },
    {
      id: 'tips', title: 'Фойдали маслаҳатлар',
      blocks: [
        { list: [
          'Telegram ботга уланинг — муддат эслатмаси 2 соат олдин келади.',
          'Ҳисоботни муддатдан олдин юборинг: кеч юборилган ҳисобот балли 40% га камаяди.',
          'Ҳисоботда аниқ натижа ва файлни беринг — бу ҳам AI баллини, ҳам KPI ни оширади.',
          'Тушунтириш хатини кечиктирманг: менюдаги қизил рақам ёзилмаган хатлар сонини билдиради.',
          'Савол ёки техник муаммо бўлса — «АКТ мурожаатлари» орқали ёки ботдаги «📝 Мурожаат юбориш» тугмаси билан мурожаат қилинг.',
        ] },
      ],
    },
  ],
}

const ru = {
  title: 'Руководство для сотрудников',
  sub: 'Кратко о Telegram-боте, поручениях, критериях оценки, KPI и объяснительных.',
  toc: 'Содержание',
  sections: [
    {
      id: 'bot', title: 'Telegram-бот',
      blocks: [
        { p: 'Через бот все уведомления по поручениям, заявлениям и обращениям сразу приходят на телефон. Обращение в службу ИКТ тоже можно отправить из бота.' },
        { h: 'Как подключиться к боту' },
        { steps: [
          'На сайте откройте в меню раздел «Telegram-бот» (или «Профиль и пароль»).',
          'Нажмите «Подключить бота» — откроется Telegram.',
          'В Telegram нажмите «Start». Аккаунт подключится автоматически, придёт сообщение «✅ Ваш аккаунт подключён к боту!».',
        ] },
        { note: 'Другой способ: в боте нажмите /start, дайте согласие с условиями и нажмите «📞 Отправить номер телефона». Если номер есть в системе, аккаунт подключится сам.', tone: 'info' },
        { h: 'Если бот не показывает ваше имя' },
        { note: 'После подключения бот должен приветствовать вас по имени. Если имени нет или бот спрашивает фамилию и имя — Telegram не связан с вашим аккаунтом на сайте. В этом случае:', tone: 'warn' },
        { steps: [
          'На сайте откройте «Профиль и пароль», в поле «Телефон» укажите номер, привязанный к Telegram, и нажмите «Сохранить».',
          'В Telegram удалите бота: откройте чат с ботом и в верхнем меню выберите «Удалить чат» (Delete chat).',
          'Вернитесь на сайт: «Telegram-бот» → «Подключить бота», затем в Telegram нажмите «Start».',
          'Если бот показывает ваше имя — аккаунт подключён правильно.',
        ] },
        { h: 'Кнопки бота' },
        { table: { head: ['Кнопка', 'Что делает'], rows: [
          ['📝 Отправить обращение', 'Обращение в службу ИКТ о проблеме (тип, описание, кабинет, фото)'],
          ['📋 Мои обращения', 'Ваши обращения и их статус'],
          ['👤 Профиль', 'ФИО, отделение и должность'],
          ['/til', 'Смена языка бота (o\'zbekcha, ўзбекча, русский)'],
        ] } },
        { h: 'Какие уведомления приходят в бот' },
        { list: [
          'Когда вам дали новое поручение.',
          'За 2 часа до срока поручения — напоминание.',
          'Когда срок прошёл, а поручение не выполнено.',
          'Когда отчёт принят или возвращён на доработку (с причиной).',
          'Когда запрошена объяснительная и отправлено дисциплинарное предупреждение.',
          'Когда меняется статус ваших заявлений и обращений в ИКТ.',
        ] },
        { note: 'Отчёт по поручению отправляется не из бота, а на сайте в разделе «Поручения». Отключить бот: «Профиль и пароль» → «Отключить бота».', tone: 'warn' },
      ],
    },
    {
      id: 'tasks', title: 'Поручение и отчёт',
      blocks: [
        { steps: [
          'Откройте поручение в разделе «Поручения». Там же срок и файлы поручения.',
          'Начав работу, нажмите «Приступил к выполнению» (необязательно) — руководитель увидит.',
          'Напишите отчёт: что сделано и какой результат.',
          'Прикрепите файл с результатом (документ, таблица, протокол, фото).',
          'Нажмите «Выполнено — отправить отчёт». Сначала отчёт проверит AI, затем он попадёт к руководителю.',
        ] },
        { h: 'Правила для файлов' },
        { list: [
          'Только один файл, до 10 МБ.',
          'Форматы: Word, Excel, PDF, ZIP, RAR, изображения (JPG, PNG).',
          'Если файлов несколько — упакуйте их в один архив ZIP или RAR.',
          'Если исходный файл больше 10 МБ: прикрепите краткую часть (первые страницы, вывод, таблицу), отметьте «Исходный файл больше 10 МБ» и укажите, где находится исходный файл (например, передан руководителю на флешке или ссылка Google Drive). Руководитель проверит его и примет отчёт — размер файла на балл не влияет.',
          'Нельзя повторно отправить файл или текст отчёта, уже отправленный по другому поручению (или за прошлый период).',
        ] },
        { h: 'Изменение и возврат отчёта' },
        { list: [
          'До принятия руководителем отчёт можно изменить не более 2 раз. Каждое изменение AI проверяет заново.',
          'Если AI временно недоступен, отчёт останется в состоянии «Ожидает проверки AI». Когда AI заработает, проверка пройдёт сама; можно и открыть поручение и нажать «Отправить повторно».',
          'Если руководитель вернул отчёт — прочитайте причину, исправьте недочёты и отправьте снова.',
          'Каждый возврат снижает балл KPI, а начиная со 2-го возврата приходит дисциплинарное предупреждение.',
        ] },
      ],
    },
    {
      id: 'criteria', title: 'Критерии оценки',
      blocks: [
        { p: 'AI сравнивает каждый отчёт с текстом и файлами поручения и ставит балл от 0 до 100. Оцениваются только содержание работы и ошибки; срок учитывается в KPI отдельно. Заключение AI видно на странице поручения.' },
        { table: { head: ['Балл', 'Оценка', 'Когда ставится'], rows: [
          ['85–100', 'Отлично', 'Поручение выполнено полностью, результат (письмо, таблица, протокол и т.п.) есть в тексте отчёта или в файле'],
          ['70–84', 'Хорошо', 'Основная работа выполнена, есть небольшие недочёты'],
          ['50–69', 'Удовлетворительно', 'Работа по поручению сделана, но частично или без достаточных подтверждений'],
          ['0–49', 'Неудовлетворительно', 'Отчёт пустой или бессмысленный, о другой работе, копия прошлого отчёта или данные за другой период'],
        ] } },
        { h: 'Как получить высокий балл' },
        { list: [
          'Прикрепите сам запрошенный документ или изложите его в отчёте — слова «выполнено» недостаточно.',
          'В повторяющемся (ежедневном, еженедельном, ежемесячном) поручении присылайте данные именно за этот период: даты и цифры должны быть обновлены.',
          'Не копируйте прошлый отчёт — AI замечает, если изменены только имя файла или дата.',
          'Выполните все пункты поручения; если выполнена часть — оценка «частично».',
        ] },
      ],
    },
    {
      id: 'kpi', title: 'Система KPI',
      blocks: [
        { p: 'KPI — ваш показатель исполнения поручений. Его можно посмотреть в меню «Мой KPI» по неделям, месяцам и кварталам.' },
        { h: 'Балл за каждое поручение' },
        { table: { head: ['Ситуация', 'Балл'], rows: [
          ['Отчёт отправлен вовремя', 'Балл AI'],
          ['Отчёт отправлен после срока', 'Балл AI × 0,6'],
          ['Каждый возврат на доработку', '−10 баллов (минимум 0)'],
          ['Срок прошёл, отчёт не отправлен', '0'],
          ['С отметкой «Большой файл» (после принятия руководителем)', '100, с опозданием 60 (возврат −10)'],
        ] } },
        { note: 'Если оценки AI нет (AI отключён или ошибка): вовремя — 100, с опозданием — 60, каждый возврат −10 (минимум 30). Принятие руководителем на балл не влияет.', tone: 'info' },
        { h: 'Как считается KPI' },
        { list: [
          'KPI = среднее баллов оценённых поручений за период.',
          'В период входят поручения, срок которых приходится на этот период.',
          'Ещё не оцениваются: открытые поручения, срок которых не наступил, и отчёты, проверка AI которых не завершена.',
          'К месячному KPI добавляется надбавка за ежедневный тест: KPI × 10% × доля пройденных тестов. KPI должен быть не ниже 70%, доля — не ниже 60%, итог не больше 100%.',
          'Несданный тест считается непройденным, нерабочие дни не учитываются.',
          'KPI за квартал = среднее месячных KPI трёх месяцев (месяц без поручений не учитывается).',
        ] },
        { p: 'Пример: AI поставил 90 баллов, отчёт отправлен с опозданием — 90 × 0,6 = 54. Отправлен вовремя, но возвращался 2 раза — 90 − 20 = 70.' },
        { h: 'Оценка и ежемесячная надбавка' },
        { table: { head: ['KPI', 'Оценка', 'Надбавка'], rows: [
          ['85–100%', 'Отлично', '100%'],
          ['70–85%', 'Хорошо', '50%'],
          ['50–70%', 'Удовлетворительно', '30%'],
          ['ниже 50%', 'Неудовлетворительно', '0%'],
        ] } },
      ],
    },
    {
      id: 'explain', title: 'Объяснительные и предупреждения',
      blocks: [
        { p: 'Объяснительная запрашивается в двух случаях. Все предупреждения хранятся в меню «Мои предупреждения».' },
        { list: [
          'Поручение не выполнено в срок — руководитель запрашивает объяснительную.',
          'Отчёт по одному поручению возвращается снова и снова — система автоматически отправляет предупреждение.',
        ] },
        { h: 'Этапы предупреждений при возврате отчёта' },
        { table: { head: ['Возврат', 'Предупреждение', 'Основание'], rows: [
          ['1-й', 'Без предупреждения', '—'],
          ['2-й', 'Выговор', 'Трудовой кодекс, ст. 312'],
          ['3-й', 'Штраф — 30% среднемесячной зарплаты', 'Трудовой кодекс, ст. 312'],
          ['4-й', 'Штраф — 50% среднемесячной зарплаты', 'Ст. 312; правила внутреннего трудового распорядка'],
          ['5-й и далее', 'Расторжение трудового договора', 'Трудовой кодекс, ст. 161, ч. 2, п. 4'],
        ] } },
        { note: 'Возвраты считаются по каждому поручению отдельно. Предупреждение — ещё не взыскание: меру применяет руководитель приказом, и при этом учитывается ваша объяснительная.', tone: 'warn' },
        { h: 'Как написать объяснительную' },
        { steps: [
          'Откройте «Мои предупреждения» (или нажмите красный блок на главной, уведомление в Telegram).',
          'Откройте предупреждение и прочитайте причину.',
          'Напишите текст: почему поручение не выполнено в срок или почему вернули отчёт, когда исправите (не менее 10 символов).',
          'Нажмите «Отправить руководителю». Отправленное письмо можно изменить, только если руководитель его вернёт.',
        ] },
        { p: 'Руководитель принимает письмо или возвращает его с указанием причины. Если письмо вернули, исправьте его и отправьте снова. Количество ненаписанных объяснительных видно в меню красной цифрой.' },
      ],
    },
    {
      id: 'tips', title: 'Полезные советы',
      blocks: [
        { list: [
          'Подключите Telegram-бота — напоминание о сроке приходит за 2 часа.',
          'Отправляйте отчёт до срока: балл за отчёт с опозданием снижается на 40%.',
          'Указывайте в отчёте конкретный результат и прикладывайте файл — это повышает и балл AI, и KPI.',
          'Не откладывайте объяснительную: красная цифра в меню — число ненаписанных писем.',
          'Вопросы и технические проблемы — через «Обращения в ИКТ» или кнопку «📝 Отправить обращение» в боте.',
        ] },
      ],
    },
  ],
}

export default { uz, 'uz-Cyrl': cyrl, ru }
