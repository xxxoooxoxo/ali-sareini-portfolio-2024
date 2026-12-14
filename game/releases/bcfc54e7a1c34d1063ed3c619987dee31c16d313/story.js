// Edit this file to make the game yours: the chapters, the captions, and how you look.

// Colours are [red, green, blue], each 0 to 255.
export const you = {
  portrait: 'ali',        // your own painted face, glasses and stubble, made from the photo you gave. Remove this line for a plain face.
  skin: [169, 129, 99],
  hair: [28, 25, 22],
  hairStyle: 'curly',      // the Blender player keeps its authored middle-part curls
  build: 'm',             // 'm' or 'f'
  physique: 'regular',    // 'regular' or 'stocky'
  height: 1.8,            // metres
  top: [46, 47, 45],
  topStyle: 'leather',    // the Blender player keeps its authored black leather outfit
  bottom: [60, 66, 77],
  bottomStyle: 'pants',   // 'pants' or 'shorts'
  shoes: [188, 184, 172],
};

// What you wear in a chapter, where it differs from the look above.
export const wardrobe = {
  dartmouth: { topStyle: 'coat', top: [52, 58, 74], hairStyle: 'beanie', scarf: true, scarfColor: [184, 60, 36] },
  yc: {
    outfit: 'nautilus', hairStyle: 'wavy', hair: [59, 39, 29], skin: [216, 165, 140],
    idleStyle: 'relaxed', physique: 'slim', topStyle: 'tee', top: [237, 240, 246], bottom: [36, 38, 43], shoes: [224, 222, 215],
  },
};

// The phone doubles as the personal site's profile and navigation.
export const profile = {
  name: 'Ali Sareini',
  role: 'Cofounder, Nautilus',
  bio: 'I went to UVA for undergrad and Dartmouth for my master’s. Now I’m in San Francisco, building software for car wash operators with my cofounder, Amayr Babar.',
  work: 'https://nautilus.co/',
  linkedin: 'https://www.linkedin.com/in/alisareini/',
};

// Chapters play in this order. A chapter is playable once it has a builder in src/main.js.
export const chapters = [
  { id: 'uva', title: 'The Lawn', name: 'UVA', sub: 'Undergrad · Charlottesville, VA', ink: '#ffd288', destination: 'Rotunda' },
  { id: 'dartmouth', title: 'Winter Carnival', name: 'Dartmouth', sub: "Master’s · Hanover, NH", ink: '#c5def0', destination: 'Baker Library' },
  { id: 'yc', title: 'Demo Day', name: 'Y Combinator', sub: 'Nautilus · S25', ink: '#ff9955', destination: 'The stage' },
  { id: 'sf', title: 'Fort Point', name: 'San Francisco', sub: 'Golden Gate Bridge', ink: '#b6e5cf', destination: 'Nautilus' },
  { id: 'office', title: '525 Brannan', name: 'Nautilus', sub: 'San Francisco · Suite 410', ink: '#82e2ea', destination: 'My desk' },
];

export const souvenirs = [
  { id: 'lawn-flyer', chapter: 'uva', name: 'Lawn concert flyer',
    clue: 'Check the noticeboard under the west colonnade, by the parked bike.',
    description: 'Friday night on the Lawn. Someone drew a little Rotunda under the set times.' },
  { id: 'carnival-pin', chapter: 'dartmouth', name: 'Winter Carnival pin',
    clue: 'Go around to the front of the cocoa hut with the radio. Look between the cups and the kettle.',
    description: 'A white snowflake on green enamel, picked up at the cocoa stand.' },
  { id: 'yc-marker', chapter: 'yc', name: 'Whiteboard marker',
    clue: 'Look for an orange cap on the whiteboard closest to the entrance, along the east wall.',
    description: 'Orange ink. Use it on either whiteboard along the east wall of the YC hall.' },
  { id: 'sea-glass', chapter: 'sf', name: 'Sea glass',
    clue: 'Face the bridge from the skipping stone, then follow the water’s edge to your left.',
    description: 'A green chip of bottle glass worn smooth by the bay.' },
  { id: 'office-badge', chapter: 'office', name: 'Nautilus badge',
    clue: 'Go through the door with the brass porthole. Look on the conference table.',
    description: 'A blue office pass on a teal lanyard. Suite 410, San Francisco.' },
];

// The four radio stops still unlock the tape, including on existing saves.
export const tapeUnlocked = inventory => souvenirs.every(item =>
  item.chapter === 'office' || inventory.has(item.id));

// Captions that appear when you walk up to a spot. `at` is [x, z] in metres and `within` is how close you must be.
// These only name the places. Replace them with your own memories.
export const memories = {
  uva: [
    { at: [0, 30], within: 9, text: 'The Lawn' },
    { at: [24, 8], within: 6, text: 'East Pavilions' },
    { at: [-24, 34], within: 6, text: 'West Pavilions' },
    { at: [0, -50], within: 9, text: 'The Rotunda' },
  ],
  dartmouth: [
    { at: [0, 14], within: 9, text: 'The Green' },
    { at: [-15, -13], within: 8, text: 'The Snow Castle' },
    { at: [50, 0], within: 9, text: 'Dartmouth Hall' },
    { at: [0, -72], within: 9, text: 'Baker Library' },
  ],
  yc: [
    { at: [0, -10.7], within: 3.1, text: 'Nautilus' },
  ],
  sf: [
    { at: [-192, 74], within: 5, text: 'The Golden Gate' },
  ],
  office: [
    { at: [4.55, -1.4], within: 1.25, text: 'The lounge' },
    { at: [4.4, -6.95], within: 1.1, text: 'Coffee break' },
    { at: [12.63, -5.68], within: 1.1, text: 'Phone booth' },
    { at: [15.58, -1.05], within: 1.6, text: 'Conference room' },
  ],
};
