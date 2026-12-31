// All authored coordinates are feet on a walkable surface. Long masonry runs
// leave 23–24 pixels below the supports for the small, sheltered routes.
export default {
  FM: [
    {
      // A paired production line. The overhead passage is low on the right,
      // while two separate runs under the machines lead into the lift shaft.
      name: 'Transfer Gantry',
      solid: [
        [0,450,960,90],[0,0,45,450],[930,0,30,450],
        [45,195,330,96],[490,195,440,96],[190,291,105,135],
        [660,0,159,171],[524,356,211,70],[45,104,145,38]
      ],
      ledges: [[375,195,115,9],[190,104,310,7],[321,356,203,8],[735,356,138,8]],
      poles: [[231,86,195],[437,177,450],[799,338,450]],
      exits: [[86,450,'left'],[888,195,'right']],
      pipes: [[[335,450,'left'],[265,450],[265,243],[113,243],[113,195,'down']]],
      fruits: [[837,356],[562,195]], pearl: [114,104]
    },
    {
      // The shelter sits inside the pump casing, through a narrow inspection
      // gap. Climb the central pole for the overhead discharge pipe.
      name: 'Pump House',
      solid: [
        [0,303,229,237],[0,0,53,303],[53,0,62,112],
        [229,465,323,75],[552,384,408,156],[352,260,99,181],
        [624,145,336,80],[646,225,68,135],[872,225,88,159],
        [932,0,28,145]
      ],
      ledges: [[94,180,138,11],[229,380,123,8],[229,260,123,8],[430,145,194,10]],
      poles: [[211,162,303],[280,242,465],[504,127,465]],
      exits: [[95,303,'left'],[891,145,'right']],
      pipes: [[[166,303,'down'],[166,499],[594,499],[594,384,'down']]],
      fruits: [[131,180]], shelter: [805,384,'right']
    },
    {
      // The central valve assembly has three crossings. The lower one
      // opens into the waste outlet, the middle one into the return duct.
      name: 'Valve Junction',
      solid: [
        [0,477,960,63],[0,0,49,477],[930,0,30,477],
        [49,132,114,67],[325,132,313,77],[325,209,96,57],[540,209,98,57],
        [325,290,313,49],[325,339,112,114],[530,339,108,114],
        [790,290,140,72],[805,0,125,131]
      ],
      ledges: [[163,132,162,7],[145,290,180,8],[638,290,152,8],[638,132,99,7]],
      poles: [[192,114,477],[695,114,477],[750,272,477]],
      exits: [[91,477,'left'],[888,290,'right'],[92,132,'left'],[483,477,'down']],
      pipes: [[[269,477,'right'],[384,477],[384,320],[479,320],[479,290,'down']]],
      fruits: [[552,132]]
    },
    {
      // Alternate between the bottoms of the hanging baffles and the crown
      // of the middle chimney. The left return bypasses the narrowest shaft.
      name: 'Exhaust Stacks',
      solid: [
        [0,466,960,74],[0,0,54,466],[190,0,112,443],[400,160,137,306],
        [635,0,110,226],[635,250,110,76],[845,127,115,78],[930,205,30,261],
        [868,0,92,48]
      ],
      ledges: [[54,233,136,10],[302,160,98,8],[537,160,98,8],[537,250,98,8],
        [745,250,100,8],[537,370,308,9],[745,127,100,10]],
      poles: [[150,215,466],[349,142,466],[595,142,466],[793,109,466]],
      exits: [[97,466,'left'],[890,127,'up']],
      pipes: [[[95,233,'right'],[246,233],[246,192],[483,192],[483,160,'down']]],
      fruits: [[693,370]]
    }
  ],
  BA: [
    {
      // The gate is passable through the dry gallery or by diving beneath
      // the stonework. A passage in the roof of the gallery reaches the loft.
      name: 'Flooded Gatehouse',
      solid: [
        [0,518,960,22],[0,0,37,518],[923,0,37,518],
        [37,371,202,147],[730,371,193,147],[334,0,261,195],
        [334,282,261,149],[37,0,118,72],[779,0,144,141],
        [130,163,111,45],[780,282,143,35]
      ],
      ledges: [[241,163,93,8],[186,282,148,10],[595,282,185,9]],
      poles: [[277,145,518],[680,264,518]], water: 394,
      exits: [[870,371,'right'],[82,371,'left']],
      pipes: [[[548,282,'up'],[548,114],[308,114],[308,163,'up']]],
      fruits: [[421,282]], pearl: [175,163]
    },
    {
      // Two low arcades surround a raised stone plinth. The two broken
      // balconies can be reached by the outer poles or from the plinth.
      name: 'Inner Cloister',
      solid: [
        [0,456,960,84],[0,0,44,456],[916,0,44,456],
        [44,0,206,96],[710,0,206,96],[429,0,102,168],
        [44,220,69,40],[190,220,151,40],[619,220,141,40],[832,220,84,40],[196,260,84,173],[667,260,84,173],
        [408,317,144,139]
      ],
      ledges: [[113,220,77,8],[760,220,72,8],[341,220,72,8],[547,220,72,8],[353,317,55,11],[552,317,55,11]],
      poles: [[151,202,456],[378,299,456],[582,299,456],[786,202,456]],
      exits: [[92,456,'left'],[866,220,'right']],
      pipes: [[[316,456,'left'],[236,456],[236,255],[96,255],[96,220,'down']]],
      fruits: [[622,456]], shelter: [480,317,'down']
    },
    {
      // Cross both narrow stone screens at mid-height, or use the paired
      // conduits to move between the crypts and the belfry.
      name: 'Bell Tower',
      solid: [
        [0,466,960,74],[0,0,56,466],[904,0,56,466],
        [300,0,93,330],[566,0,94,330],[300,353,93,113],[566,353,94,113],
        [56,0,158,139],[743,0,161,207],[56,252,115,47],[801,353,103,45],
        [436,0,77,49]
      ],
      ledges: [[171,252,129,8],[171,353,129,10],[393,353,173,7],
        [660,353,141,10],[393,229,173,8],[393,120,173,10]],
      poles: [[257,234,466],[434,102,466],[759,335,466]],
      exits: [[856,353,'right'],[108,252,'left'],[515,120,'up']],
      pipes: [
        [[722,466,'left'],[618,466],[618,229],[522,229,'right']],
        [[191,466,'down'],[191,507],[508,507],[508,466,'down']]
      ],
      fruits: [[111,466]]
    },
    {
      // Tall cabinets give the player a high route across exposed tops,
      // with a sheltered route under their bases and hollows between them.
      name: 'Sunken Chancel',
      solid: [
        [0,460,960,80],[0,338,24,122],[936,335,24,125],
        [103,273,141,164],[325,213,130,224],[547,265,109,172],[742,203,122,234],
        [134,194,110,79],[380,139,75,74],[565,192,54,73],[742,139,56,64]
      ],
      ledges: [[62,273,41,8],[255,213,70,9],[656,203,86,7],[455,265,92,6]],
      poles: [[82,255,460],[282,195,460],[696,185,460]],
      exits: [[53,460,'left'],[903,460,'right']],
      pipes: [[[501,460,'left'],[413,460],[413,245],[350,245],[350,213,'down']]],
      fruits: [[830,203]]
    }
  ],
  BG: [
    {
      // A drop from the fields to a buried rail line. The narrow space
      // beneath the cantilever conceals a recess behind the old cut.
      name: 'Rail Cut',
      solid: [
        [0,457,960,83],[0,0,37,457],[37,133,247,97],[181,230,103,204],
        [390,0,228,227],[390,315,228,39],[663,292,101,142],
        [764,0,196,209],[929,209,31,248]
      ],
      ledges: [[284,133,106,9],[284,315,106,8],[618,315,45,9],[764,292,77,7]],
      poles: [[333,115,457],[639,297,457],[798,274,457]],
      exits: [[92,133,'left'],[902,457,'right']],
      pipes: [[[566,457,'down'],[566,501],[834,501],[834,457,'down']]],
      fruits: [[476,315]], pearl: [98,457]
    },
    {
      // Two long train carcasses. Climb the uncoupled ends, pass through
      // the upper car to reach the shelter, or use the lower service tube.
      name: 'Carriage Yard',
      solid: [
        [0,477,960,63],[0,0,960,48],[0,48,41,429],[916,48,44,429],
        [41,129,640,38],[41,237,156,39],[263,237,436,39],
        [412,167,98,47],[371,276,98,65],[263,365,653,42],[521,407,164,47],
        [807,134,109,85]
      ],
      ledges: [[173,365,90,8],[197,237,66,8],[699,237,108,10],[681,134,126,9]],
      poles: [[230,219,477],[748,116,365]],
      exits: [[105,477,'left'],[865,134,'right']],
      pipes: [[[860,477,'right'],[939,477],[939,365],[825,365,'right']]],
      fruits: [[621,237],[318,365]], shelter: [121,237,'down']
    },
    {
      // A dry crawl runs above a flooded bypass. The two submerged ends
      // lead to separate regions. Each pool has its own ascent rod.
      name: 'Carbon Sluice',
      solid: [
        [0,518,960,22],[0,0,52,518],[908,0,52,518],
        [52,301,218,92],[728,322,180,41],[371,260,251,199],
        [236,0,122,188],[371,0,251,237],[634,0,89,182],
        [52,473,168,45],[752,473,156,45],[52,0,111,119],[797,0,111,185]
      ],
      ledges: [[268,260,103,9],[622,260,105,9]],
      poles: [[334,242,518],[674,242,518]], water: 355,
      exits: [[92,301,'left'],[862,322,'right'],[119,473,'left'],[849,473,'right']],
      pipes: [[[286,260,'down'],[286,318],[708,318],[708,260,'down']]],
      fruits: []
    },
    {
      // The upper lintel covers a vaulted chamber. Both outside passages
      // descend to the altar; a bent return passage emerges on the lintel.
      name: 'Ochre Strand',
      solid: [
        [0,0,960,41],[0,41,52,366],[908,41,52,366],
        [281,139,398,96],[52,407,298,133],[610,407,298,133],[350,465,260,75],
        [281,235,61,149],[618,235,61,149],[342,235,276,47],
        [52,226,69,101],[839,226,69,101],[417,414,126,51]
      ],
      ledges: [[179,139,102,8],[679,139,102,8],[121,226,99,8],[740,226,99,8],
        [132,318,149,9],[679,318,149,9]],
      poles: [[190,121,407],[770,121,407]],
      exits: [[480,139,'up']],
      pipes: [[[384,465,'left'],[310,465],[310,193],[371,193],[371,139,'down']]],
      fruits: [[811,318]], relic: [480,414]
    }
  ]
}
