// Level definitions.
//
// Map legend:
//   #  wall          .  floor
//   R  robot start   G  goal flag
//   *  gem           B  box
//   P  pad (deliver boxes here)
//
// dir: starting direction of the robot: 'N', 'E', 'S' or 'W'.
// toolbox: the blocks offered in this level, or 'full' for every category.
// best: the fewest blocks needed (3 stars at or under this number).
// maxBlocks: optional hard limit on how many blocks can be placed.
// What counts as winning is worked out from the map: reach the flag if there
// is one, collect every gem, and put every box on a pad.
window.LEVELS = [
  {
    id: 'first-steps',
    title: { en: 'First Steps', ms: 'Langkah Pertama' },
    concept: {
      en: 'A program is a list of instructions. The robot runs them from top to bottom, one at a time.',
      ms: 'Program ialah senarai arahan. Robot menjalankannya dari atas ke bawah, satu demi satu.',
    },
    goal: {
      en: 'Drag “move forward” blocks into the workspace and snap them together to reach the flag.',
      ms: 'Seret blok “gerak ke hadapan” ke ruang kerja dan cantumkannya untuk sampai ke bendera.',
    },
    hint: {
      en: 'The flag is 4 squares away, so you need 4 move blocks stacked under each other.',
      ms: 'Bendera berada 4 petak jauhnya, jadi anda perlukan 4 blok gerak yang disusun.',
    },
    dir: 'E',
    map: [
      '#######',
      '#R...G#',
      '#######',
    ],
    toolbox: ['move'],
    best: 4,
  },
  {
    id: 'turn-corner',
    title: { en: 'Turn the Corner', ms: 'Pusing di Selekoh' },
    concept: {
      en: 'Order matters. Turning changes which way the robot faces, so the next move goes in a new direction.',
      ms: 'Susunan penting. Pusingan menukar arah robot, jadi gerakan seterusnya pergi ke arah baharu.',
    },
    goal: {
      en: 'Get around the corner to the flag.',
      ms: 'Lalu selekoh untuk sampai ke bendera.',
    },
    hint: {
      en: 'Move 2, turn right, then move 3.',
      ms: 'Gerak 2, pusing kanan, kemudian gerak 3.',
    },
    dir: 'E',
    map: [
      '######',
      '#R..##',
      '###.##',
      '###.##',
      '###G##',
      '######',
    ],
    toolbox: ['move', 'left', 'right'],
    best: 6,
  },
  {
    id: 'loop-it',
    title: { en: 'Loop It', ms: 'Gunakan Gelung' },
    concept: {
      en: 'A loop repeats the blocks inside it. “repeat 9 times” saves you from stacking the same block 9 times.',
      ms: 'Gelung mengulang blok di dalamnya. “ulang 9 kali” menjimatkan anda daripada menyusun blok yang sama 9 kali.',
    },
    goal: {
      en: 'Reach the flag using no more than 3 blocks.',
      ms: 'Sampai ke bendera dengan tidak lebih daripada 3 blok.',
    },
    hint: {
      en: 'Put one “move forward” inside a repeat block, and change the number to 9.',
      ms: 'Letakkan satu “gerak ke hadapan” di dalam blok ulang, dan tukar nombornya kepada 9.',
    },
    dir: 'E',
    map: [
      '############',
      '#R........G#',
      '############',
    ],
    toolbox: ['move', 'left', 'right', 'repeat'],
    best: 2,
    maxBlocks: 3,
  },
  {
    id: 'staircase',
    title: { en: 'Staircase', ms: 'Tangga' },
    concept: {
      en: 'Look for a pattern. If a group of steps happens again and again, put the whole group inside one loop.',
      ms: 'Cari corak. Jika satu kumpulan langkah berulang-ulang, letakkan seluruh kumpulan itu dalam satu gelung.',
    },
    goal: {
      en: 'Climb down the stairs to the flag with 8 blocks or fewer.',
      ms: 'Turun tangga ke bendera dengan 8 blok atau kurang.',
    },
    hint: {
      en: 'Repeat 3 times: move, turn right, move, turn left. Then one last move.',
      ms: 'Ulang 3 kali: gerak, pusing kanan, gerak, pusing kiri. Kemudian satu gerakan terakhir.',
    },
    dir: 'E',
    map: [
      '#######',
      '#R.####',
      '##..###',
      '###..##',
      '####.G#',
      '#######',
    ],
    toolbox: ['move', 'left', 'right', 'repeat'],
    best: 6,
    maxBlocks: 8,
  },
  {
    id: 'gem-collector',
    title: { en: 'Gem Collector', ms: 'Pengutip Permata' },
    concept: {
      en: 'Robots act on the world. “pick up” collects a gem on the robot’s square.',
      ms: 'Robot bertindak ke atas dunia sekelilingnya. “ambil” mengutip permata di petak robot.',
    },
    goal: {
      en: 'Collect all 3 gems.',
      ms: 'Kutip kesemua 3 permata.',
    },
    hint: {
      en: 'The gems are evenly spaced: repeat 3 times “move, move, pick up”.',
      ms: 'Permata dijarakkan sama rata: ulang 3 kali “gerak, gerak, ambil”.',
    },
    dir: 'E',
    map: [
      '#########',
      '#R.*.*.*#',
      '#########',
    ],
    toolbox: ['move', 'left', 'right', 'pick', 'repeat'],
    best: 4,
  },
  {
    id: 'delivery',
    title: { en: 'Delivery', ms: 'Penghantaran' },
    concept: {
      en: 'Pick-and-place: robots in factories lift a part, carry it, and drop it where it is needed.',
      ms: 'Ambil-dan-letak: robot di kilang mengangkat komponen, membawanya, dan meletakkannya di tempat yang diperlukan.',
    },
    goal: {
      en: 'Carry the box onto the pad.',
      ms: 'Bawa kotak ke atas pad.',
    },
    hint: {
      en: 'Move to the box, pick it up, move 4 more squares, then drop.',
      ms: 'Gerak ke kotak, ambil, gerak 4 petak lagi, kemudian letak.',
    },
    dir: 'E',
    map: [
      '########',
      '#RB...P#',
      '########',
    ],
    toolbox: ['move', 'left', 'right', 'pick', 'drop', 'repeat'],
    best: 5,
  },
  {
    id: 'repeat-until',
    title: { en: 'Follow the Path', ms: 'Ikut Laluan' },
    concept: {
      en: 'Sensors and decisions. “if … else” lets the robot choose: if there is a path ahead, move; otherwise turn. “repeat until” keeps going until something becomes true.',
      ms: 'Penderia dan keputusan. “jika … jika tidak” membolehkan robot memilih: jika ada laluan di hadapan, gerak; jika tidak, pusing. “ulang sehingga” terus berjalan sehingga sesuatu menjadi benar.',
    },
    goal: {
      en: 'Write one small program that follows the whole path to the flag.',
      ms: 'Tulis satu program kecil yang mengikut seluruh laluan ke bendera.',
    },
    hint: {
      en: 'repeat until “at the flag?”: if “path ahead?” then move forward, else turn right.',
      ms: 'ulang sehingga “sampai di bendera?”: jika “ada laluan di hadapan?” maka gerak ke hadapan, jika tidak pusing kanan.',
    },
    dir: 'E',
    map: [
      '########',
      '#R.....#',
      '######.#',
      '####G#.#',
      '####.#.#',
      '####...#',
      '########',
    ],
    toolbox: ['move', 'left', 'right', 'until', 'ifelse', 'pathAhead', 'atGoal'],
    best: 6,
    maxBlocks: 8,
  },
  {
    id: 'maze-runner',
    title: { en: 'Maze Runner', ms: 'Pelari Labirin' },
    concept: {
      en: 'Decisions can be chained: if … else if … else. The robot checks each question in order and does the first one that is true.',
      ms: 'Keputusan boleh dirantai: jika … jika tidak jika … jika tidak. Robot menyemak setiap soalan mengikut turutan dan melakukan yang pertama benar.',
    },
    goal: {
      en: 'This path turns both ways. Teach the robot to find its own way to the flag.',
      ms: 'Laluan ini berpusing ke kiri dan ke kanan. Ajar robot mencari jalannya sendiri ke bendera.',
    },
    hint: {
      en: 'Inside “repeat until at the flag?”: if path ahead → move; else if path to the left → turn left; else → turn right. Use the ⚙ on the if block to add “else if”.',
      ms: 'Di dalam “ulang sehingga sampai di bendera?”: jika ada laluan di hadapan → gerak; jika tidak jika ada laluan di kiri → pusing kiri; jika tidak → pusing kanan. Guna ⚙ pada blok jika untuk menambah “jika tidak jika”.',
    },
    dir: 'E',
    map: [
      '#########',
      '#R..#...#',
      '###.#.#.#',
      '#...#.#.#',
      '#.###.#.#',
      '#.....#G#',
      '#########',
    ],
    toolbox: ['move', 'left', 'right', 'until', 'ifelse', 'pathAhead', 'pathLeft', 'pathRight', 'atGoal'],
    best: 8,
  },
  {
    id: 'gem-trail',
    title: { en: 'Gem Trail', ms: 'Jejak Permata' },
    concept: {
      en: 'Combine everything: a loop, a sensor check for gems, and the path-following decision from before.',
      ms: 'Gabungkan semuanya: gelung, semakan penderia untuk permata, dan keputusan mengikut laluan sebelum ini.',
    },
    goal: {
      en: 'Collect every gem along the path and finish at the flag.',
      ms: 'Kutip setiap permata di sepanjang laluan dan tamat di bendera.',
    },
    hint: {
      en: 'Add “if gem or box here? → pick up” at the start of the loop, before the move/turn decision.',
      ms: 'Tambah “jika ada permata atau kotak di sini? → ambil” di awal gelung, sebelum keputusan gerak/pusing.',
    },
    dir: 'E',
    map: [
      '########',
      '#R.*..*#',
      '######.#',
      '####G#*#',
      '####*#.#',
      '####.*.#',
      '########',
    ],
    toolbox: ['move', 'left', 'right', 'pick', 'until', 'if', 'ifelse', 'pathAhead', 'atGoal', 'itemHere'],
    best: 9,
  },
  {
    id: 'warehouse',
    title: { en: 'Warehouse', ms: 'Gudang' },
    concept: {
      en: 'Functions let you name a group of blocks and reuse it. Variables store a number you can change. Open the Functions and Variables categories to try them.',
      ms: 'Fungsi membolehkan anda menamakan sekumpulan blok dan menggunakannya semula. Pemboleh ubah menyimpan nombor yang boleh diubah. Buka kategori Fungsi dan Pemboleh ubah untuk mencubanya.',
    },
    goal: {
      en: 'Deliver both boxes onto the pads.',
      ms: 'Hantar kedua-dua kotak ke atas pad.',
    },
    hint: {
      en: 'Each box is directly above its pad, two rows up. Make a function “deliver” (pick up, turn right, move 2, drop, turn around, move 2, turn right) and call it at each box.',
      ms: 'Setiap kotak berada betul-betul di atas padnya, dua baris ke atas. Buat fungsi “hantar” (ambil, pusing kanan, gerak 2, letak, pusing balik, gerak 2, pusing kanan) dan panggil di setiap kotak.',
    },
    dir: 'E',
    map: [
      '#########',
      '#R.B.B..#',
      '#.......#',
      '#..P.P..#',
      '#########',
    ],
    toolbox: 'full',
    best: 15,
  },
  {
    id: 'free-play',
    sandbox: true,
    title: { en: 'Free Play', ms: 'Main Bebas' },
    concept: {
      en: 'No rules here. Every block is available. Build anything you like and watch the robot run it.',
      ms: 'Tiada peraturan di sini. Semua blok tersedia. Bina apa sahaja dan lihat robot menjalankannya.',
    },
    goal: {
      en: 'Explore! Collect gems, move boxes, or invent your own challenge.',
      ms: 'Teroka! Kutip permata, alihkan kotak, atau cipta cabaran anda sendiri.',
    },
    hint: {
      en: 'Try a variable that counts how many gems you picked up.',
      ms: 'Cuba pemboleh ubah yang mengira berapa banyak permata yang dikutip.',
    },
    dir: 'E',
    map: [
      '############',
      '#R...*.....#',
      '#.##.#.###.#',
      '#.#B.#...#.#',
      '#.#..*.#.#.#',
      '#...##.#...#',
      '#.*....#.P.#',
      '############',
    ],
    toolbox: 'full',
    best: 0,
  },
];
