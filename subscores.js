// A bespoke eight-bar head and response for each passage. The bar notation
// is shared with themes.js. Negative pitches extend a line below its tonic.
export const passages={
 // Widely spaced ascending fourths, leaving the last beat open for the pipe.
 hoist:{name:'Hoist Spine',root:43,bpm:66,beats:5,lead:'suspension',reply:'nylon',beat:'climb',space:.44,lines:[
  ['p',.5,-5,2,0,3.5,5],['f',.5,3,2,8,3.5,7],['b',1,0,1.75,3,3,10],['u',.5,7,2.5,5],
  ['g',.5,0,2,5,3.5,8],['l',.5,7,2,10,3.75,14],['j',1,12,2,10,2.75,7],['p',1.5,2,3,0]
 ]},
 // A mirrored falling figure over a pedal. Deep space between each note.
 rigging:{name:'Cable Pass',root:44,bpm:54,beats:4,lead:'guyWire',reply:'air',beat:'hush',space:.65,lines:[
  ['x',.75,13,1.5,7,3,5],['p',1,2,3,0],['x',.75,1,1.5,7,3,8],['z',1,7],
  ['k',.5,8,1.25,5,2.75,1],['f',.75,0,2,-4],['v',.5,-2,1.25,2,2.75,5],['u',.75,7,2.5,0]
 ]},
 // A brighter ascent above cloud level. Dorian sixth opens the harmony.
 ridge:{name:'Windbreak Ridge',root:50,bpm:71,beats:3,lead:'highReed',reply:'glass',beat:'waltz',space:.48,lines:[
  ['t',.5,2,1,7,2,9],['d',.5,12,2,7],['j',.5,5,1,7,2,10],['w',.25,12,1,14],
  ['d',.5,9,1,12,2,16],['r',.25,15,1.5,10],['a',.5,9,1,5,2,2],['t',.5,3,1.75,0]
 ]},
 // Bare minor seconds and a low, dampened wooden strike.
 cloister:{name:'Sunken Cloister',root:42,bpm:49,beats:4,lead:'hollowBone',reply:'felt',beat:'hush',space:.58,lines:[
  ['z',.5,0,.875,1,2,0],['x',1.5,-5],['k',.5,1,.875,5,2,1],['p',1,0],
  ['g',1,8,1.375,7,2.5,5],['h',.5,2,2.75,3],['x',.5,1,.875,0,2,1],['z',1.5,-5,3.5,0]
 ]},
 // Alternating 3+2 and 2+3 pump strokes in the accompaniment.
 charcoal:{name:'Charcoal Beds',root:45,bpm:74,beats:5,lead:'reservoir',reply:'wire',beat:'drip',space:.46,lines:[
  ['m',.5,7,1,2,2.5,3,4,0],['v',1,-2,2,2,3.5,5],['h',.5,8,1,5,2.5,2,4,3],['g',1,0,3.5,-5],
  ['f',.5,3,1,7,2.5,8,4,12],['k',1,8,2,5,3.5,1],['p',.5,0,1,2,2.5,7,4,2],['x',1.5,1,3.5,0]
 ]},
 // Long, breath-like organ tones above the lowest pedal, almost no drums.
 wells:{name:'Amber Wells',root:40,bpm:47,beats:4,lead:'voidChoir',reply:'bloom',beat:'tide',space:.69,lines:[
  ['z',.5,7],['b',1,8,3,12],['g',.5,15,2.5,12],['p',1,7],
  ['l',1,14,3,10],['f',.5,8,2.5,7],['u',1,5,3,2],['z',.5,0]
 ]},
 // Spaced pairs of short radio notes. The second half answers an octave up.
 aerial:{name:'Radio Crown',root:51,bpm:79,beats:4,lead:'receiver',reply:'air',beat:'beacon',space:.53,lines:[
  ['p',.5,0,.875,7,2.5,2,2.875,7],['t',1,9,2.75,3],['d',.5,4,.875,9,2.5,7,2.875,12],['a',1,9],
  ['u',.5,12,.875,7,2.5,14,2.875,7],['j',1,10,2.75,5],['r',.5,3,.875,10,2.5,7,2.875,5],['p',1,2,3,0]
 ]},
 // Broken lullaby in three, with high piano overtones reflected in water.
 lagoon:{name:'Tidal Laboratory',root:53,bpm:56,beats:3,lead:'porcelain',reply:'felt',beat:'waltz',space:.5,lines:[
  ['j',.5,7,1,10,2,14],['r',0,12,1.5,7],['b',.5,3,1,7,2,10],['w',0,5,1.5,2],
  ['m',.5,3,1,7,2,12],['g',0,8,1.5,5],['l',.5,7,1,3,2,2],['e',0,0]
 ]},
 // Uneven fragments interrupted by a sudden octave displacement.
 corrosion:{name:'Corroded Lattice',root:42,bpm:83,beats:5,lead:'fracture',reply:'wire',beat:'fault',space:.37,lines:[
  ['k',.75,1,1,13,3.25,8,4,5],['x',.5,7,2.5,1,2.75,0],['h',1.25,2,1.5,8,3.5,3],['z',.75,0,4,-5],
  ['x',.75,13,1,1,3.25,5,4,7],['v',.5,10,2.5,5,2.75,2],['k',1.25,1,1.5,8,3.5,5],['p',.75,2,4,0]
 ]},
 // A rotating five-note cell displaced over a straight four-beat grid.
 prisms:{name:'Prism Stacks',root:49,bpm:85,beats:4,lead:'prism',reply:'glass',beat:'press',space:.42,lines:[
  ['t',.5,2,1,7,1.5,9,2.25,14,3,12],['d',0,7,.5,9,1.25,14,2,12,3,4],['a',.5,9,1.25,14,2,12,3,2,3.5,7],['p',0,14,.75,12,1.75,2,2.25,7],
  ['r',.5,12,1.5,3,2,7,2.5,10,3.25,14],['j',.5,5,1,7,1.5,10,2.25,14,3,12],['w',0,7,.5,10,1.25,14,2,12,3,2],['t',.5,9,1.25,7,2,2,3,0]
 ]},
 // Interlocking thirds on soft bowed metal, with gaps between each pair.
 ferrite:{name:'Ferrite Archives',root:48,bpm:63,beats:4,lead:'resonator',reply:'nylon',beat:'lazy',space:.55,lines:[
  ['m',.5,3,1.5,7],['l',.25,10,1,14,2.5,7],['j',.5,5,1.5,10],['v',.25,7,1,2,2.5,-2],
  ['b',.5,0,1.5,3],['g',.25,5,1,8,2.5,12],['w',.5,10,1.5,5],['u',.25,2,1,0,2.5,7]
 ]},
 // Two interleaved pulse trains trade short accents with the bass.
 switchboard:{name:'Switchboard',root:46,bpm:88,beats:4,lead:'relay',reply:'keys',beat:'skip',space:.29,lines:[
  ['e',.5,0,1.25,7,2,3,2.75,7,3.5,2],['w',.25,-2,1,5,2.5,2],['t',.5,0,1.25,9,2,3,2.75,7,3.5,9],['d',.25,12,1,4,2.5,9],
  ['r',.5,10,1.25,3,2,5,2.75,7,3.5,3],['a',.25,2,1,9,2.5,5],['v',.5,-2,1.25,2,2,5,2.75,7,3.5,10],['p',.25,7,1,2,2.5,0]
 ]}
}
