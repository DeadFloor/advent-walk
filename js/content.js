// Reflection questions, headings and prompts are copied exactly from the walk document
// (Advent_Prayer_Walk_2026). Scripture is full RSV-CE text as supplied by the organiser.
// Do not retype or paraphrase: run the content check instead.

export const TITLE = 'Following the Star';
export const TAGLINE = 'A Magi pilgrimage as we prepare to meet Jesus (Mt 2:1-12)';
export const SET_OUT = 'Let\u2019s set out together and follow the star!';

// Scripture, RSV-CE, full verses as supplied (outer typographic quotes only). One line per verse:
// to change a verse, edit only its `text`. The question text further down is verbatim from the walk document.
export const VERSES = {
  "Mt 2:2": { ref: "Mt 2:2", text: "“Where is he who has been born king of the Jews? For we have seen his star in the East, and have come to worship him.”" },
  "Mt 2:3": { ref: "Mt 2:3", text: "“When Herod the king heard this, he was troubled, and all Jerusalem with him;”" },
  "Mt 2:10-11": { ref: "Mt 2:10-11", text: "“When they saw the star, they rejoiced exceedingly with great joy; and going into the house they saw the child with Mary his mother, and they fell down and worshiped him. Then, opening their treasures, they offered him gifts, gold and frankincense and myrrh.”" },
  "Mt 2:12": { ref: "Mt 2:12", text: "“And being warned in a dream not to return to Herod, they departed to their own country by another way.”" },
  "Lk 1:38": { ref: "Lk 1:38", text: "“And Mary said, 'Behold, I am the handmaid of the Lord; let it be to me according to your word.' And the angel departed from her.”" },
  "Lk 2:7": { ref: "Lk 2:7", text: "“And she gave birth to her first-born son and wrapped him in swaddling cloths, and laid him in a manger, because there was no place for them in the inn.”" },
  "Mk 13:33": { ref: "Mk 13:33", text: "“Take heed, watch and pray; for you do not know when the time will come.”" },
};

// The four steps of the journey, as named in the document.
export const STEPS = [
  { name: '1. Seeing the star', verse: 'Mt 2:2' },
  { name: '2. Seeking the way', word: 'Carrying our gold, frankincense and myrrh' },
  { name: '3. Arriving and adoring', verse: 'Mt 2:10-11' },
  { name: '4. Home by another way', verse: 'Mt 2:12' },
];

export const GROUPS = {
  SJVS: {
    title: 'What is God saying to me?',
    where: 'Stop 1, St Joseph\u2019s Church (SJVS)',
    intro: 'Listening first, like the Magi looking up at the star.',
    questions: [
      { text: 'The star (Mt 2:2): What \u201cstar\u201d has God used to get your attention this year, such as a person, a restlessness or a desire? Are you following it or just admiring it from afar?', verse: 'Mt 2:2' },
      { text: 'Asking the way: The Magi had to stop and ask for directions. Who guides you in faith? Where is pride keeping you from asking for help?' },
      { text: 'Mary\u2019s yes (Lk 1:38): What inconvenient yes might God be asking of you?', verse: 'Lk 1:38' },
    ],
  },
  SPP: {
    title: 'What can I offer to God?',
    where: 'Stop 2, Church of Sts Peter & Paul (SPP)',
    intro: 'Gold, frankincense and myrrh: no gift is too small, and no wrapping paper needed.',
    questions: [
      { text: 'Gold: Where is your best energy going right now? What would it look like to lay your \u201cgold\u201d (your time, talents and salary) before Him?' },
      { text: 'Frankincense: With work, kids or ageing parents, what\u2019s one realistic rhythm of prayer you could keep?' },
      { text: 'Myrrh: What pain or disappointment are you carrying into this Christmas? Can you offer it to Him instead of hiding it?' },
    ],
  },
  CGS: {
    title: 'What is God trying to change in me?',
    where: 'Stop 3, Cathedral Adoration Chapel (CGS)',
    intro: 'Read at the chapel door, then held in silent Adoration. We share what stood out at CANA.',
    questions: [
      { text: 'Herod was troubled (Mt 2:3): What in you feels threatened when Jesus comes closer, such as your control, comfort, ambition or schedule?', verse: 'Mt 2:3' },
      { text: 'Waiting (Mk 13:33): What are you waiting for right now? Are you waiting anxiously or in hope?', verse: 'Mk 13:33' },
      { text: 'No room at the inn (Lk 2:7): In the year-end rush, where is there room for Jesus this Christmas? What\u2019s one thing you could cut?', verse: 'Lk 2:7' },
      { text: 'By another way (Mt 2:12): Having met Him, what will you do differently? Name one concrete change before 25 Dec.', verse: 'Mt 2:12' },
    ],
  },
};

export const CHAPEL_SILENCE = 'Please keep silent in the Adoration Chapel, as others will be praying there. Phones on silent too.';
export const HOME_INVITE = 'Walk home in silence, as a sign that meeting Jesus changes our path.';
// Main closing text on the CANA page (supplied by the organiser; replaces the document's closing line).
export const CLOSING = 'Share in small groups anything that stood out from the prayer walk. Enjoy the refreshments and have a blessed time!';

// ===================================================================================
// TRANSIT VERSES: one per walking stretch, shown under "Onward to ..." on the map screen.
// Index 0 = the way to St Joseph's, 1 = to Sts Peter & Paul, 2 = to the Cathedral, 3 = the way home.
// RSV-CE text as supplied by the organiser (not in the walk document); the content check asserts it verbatim.
// To change a verse, edit only its `text` on its own line.
// ===================================================================================
export const TRANSIT_VERSES = [
  { ref: 'Isaiah 9:2',     text: 'The people who walked in darkness have seen a great light; those who dwelt in a land of deep darkness, on them has light shined.' },
  { ref: 'Psalm 119:105',  text: 'Thy word is a lamp to my feet and a light to my path.' },
  { ref: 'Isaiah 60:3',    text: 'And nations shall come to your light, and kings to the brightness of your rising.' },
  { ref: 'Micah 5:2',      text: 'But you, O Bethlehem Ephrathah, who are little to be among the clans of Judah, from you shall come forth for me one who is to be ruler in Israel, whose origin is from of old, from ancient days.' },
];

// ===================================================================================
// CATHEDRAL DOOR PAGE (before going into the chapel): a short, warm preparation. Own wording,
// no Scripture, no prayer text, no timings. The Group 3 questions and their verses live on the
// silent Adoration page. To change a step, edit only its line.
// ===================================================================================
export const DOOR = {
  heading: 'Prepare your heart to meet Jesus',
  steps: [
    'Silence your phone and dim your screen',
    'Walk in quietly',
    'Genuflect to Jesus in the Blessed Sacrament',
    'Settle in and take a few slow breaths',
    'Simply rest in His presence',
  ],
};
