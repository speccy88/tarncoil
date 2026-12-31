// Bass, four close upper voices. Intervals are semitones above the
// regional minor tonic, with bass notes voiced independently below.
export const chords = {
 m: [0, 3,7,10,14],      // i9
 u: [0, 5,7,10,15],      // i11
 p: [0, 0,7,14,19],      // open fifths
 e: [0, 3,7,12,14],      // minor add9
 t: [0, 3,7,9,14],       // Dorian 6/9
 f: [-7, 3,7,8,12],      // iv9
 g: [-7, 5,8,12,15],
 d: [-7, 4,7,9,12],      // IVmaj9
 b: [-4, 3,7,10,12],     // bVImaj9
 l: [-4, 2,7,10,15],     // bVImaj9 #11
 j: [3, 5,7,10,14],      // bIIImaj9
 r: [-2, 3,5,7,10],      // bIII over bVII
 w: [-2, 2,5,7,12],      // bVII6/9
 n: [-2, 3,5,10,12],     // bVII sus4
 v: [-5, 2,5,10,14],     // v7
 a: [-5, 2,5,9,12],      // V9 sus4
 h: [2, 5,8,12,15],      // ii half diminished
 x: [0, 1,5,7,12],       // bII over pedal
 k: [1, 5,8,12,15],      // bII maj9
 z: [0, 0,7,12,19]
}

// Two related four-bar phrases per place. A bar contains its chord and
// (quarter-note position, melody interval above the upper tonic) pairs.
// Explicit pickups, rests and held notes give each melody its own contour.
export const themes=[
 {name:'Menu',root:50,bpm:67,beats:4,lead:'felt',reply:'air',beat:'lazy',space:.34,lines:[
  ['m',.5,7,1.33,10,2,14,3.5,12],['l',.5,7,2,3],['j',1,5,1.5,7,2.5,2],['w',.5,0,3,-2],
  ['f',.5,3,1.5,7,2,8],['m',.5,7,2,3,3,2],['b',1,0,2.5,-5],['n',1,-2,3.5,2]
 ]},
 {name:'Willow Basin',root:50,bpm:72,beats:4,lead:'keys',reply:'nylon',beat:'lazy',space:.27,lines:[
  ['m',.5,7,1.5,10,2,14,3.5,10],['b',0,7,2.5,3],['j',.5,5,1.5,7,2,10],['w',1,2,2.5,0],
  ['f',0,0,1.5,3,2,7,3.5,8],['l',.5,7,2,3,3,2],['u',.5,-2,1.5,0,3,5],['v',1,2,3.5,-2]
 ]},
 {name:'Flywheel Mills',root:45,bpm:78,beats:4,lead:'wire',reply:'keys',beat:'press',space:.33,lines:[
  ['p',0,12,.75,7,2.5,2],['x',1,1,1.75,5,3,7],['b',.5,7,1,3,3,0],['v',1.5,-2,2,2],
  ['m',.5,10,1,7,2.75,3],['h',0,5,.75,8,2.5,3],['g',1,0,2.75,5],['x',.5,1,1,0]
 ]},
 {name:'Cinder Viaduct',root:48,bpm:74,beats:3,lead:'nylon',reply:'wire',beat:'waltz',space:.42,lines:[
  ['e',0,3,1,7,1.5,12],['j',.5,14,2,10],['l',0,7,1.5,2],['n',.5,3,1,0],
  ['g',.5,0,1,5,2,8],['m',0,10,1,7,2,3],['w',.5,5,1.5,2],['p',1,0]
 ]},
 {name:'Kite Moorings',root:53,bpm:60,beats:4,lead:'air',reply:'glass',beat:'tide',space:.55,lines:[
  ['t',.5,9,1.5,7,3,2],['j',1,5,3.5,7],['d',0,9,1.5,12,3,7],['p',1,2],
  ['r',0,-2,2,3,2.5,7],['m',1,10,2.5,7],['a',0,5,2,2],['t',.5,3,2,0]
 ]},
 {name:'Sluiceworks',root:43,bpm:62,beats:5,lead:'glass',reply:'wire',beat:'drip',space:.54,lines:[
  ['p',.5,14,1,7,3,0],['k',1.5,1,3.5,8],['f',0,7,2,3,2.5,0],['x',1,1,4,0],
  ['u',.5,10,1,5,3,7],['b',1.5,3,4,0],['h',0,5,.5,8,3,12],['v',1,10,3.5,2]
 ]},
 {name:'Tin Bogs',root:46,bpm:76,beats:4,lead:'nylon',reply:'keys',beat:'skip',space:.22,lines:[
  ['m',.75,3,1.5,2,2,0,3.5,-2],['r',.5,3,1.5,7,3,5],['f',0,3,1.75,0,3,-4],['v',.75,-2,2,2],
  ['b',.5,3,1,7,2.75,10],['m',0,7,1.75,3,3,2],['w',.5,0,1.5,5,2,2],['n',.75,0,2.5,-2]
 ]},
 {name:'Saltwind Bay',root:51,bpm:57,beats:3,lead:'air',reply:'keys',beat:'waltz',space:.47,lines:[
  ['j',.5,7,2,10],['w',0,12,1.5,7],['m',.5,3,1.5,2],['b',1,0],
  ['f',0,0,1,3,2,7],['l',0,10,1.5,7],['j',.5,5,2,2],['u',0,0]
 ]},
 {name:'Bell Abbey',root:44,bpm:52,beats:4,lead:'felt',reply:'air',beat:'hush',space:.58,lines:[
  ['z',0,12,2,7],['k',1.5,8,3,5],['x',.5,1,2.5,0],['p',1,-5],
  ['g',1,5,2.5,8],['b',.5,7,2,3],['k',0,1,2.5,5,3,1],['z',1,0]
 ]},
 {name:'Cloud Scaffold',root:48,bpm:69,beats:5,lead:'air',reply:'nylon',beat:'drip',space:.48,lines:[
  ['p',0,7,1.5,12,3,14],['l',1,10,2,7,4,3],['f',0,5,2.5,8,3,7],['n',1,0,3.5,-2],
  ['m',.5,3,1.5,10,3,7],['v',1,5,2.5,2],['h',0,8,1.5,5,3,3],['p',1,2,3,0]
 ]},
 {name:'Helix Engine',root:49,bpm:81,beats:4,lead:'glass',reply:'wire',beat:'press',space:.41,lines:[
  ['t',0,2,.75,7,1.5,9,2.25,14,3,12],['d',0,9,.75,7,2,4],['j',.5,5,1.25,10,2,14,3,7],['a',.5,9,2,2],
  ['p',0,7,.75,12,1.5,14,3,19],['t',0,15,1,14,1.75,9],['r',0,10,1.5,5,2.25,3],['w',0,2,1.5,0]
 ]},
 {name:'Saffron Flats',root:50,bpm:64,beats:4,lead:'nylon',reply:'felt',beat:'lazy',space:.32,lines:[
  ['b',0,0,1,3,1.5,7,3,10],['j',.5,7,2,5,3.5,2],['u',0,3,1,0,2.5,-2],['n',.5,-2,2,-5],
  ['f',.5,3,1.5,7,2,8,3,12],['b',1,10,2,7],['m',0,3,.5,2,1.5,0],['w',0,-2,2.5,2]
 ]},
 {name:'Basalt Galleries',root:41,bpm:50,beats:4,lead:'wire',reply:'felt',beat:'hush',space:.56,lines:[
  ['p',.5,14,2.5,7],['x',.5,13,3,5],['f',1,8,2.5,3],['z',0,0],
  ['b',.5,7,2,10,3,12],['k',0,8,1.5,5],['x',1,1,2.5,0],['z',.5,-5]
 ]},
 // The spillway follows a trickling descending figure. A higher answer
 // changes it to a sixth in the second half.
 {name:'Orchard Spillway',root:52,bpm:73,beats:4,lead:'seedHarp',reply:'felt',beat:'spray',space:.39,lines:[
  ['t',.25,14,.75,12,1.5,9,3,7],['d',1,4,2.25,7,3.5,9],['j',0,10,1.5,7,2,5],['w',.5,2,3,0],
  ['d',.25,16,.75,14,1.5,9,3,7],['m',1,3,1.75,7,3,10],['a',0,9,1.5,5,2.5,2],['t',.5,3,2.5,7]
 ]},
 // Six slow beats grouped 3+3. Bowed glass swells on the long notes.
 {name:'Glass Coast',root:49,bpm:69,beats:6,lead:'seaGlass',reply:'air',beat:'swell',space:.62,lines:[
  ['p',.5,7,3,14],['l',1,10,2,7,4.5,3],['f',.5,8,3,7],['u',1,5,4,0],
  ['j',.5,10,3,17],['w',1,14,2,12,4.5,7],['m',0,10,2,7,4,3],['p',1,2,3.5,0]
 ]},
 // A clipped, syncopated pickup over alternate kick patterns.
 {name:'Magnetic Rail',root:46,bpm:84,beats:4,lead:'railTine',reply:'nylon',beat:'freight',space:.24,lines:[
  ['m',0,3,.75,7,1.5,10,3.25,7],['r',0,5,1.75,3,2.5,-2],['l',.75,2,1.5,7,3,10],['v',0,5,1,2,2.75,-2],
  ['b',0,3,.75,7,1.5,12,3.25,10],['j',0,7,1.75,5,2.5,2],['u',.75,5,1.5,3,3,0],['w',.25,-2,1.75,2,3.5,0]
 ]},
 // Uneven five-beat cycle, low replies between the bronze strikes.
 {name:'Hollow Foundry',root:42,bpm:68,beats:5,lead:'bronze',reply:'wire',beat:'cast',space:.48,lines:[
  ['z',0,0,2,-5,3.75,7],['k',.5,8,2,5,4,1],['x',1,7,2.5,5],['p',0,2,3,0],
  ['g',0,5,2,0,3.75,8],['b',.5,10,2,7,4,3],['h',1,8,2.5,5,4,2],['x',0,1,3,0]
 ]},
 {name:'Aurora Spires',root:54,bpm:58,beats:3,lead:'frostFlute',reply:'glass',beat:'waltz',space:.66,lines:[
  ['p',.5,2,1,7],['t',0,9,1.75,14],['j',.5,10,2,7],['r',0,5],
  ['d',.5,4,1,9],['p',0,12,1.75,14],['w',.5,7,1.5,5,2,2],['t',.5,0]
 ]},
 // The second phrase mirrors the first around its small central step.
 {name:'Mirror Marsh',root:47,bpm:61,beats:4,lead:'bogOcarina',reply:'keys',beat:'tide',space:.52,lines:[
  ['b',.5,3,1.5,7,3,10],['l',.25,7,2,3],['g',.5,5,1.5,8,3,12],['n',1,10,2.75,5],
  ['v',.5,7,1.5,5,3,2],['m',.25,3,2,7],['w',.5,5,1.5,2,3,-2],['e',1,0,2.75,3]
 ]},
 {name:'Signal Abyss',root:43,bpm:77,beats:4,lead:'pulseEcho',reply:'glass',beat:'beacon',space:.63,lines:[
  ['p',0,14,.5,14,2.75,7],['x',.5,13,1,13,3,5],['f',0,12,.5,12,2.75,3],['z',1,0],
  ['m',0,10,.5,10,2.75,3],['h',.5,8,1,8,3,2],['k',0,5,.5,5,2,1,3.5,8],['z',1,7,3,0]
 ]},
 {name:'Ivory Catacombs',root:40,bpm:52,beats:4,lead:'ossuary',reply:'felt',beat:'hush',space:.7,lines:[
  ['g',1,12,2.5,8],['k',.5,5,3,1],['p',1,2],['b',.5,3,2.5,0],
  ['f',1,7,2.5,3],['x',.5,1,3,5],['k',1,8,2,1],['z',.5,0]
 ]},
 {name:'Shelter',root:50,bpm:56,beats:3,lead:'felt',reply:'keys',beat:'waltz',space:.18,lines:[
  ['b',.5,7,1.5,3],['j',0,2,1,5,2,7],['m',0,3,1.5,2],['u',1,0],
  ['f',0,0,1.5,3,2,5],['b',.5,7,2,3],['w',0,2,1.5,-2],['e',.5,0]
 ]}
]

import {passages} from './subscores.js'
export const shelterScene=themes.length-1
// String IDs select a subregion independently
// of the displayed language, room number, or the region's position in the map.
export const themeFor=scene=>typeof scene==='string'?passages[scene]:themes[scene]
export function sceneFor({sheltered,region,subregionId}){
 if(sheltered)return shelterScene
 return region>=0&&Object.hasOwn(passages,subregionId)?subregionId:region+1
}
