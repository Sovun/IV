// What each section page says under its photos. Only two kinds of facts belong here: what is known about the
// workshop, and what the photos show. Prices, lead times and wood species that Igor has not confirmed stay out.
export interface SectionText {
  intro: string[]
  make: string[]
  cases: { photo: string; title: string; text: string }[]
  wood: string
  price: string
  faq: { q: string; a: string }[]
}

const CASES = {
  kitchens: ['Kitchens/DSC_5392.JPG', 'Kitchens/ig_CmMbBiWo02t.jpg', 'Kitchens/ig_CltWhGVIcB1.jpg'],
  wardrobes: ['Wardrobes_and_Bedroom/DSC_5417.JPG', 'Wardrobes_and_Bedroom/DSC_5338.JPG', 'Wardrobes_and_Bedroom/ig_CiOwNDkI_Uu.jpg'],
  doors: ['Doors/ig_Ck8nWxqIwn5.jpg', 'Doors/DSC_5370.JPG', 'Doors/ig_CpMVHQeoGy1.jpg'],
  stairs: ['Stairs/cover_CliKT2fIYl1.jpg', 'Stairs/DSC_5374.JPG', 'Stairs/ig_CmhHLnho4y9.jpg'],
  tables: ['Tables/cover_Cuvqd9qo_hh.jpg', 'Tables/ig_DQG9xWICM4l.jpg', 'Tables/ig_Ch5UY8wrrGO.jpg'],
  studies: ['Study/ig_Cg4drBXIW_E.jpg', 'Study/ig_CpdIZVtoVb7.jpg', 'Study/cover_DOvx5msiILd.jpg'],
  bathrooms: ['Bathroom_and_Sauna/ig_CztF96rINHY.jpg', 'Bathroom_and_Sauna/DSC_5389.JPG', 'Bathroom_and_Sauna/DSC_5388.JPG'],
  decor: ['Interior_Decorations/ig_DN21AlZUIx2.jpg', 'Interior_Decorations/DSC_5353.JPG', 'Interior_Decorations/ig_CiSiOFzoQqL.jpg'],
}
type Slug = keyof typeof CASES
type Draft = Omit<SectionText, 'cases'> & { cases: [title: string, text: string][] }

const UA: Record<Slug, Draft> = {
  kitchens: {
    intro: [
      '«Іволга» робить кухні на замовлення в Одесі з 2003 року. Проєктуємо під вашу кімнату й техніку, виготовляємо у своїй майстерні та самі встановлюємо. Фасади бувають з натурального дерева, гладкі або філенчасті, чи пофарбовані у ваш колір.',
      'Колони до стелі, острів, барна стійка або один ряд уздовж вікна: форму підказує кімната, а деталі ви затверджуєте на кресленні.',
    ],
    make: ['Колони до стелі з вбудованою духовою шафою', 'Острови та барні стійки, зокрема з винними шафами', 'Фасади з дерева, філенчасті й фарбовані, з патиною або без', 'Дерев’яні шухляди на «ластівчин хвіст»', 'Витяжки, засклені шафки, сушарки для тарілок і відкриті полиці'],
    cases: [
      ['Кухня з островом і винними шафами', 'Фасади з фактурного дерева піднімаються до стелі обабіч вікна, духова шафа стоїть у колоні. В острів з білою стільницею вбудовано варильну поверхню та дві винні шафи. Шухляди всередині теж дерев’яні, їхні кути зібрано на «ластівчин хвіст».'],
      ['Зелена кухня з барною стійкою', 'Нижній ряд зелений, з білою стільницею. Високі шафи та барна стійка з темного дерева, поруч вузька винна шафа й полиці для келихів.'],
      ['Блакитна кухня в стилі кантрі', 'Фасади з вертикальною рейкою, засклені верхні шафки та витяжка в тон. Усе зібрано навколо великого двостулкового холодильника.'],
    ],
    wood: 'Дуб міцний, з помітним малюнком, добре тримає тонування та олію. Горіх темніший і спокійніший, його часто беруть для великих гладких фасадів. Ясен світлий, з контрастними смугами. Біля мийки та плити дереву потрібен надійний захист, тому там практичніший лак. Олія тепліша на дотик, зате її час від часу поновлюють. Якщо фасади фарбовані, порода менш важлива: вирішують колір і профіль.',
    price: 'Кожну кухню проєктуємо окремо, тому прайс-листа немає. На вартість впливають довжина кухні, кількість шухляд, дерево або фарба, стільниця, фурнітура та вбудована техніка. Рахуємо, коли зняли розміри й накреслили кухню.',
    faq: [
      { q: 'Що підготувати до заміру кухні?', a: 'План приміщення, якщо він є, список техніки та кілька фото кухонь, які вам подобаються. Решту з’ясуємо на місці: де вода, розетки та вентиляція і наскільки рівні стіни.' },
      { q: 'Коли замовляти кухню: до ремонту чи після?', a: 'Почати розмову краще до чистового оздоблення. Тоді за кресленням кухні електрик і сантехнік одразу виведуть розетки та воду в потрібні місця. Остаточні розміри знімають, коли стіни вже готові.' },
      { q: 'Чи робите кухні за проєктом дизайнера?', a: 'Так. Працюємо за кресленнями дизайнерів та архітекторів і разом з ними узгоджуємо матеріали, фурнітуру та деталі.' },
    ],
  },
  wardrobes: {
    intro: [
      'Робимо шафи, гардеробні та меблі для спальні на замовлення в Одесі. Вбудована шафа стає від стіни до стіни та від підлоги до стелі, без щілин, у яких збирається пил.',
      'Наповнення плануємо під ваші речі: скільки потрібно штанг, полиць і шухляд, де стоятимуть взуття та валізи. Дверцята можуть бути дерев’яні, жалюзійні, дзеркальні або скляні.',
    ],
    make: ['Вбудовані шафи до стелі', 'Гардеробні кімнати з полицями, шухлядами та штангами', 'Жалюзійні, дзеркальні, філенчасті та гладкі дверцята', 'Ліжка, тумбочки, комоди й туалетні столики', 'Дитячі меблі: ліжко-горище, двоярусне ліжко зі сходами-шухлядами'],
    cases: [
      ['Білі шафи навколо ніші', 'Шафи з жалюзійними дверцятами стоять обабіч ніші з темного дерева. У ніші дзеркало, сидіння та шухляди, а всередині шаф штанги, полиці й дерев’яні шухляди.'],
      ['Шафа на всю стіну', 'Від паркету до стелі. Малюнок дерева тягнеться знизу догори через дверцята й антресолі, довгі темні ручки підкреслюють вертикаль.'],
      ['Гардеробна зі світлого дерева', 'Полиці йдуть трьома стінами. Посередині чотири шухляди, поруч засклені шафи для одягу.'],
    ],
    wood: 'Шафа часто займає цілу стіну, тому малюнок дерева тут видно найкраще. Дуб і ясен мають виразну текстуру, горіх робить кімнату темнішою й теплішою. У невеликій спальні краще працюють світле дерево або фарба в тон стін. Високі дверцята зазвичай роблять зі шпону на стабільній основі, бо суцільний масив такої висоти може повести.',
    price: 'Найбільше на вартість впливають розміри, матеріал дверцят і наповнення: кожна шухляда потребує більше роботи, ніж полиця. Рахуємо після заміру та креслення.',
    faq: [
      { q: 'Яка глибина потрібна шафі?', a: 'Щоб одяг на плічках висів рівно, зазвичай беруть близько 60 см. Якщо місця менше, штангу ставлять упоперек, тоді вистачає приблизно 40 см.' },
      { q: 'Чи стане вбудована шафа біля нерівної стіни?', a: 'Так. Підганяємо шафу на місці під стіни, підлогу та стелю, навіть якщо вони не зовсім рівні.' },
      { q: 'Чи робите всю спальню в одному стилі?', a: 'Так. У галереї є гарнітури, де ліжко, шафа, комоди та тумбочки зроблені разом.' },
    ],
  },
  doors: {
    intro: [
      '«Іволга» виготовляє міжкімнатні двері на замовлення: з дерева, скла та дзеркала, звичайної висоти або від підлоги до стелі. Розмір беремо з вашого прорізу, тому стандартне полотно підбирати не доведеться.',
      'Якщо шафи, панелі чи сходи теж робимо ми, дерево та колір дверей узгоджуємо з ними.',
    ],
    make: ['Двері від підлоги до стелі', 'Двостулкові та арочні двері зі склом або вітражем', 'Дзеркальні двері', 'Класичні двері з філенками, розписом і позолотою', 'Лиштва, портали та вбудовані шафи в тон'],
    cases: [
      ['Арочні двері з вітражем', 'Темні рами повторюють форму арок. Вітраж із тюльпанами переходить зі стулки на стулку, тому зачинені двері читаються як одна картина.'],
      ['Двері від підлоги до стелі', 'Двоє дерев’яних дверей у коридорі з паркетом ялинкою. Високе полотно з виразною текстурою замінює тут будь-який декор.'],
      ['Двері під старовину', 'Темне дерево з підкресленою фактурою, полотно поділене на прямокутники. Двері стоять у порталі з каменю.'],
    ],
    wood: 'Дверима користуються щодня, а вологість у домі взимку та влітку різна, тому полотно має бути стабільним. Високі гладкі двері зазвичай роблять на міцній основі зі шпоном. Класичні збирають із рамки та філенок, у яких дерево має місце для руху. Дуб тут найпрактичніший, горіх темніший, ясен світліший.',
    price: 'Вартість залежить від висоти й ширини полотна, дерева, скла чи вітража, коробки та фурнітури. Рахуємо, коли зняли розміри прорізів і накреслили двері.',
    faq: [
      { q: 'Чи можна зробити двері вищими за стандартні?', a: 'Так, у галереї є двері від підлоги до стелі. Проріз для них краще готувати заздалегідь, тому поговоріть з нами до чистового оздоблення.' },
      { q: 'Чи робите приховані двері в панелях?', a: 'Так. Серед наших робіт є коридор, де двері сховані в дерев’яних стінових панелях.' },
      { q: 'Що потрібно для першого розрахунку?', a: 'Кількість дверей, приблизні розміри прорізів і фото місця. Точні розміри знімемо самі.' },
    ],
  },
  stairs: {
    intro: [
      'Виготовляємо та монтуємо сходи з дерева на замовлення: прямі, вигнуті та гвинтові. Можемо закрити деревом готовий бетонний марш або зробити сходинки, поручень і балясини як один виріб.',
      'Дерево добираємо разом із підлогою та дверима, щоб обидва поверхи виглядали як один дім.',
    ],
    make: ['Дерев’яні сходинки на бетонний марш', 'Прямі, вигнуті та пристінні поручні', 'Огорожі з латунними балясинами, куванням або склом', 'Гвинтові сходи для невеликого прорізу', 'Підсвітка сходинок'],
    cases: [
      ['Вигнуті сходи з дуба', 'Дубові сходинки повторюють вигин стіни. Поручень плавно йде вгору, а внизу закінчується завитком. Балясини латунні.'],
      ['Дерево на бетонному марші', 'Сходинки та підсходинки змонтовано на готовий бетон, збоку скляна огорожа. Фото зроблено ще під час монтажу, тому сходинки накриті захисним папером.'],
      ['Гвинтові сходи', 'Темне дерево та металеві балясини. Світильники в стіні підсвічують сходинки, тому сходами зручно ходити й уночі.'],
    ],
    wood: 'Для сходинок беруть тверді породи, найчастіше дуб або ясен: вони краще витримують щоденне ходіння. Горіх м’якший, зате гарний для поручня. Лак легше мити, а олію простіше підновити там, де вона стерлася. Тон зазвичай добирають до підлоги: такий самий або помітно темніший, щоб край сходинки було добре видно.',
    price: 'На вартість впливають кількість сходинок, форма маршу, дерево та огорожа. Вигнутий поручень складніший за прямий, тому коштує дорожче. Рахуємо після заміру та креслення.',
    faq: [
      { q: 'Чи можна обшити деревом бетонні сходи?', a: 'Так. Знімаємо розміри кожної сходинки, бо бетон рідко буває рівним, і робимо дерев’яні сходинки та підсходинки під нього.' },
      { q: 'Коли кликати на замір?', a: 'Коли готовий марш або проріз. Поки немає чистової підлоги, легше узгодити висоту першої та останньої сходинки.' },
      { q: 'Чи робите огорожу зі скла або металу?', a: 'Так. У галереї є сходи зі скляною огорожею, кованими перилами та латунними балясинами.' },
    ],
  },
  tables: {
    intro: [
      'Робимо столи на замовлення в Одесі: обідні, письмові та шахові, для дому й ресторанів. Розмір рахуємо від кімнати та кількості людей, а форму, дерево й основу обираєте ви.',
      'Стільниця може бути з масиву або набрана зі шпону: так складають ромб, промені чи малюнок корінця.',
    ],
    make: ['Круглі, овальні та прямокутні обідні столи', 'Стільниці з масиву та зі шпону', 'Набірні візерунки й інкрустація', 'Дерев’яні ніжки, одна опора або металева основа', 'Буфети й тумби в тон'],
    cases: [
      ['Круглий стіл із променевим візерунком', 'Темне дерево набране клинами, які сходяться до центру. По колу світлий дерев’яний кант, знизу чорна сітчаста основа з металу.'],
      ['Шаховий стіл', 'Дошка вкладена просто в стільницю й обведена світлою смугою. Ніжки світліші за стільницю.'],
      ['Стільниця з корінцевим шпоном', 'Середина з дрібним живим малюнком корінця, навколо широкий кант, кути закруглені.'],
    ],
    wood: 'Дуб твердий і не боїться щоденного користування, його пори видно навіть під лаком. Горіх темніший, з плавним малюнком, і з роками трохи світлішає. Ясен світлий та пружний. Під олією дерево лишається живим на дотик, але вино й каву треба витирати одразу. Лак краще терпить плями, тому для ресторану він практичніший.',
    price: 'Вартість залежить від розміру, дерева, конструкції стільниці та основи. Набірний візерунок або інкрустація додають ручної роботи. Рахуємо, коли є креслення.',
    faq: [
      { q: 'Який розмір стола потрібен?', a: 'На людину зазвичай рахують близько 60 см краю. Шістьом зручно за столом приблизно 180 на 90 см, а між столом і стіною варто лишити хоча б 80 см.' },
      { q: 'Масив чи шпон?', a: 'Масив можна з часом перешліфувати. Шпон стабільніший на великих стільницях і дає змогу скласти візерунок, як на нашому круглому столі.' },
      { q: 'Чи робите столи для ресторанів?', a: 'Так, серед наших замовників є ресторани. Розкажіть, скільки потрібно столів і якого вони розміру.' },
    ],
  },
  studies: {
    intro: [
      'Проєктуємо та робимо меблі для кабінету: робочі столи, бібліотеки, стелажі й шафи. Для дому та офісу, у класичному або сучасному стилі.',
      'Стіл і місце для зберігання плануємо разом, щоб документи, техніка та книжки мали своє місце, а кімната не здавалася заставленою.',
    ],
    make: ['Письмові столи та столи для керівника', 'Книжкові шафи із заскленими дверцятами', 'Відкриті стелажі до стелі', 'Рейкові стіни та панелі', 'Вбудовані шафи у вашому кольорі'],
    cases: [
      ['Домашній кабінет з дубовим столом', 'Дубова стільниця спирається на темну тумбу з шухлядами. За нею дубова шафа, темний відкритий стелаж і рейкова стіна в тон дуба.'],
      ['Класична бібліотека', 'Книжкові шафи із заскленими дверцятами на всю стіну, знизу закриті секції з філенками. Письмовий стіл у тому самому кольорі.'],
      ['Стіл для керівника', 'Широка стільниця з темного дерева лежить на двох масивних тумбах і ніби висить над ними.'],
    ],
    wood: 'Дубовий стіл легко поєднати з темними шафами, як у домашньому кабінеті вище. Горіх і темне тонування роблять кімнату строгішою. Для книжкових полиць важлива не лише порода, а й товщина та довжина: книжки важкі, тому довгу полицю підсилюють або ділять на коротші.',
    price: 'Вартість залежить від розмірів, дерева, кількості шухляд, скла та панелей на стінах. Рахуємо, коли зняли розміри та накреслили кабінет.',
    faq: [
      { q: 'Яка висота стола зручна?', a: 'Зазвичай 73-75 см. Якщо ви помітно вищі або нижчі за середній зріст, зробимо стіл під вас.' },
      { q: 'Як облаштувати кабінет у маленькій кімнаті?', a: 'Допомагають стіл, закріплений на стіні, та стелаж до стелі: підлога лишається вільною. Такий стіл є серед наших робіт у розділі «Декор».' },
      { q: 'Чи можна сховати дроти?', a: 'Так. Скажіть про техніку до креслення, і ми передбачимо отвори та місце для кабелів.' },
    ],
  },
  bathrooms: {
    intro: [
      'Робимо меблі для ванної на замовлення: підвісні тумби, дзеркала в дерев’яних рамах, шафи та панелі. А ще сауни, оббиті деревом, з полками під ваш розмір.',
      'Розміри беремо від раковини, труб і плитки, тому тумба стає рівно туди, де її задумали.',
    ],
    make: ['Підвісні тумби на одну або дві раковини', 'Дзеркала в дерев’яній рамі', 'Класичні меблі з латунними ручками або позолотою', 'Сауни з полками на двох рівнях, зокрема під сходами', 'Дерев’яна решітка на підлогу душу'],
    cases: [
      ['Дубова тумба на дві раковини', 'Два широкі дубові фасади без ручок, біла стільниця та дві накладні раковини. Тумба висить на стіні, тому під нею легко мити підлогу.'],
      ['Тумба й дзеркало біля зеленої плитки', 'Підвісна тумба з виразним малюнком дерева, накладна раковина й дзеркало в дерев’яній рамі.'],
      ['Сауна зі світлого дерева', 'Стіни, стеля та полки оббиті світлим деревом, сидіти можна на двох рівнях.'],
    ],
    wood: 'Для тумби добре підходить дуб: він щільний і спокійно переносить вологе повітря, якщо поверхня захищена. Горіх дає темніший тон. У сауни інші вимоги. Полки там зазвичай роблять із липи, вільхи або осики: вони менше нагріваються й не виділяють смоли.',
    price: 'Вартість залежить від розміру, дерева, стільниці та фурнітури, а для сауни ще й від площі стін і кількості полків. Рахуємо після заміру та креслення.',
    faq: [
      { q: 'Чи не зіпсується дерево у ванній?', a: 'Дерево служить довго, якщо воно захищене лаком або олією і у ванній працює витяжка. Калюжі на стільниці краще одразу витирати.' },
      { q: 'Чи можна зробити сауну під сходами?', a: 'Так, одна така є в нашій галереї. Спершу перевіряють електрику та вентиляцію, тому почнімо з розмови та розмірів місця.' },
      { q: 'Що потрібно для розрахунку тумби?', a: 'Ширина стіни, модель раковини та змішувача і фото місця з виводами води.' },
    ],
  },
  decor: {
    intro: [
      'Робимо на замовлення деталі, які збирають інтер’єр разом: стінові панелі, стелажі, буфети, вішалки для передпокою та дзеркала.',
      'Працюємо і з ресторанами: винні стелажі, барні стійки, панелі та декор для залу. Якщо є дизайнер, робимо за його проєктом.',
    ],
    make: ['Стінові панелі з дерева, зокрема з прихованими дверима', 'Винні стелажі, барні стійки та полиці з підсвіткою', 'Буфети, комоди та вішалки для передпокою', 'Підвісні столи з панеллю під телевізор', 'Арки та декоративні конструкції'],
    cases: [
      ['Винний стелаж для ресторану', 'Арка з темного дерева поділена на комірки для пляшок. Угорі карниз і різьблена розетка, унизу ряд точених балясин.'],
      ['Панель і підвісний стіл', 'Панель із фактурного дерева закриває стіну за телевізором. Під нею стіл із шухлядами, який тримається на стіні й не має ніжок.'],
      ['Вішалка з лавою та комодом', 'Для передпокою: панель із гачками, лава з шухлядами й комод. Крізь оливкову фарбу видно текстуру дерева.'],
    ],
    wood: 'Темний дуб і горіх додають залу ваги, світлий ясен робить його просторішим. Для великих стінових панелей зазвичай беруть шпон: аркуші добирають за малюнком, і стіна виглядає цілою. Різьблені та точені деталі роблять з масиву. Якщо виріб фарбують, від породи залежить лише те, наскільки видно текстуру.',
    price: 'Вартість залежить від розміру, дерева, різьблення та монтажу. Для ресторану важливо й те, чи потрібен увесь зал, чи окремі вироби. Рахуємо, коли є розміри та креслення.',
    faq: [
      { q: 'Чи працюєте з ресторанами?', a: 'Так. Серед наших робіт арочний винний стелаж, барна стійка з підсвіткою, стінові панелі та декор залу.' },
      { q: 'Чи можна зробити річ за фото?', a: 'Надішліть фото та розміри місця. Накреслимо виріб під вашу кімнату, і ви побачите його ще до виготовлення.' },
      { q: 'Чи можна сховати двері в панелях?', a: 'Так, такий коридор є в галереї: двері в одному малюнку з панелями, тому майже непомітні.' },
    ],
  },
}

const EN: Record<Slug, Draft> = {
  kitchens: {
    intro: [
      'Ivolga has been making custom kitchens in Odessa since 2003. We design around your room and your appliances, build in our own workshop and fit the kitchen ourselves. Fronts can be natural wood, flat or panelled, or painted in your colour.',
      'Tall units to the ceiling, an island, a bar, or a single run under a window: the room suggests the shape, and you approve every detail on the drawing.',
    ],
    make: ['Tall units to the ceiling with a built-in oven', 'Islands and bars, with wine coolers if you like', 'Wood, panelled and painted fronts, with or without patina', 'Wooden drawers with dovetail joints', 'Cooker hoods, glazed cabinets, plate racks and open shelves'],
    cases: [
      ['Kitchen with an island and wine coolers', 'Figured wood fronts rise to the ceiling on both sides of the window, with the oven in a tall unit. The white-topped island holds the hob and two wine coolers. The drawers are wooden inside too, with dovetailed corners.'],
      ['Green kitchen with a bar', 'A green lower run with a white worktop. The tall cabinets and the bar are dark wood, next to a slim wine cooler and shelves for glasses.'],
      ['Blue country kitchen', 'Grooved fronts, glazed wall cabinets and a hood to match, all built around a large double-door fridge.'],
    ],
    wood: 'Oak is strong, with a clear grain, and takes stain and oil well. Walnut is darker and calmer, and is often chosen for large flat fronts. Ash is light with contrasting stripes. Near the sink and the hob wood needs solid protection, so lacquer is more practical there. Oil feels warmer but has to be renewed from time to time. On painted fronts the species matters less than the colour and the profile.',
    price: 'Every kitchen is designed from scratch, so there is no price list. The cost depends on the length of the kitchen, the number of drawers, wood or paint, the worktop, the hardware and the built-in appliances. We work it out once the room is measured and the kitchen is drawn.',
    faq: [
      { q: 'What should I prepare before you measure?', a: 'A floor plan if you have one, a list of appliances and a few photos of kitchens you like. We check the rest on site: water, sockets, ventilation and how straight the walls are.' },
      { q: 'Should I order a kitchen before or after renovation?', a: 'It is best to start talking before the finishing work. With the kitchen drawing in hand, the electrician and the plumber can put sockets and water in the right places. Final measurements are taken when the walls are ready.' },
      { q: 'Do you build kitchens from a designer’s project?', a: 'Yes. We work from the drawings of designers and architects and agree materials, hardware and details with them.' },
    ],
  },
  wardrobes: {
    intro: [
      'We make wardrobes, dressing rooms and bedroom furniture to order in Odessa. A built-in wardrobe runs from wall to wall and from floor to ceiling, with no gaps to gather dust.',
      'We plan the inside around your things: how many rails, shelves and drawers you need, and where shoes and suitcases go. Doors can be wood, louvred, mirrored or glass.',
    ],
    make: ['Built-in wardrobes to the ceiling', 'Dressing rooms with shelves, drawers and rails', 'Louvred, mirrored, panelled and flat doors', 'Beds, bedside tables, chests of drawers and dressing tables', 'Children’s furniture: a loft bed, a bunk bed with drawer steps'],
    cases: [
      ['White wardrobes around a niche', 'Louvred wardrobes stand on both sides of a dark wood niche with a mirror, a seat and drawers. Inside there are rails, shelves and wooden drawers.'],
      ['A wardrobe across the whole wall', 'From the parquet to the ceiling. The grain runs up through the doors and the top cupboards, and long dark handles underline the height.'],
      ['Dressing room in light wood', 'Shelves on three walls, four drawers in the middle and glazed cabinets for clothes beside them.'],
    ],
    wood: 'A wardrobe often fills a whole wall, so this is where the grain shows best. Oak and ash have a strong texture, and walnut makes a room darker and warmer. In a small bedroom light wood or paint in the wall colour works better. Tall doors are usually veneered on a stable core, because solid wood of that height can warp.',
    price: 'Size, door material and the inside matter most: every drawer takes more work than a shelf. We work out the cost after measuring and drawing.',
    faq: [
      { q: 'How deep should a wardrobe be?', a: 'For clothes on hangers people usually allow about 60 cm. If there is less room, the rail can run front to back, and about 40 cm is enough.' },
      { q: 'Will a built-in wardrobe fit an uneven wall?', a: 'Yes. We adjust it on site to the walls, the floor and the ceiling, even if they are not quite straight.' },
      { q: 'Can you make a whole bedroom in one style?', a: 'Yes. The gallery has sets where the bed, wardrobe, chests and bedside tables were made together.' },
    ],
  },
  doors: {
    intro: [
      'Ivolga makes interior doors to order in wood, glass and mirror, in regular height or from floor to ceiling. The size comes from your opening, so there is no need to look for a standard door that fits.',
      'If we are also making your wardrobes, panels or stairs, we match the wood and colour of the doors to them.',
    ],
    make: ['Floor-to-ceiling doors', 'Double and arched doors with glass or stained glass', 'Mirrored doors', 'Classic doors with panels, painting and gilding', 'Architraves, portals and built-in cupboards to match'],
    cases: [
      ['Arched doors with stained glass', 'Dark frames follow the arches. The stained-glass tulips run from leaf to leaf, so the closed doors read as one picture.'],
      ['Floor-to-ceiling doors', 'Two wooden doors in a hallway with herringbone parquet. The tall leaf with its bold grain is all the decoration the hallway needs.'],
      ['Old-style door', 'Dark wood with a strong grain, divided into rectangles and set in a stone portal.'],
    ],
    wood: 'Doors are used every day, and the air at home is drier in winter than in summer, so the leaf has to be stable. Tall flat doors are usually veneered on a strong core. Classic ones are built from a frame and panels that leave the wood room to move. Oak is the most practical choice here, walnut is darker and ash is lighter.',
    price: 'The cost depends on the height and width of the door, the wood, glass or stained glass, the frame and the hardware. We work it out once the openings are measured and the doors are drawn.',
    faq: [
      { q: 'Can doors be taller than standard?', a: 'Yes, the gallery has doors that run from floor to ceiling. The opening is best prepared in advance, so talk to us before the finishing work.' },
      { q: 'Do you make doors hidden in panelling?', a: 'Yes. One of our projects is a hallway where the doors disappear into wooden wall panels.' },
      { q: 'What do you need for a first estimate?', a: 'The number of doors, rough sizes of the openings and photos of the place. We take the exact measurements ourselves.' },
    ],
  },
  stairs: {
    intro: [
      'We make and fit wooden stairs to order: straight, curved and winding. We can clad a finished concrete flight in wood, or make the treads, handrail and balusters as one piece.',
      'The wood is chosen together with the floor and the doors, so both storeys look like one home.',
    ],
    make: ['Wooden treads on a concrete flight', 'Straight, curved and wall-mounted handrails', 'Railings with brass balusters, wrought iron or glass', 'Winding stairs for a small opening', 'Lighting for the steps'],
    cases: [
      ['Curved oak staircase', 'Oak treads follow the curve of the wall. The handrail climbs in one smooth line and ends in a scroll at the bottom. The balusters are brass.'],
      ['Wood on a concrete flight', 'Treads and risers fitted over finished concrete, with a glass railing at the side. The photo was taken during fitting, so the treads are still covered with protective paper.'],
      ['Winding stairs', 'Dark wood and metal balusters. Lights in the wall pick out the steps, which helps at night.'],
    ],
    wood: 'Treads are usually made of hard wood, most often oak or ash, because it stands up to daily use better. Walnut is softer but lovely for a handrail. Lacquer is easier to wash, and oil is easier to touch up where it has worn. The tone usually follows the floor: either the same, or clearly darker so that the edge of each step is easy to see.',
    price: 'The number of steps, the shape of the flight, the wood and the railing all matter. A curved handrail is harder to make than a straight one, so it costs more. We work it out after measuring and drawing.',
    faq: [
      { q: 'Can you clad concrete stairs in wood?', a: 'Yes. We measure every step, because concrete is rarely even, and make the wooden treads and risers to match.' },
      { q: 'When should you come to measure?', a: 'When the flight or the opening is ready. Before the final floor is laid it is easier to agree the height of the first and last step.' },
      { q: 'Do you make glass or metal railings?', a: 'Yes. The gallery has stairs with a glass railing, with wrought iron and with brass balusters.' },
    ],
  },
  tables: {
    intro: [
      'We make tables to order in Odessa: dining tables, desks and chess tables, for homes and restaurants. We work out the size from the room and the number of people. The shape, wood and base are your choice.',
      'The top can be solid wood or laid in veneer, which is how a diamond, a sunburst or a burr pattern is made.',
    ],
    make: ['Round, oval and rectangular dining tables', 'Solid wood and veneered tops', 'Veneer patterns and inlay', 'Wooden legs, a single pedestal or a metal base', 'Sideboards and cabinets to match'],
    cases: [
      ['Round table with a sunburst top', 'Dark wood laid in wedges that meet in the middle, a light wooden edge all round and a black metal mesh base.'],
      ['Chess table', 'The board is inlaid in the top and framed with a light band. The legs are lighter than the top.'],
      ['Burr veneer top', 'The small, lively figure of burr veneer in the middle, a wide border around it and rounded corners.'],
    ],
    wood: 'Oak is hard and copes with daily use, and its pores show even under lacquer. Walnut is darker with a flowing grain, and gets a little lighter over the years. Ash is light and springy. Oiled wood feels natural to the touch, but wine and coffee have to be wiped up at once. Lacquer handles stains better, so it is more practical for a restaurant.',
    price: 'The cost depends on the size, the wood, how the top is built and the base. A veneer pattern or inlay adds handwork. We work it out from the drawing.',
    faq: [
      { q: 'What size of table do I need?', a: 'People usually allow about 60 cm of edge per person. Six sit comfortably at roughly 180 by 90 cm, and it is worth leaving at least 80 cm between the table and the wall.' },
      { q: 'Solid wood or veneer?', a: 'Solid wood can be sanded again years later. Veneer is more stable on large tops and lets us lay a pattern, as on our round table.' },
      { q: 'Do you make tables for restaurants?', a: 'Yes, restaurants are among our clients. Tell us how many tables you need and what size.' },
    ],
  },
  studies: {
    intro: [
      'We design and make study furniture: desks, libraries, shelving and cupboards, for homes and offices, classic or modern.',
      'We plan the desk and the storage together, so that papers, equipment and books have their place and the room does not feel crowded.',
    ],
    make: ['Desks and executive desks', 'Bookcases with glazed doors', 'Open shelving to the ceiling', 'Slatted walls and panels', 'Built-in cupboards in your colour'],
    cases: [
      ['Home office with an oak desk', 'The oak top rests on a dark cabinet with drawers. Behind it are an oak cupboard, dark open shelves and a slatted wall to match the oak.'],
      ['Classic library', 'Glazed bookcases along the whole wall with panelled cupboards below, and a desk in the same colour.'],
      ['Executive desk', 'A wide dark wood top rests on two solid pedestals and seems to float above them.'],
    ],
    wood: 'An oak desk goes well with dark cabinets, as in the home office above. Walnut and dark stains make a room more formal. For bookshelves the species is not the only thing that matters: books are heavy, so a long shelf is made thicker, reinforced or divided into shorter ones.',
    price: 'The cost depends on the size, the wood, the number of drawers, the glass and any wall panels. We work it out once the room is measured and the study is drawn.',
    faq: [
      { q: 'What desk height is comfortable?', a: 'Usually 73 to 75 cm. If you are much taller or shorter than average, we make the desk to suit you.' },
      { q: 'How do you fit a study into a small room?', a: 'A desk fixed to the wall and shelves to the ceiling help, because the floor stays clear. There is a desk like this among our work in the Décor section.' },
      { q: 'Can the cables be hidden?', a: 'Yes. Tell us about your equipment before we draw, and we will plan openings and space for the cables.' },
    ],
  },
  bathrooms: {
    intro: [
      'We make bathroom furniture to order: wall-hung vanities, mirrors in wooden frames, cupboards and panels. We also build wood-lined saunas with benches made to your size.',
      'We take the measurements from the basin, the pipes and the tiles, so the vanity lands exactly where it was planned.',
    ],
    make: ['Wall-hung vanities for one or two basins', 'Mirrors in wooden frames', 'Classic furniture with brass handles or gilding', 'Saunas with benches on two levels, including one under the stairs', 'Slatted wooden shower floors'],
    cases: [
      ['Oak vanity for two basins', 'Two wide oak fronts without handles, a white top and two vessel basins. The vanity hangs on the wall, so the floor under it is easy to clean.'],
      ['Vanity and mirror by green tiles', 'A wall-hung vanity with a bold grain, a vessel basin and a mirror in a wooden frame.'],
      ['Sauna in light wood', 'Walls, ceiling and benches in light wood, with seating on two levels.'],
    ],
    wood: 'Oak is a good choice for a vanity: it is dense and copes with humid air if the surface is protected. Walnut gives a darker tone. A sauna has other needs. Benches are usually made of lime, alder or aspen, which heat up less and do not release resin.',
    price: 'The cost depends on the size, the wood, the top and the hardware. For a sauna it also depends on the wall area and the number of benches. We work it out after measuring and drawing.',
    faq: [
      { q: 'Will wood survive in a bathroom?', a: 'Wood lasts well if it is protected with lacquer or oil and the bathroom is ventilated. Puddles on the top are best wiped up straight away.' },
      { q: 'Can a sauna fit under the stairs?', a: 'Yes, there is one in our gallery. Electricity and ventilation are checked first, so let us start with a conversation and the size of the space.' },
      { q: 'What do you need to price a vanity?', a: 'The width of the wall, the models of the basin and tap, and a photo that shows the water outlets.' },
    ],
  },
  decor: {
    intro: [
      'We make the details that pull an interior together: wall panels, shelving, dressers, hallway racks and mirrors.',
      'We work with restaurants too: wine racks, bars, panels and décor for the dining room. If you have a designer, we build from their project.',
    ],
    make: ['Wooden wall panels, with hidden doors if needed', 'Wine racks, bars and lit shelves', 'Dressers, chests of drawers and hallway racks', 'Wall-hung desks with a TV panel', 'Arches and decorative structures'],
    cases: [
      ['Wine rack for a restaurant', 'A dark wood arch divided into compartments for bottles, with a cornice and a carved rosette above and a row of turned balusters below.'],
      ['Wall panel and floating desk', 'A figured wood panel covers the wall behind the TV. Under it is a desk with drawers that hangs on the wall and has no legs.'],
      ['Hallway rack with a bench and a chest', 'A panel with hooks, a bench with drawers and a chest. The grain shows through the olive paint.'],
    ],
    wood: 'Dark oak and walnut give a dining room weight, and light ash makes it feel more open. Large wall panels are usually veneered: the sheets are matched by grain, so the wall looks like one piece. Carved and turned parts are made of solid wood. If a piece is painted, the species only decides how much texture shows through.',
    price: 'The cost depends on the size, the wood, the carving and the fitting. For a restaurant it also matters whether you need the whole room or separate pieces. We work it out from the measurements and the drawing.',
    faq: [
      { q: 'Do you work with restaurants?', a: 'Yes. Our work includes an arched wine rack, a lit bar, wall panels and décor for dining rooms.' },
      { q: 'Can you make something from a photo?', a: 'Send us the photo and the size of the place. We will draw the piece for your room, and you will see it before it is made.' },
      { q: 'Can doors be hidden in panelling?', a: 'Yes, there is a hallway like this in the gallery: the doors share one pattern with the panels and are hard to notice.' },
    ],
  },
}

export function sectionText(slug: string, locale: string): SectionText {
  const d = (locale === 'ua' ? UA : EN)[slug as Slug]
  return { ...d, cases: d.cases.map(([title, text], i) => ({ photo: CASES[slug as Slug][i], title, text })) }
}

/** Ukrainian typesetting: a one or two letter word is not left alone at the end of a line. */
export const tie = (s: string) => s.replace(/(?<=^|[\s(«])([А-Яа-яІіЇїЄєҐґ]{1,2}) /g, '$1\u00a0')
