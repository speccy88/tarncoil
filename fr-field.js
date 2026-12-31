// Field messages use the same terms as the controls and the field pack.
// Keep internal inventory IDs in English. Translate only what reaches the UI.
const items={
 stone:'pierre',spear:'lance',repeller:'répulsif',bait:'appât',
 lamp:'lampe à huile',filter:'couverture thermique',salve:'onguent',flare:'poudre éclair',
 resin:'résine',ore:'minerai',fibre:'fibre',empty:'vide','free hand':'main libre'
}
const articles={
 stone:'la pierre',spear:'la lance',repeller:'le répulsif',bait:'l’appât'
}
const upper=s=>s[0].toUpperCase()+s.slice(1)
const captors={
 'azure stag':'Un lucane azur','mantis shrimp':'Une crevette-mante','barb hornet':'Un frelon barbelé','cinder crab':'Un crabe de braise',
 'frost ray':'Une raie de givre','spore bell':'Une méduse à spores','watch drone':'Un drone de garde','bone cricket':'Un grillon d’os',
 'canopy frog':'Une rainette','spindle spider':'Une araignée fileuse','moon moth':'Un papillon-lune','iron coil':'Un mille-pattes cuirassé',
 'spindle crab':'Un crabe-fuseau','filament eel':'Une anguille à filaments','shard kite':'Un milan de verre','shear runner':'Un coureur-cisaille','silt crawler':'Un ver de vase','blister bloom':'Une fleur vésiculeuse','prism shell':'Un nautile de verre','copper weaver':'Une araignée de cuivre',
 'false reed':'Un faux roseau','snarewing':'Une aile piégeuse','coil runner':'Un serpent électrique',
 'red tangle':'Un enchevêtrement de racines rouges','spider colony':'Une colonie d’araignées',
 'rail cutter':'Un coupe-rail','live conductor':'Un câble sous tension','rake colony':'Une colonie de râteaux',
 'bell anemone':'Une anémone clochette','snare reed':'Un roseau piégeur','brine skipper':'Un sauteur des salines',
 dredger:'Une drague',skyhammer:'Un marteau volant',shellback:'Un scarabée cuirassé'
}
const words={
 ...items,
 ...Object.fromEntries(Object.entries(items).map(([k,v])=>[upper(k),upper(v)])),
 ...Object.fromEntries(Object.entries(captors).map(([k,v])=>[upper(k),upper(v.replace(/^Une? /,''))])),
 'Fruit':'Fruit',
 'Fish':'Poisson',
 'Lure':'Leurre',
 'Glow gnat':'Moucheron lumineux',
 'Exposure':'Exposition',
 'Throw bait':'Lancer un appât',
 'Throw to escape':'Lancer un objet pour se libérer',
 'Oil lamp':'Lampe à huile',
 'Thermal wrap':'Couverture thermique',
 'Flash powder':'Poudre éclair',
 'Resin +1':'Résine +1',
 'Initializing':'Initialisation',
 'Interact':'Interagir',
 'Free':'Libre',
 'Ready':'En main',
 'Dropped':'Au sol',
 'Hands full':'Mains pleines',
 'Hands full · drop an item first':'Mains pleines · poser un objet d’abord',
 'Drop an item to free a hand.':'Pose un objet pour libérer une main.',
 'The repeller fell. Carry it to repel smaller hunters.':'Le répulsif est tombé. Garde-le sur toi pour éloigner les petits chasseurs.',
 'Your grip is slipping.':'Ta prise se relâche.',
 'Wait for the coils to cool.':'Attends que les bobines refroidissent.',
 'Swap hands to ready your item.':'Change de main pour utiliser ton objet.',
 'Pick up a stone or spear with Interact.':'Utilise Interagir pour ramasser une pierre ou une lance.',
 'Fish caught. Recover the spear, then collect the bait.':'Poisson attrapé. Récupère la lance, puis l’appât.',
 'The spear bounced. Stun the hunter or aim behind its head.':'La lance a rebondi. Étourdis le chasseur ou vise derrière sa tête.',
 'Jump onto the spear. Interact to pull it free.':'Saute sur la lance. Utilise Interagir pour la retirer.',
 'Jump off the pole to enter':'Sauter de la perche pour entrer',
 'Jump off the pole before entering.':'Saute de la perche avant d’entrer.',
 'Move toward a low opening to crawl automatically.':'Avance vers une ouverture basse pour ramper automatiquement.',
 'Hold down and move sideways to crawl under low ceilings.':'Maintiens Bas et avance pour ramper sous les plafonds bas.',
 'Hold down and move sideways to crawl.':'Maintiens Bas et avance pour ramper.',
 'Push straight up to climb. Lean and jump from the tip.':'Pousse vers le haut pour grimper. Au sommet, penche-toi et saute.',
 'Hold the direction of the arrow or press Interact to enter a pipe.':'Maintiens la direction de la flèche ou touche Interagir pour entrer dans un conduit.',
 'Hold the direction of the arrow or press E to enter a pipe.':'Maintiens la direction de la flèche ou appuie sur E pour entrer dans un conduit.',
 'Tap the item icons to swap hands. Hold to drop.':'Touche les icônes des objets pour changer de main. Maintiens pour déposer.',
 'Q swaps hands. R drops the active item.':'Q pour changer de main. R pour déposer l’objet actif.',
 'Hidden':'Caché',
 'Air':'Air',
 'Explore the remaining regions.':'Explore les régions restantes.',
 'Bring the beacon to Amber Wells in the Basalt Galleries.':'Apporte la balise aux Puits d’ambre dans les Galeries de basalte.',
 'Recover the timing beacon at the Helix Engine.':'Récupère la balise de synchronisation au Moteur hélicoïdal.',
 'Rest at the amber cabin.':'Repose-toi à la cabane ambrée.',
 'Hidden chamber discovered.':'Salle secrète découverte.',
 'Stay crouched in reeds or under an overhang to hide.':'Reste accroupi dans les roseaux ou sous un surplomb pour te cacher.',
 'Three bars mark a passage. Paired arrows mark a shortcut.':'Trois barres indiquent un passage. Deux flèches indiquent un raccourci.',
 'Collect the beacon in this chamber.':'Récupère la balise dans cette salle.',
 'Find the entrance to Amber Wells.':'Trouve l’entrée des Puits d’ambre.',
 'Crawl back through the hatch to leave the shelter.':'Repasse par la trappe en rampant pour quitter l’abri.',
 'Crawl through the hatch and rest inside to seal the door.':'Passe la trappe en rampant et reste immobile à l’intérieur pour fermer la porte.',
 'You are hurt. Find cover or throw a stone to stun the attacker.':'Tu es blessé. Mets-toi à couvert ou lance une pierre pour étourdir ton adversaire.',
 'Leave shelter':'Quitter l’abri',
 'Enter shelter':'Entrer dans l’abri',
 'Beacon recovered':'Balise récupérée',
 'Recover timing beacon':'Récupérer la balise',
 'Enter Amber Wells':'Entrer dans les Puits d’ambre',
 'Dive into Amber Wells again':'Replonger dans les Puits d’ambre',
 'Inspect cracked pipe':'Examiner le conduit fissuré',
 'Unexplored passage':'Passage inexploré',
 'Unexplored region':'Région inexplorée',
 'Take shortcut':'Prendre le raccourci',
 'Crawl through the narrow hatch.':'Rampe par la trappe étroite.',
 'Stand beside a marked pipe to enter.':'Place-toi près d’un conduit marqué pour entrer.',
 'Sleep in a shelter first. Look for an amber cabin.':'Dors d’abord dans un abri. Cherche une cabane ambrée.',
 'This gate needs the timing beacon from the Helix Engine.':'Il faut la balise du Moteur hélicoïdal pour ouvrir cette porte.',
 'You fell between the towers.':'Tu es tombé entre les tours.',
 'You ran out of air.':'Tu as manqué d’air.',
 'Energy cells collected':'Cellules d’énergie recueillies',
 'Sealed':'Abri fermé',
 'Sealing hatch':'Fermeture de la trappe',
 'Stay still to sleep':'Rester immobile pour dormir',
 'Dry season':'Saison sèche',
 'Ice age':'Ère glaciaire',
 'Thaw':'Dégel',
 'Still air':'Air calme',
 'Sand squalls':'Rafales de sable',
 'Snowfall':'Chute de neige',
 'Crosswinds':'Vents de travers',
 'Hot vents':'Évents brûlants',
 'Toxic spores':'Spores toxiques',
 'Tidal current':'Courant de marée',
 'No blight':'Aucun fléau',
 'Early blight':'Début du fléau',
 'Wildlife infected':'Faune contaminée',
 'Heavy blight':'Fléau avancé',
 'Sheltered':'À l’abri',
 'Filtered':'Filtration active',
 'Blight cleared':'Fléau éliminé',
 'Filter the blight':'Filtrer le fléau',
 'Filter restored. Blight can no longer spread through this region.':'Filtre réparé. Le fléau ne peut plus se propager dans cette région.',
 'Freezing. Warm up under a roof or use a thermal wrap.':'Froid intense. Réchauffe-toi sous un toit ou utilise une couverture thermique.',
 'Sand exposure. Crouch or take cover.':'Rafales de sable. Accroupis-toi ou mets-toi à couvert.',
 'Overheating. Move out of the steam and cool under cover.':'Surchauffe. Éloigne-toi de la vapeur et rafraîchis-toi à l’abri.',
 'Toxic spores. Leave the cloud or use a thermal wrap.':'Spores toxiques. Sors du nuage ou utilise une couverture thermique.',
 'You froze in the wind.':'Le vent glacial t’a été fatal.',
 'You were overwhelmed by the sandstorm.':'La tempête de sable t’a emporté.',
 'You overheated near the vents.':'Tu as succombé à la chaleur près des évents.',
 'You breathed too many spores.':'Tu as inhalé trop de spores.',
 'A hunter followed. Move away from the pipe or hide.':'Un chasseur t’a suivi. Éloigne-toi du conduit ou cache-toi.',
 'Peaceful mode keeps hunters away.':'Le mode paisible éloigne les chasseurs.',
 'Hunters cannot enter the shelter':'Les chasseurs ne peuvent pas entrer dans l’abri',
 'This hunter will follow and defend you.':'Ce chasseur te suivra et te défendra.',
 'The hunter let go.':'Le chasseur a lâché prise.',
 'The hunter let go and will follow you.':'Le chasseur t’a relâché et te suivra.',
 'You escaped its jaws.':'Tu as échappé à ses mâchoires.',
 'You broke free.':'Tu t’es libéré.',
 'A hunter dragged you into its den.':'Un chasseur t’a traîné dans sa tanière.',
 'Throw bait or tap Jump':'Lancer un appât ou appuyer sur Sauter',
 'Throw to escape or tap Jump':'Lancer un objet ou appuyer sur Sauter',
 'Tap Jump':'Appuyer sur Sauter',
 'Pull left':'Tirer à gauche',
 'Pull right':'Tirer à droite',
 'Carry a glowbug':'Prendre une luciole',
 'Use the glowbug away from a pipe to scatter spiders and blind patrols.':'Loin des conduits, utilise la luciole pour disperser les araignées et éblouir les patrouilles.',
 'Release a light pulse':'Émettre un éclair',
 'Approach hanging lights slowly':'Approcher lentement des lumières suspendues',
 'Up or down to reel · Jump to release':'Haut ou Bas pour ajuster le fil · Sauter pour lâcher',
 'Use to catch a silk moth':'Interagir pour attraper un papillon de soie',
 'Steer to drift · Jump to boost':'Diriger le vol · Sauter pour accélérer',
 'Jump to shake off the swarm':'Sauter pour se débarrasser de l’essaim',
 'Ride the sailfin':'Monter sur le voilier',
 'Steer to swim · Jump near the surface to launch · Use to release':'Diriger la nage · Sauter près de la surface pour bondir · Interagir pour lâcher',
 'The other rakes heard the impact.':'Les autres râteaux ont entendu le choc.',
 'The rake pulled your stone down to its base.':'Le râteau a entraîné ta pierre jusqu’à sa base.',
 'The rake numbed your hands. Move away to recover.':'Le râteau a engourdi tes mains. Éloigne-toi pour récupérer.',
 'Trapped air · Breathe here':'Poche d’air · Respirer ici',
 'The pole is moving. Jump away.':'La perche bouge. Saute pour t’éloigner.',
 'Move away from the lure.':'Éloigne-toi du leurre.',
 'Jump or throw to get free.':'Saute ou lance un objet pour te libérer.',
 'Jump or throw before the shock.':'Saute ou lance un objet avant la décharge.',
 'Ride the reed walker.':'Monter sur le marcheur des roseaux',
 'Riding · Jump to dismount':'En selle · Sauter pour descendre',
 'Jump to escape the red grass.':'Saute pour échapper aux herbes rouges.',
}
export default words

// Format composite notices before the generic translator splits off room,
// companion and character names. Leave unknown fragments to that translator.
function phrase(s){
 if(Object.hasOwn(words,s))return words[s]
 let m
 if((m=/^An? (.+) caught you\.$/.exec(s)))return m[1]==='exposure'?'Tu as succombé aux intempéries.':(captors[m[1]]||'Une créature')+' t’a attrapé.'
 if((m=/^(\d+) of (\d+) regions affected$/.exec(s)))return m[1]+' région'+(+m[1]>1?'s touchées':' touchée')+' sur '+m[2]
 if((m=/^(\d+) hunters? here$/.exec(s)))return m[1]+' chasseur'+(+m[1]>1?'s':'')+' ici'
 if((m=/^(\d+) in connected rooms$/.exec(s)))return m[1]+' dans les salles voisines'
 if((m=/^(\d+) befriended$/.exec(s)))return m[1]+' apprivoisé'+(+m[1]>1?'s':'')
 if((m=/^The hunter accepted food\. Trust (\d+) \/ 3\.$/.exec(s)))return 'Le chasseur a accepté la nourriture. Confiance '+m[1]+' / 3.'
 if((m=/^Light recharges in (\d+) s$/.exec(s)))return 'Lumière disponible dans '+m[1]+' s'
 if((m=/^Use to (.+)$/.exec(s)))return words[upper(m[1])]||null
 if((m=/^(Pick up|Retrieve) (stone|spear|bait|repeller)$/.exec(s)))return ({'Pick up':'Ramasser',Retrieve:'Récupérer'})[m[1]]+' '+articles[m[2]]
 if((m=/^Active hand (\w+)\. Other hand (\w+)\. Tap to swap\. Hold to drop\.$/.exec(s)))return 'Main active, '+items[m[1]]+'. Autre main, '+items[m[2]]+'. Touche pour changer de main. Maintiens pour déposer.'
 if((m=/^Q to swap with (.+) · R to drop$/.exec(s)))return 'Q pour changer de main ('+items[m[1]]+') · R pour déposer'
 if((m=/^(.+) received\.$/.exec(s))&&Object.hasOwn(words,m[1]))return words[m[1]]+(['Spear','Oil lamp','Thermal wrap','Flash powder'].includes(m[1])?' reçue.':' reçu.')
 return null
}
export function fieldFr(s){
 const exact=phrase(s)
 if(exact!=null||!s.includes(' · '))return exact
 if(s.startsWith('Interact · ')||s.startsWith('E · ')){
  const index=s.indexOf(' · '),value=fieldFr(s.slice(index+3))
  return value?(index===1?'E':'Interagir')+' · '+value:null
 }
 const parts=s.split(' · '),out=[]
 for(const part of parts){
  const value=phrase(part)
  if(value!=null)out.push(value)
  else if(/^(?:E|Orr|Nim|Sedgewick|Tarn|Cress|Bram|Loam|Kerr|Flint|Rush|Husk|Wren|\d+\s*\/\s*\d+|\d+%|\d+ s)$/.test(part))out.push(part)
  else return null
 }
 return out.join(' · ')
}
