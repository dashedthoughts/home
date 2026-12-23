// What to survey. via = points the street passes through, in metres from the middle of the map extract (x east, z south), in the order we walk it.
// road = kerb to kerb, lanes = marked lanes, pave = [left, right] pavement widths, measured on the aerial photographs (to about a metre) unless how says guess;
// where they are missing they are worked out from the mapped pavements or the wall-to-wall width. cls = what an unlabelled building on this street most likely is.
// kinds adds to the road types the route may use. line = take the points as they are.
export const PLACES = {
  shibuya: {
    name: 'Shibuya', origin: [-22, -27], // the middle of the scramble
    streets: [
      { id: 'dogenzaka', name: 'Dogenzaka', via: [[-290, 40], [-200, 4], [-120, -30], [-50, -34], [-16, -26]], cls: 's', road: 14, pave: [6.4, 6.2], lanes: 4 },
      { id: 'centergai', name: 'Center-gai', via: [[-37, -39], [-80, -88], [-130, -100], [-262, -158], [-350, -214]], cls: 's', kinds: ['pedestrian'] },
      { id: 'bunkamura', name: 'Bunkamura-dori', via: [[-119, -28], [-190, -74], [-349, -142]], cls: 's' },
      { id: 'jingu', name: 'Jingu-dori north', via: [[-16, -26], [6, -120], [8, -208], [8, -325]], cls: 's', road: 14, pave: [6, 5.5], lanes: 4 },
      { id: 'koen', name: 'Koen-dori', via: [[7, -208], [-49, -243], [-130, -335]], cls: 's' },
      { id: 'inokashira', name: 'Inokashira-dori', via: [[7, -132], [-100, -155], [-215, -188], [-310, -326]], cls: 's' },
      { id: 'miyamasu', name: 'Under the tracks to Miyamasuzaka', via: [[-16, -26], [40, -22], [146, -32], [340, -73]], cls: 's' },
      { id: 'station', name: 'Jingu-dori south, by the station', via: [[-16, -26], [-22, 60], [-10, 110], [14, 227]], cls: 'o' },
      { id: 'meiji', name: 'Meiji-dori', via: [[205, 120], [155, -30], [140, -200], [130, -378]], cls: 's' },
      { id: 'viaduct', name: 'Tamagawa-dori under the expressway', via: [[-300, 318], [-219, 286], [0, 219]], cls: 'o' },
    ],
  },
  omotesando: {
    name: 'Omotesando and Cat Street', origin: [0, 0],
    streets: [
      { id: 'omotesando', name: 'Omotesando', via: [[-258, -135], [-100, -45], [100, 65], [213, 128], [394, 237]], cls: 's', road: 22, pave: [7, 7], lanes: 6 },
      { id: 'cat', name: 'Cat Street south', via: [[-149, -16], [-165, 10], [-208, 83], [-300, 165], [-444, 276]], cls: 's', kinds: ['pedestrian'], low: 1 },
      { id: 'catnorth', name: 'Cat Street north', via: [[-104, -104], [-46, -190], [2, -235], [6, -300], [83, -447]], cls: 's', low: 1 },
      { id: 'homes', name: 'A street of homes north of the avenue', via: [[50, -214], [160, -143], [295, -60], [318, -44]], cls: 'h', low: 1 },
    ],
  },
  kabukicho: {
    name: 'Kabukicho and the alley by the tracks', origin: [-45, -5], // the crossing at the mouth of the entertainment quarter
    streets: [
      { id: 'yasukuni', name: 'Yasukuni-dori', via: [[-84, -14], [-45, -5], [140, 50], [346, 120]], cls: 's', road: 28, pave: [6.8, 6.6], lanes: 7 },
      { id: 'ichiban', name: 'Ichibangai', via: [[-91, -27], [-65, -110], [-55, -160]], cls: 's' },
      { id: 'central', name: 'Central Road', via: [[-46, -14], [-22, -100], [-6, -150]], cls: 's' },
      { id: 'sakura', name: 'Sakura-dori', via: [[27, 5], [60, -87], [101, -195]], cls: 's' },
      { id: 'kuyakusho', name: 'Kuyakusho-dori', via: [[129, 53], [205, -165], [264, -448]], cls: 's' },
      { id: 'hanamichi', name: 'Hanamichi-dori', via: [[-20, -278], [60, -240], [101, -195], [205, -177]], cls: 's' },
      { id: 'cinema', name: 'The square by the cinema tower', via: [[-150, -153], [-55, -160], [22, -140], [120, -108]], cls: 's' },
      { id: 'seibu', name: 'The street beside the railway terminus', via: [[-129, -34], [-150, -140], [-162, -240], [-155, -429]], cls: 's' },
      { id: 'yokocho2', name: 'The lane along the railway bank', via: [[-217.5, 8.8], [-210.6, 42.3], [-200.4, 91.3], [-201.3, 98.7]], line: 1, cls: 's', tight: 1 },
      { id: 'golden', name: 'A lane of tiny bars', via: [[265, -19], [240, -28.5], [217, -36.8], [205, -41]], line: 1, cls: 's', tight: 1 },
      { id: 'station', name: 'East side of the station to Shinjuku-dori', via: [[-145, 20], [-106, 115], [-21, 139], [60, 182]], cls: 's' },
    ],
  },
  akihabara: {
    name: 'Akihabara', origin: [-46, 142], // the railway bridge over the avenue
    streets: [
      { id: 'chuo', name: 'Chuo-dori', via: [[5, -362], [-20, -180], [-40, 20], [-46, 142], [-52, 225]], cls: 's' },
      { id: 'back', name: 'First street west of the avenue', via: [[-62, -300], [-70, -235], [-83, -55]], cls: 's' },
      { id: 'east', name: 'First street east of the avenue', via: [[50, -229], [40, -110], [27, 14]], cls: 's', road: 7, pave: [4, 3.5], lanes: 1, how: 'guess' },
      { id: 'parts', name: 'The parts stalls under the railway', via: [[-240, 112], [-200, 114], [-36, 130]], cls: 's' },
      { id: 'myojin', name: 'Kanda Myojin-dori', via: [[-229, -8], [-38, 9], [107, 24], [235, 34]], cls: 's', road: 14, pave: [5.5, 5.5], lanes: 4 },
      { id: 'station', name: 'Station side street', via: [[4, 17], [-4, 121]], cls: 's' },
      { id: 'south', name: 'Street south of the station', via: [[-38, 173], [40, 173], [70, 180], [70, 240]], cls: 's' },
      { id: 'river', name: 'Sotobori-dori by the canal', via: [[-245, 112], [-150, 170], [-58, 235]], cls: 'o' },
      { id: 'shohei', name: 'Shoheibashi-dori', via: [[-212, -170], [-228, -8], [-245, 110]], cls: 'o' },
    ],
  },
  ginza: {
    name: 'Ginza', origin: [-45, 32], // the four corners
    streets: [
      { id: 'chuo', name: 'Chuo-dori', via: [[190, -240], [120, -160], [-45, 32], [-215, 235], [-260, 284]], cls: 's', cap: 56, road: 16, pave: [5.7, 6], lanes: 4 },
      { id: 'harumi', name: 'Harumi-dori', via: [[-195, -105], [-45, 32], [120, 190]], cls: 's', cap: 56, road: 24, pave: [7.4, 6], lanes: 7 },
      { id: 'namiki', name: 'Namiki-dori', via: [[20, -262], [-143, -65], [-227, 41]], cls: 's', cap: 56 },
      { id: 'suzuran', name: 'Suzuran-dori', via: [[-87, -3], [-190, 118], [-337, 296]], cls: 's', cap: 56, road: 5.2, pave: [2, 2], lanes: 1, how: 'guess' },
      { id: 'gas', name: 'Gasu-to-dori', via: [[244, -382], [80, -190], [-81, -13]], cls: 's', cap: 56, road: 5.2, pave: [2.1, 2.1], lanes: 1, how: 'guess' },
      { id: 'miyuki', name: 'Miyuki-dori', via: [[-339, -46], [-235, 42], [-130, 133], [30, 280], [161, 430]], cls: 's', cap: 56 },
      { id: 'matsuya', name: 'Matsuya-dori', via: [[-65, -150], [35, -62], [230, 98]], cls: 's', cap: 56 },
    ],
  },
  tower: {
    name: 'The Tower hill', origin: [16, -9], // the middle of the Tower's four feet
    streets: [
      { id: 'towerst', name: 'Tokyo Tower-dori', via: [[-202, -151], [-90, -133], [50, -45], [167, 7]], cls: 'o', road: 11, pave: [3, 3], lanes: 2, how: 'guess' },
      { id: 'sakurada', name: 'Sakurada-dori', via: [[-178, -255], [-206, -140], [-140, 50], [-60, 240]], cls: 'o' },
      { id: 'park', name: 'The park road east of the hill', via: [[330, -151], [215, -140], [163, 10], [120, 120], [55, 290]], cls: 'o', road: 17, pave: [3.5, 3.5], lanes: 4 },
      { id: 'foot', name: 'The road round the foot of the hill', via: [[100, -20], [37, 65], [63, 190]], cls: 't', road: 8, pave: [2, 2], lanes: 2, how: 'guess' },
      { id: 'parkside', name: 'Lane behind Sakurada-dori', via: [[-154, 10], [-121, 8], [-98, 57], [-55, 145], [-20, 215]], cls: 'h', road: 6, pave: [1.5, 1.5], lanes: 1, how: 'guess' },
      { id: 'back', name: 'Streets of old homes to the west', via: [[-222, 168], [-265, 260]], cls: 'h' },
    ],
  },
  hamazaki: {
    name: 'Hamazaki junction', origin: [285, 170], // where the three expressways meet
    streets: [
      { id: 'kaigan', name: 'Kaigan-dori under the expressway', via: [[262, -449], [277, -380], [285, -300], [288, -150], [288, 100]], line: 1, cls: 'o', road: 43, lanes: 6 },
      { id: 'keihin', name: 'Daiichi Keihin', via: [[-206, -240], [-225, -100], [-262, 150], [-275, 250]], cls: 'o' },
      { id: 'under', name: 'Side street beside the ring', via: [[-400, 78], [-250, 108], [-55, 133]], cls: 'o' },
    ],
  },
  daikoku: { name: 'Daikoku', origin: [75, -88], streets: [] }, // the middle of the car park
};
