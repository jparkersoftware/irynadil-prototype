// PROTOTYPE catalogue: every look below is a real IRYNA DIL runway photo, but
// the names, prices and descriptions are illustrative placeholders for Iryna
// to replace. Prices are in EUR; other currencies are converted in shop.js.
//
// img: '<collection-id>/<NN>' → public/img/<collection-id>/NN.webp (+ NN-s.webp)
// cat: dresses | coats | suits | tops
// tags: redcarpet (shown under "Red carpet"), unique (one of a kind), new

export const CATEGORIES = ['all', 'dresses', 'coats', 'suits', 'tops', 'redcarpet'];

export const PRODUCTS = [
  {
    id: 'moonlight-gown', img: 'aw-2022-23/40', cat: 'dresses', price: 2900, tags: ['redcarpet', 'unique', 'new'],
    name: { en: 'Moonlight Embroidered Gown', uk: 'Вишита сукня «Місячне сяйво»' },
    colour: { en: 'Silver & pearl', uk: 'Срібло та перли' },
    desc: {
      en: 'A floor-length column gown covered in silver embroidery, finished with sculpted feather shoulders. Made for the red carpet.',
      uk: 'Сукня в підлогу, повністю вкрита срібною вишивкою, з об’ємними плечима з пір’я. Створена для червоної доріжки.',
    },
  },
  {
    id: 'meadow-gown', img: 'aw-2022-23/10', cat: 'dresses', price: 1450, tags: ['new'],
    name: { en: 'Meadow Silk Gown', uk: 'Шовкова сукня «Лугова»' },
    colour: { en: 'Sage, blush & olive', uk: 'Шавлія, пудра та олива' },
    desc: {
      en: 'Fluid maxi dress in the house’s own floral print, with bishop sleeves and an olive velvet hem.',
      uk: 'Легка сукня максі з авторським квітковим принтом дому, рукавами-єпископ і оливковим оксамитовим низом.',
    },
  },
  {
    id: 'amber-wrap-gown', img: 'aw-2022-23/22', cat: 'dresses', price: 1250, tags: ['redcarpet'],
    name: { en: 'Amber Satin Wrap Gown', uk: 'Атласна сукня на запах «Бурштин»' },
    colour: { en: 'Amber', uk: 'Бурштин' },
    desc: {
      en: 'Liquid satin wrap gown with full sleeves and a deep neckline, cut to move beautifully.',
      uk: 'Сукня на запах із текучого атласу, з об’ємними рукавами й глибоким вирізом — красиво рухається разом із вами.',
    },
  },
  {
    id: 'raspberry-velvet', img: 'aw-2022-23/13', cat: 'dresses', price: 1380, tags: [],
    name: { en: 'Raspberry Velvet Dress', uk: 'Оксамитова сукня «Малина»' },
    colour: { en: 'Raspberry', uk: 'Малиновий' },
    desc: {
      en: 'Velvet mermaid dress with an embroidered collar and a sash at the waist.',
      uk: 'Оксамитова сукня-русалка з вишитим коміром і поясом на талії.',
    },
  },
  {
    id: 'poppy-tiered-gown', img: 'ss-2022/02', cat: 'dresses', price: 1850, tags: ['redcarpet', 'unique'],
    name: { en: 'Poppy Tiered Gown', uk: 'Багатоярусна сукня «Мак»' },
    colour: { en: 'Poppy red', uk: 'Маковий червоний' },
    desc: {
      en: 'Strapless gown with cascading ruffles and the house’s signature three-dimensional embroidery.',
      uk: 'Сукня без бретелей з каскадом воланів і фірмовою об’ємною вишивкою дому.',
    },
  },
  {
    id: 'red-embroidered-midi', img: 'ss-2022/24', cat: 'dresses', price: 890, tags: [],
    name: { en: 'Red Embroidered Midi Dress', uk: 'Вишита сукня міді' },
    colour: { en: 'Scarlet', uk: 'Червоний' },
    desc: {
      en: 'Midi dress with a cut-out bodice, finished with floral embroidery along the hem.',
      uk: 'Сукня міді з вирізом на ліфі та квітковою вишивкою по низу.',
    },
  },
  {
    id: 'burgundy-velvet-gown', img: 'aw-2020-21/18', cat: 'dresses', price: 1690, tags: ['redcarpet'],
    name: { en: 'Burgundy Velvet Evening Gown', uk: 'Вечірня оксамитова сукня «Бургунді»' },
    colour: { en: 'Burgundy', uk: 'Бургунді' },
    desc: {
      en: 'Velvet evening gown with a high slit and a sweeping train.',
      uk: 'Вечірня сукня з оксамиту з високим розрізом і шлейфом.',
    },
  },
  {
    id: 'noir-sequin-gown', img: 'aw-2020-21/32', cat: 'dresses', price: 1950, tags: ['redcarpet'],
    name: { en: 'Noir Sequin Gown', uk: 'Сукня з паєтками «Нуар»' },
    colour: { en: 'Black & gold', uk: 'Чорний і золото' },
    desc: {
      en: 'Fitted sequin column gown on fine straps, made for evening.',
      uk: 'Приталена сукня-футляр з паєтками на тонких бретелях для вечірніх виходів.',
    },
  },
  {
    id: 'rose-embroidered-coat', img: 'aw-2022-23/07', cat: 'coats', price: 1650, tags: ['new'],
    name: { en: 'Rose Embroidered Coat', uk: 'Вишите пальто «Троянда»' },
    colour: { en: 'Dusty rose & ivory', uk: 'Пильна троянда та айворі' },
    desc: {
      en: 'Long coat with an ivory shawl collar and cuffs, embroidered with roses across the front.',
      uk: 'Довге пальто з коміром-шаллю та манжетами кольору айворі, з вишитими трояндами на поличках.',
    },
  },
  {
    id: 'grey-embroidered-coat', img: 'aw-2022-23/12', cat: 'coats', price: 1580, tags: [],
    name: { en: 'Grey Embroidered Coat', uk: 'Сіре вишите пальто' },
    colour: { en: 'Stone grey', uk: 'Кам’яний сірий' },
    desc: {
      en: 'Tailored coat with contrast lapels and ivory floral appliqué.',
      uk: 'Пальто приталеного крою з контрастними лацканами та квітковою аплікацією кольору айворі.',
    },
  },
  {
    id: 'camel-floral-coat', img: 'aw-2022-23/35', cat: 'coats', price: 1420, tags: [],
    name: { en: 'Camel Coat with Floral Appliqué', uk: 'Пальто кемел з квітковою аплікацією' },
    colour: { en: 'Camel & green', uk: 'Кемел і зелений' },
    desc: {
      en: 'Relaxed wrap coat with a single green floral stem appliquéd down the front.',
      uk: 'Вільне пальто на запах із зеленою квітковою аплікацією вздовж полички.',
    },
  },
  {
    id: 'saffron-coat', img: 'aw-2020-21/09', cat: 'coats', price: 1390, tags: [],
    name: { en: 'Saffron Coat', uk: 'Пальто «Шафран»' },
    colour: { en: 'Saffron', uk: 'Шафрановий' },
    desc: {
      en: 'Statement coat in glowing saffron with a wide collar.',
      uk: 'Яскраве пальто шафранового кольору з широким коміром.',
    },
  },
  {
    id: 'lime-belted-coat', img: 'aw-2020-21/05', cat: 'coats', price: 1350, tags: [],
    name: { en: 'Lime Belted Coat', uk: 'Пальто з поясом «Лайм»' },
    colour: { en: 'Lime & red', uk: 'Лайм і червоний' },
    desc: {
      en: 'Wrap coat with a sculpted collar, cinched with a contrast red belt.',
      uk: 'Пальто на запах з об’ємним коміром і контрастним червоним поясом.',
    },
  },
  {
    id: 'rose-embroidered-suit', img: 'aw-2022-23/03', cat: 'suits', price: 1280, tags: ['new'],
    name: { en: 'Rose Embroidered Suit', uk: 'Вишитий костюм «Троянда»' },
    colour: { en: 'Dusty rose', uk: 'Пильна троянда' },
    desc: {
      en: 'Single-breasted jacket and wide-leg trousers, with floral embroidery on the jacket.',
      uk: 'Однобортний жакет і широкі штани, з квітковою вишивкою на жакеті.',
    },
  },
  {
    id: 'grey-embroidered-suit', img: 'aw-2022-23/14', cat: 'suits', price: 1340, tags: [],
    name: { en: 'Grey Embroidered Suit', uk: 'Сірий вишитий костюм' },
    colour: { en: 'Grey & black', uk: 'Сірий і чорний' },
    desc: {
      en: 'Suit with black satin lapels and tonal floral embroidery, paired with wide trousers.',
      uk: 'Костюм з чорними атласними лацканами та тональною квітковою вишивкою, з широкими штанами.',
    },
  },
  {
    id: 'blush-embroidered-suit', img: 'aw-2020-21/19', cat: 'suits', price: 1260, tags: [],
    name: { en: 'Blush Embroidered Suit', uk: 'Вишитий костюм «Пудра»' },
    colour: { en: 'Blush', uk: 'Пудровий' },
    desc: {
      en: 'Textured jacket with embroidered pockets and matching slim trousers.',
      uk: 'Фактурний жакет з вишитими кишенями та вузькі штани в тон.',
    },
  },
  {
    id: 'lilac-floral-suit', img: 'ss-2022/13', cat: 'suits', price: 980, tags: [],
    name: { en: 'Lilac Floral Suit', uk: 'Бузковий костюм з квітами' },
    colour: { en: 'Lilac & ivory', uk: 'Бузковий і айворі' },
    desc: {
      en: 'Ivory floral-embroidered jacket with lilac lapels over flowing lilac trousers.',
      uk: 'Жакет кольору айворі з квітковою вишивкою та бузковими лацканами, з легкими бузковими штанами.',
    },
  },
  {
    id: 'golden-floral-blouse', img: 'aw-2022-23/23', cat: 'tops', price: 540, tags: ['new'],
    name: { en: 'Golden Floral Blouse', uk: 'Блуза «Золотий сад»' },
    colour: { en: 'Gold & green', uk: 'Золото і зелений' },
    desc: {
      en: 'Voluminous blouse in the house’s golden floral print, with a soft tie neck.',
      uk: 'Об’ємна блуза з авторським золотим квітковим принтом і м’якою зав’язкою біля шиї.',
    },
  },
  {
    id: 'rose-garden-blouse', img: 'aw-2020-21/14', cat: 'tops', price: 520, tags: [],
    name: { en: 'Rose Garden Blouse', uk: 'Блуза «Трояндовий сад»' },
    colour: { en: 'Blush & rose', uk: 'Пудра і троянда' },
    desc: {
      en: 'Floral blouse with full sleeves and a velvet collar.',
      uk: 'Квіткова блуза з об’ємними рукавами та оксамитовим коміром.',
    },
  },
  {
    id: 'ivory-embroidered-jacket', img: 'aw-2022-23/17', cat: 'tops', price: 760, tags: [],
    name: { en: 'Ivory Embroidered Jacket', uk: 'Вишитий жакет айворі' },
    colour: { en: 'Ivory & black', uk: 'Айворі та чорний' },
    desc: {
      en: 'Cropped ivory jacket with black piping and embroidered pockets.',
      uk: 'Укорочений жакет кольору айворі з чорним кантом і вишитими кишенями.',
    },
  },
];
