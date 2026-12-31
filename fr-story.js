// Translate only the presentation layer. Room names, keeper links, form
// identifiers, inventory keys and journal entries retain their save IDs.
const phrases={
  // Field records, voices and beacon controls.
  'Your little sister Fern blinks her lantern twice. It means “I’m here.”':'Ta petite sœur Fern fait clignoter sa lanterne deux fois. Ça veut dire « Je suis là ».',
  'The beacon fails. Your lift stalls across the canal from her tower.':'La balise s’éteint. Ta nacelle s’immobilise de l’autre côté du canal, loin de sa tour.',
  'You hear Fern calling below. Then her lantern blinks twice, high above you.':'Tu entends Fern t’appeler en bas. Tout là-haut, sa lanterne clignote deux fois.',
  'The dark has learned her voice. Find the six tools and relight the crossing.':'La nuit a appris à imiter sa voix. Trouve les six outils pour rallumer la passerelle.',
  'Fern’s signal':'Le signal de Fern',
  'Fern taught us to blink twice before opening a hatch. The dark can copy a voice. It can’t make light.':'Fern nous a appris à faire deux signaux avant d’ouvrir. La nuit imite les voix, mais elle ne produit aucune lumière.',
  'A burnt fuse':'Un fusible brûlé',
  'I tried lighting the bridge and the seed beds together. Every lamp blew. Someone must take turns at the switch.':'J’ai voulu éclairer le pont et les semis en même temps. Toutes les lampes ont sauté. Il faut alterner les circuits.',
  'Chalk on the rail':'À la craie sur la rambarde',
  'Fern drew a sun here. Below it she wrote, “You promised to walk me home.”':'Fern a dessiné un soleil ici. En dessous, elle a écrit « Tu avais promis de me ramener à la maison. »',
  'Beacon instructions':'Mode d’emploi de la balise',
  'The Helix Engine holds a spare timing beacon. Swim through all three rings at Amber Wells to wake it.':'Il reste une balise au Moteur hélicoïdal. Pour l’activer, nage à travers les trois anneaux des Puits d’ambre.',
  'The last shift':'La dernière équipe',
  'We heard the night crew singing in the east pipe. All five were asleep beside me in the cabin.':'Des voix chantaient dans le tuyau est. C’était l’équipe de nuit. Ses cinq membres dormaient à côté de moi dans l’abri.',
  'Found in a coat':'Dans la poche d’un manteau',
  'Two mittens and a key. The brass was warm, but the wool broke like glass. Seal the door before nightfall.':'Deux mitaines et une clé. Le laiton était tiède, mais la laine s’est brisée comme du verre. Ferme la porte avant la nuit.',
  'Brine’s log':'Carnet de Brine',
  'A voice under my boat begged for a rope. I lowered a lamp instead. The water went quiet.':'Sous ma barque, quelqu’un réclamait une corde. J’ai descendu une lampe. Le silence est revenu.',
  'A note from Latch':'Un mot de Latch',
  'I wired every cabin to answer Fern’s lamp. If you see two flashes through the trees, head for them.':'J’ai relié les abris à la lanterne de Fern. Si tu vois deux lueurs entre les arbres, suis-les.',
  'The cold front':'Le front froid',
  'The dark comes up through the shafts first. By the time the sky goes black, only sealed cabins still hold heat.':'Le froid remonte d’abord par les puits. Quand le ciel devient noir, seuls les abris fermés gardent leur chaleur.',
  'Sedge’s calculations':'Les calculs de Sedge',
  'Two linked keepers can share the beacon between circuits. Any three station records give me the same timing.':'Deux gardiens reliés peuvent alterner les circuits. Les relevés de trois bornes me donnent le même rythme.',
  'Lantern seeds':'Les graines de lanterne',
  'Our shelter lamps grow from these seeds. Without a night under warm light, the last tray won’t sprout.':'Ces graines donnent les lampes de nos abris. Sans une nuit à la lumière, le dernier plateau ne germera pas.',
  'A message from the tower':'Un mot de la tour',
  '“If you only have one light, give it to the seeds. I still have oil.” Fern drew two little stars beside her name.':'« Si tu n’as qu’une lampe, garde-la pour les graines. Il me reste de l’huile. » Fern a signé avec deux étoiles.',
  'Lift attendant':'Responsable de la nacelle',
  'Fern is safe in the tower. At night the dark steals your warmth. Seal a cabin before the last light fades.':'Fern est à l’abri dans la tour. La nuit vole ta chaleur. Ferme un abri avant que la lumière disparaisse.',
  'Hear Fern calling from the reeds? That’s the dark. Follow the twin flashes to a cabin. Seal it now!':'Tu entends Fern dans les roseaux ? C’est la nuit qui t’appelle. Suis le double signal jusqu’à un abri et ferme la porte !',
  'My cable is live. The timing beacon from the Helix Engine can light her way home.':'J’ai relié mon câble. La balise du Moteur hélicoïdal peut éclairer son chemin.',
  'I saved the cable for your dive at Amber Wells. Push off it to swim farther with each burst.':'J’ai gardé le câble pour ta plongée aux Puits d’ambre. Prends appui dessus pour aller plus loin à chaque poussée.',
  'Link the lift cable':'Relier le câble',
  'Save it for the dive':'Garder le câble pour plonger',
  'Longer bursts':'Poussées plus longues',
  'Tide surveyor':'Spécialiste des marées',
  'The dark called in my mother’s voice last night. She’s been gone ten years. Trust the lamps out here.':'Cette nuit, j’ai entendu la voix de ma mère. Elle est morte il y a dix ans. Ici, fie-toi aux lampes.',
  'Don’t answer the voices on the water. No boat will reach you before dark. Seal the nearest cabin.':'Ne réponds pas aux voix sur l’eau. Aucune barque n’arrivera à temps. Réfugie-toi dans l’abri le plus proche.',
  'My tide clock is linked. Two keepers can light both the crossing and the seed beds.':'Mon horloge est reliée. Deux gardiens suffisent pour éclairer la passerelle et les semis.',
  'I’ve closed the intake halfway. The current in Amber Wells is weaker now.':'J’ai fermé la prise d’eau à moitié. Le courant des Puits d’ambre a faibli.',
  'Link the tide clock':'Relier l’horloge',
  'Slow the current':'Ralentir le courant',
  'Weaker current':'Courant plus faible',
  'Signal operator':'Opérateur de signalisation',
  'Only one circuit can run at a time. Link two of us or read three records to alternate both before dawn.':'Un seul circuit à la fois. Relie deux gardiens ou lis trois fiches pour alterner les deux circuits avant l’aube.',
  'The voices are in my receiver already. Even the beacon won’t keep you warm all night. Get inside.':'J’entends déjà les voix dans mon récepteur. Même la balise ne te gardera pas au chaud toute la nuit. Rentre vite.',
  'I’m on the line. Take the beacon through all three rings at Amber Wells. Fern is still signalling.':'Je suis en ligne. Traverse les trois anneaux des Puits d’ambre avec la balise. Fern fait encore des signaux.',
  'I widened the rings at Amber Wells. Swim through each one with the beacon to bring back the light.':'J’ai élargi les anneaux des Puits d’ambre. Traverse-les avec la balise pour rallumer les lampes.',
  'Link the receiver':'Relier le récepteur',
  'Widen the rings':'Élargir les anneaux',
  'Wider rings':'Anneaux élargis',
  'Light the crossing':'Éclairer la passerelle',
  'Fern runs into your arms. Across the canal, the last lantern seeds go cold. You count the lamps you have left.':'Fern court dans tes bras. De l’autre côté du canal, les dernières graines gèlent. Vous comptez les lampes qui restent.',
  'Warm the seeds':'Réchauffer les graines',
  'The seeds sprout. Fern must stay in the tower. When her lantern blinks twice, you answer.':'Les graines germent. Fern doit rester dans la tour. Sa lampe clignote deux fois. Tu lui réponds.',
  'Alternate both circuits':'Alterner les circuits',
  'The bridge and the seed beds take turns glowing. Fern crosses with the first new lantern. This time you walk her home.':'Le pont et les semis brillent tour à tour. Fern traverse avec la première lanterne. Cette fois, tu la ramènes chez vous.',
  'Tap or jump to skip':'Touche l’écran ou saute pour passer',
  'Tap or jump to continue':'Touche l’écran ou saute pour continuer',
  'Tap or jump to finish':'Touche l’écran ou saute pour terminer',
  'Tap a choice or steer and press Jump':'Touche un choix ou sélectionne-le et saute',
  'Read again':'Relire',
  'Read record':'Lire la fiche',
  'Previous':'Choix précédent',
  'Swim through the lit rings':'Nage à travers les anneaux lumineux',
  'Steer to swim    ·    Jump to dash':'Dirige-toi pour nager    ·    Saute pour accélérer',
  'Steer to swim':'Dirige-toi pour nager',
  'Jump to dash':'Saute pour accélérer',
  'Share the beacon':'Partager la lumière',
  'Beacon circuits':'Circuits de la balise',
  'You can light the way home for Fern and keep the lantern seeds alive.':'Tu peux éclairer le chemin de Fern et garder les graines de lanterne en vie.',
  'Guide Fern home or save the seeds. Two linked keepers or three records would let you do both.':'Ramène Fern ou sauve les graines. Pour les deux, il faut deux gardiens reliés ou trois fiches.',
  'Both circuits are ready.':'Les deux circuits sont prêts.',
  'Link two keepers or read three records to light both circuits.':'Relie deux gardiens ou lis trois fiches pour éclairer les deux circuits.',
  'The nursery has light.':'La pépinière est éclairée.',
  'Fern made it home.':'Fern est rentrée.',
  'Fern planted a lantern by every door.':'Fern a planté une lanterne devant chaque porte.',

  // Forms and crafting.
  'Choose a character':'Choisir un personnage',
  'Switch characters':'Changer de personnage',
  'Start mission':'Commencer la mission',
  'Back':'Retour',
  'Embertail':'Embertail',
  'Sail':'Sail','Kito':'Kito','Thimble':'Thimble','Lutra':'Lutra',
  'Sugar glider':'Phalanger volant','Stoat':'Hermine','River otter':'Loutre de rivière',
  'Hold Jump while falling to glide. Steer left or right and release to land.':'Maintiens Saut en tombant pour planer. Dirige-toi à gauche ou à droite et relâche pour atterrir.',
  'Hold Jump for a high spring jump from the ground or a pole. Tap for a shorter hop.':'Maintiens Saut au sol ou sur une perche pour bondir haut. Appuie brièvement pour un petit saut.',
  'Sprint from a standstill and crawl quickly through low passages.':'Démarre au sprint et rampe rapidement dans les passages bas.',
  'Dive for 12 seconds. Press Jump underwater to surge in the direction you steer.':'Plonge pendant 12 secondes. Sous l’eau, appuie sur Saut pour accélérer dans la direction choisie.',
  'Balanced':'Polyvalent',
  'Climb steadily and leap from a crouch. Gather fruit to restore life.':'Grimpe facilement et bondis en partant accroupi. Ramasse des fruits pour regagner des points de vie.',
  'Fibre':'Fibre',
  'Resin':'Résine',
  'Ore':'Minerai',
  'Oil lamp':'Lampe à huile',
  'Salve':'Onguent',
  'Restores one health point.':'Redonne un point de vie.',
  'Thermal wrap':'Couverture thermique',
  'Protects against temperature and spores for 90 seconds.':'Protège des températures extrêmes et des spores pendant 90 secondes.',
  'Flash powder':'Poudre éclair',
  'Disorients nearby hunters and scatters spiders.':'Désoriente les chasseurs proches et disperse les araignées.',
  'Seed cake':'Galette de graines',
  'Field pack':'Sac à dos',
  'Pack':'Sac',
  'Companions':'Compagnons',
  'Journal':'Journal',
  'Free hand':'Main libre',
  'Other hand':'Autre main',
  'Spear':'Lance',
  'Stone':'Pierre',
  'Repeller':'Répulsif',
  'Bait':'Appât',
  'Empty':'Vide',
  'Swap':'Permuter',
  'Drop':'Déposer',
  'Hands swapped.':'Tu as changé de main.',
  'Dropped in shelter. Sleep to save.':'Objet déposé dans l’abri. Dors pour sauvegarder.',
  'Item dropped.':'Objet déposé.',
  'Food':'Nourriture',
  'Health':'Santé',
  'Shelter storage':'Réserve de l’abri',
  'Interact near a dropped object to retrieve it.':'Utilise Interagir près d’un objet au sol pour le reprendre.',
  'Drop items on the floor and sleep to store them in this shelter.':'Dépose des objets au sol, puis dors pour les conserver dans cet abri.',
  'Change':'Changer',
  'Prepare':'Préparer',
  'Bait ready to throw.':'Appât prêt à lancer.',
  'Equipped':'Équipée',
  'Use':'Utiliser',
  'Craft':'Fabriquer',
  'Walk over green fibre, orange resin and blue ore to collect them. Sleep to save your pack. Switch characters in any shelter.':'Passe sur la fibre verte, la résine orange et le minerai bleu pour les ramasser. Dors pour sauvegarder le contenu du sac. Tu peux changer de personnage dans tous les abris.',
  'Hunters':'Chasseurs',
  'This hunter can follow you through passages and defend you.':'Ce chasseur peut te suivre dans les passages et te défendre.',
  'Give this hunter more bait. The marks above it show how much it trusts you.':'Donne encore des appâts à ce chasseur. Les marques au-dessus de lui indiquent sa confiance.',
  'Prepare bait in your pack. Feed the same hunter three times to gain an ally.':'Prépare des appâts dans ton sac. Nourris trois fois le même chasseur pour en faire un allié.',
  'Find the first companion near the lower passage in Broken Viaduct. Approach the nest and use Interact to adopt it.':'Le premier compagnon est près du passage inférieur du Viaduc brisé. Approche-toi du nid et utilise Interagir pour l’adopter.',
  'Carried':'Dans tes bras',
  'Following':'Te suit',
  'Feed':'Nourrir',
  'Release':'Relâcher',
  'Carry':'Porter',
  'Each companion needs a meal per day. Carry them to safety. Fed companions with a bond of three or more warn you of danger.':'Prévois un repas par compagnon chaque jour. Porte-le pour le protéger. Une fois nourri, il te prévient du danger si votre lien atteint trois points.',
  'Look for two more nests in hidden chambers.':'Cherche deux autres nids dans les salles secrètes.',

  // Regional field guide.
  'Field notes':'Notes de terrain',
  'Distant calls can signal a hunter. Take cover under masonry and crouch until hidden.':'Un cri lointain peut signaler un chasseur. Réfugie-toi sous un surplomb et reste accroupi pour te cacher.',
  'Look for a warning glow before steam escapes from pipe seams. Stay clear of a winding electric coil.':'Une lueur annonce les jets de vapeur aux joints des conduits. Éloigne-toi des bobines électriques qui se chargent.',
  'Use solid roofs when vents heat up. Watch the wind before jumping between flues.':'Abrite-toi sous un toit solide quand les conduits chauffent. Observe le vent avant de sauter d’une cheminée à l’autre.',
  'Find shelter in snow. Jump away before the coils tighten.':'Mets-toi à l’abri de la neige. Saute avant que les spirales se resserrent.',
  'Pause in a glowing air pocket to refill your lungs. Jump to shake off a swarm.':'Arrête-toi dans une poche d’air lumineuse pour reprendre ton souffle. Saute pour te débarrasser d’un essaim.',
  'Keep away from the long moving tines. A stolen stone leaves you briefly unarmed.':'Évite les longues dents mobiles. Si on te vole une pierre, tu restes brièvement sans arme.',
  'Use a sailfin in the water for a faster ride. Jump as you reach the surface. Move slowly near reeds.':'Accroche-toi à un voilier pour avancer plus vite dans l’eau. Saute en arrivant à la surface. Avance lentement près des roseaux.',
  'Use a hanging glowbug or craft an oil lamp. A light pulse scatters spiders and temporarily blinds a patrol.':'Attrape une luciole suspendue ou fabrique une lampe à huile. Un éclair disperse les araignées et aveugle brièvement une patrouille.',
  'Catch a silk moth with Use. Reel with Up or Down and jump to release. Watch for poles that move.':'Utilise Interagir pour saisir un papillon de soie. Règle la longueur du fil avec Haut ou Bas et saute pour lâcher prise. Méfie-toi des perches mobiles.',
  'Steer in all directions. Jump to boost. Leave the space between paired terminals when they glow orange.':'Déplace-toi dans toutes les directions. Saute pour accélérer. Écarte-toi des paires de bornes quand elles virent à l’orange.',
  'Use a passing reed walker to cross red grass. Jump to dismount or escape the roots.':'Monte sur un marcheur des roseaux pour traverser les herbes rouges. Saute pour descendre ou échapper aux racines.',
  'Shelter from the spores and look for the lower pumps. Check for a lure before climbing.':'Protège-toi des spores et cherche les pompes du bas. Vérifie qu’il n’y a pas de leurre avant de grimper.',
  'Hunting grounds':'Territoire de chasse',
  'Stored items stay here when you sleep.':'Les objets déposés ici restent dans l’abri pendant ton sommeil.',
  'Hunter positions change while you are away. A red pulse at a pipe warns of a pursuit.':'Les chasseurs se déplacent pendant ton absence. Un voyant rouge qui clignote sur un conduit indique qu’on te poursuit.',
  'Surviving a bite':'Survivre à une morsure',
  'Pull away and tap Jump repeatedly. Throw a stone, spear or bait to loosen the jaws. A repeller can scare off smaller hunters.':'Tire en sens inverse et appuie plusieurs fois sur Sauter. Lance une pierre, une lance ou un appât pour desserrer les mâchoires. Un répulsif peut effrayer les petits chasseurs.',
  'Regional filters':'Filtres régionaux',
  'The blight can spread through a passage when you sleep. Use the pink filter in an affected region to stop it there permanently.':'Le fléau peut traverser un passage pendant ton sommeil. Active le filtre rose dans une région touchée pour l’en débarrasser définitivement.',
  'Current objective':'Objectif actuel',
  'No records yet':'Aucune fiche lue',
  'Speak to the keeper in Reed Nursery and look for illuminated record stations.':'Parle au gardien de la Pépinière de roseaux et cherche les bornes lumineuses pour y lire les fiches.',
  'Discoveries':'Découvertes'
}
export default phrases


const shades={Rose:'rose',Green:'vert',Blue:'bleu',Amber:'ambre',Pale:'pâle',Violet:'violet',Teal:'turquoise'}
const resources={ore:'minerai',fibre:'fibre',resin:'résine'}
const counted=(n,word)=>n+' '+word+(+n>1?'s':'')
const linked=n=>counted(n,'gardien')+' relié'+(+n>1?'s':'')+' sur 3'
const action={used:'Utilisation',crafted:'Fabrication',equipped:'Équipement'}

// Variable texts occur in the HUD, in the backpack, and on canvas.
export function storyFr(s){
 if(Object.hasOwn(phrases,s))return phrases[s]
 let m
 if((m=/^(Latch|Sedge|Brine|Previous|Embertail|Sail|Kito|Thimble|Lutra|Pip|Mica|Lume)\s*·\s*(.*)$/.exec(s))&&Object.hasOwn(phrases,m[2]))return (phrases[m[1]]||m[1])+' · '+phrases[m[2]]
 if((m=/^Talk to (Latch|Sedge|Brine)$/.exec(s)))return 'Parler à '+m[1]
 if((m=/^Adopt (Pip|Mica|Lume)$/.exec(s)))return 'Adopter '+m[1]
 if((m=/^Shared food with (Pip|Mica|Lume)\.$/.exec(s)))return 'Tu as partagé ta nourriture avec '+m[1]+'.'
 if((m=/^(Pip|Mica|Lume) will follow you\. Open your pack to feed or carry them\.$/.exec(s)))return m[1]+' te suit. Ouvre ton sac pour le nourrir ou le porter.'
 if((m=/^(Pip|Mica|Lume) is frightened\. Carry them to safety\.$/.exec(s)))return m[1]+' a peur. Prends-le dans tes bras et mets-le à l’abri.'
 if((m=/^Food (\d\/3)(?: · Bond (\d\/5))?$/.exec(s)))return 'Nourriture '+m[1]+(m[2]?' · Lien '+m[2]:'')
 if((m=/^Bond (\d\/5)$/.exec(s)))return 'Lien '+m[1]
 if((m=/^(\d+) of 12 district records(?:\s*·\s*(.*))?$/.exec(s))){
  const extra=m[2]?storyFr(m[2]):''
  return counted(m[1],'fiche')+' sur 12'+(extra?' · '+extra:'')
 }
 if((m=/^(\d) of 3 keepers linked(?:\. (.+))?$/.exec(s)))return linked(m[1])+(m[2]?'. '+(phrases[m[2]]||m[2]):'')
 if((m=/^(Rose|Green|Blue|Amber|Pale|Violet|Teal) hunter( · \d\/3)?$/.exec(s)))return 'Chasseur '+shades[m[1]]+(m[2]||'')
 if((m=/^(Embertail|Sail|Kito|Thimble|Lutra) selected$/.exec(s)))return 'Personnage choisi · '+phrases[m[1]]
 if((m=/^(Fibre|Resin|Ore) \+(\d+)$/.exec(s)))return phrases[m[1]]+' +'+m[2]
 if((m=/^(Oil lamp|Salve|Thermal wrap|Flash powder|Seed cake) (used|crafted|equipped)\.$/.exec(s)))return action[m[2]]+' · '+phrases[m[1]]
 if((m=/^(Oil lamp|Salve|Thermal wrap|Flash powder|Seed cake) ×(\d+)$/.exec(s)))return phrases[m[1]]+' ×'+m[2]
 if((m=/^(\d+) s left$/.exec(s)))return m[1]+' s restante'+(+m[1]>1?'s':'')
 if(/^(\d+ (fibre|ore|resin))( \+ \d+ (fibre|ore|resin))*( · \d+ s left)?$/.test(s)){
  return s.replace(/(\d+) (fibre|ore|resin)/g,(_,n,key)=>counted(n,resources[key])).replace(/\d+ s left$/,time=>storyFr(time))
 }
 return null
}
