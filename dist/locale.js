import places from './fr-places.js'
import story,{storyFr} from './fr-story.js'
import field,{fieldFr} from './fr-field.js'

// Locale affects presentation only. Save data, room keys and item IDs remain portable.
export function frenchBrowser(nav){
 const primary=nav?.languages?.[0]||nav?.language||''
 return /^fr(?:[-_]|$)/i.test(primary)
}
export const french=frenchBrowser(globalThis.navigator)
const ui={
 'Space':'Espace',
 'Requires':'Nécessite',
 'Fern’s lantern':'Lanterne de Fern',
 'Lantern button':'Bouton de la lanterne',
 'Destination reached.':'Destination atteinte.',
 'Route cleared.':'Trajet annulé.',
 'Choose a destination':'Choisir une destination',
 'Select a visited room on the map and choose Guide me':'Sélectionne une salle visitée sur la carte, puis « Guider ».',
 'Show or hide Fern’s signal':'Afficher ou masquer le signal de Fern',
 'Fern’s signal is off.':'Signal de Fern désactivé.',
 'Hold down and move sideways to crawl.':'Maintiens ↓ et avance pour ramper.',
 'Storage unavailable. Keep this tab open to keep your progress.':'Sauvegarde indisponible. Garde cet onglet ouvert pour conserver ta progression.',
 'Jade bindings':'Anneaux verts',
 'Climbable pole':'Perche pour grimper',
 'Brass dashes':'Tirets dorés',
 'Jump through these ledges from below':'Saute pour traverser ces plateformes par en dessous',
 'Your map, tools, engravings and journal are safe.':'Ta carte, tes outils, tes gravures et ton journal sont conservés.',
 'Try sleeping in the amber cabin on the Broken Viaduct.':'Essaie de dormir dans l’abri ambré du Viaduc brisé.',
 'Every hit costs one fruit. You have three seconds of protection after a hit.':'Chaque coup coûte un fruit et te protège des autres coups pendant trois secondes.',
 'Before nightfall, follow the amber sign into a cabin. Stay still at the back until the door seals.':'Avant la nuit, suis la cabane ambrée pour entrer dans un abri. Reste immobile au fond jusqu’à la fermeture de la porte.',
 'Movement and tunnel speeds do not change the length of a day.':'La vitesse des déplacements et des traversées ne change pas la durée du jour.',
 'Peaceful mode removes predators. Choose Unlimited for continuous daylight.':'Le mode paisible retire les prédateurs. Choisis Illimité pour que le jour ne se termine jamais.',
 'Life':'Vie',
 'Light effects':'Effets lumineux',
 'Visit shop':'Visiter la boutique',
 'Interact beside Nib':'Interagir près de Nib',
 'E beside Nib':'E près de Nib',
 'Restore life':'Récupérer de la vie',
 'Pick up fruit or sleep in a cabin':'Ramasse des fruits ou dors dans une cabane',
 'First light':'Première lueur',
 'Life restored.':'Vie restaurée.',
 'Nightfall delayed by 30 s.':'La nuit tombera 30 s plus tard.',
 'Nightfall':'Tombée de la nuit',
 'The last light went out. Reach a cabin before nightfall.':'La dernière lumière s’est éteinte. Rejoins une cabane avant la tombée de la nuit.',
 'Darkness is spreading. Find an amber cabin.':'L’obscurité gagne du terrain. Trouve une cabane ambrée.',
 'Sleep until dawn':'Dormir jusqu’à l’aube',
 'Coins':'Pièces',

 'Claw strike':'Coup de griffe','Attack empty-handed':'Attaque à mains vides','Dive strike':'Attaque plongeante','Hold Down above an enemy':'Maintiens Bas au-dessus d’un ennemi',
 'Throw to attack.':'Lance pour attaquer.','Throw or attack':'Lancer ou attaquer',
 'Aim up with the joystick':'Vise vers le haut avec la manette',
 'X / F · Up to aim high':'X / F · Haut pour viser en hauteur',
 'Look for the railway beyond the saffron fields.':'Cherche la voie ferrée au-delà des champs de safran.','Rest inside':'Repose-toi au fond de l’abri',
 'Enter':'Entrée','Region':'Région','Main menu':'Menu principal','New game':'Nouvelle partie','Continue':'Continuer','New preview':'Exploration libre','Preview save':'Aperçu de partie','World map':'Carte du monde','Controls':'Commandes','Settings':'Paramètres','Close':'Fermer','Back':'Retour','Cancel':'Annuler','Navigate':'Naviguer','Select':'Choisir','Exploration settings':'Paramètres d’exploration','Peaceful mode':'Mode paisible','God mode':'Mode dieu','Day length':'Durée du jour','Unlimited':'Illimité',
 'Teleport to any room on the map. Progress is not saved in God mode.':'Téléporte-toi dans une salle depuis la carte. En mode dieu, ta progression ne sera pas sauvegardée.',
 'God mode reveals all rooms and lets you teleport from the map. Your regular game stays separate and progress is not saved.':'Le mode dieu révèle toutes les salles et permet de s’y téléporter depuis la carte. Ta partie reste intacte. L’exploration dans ce mode n’est pas sauvegardée.',
 'God mode · progress is not saved.':'Mode dieu · progression non sauvegardée.',
 'Return to the main menu and leave this preview?':'Quitter l’exploration et revenir au menu principal ?',
 'Mute sound':'Couper le son','Enable sound':'Activer le son','Full screen':'Plein écran','Exit full screen':'Quitter le plein écran','Game':'Jeu','Game screen':'Écran de jeu','Loading game…':'Chargement du jeu…','Reload':'Recharger',
 'Sound':'Son','Music':'Musique','Gentle mode':'Mode facile','Gameplay tips':'Conseils de jeu','Lightning':'Éclairs','Always show touch controls':'Toujours afficher les commandes tactiles','Movement speed':'Vitesse de déplacement','Tunnel speed':'Vitesse dans les tunnels','Music style':'Style musical','Adaptive':'Adaptatif','Ambient':'Ambiance','Music volume':'Volume de la musique','Renderer':'Rendu','Initializing':'Initialisation','On':'Oui','Off':'Non',
 'Adaptive varies the rhythm as you explore. Lo-fi brings the beat forward. Ambient removes percussion.':'Le mode adaptatif ajuste le rythme pendant l’exploration. Le mode lo-fi accentue le rythme. Le mode ambiance retire les percussions.',


 'Paused':'Pause','Resume':'Reprendre','Pause':'Pause','Return to menu?':'Revenir au menu ?','You will continue from the last shelter or the beginning of the game.':'Tu reprendras la partie au dernier abri ou au début du jeu.',
 'Start a new game?':'Commencer une nouvelle partie ?','Starting over will replace your saved progress.':'Une nouvelle partie remplacera ta sauvegarde.',
 'Field pack':'Sac','Field pack and journal':'Sac et journal','Interact':'Interagir','Throw':'Lancer','Jump':'Sauter','Swap hands':'Changer de main','Free':'Libre','Swap hands. Hold to drop.':'Changer de main. Maintenir pour lâcher l’objet.',
 'Move or swim':'Marcher ou nager','Left joystick':'Manette de gauche','W A S D / Arrow keys':'W A S D ou flèches','Grab and climb':'S’agripper et monter','Push straight up beside a pole':'Pousser vers le haut près d’une perche','Hold Up beside a pole':'Maintenir Haut près d’une perche',
 'Balance on the tip':'Tenir au sommet','Hold Up, then lean left or right':'Maintenir Haut puis incliner à gauche ou à droite','Leave a pole':'Quitter une perche','Aim and jump, or Down + jump to drop':'Viser et sauter, ou Bas + saut pour descendre','Hide':'Se cacher','Crouch in reeds or under an overhang':'S’accroupir dans les roseaux ou sous un surplomb','Crawl':'Ramper','Move into a low opening to crouch':'Avancer vers une ouverture basse','Down + left or right':'Bas + gauche ou droite','Double chevron button':'Bouton à deux chevrons','Space / Z':'Espace / Z','Wall slide or jump':'Glisser ou sauter au mur','Hold toward a wall, then jump':'Maintenir la direction vers le mur et sauter','Drop through a ledge':'Passer sous une plateforme','Down + jump':'Bas + saut','Pick up an item':'Ramasser un objet','Interact beside the item':'Interagir près de l’objet','E / Shift beside the item':'E / Maj près de l’objet','Tap the two item icons':'Toucher les icônes des deux objets','Drop the active item':'Lâcher l’objet actif','Hold the two item icons':'Maintenir les icônes des deux objets','Throw or aim high':'Lancer ou viser en hauteur','Throw button, hold Up to aim high':'Lancer, maintenir Haut pour viser en hauteur','X / F, hold Up to aim high':'X / F, maintenir Haut pour viser en hauteur','Spear fishing':'Pêche à la lance','Hold Down and throw a spear into water':'Maintenir Bas et lancer une lance dans l’eau','Escape a bite':'Se dégager','Tap Jump and pull away, or throw a stone, spear or bait':'Sauter plusieurs fois en tirant en sens inverse, ou lancer une pierre, une lance ou un appât','Interact, ride or enter':'Interagir, monter ou entrer','Top action button':'Bouton d’action du haut','E / Shift':'E / Maj','Bag button':'Bouton du sac','Choose in a conversation':'Choisir une réponse','Steer, then tap Jump':'Choisir une direction et toucher Sauter','Arrows, then E or Space':'Flèches puis E ou Espace','Map button':'Bouton de la carte','Pause button':'Bouton de pause','Esc / P':'Échap / P',

 'Throw a spear into a solid wall to make a step. A head-on strike can glance off a hunter. Prepare bait in the field pack. Throw bait to the same hunter three times to gain its trust. Leave objects inside a shelter and sleep to save them there.':'Plante une lance dans un mur pour en faire une marche. Un coup de face peut ricocher sur un chasseur. Prépare des appâts dans le sac et lance-en trois au même chasseur pour gagner sa confiance. Dépose tes objets dans un abri et dors pour les y conserver.',
 'Three bars lead to another room. Blue triangles form shortcut pairs. An amber cabin marks a shelter. Use the room map to trace the pipes.':'Trois barres indiquent une autre salle. Deux triangles bleus marquent un raccourci. Une cabane ambrée indique un abri. Suis les conduits sur le plan de la salle.',

 'Entering a room adds it to the map. Drag to pan and pinch or scroll to zoom. Select a room to inspect it or travel to a saved shelter.':'Chaque salle visitée apparaît sur la carte. Fais glisser la carte et pince l’écran ou utilise la molette pour zoomer. Sélectionne une salle pour l’examiner ou rejoindre un abri sauvegardé.',
 'Regions':'Régions','All rooms':'Toutes les salles','Local rooms':'Salles locales','Map level':'Niveau de la carte','Close map':'Fermer la carte','Zoom in':'Agrandir','Zoom out':'Réduire','Fit map':'Cadrer la carte','Center on player':'Centrer sur le joueur','Choose a discovered location':'Choisir un lieu découvert','Choose a discovered room':'Choisir une salle découverte','Choose a region':'Choisir une région','Teleport':'Se téléporter','Select room':'Choisir une salle','Travel to shelter':'Rejoindre l’abri','View rooms':'Voir les salles','Inspect room':'Voir la salle','Back to map':'Retour à la carte','Inside shelter':'Dans l’abri','Shelter saved':'Abri sauvegardé','Saved shelter':'Abri sauvegardé','Hidden room':'Salle cachée','Unexplored region':'Région inexplorée','Unexplored passage':'Passage inexploré','Unexplored':'Inexploré','Passages':'Passages','Enter shelter':'Entrer dans l’abri','Shortcut within this room':'Raccourci dans cette salle','Your position':'Ta position','Timing beacon':'Balise de synchronisation','Pump grid restored':'Commande rétablie','Glow pod':'Gousse lumineuse',
 'Map. Use arrow keys to pan, plus and minus to zoom, Home to locate your room and Enter to inspect the selection.':'Carte. Flèches pour se déplacer, plus et moins pour zoomer, Début pour centrer et Entrée pour examiner la sélection.',
 'Wake up':'Se réveiller','Day ended':'Fin de journée','Beacon recovered':'Balise récupérée','Take the beacon to Amber Wells in the Basalt Galleries. Use the map to return to a saved shelter.':'Apporte la balise aux Puits d’ambre dans les Galeries de basalte. Retourne à un abri sauvegardé depuis la carte.','Keep exploring':'Continuer à explorer','Try again':'Réessayer','Try again from Willow Basin.':'Recommence au Bassin des saules.',
 'Sleep to update your checkpoint.':'Dors pour sauvegarder ta progression.','Rooms stay on your map. Sleep in a shelter to save your progress.':'Les salles restent sur la carte. Dors dans un abri pour sauvegarder ta progression.','Rooms stay on your map.':'Les salles restent sur la carte.','Sleep in a shelter to save your progress.':'Dors dans un abri pour sauvegarder ta progression.',
 'Move toward a low opening to crawl automatically.':'Avance vers une ouverture basse pour ramper automatiquement.',
 'Hold down and move sideways to crawl under low ceilings.':'Maintiens Bas et avance pour ramper sous un plafond bas.',
 'Climb up':'Monter','Climb down':'Descendre','Walk left':'Marcher à gauche','Walk right':'Marcher à droite',
 'Jump off the pole to enter':'Saute de la perche pour entrer',
 'Follow the double chevrons to walk or climb into the next room.':'Suis les doubles chevrons pour passer dans la salle voisine en marchant ou en grimpant.',
 'Push straight up to climb. Lean and jump from the tip.':'Pousse vers le haut pour grimper. Penche-toi au sommet et saute.',
 'Tap the item icons to swap hands. Hold to drop.':'Touche les icônes pour changer de main. Maintiens pour lâcher l’objet.',
 'Q swaps hands. R drops the active item.':'Q pour changer de main. R pour lâcher l’objet actif.','Hidden':'À couvert','Air':'Air','Darkness':'Obscurité'
}
const dict=Object.assign(Object.create(null),field,story,places,ui)
export function translate(s){
 if(!s||typeof s!=='string')return s
 if(dict[s])return dict[s]
 const a=s.trim()
 if(a!==s)return a?s.replace(a,()=>translate(a)):s
 const phrased=storyFr(a)||fieldFr(a)
 if(phrased)return phrased
 let m
 if((m=/^Room (\d+)$/.exec(a)))return 'Salle '+m[1]
 if((m=/^(\d+ \/ \d+) (rooms|regions)( mapped)?$/.exec(a)))return m[1]+(m[2]==='regions'?' régions':' salles')+(m[3]?' cartographiées':'')
 if((m=/^(\d+) saved shelters?$/.exec(a)))return m[1]+(+m[1]>1?' abris sauvegardés':' abri sauvegardé')
 if((m=/^(\d+) of (\d+) (rooms explored|shelters saved|energy cells collected)$/.exec(a)))return m[1]+' / '+m[2]+' '+({'rooms explored':'salles explorées','shelters saved':'abris sauvegardés','energy cells collected':'cellules d’énergie recueillies'})[m[3]]
 if((m=/^Day (\d+)(.*)$/.exec(a)))return 'Jour '+m[1]+m[2]
 if((m=/^You reached Amber Wells in (\d+) days and visited (\d+) of 416 rooms\.$/.exec(a)))return 'Tu as atteint les Puits d’ambre en '+m[1]+' jours et visité '+m[2]+' salles sur 416.'
 if((m=/^Hold the direction of the arrow or press (Interact|E) to enter a pipe\.$/.exec(a)))return 'Maintiens la direction de la flèche ou appuie sur '+translate(m[1])+' pour entrer dans un tuyau.'
 if((m=/^(.+) and pipe routes$/.exec(a)))return translate(m[1])+' et tracé des conduits'
 if((m=/^(.+) \(([^()]*)\)$/.exec(a)))return translate(m[1])+' ('+m[2]+')'
 if(a.includes(' · '))return a.split(/\s*·\s*/).map(translate).join(' · ')
 if(a.includes('. '))return a.match(/.*?\.(?=\s)|.+$/g).map(s=>translate(s.trim())).join(' ')
 if((m=/^(Progress saved in|Sheltered in|Return to the shelter in) (.+)\.$/.exec(a)))return ({'Progress saved in':'Progression sauvegardée','Sheltered in':'À l’abri','Return to the shelter in':'Retour à l’abri'})[m[1]]+' · '+translate(m[2])+'.'
 return a
}
export const t=french?translate:s=>s

// Keep translated text nodes independent of event handlers and option values.
// Only changed DOM subtrees are visited. Do not rescan the HUD every frame.
export function localize(root){
 if(!french)return
 document.documentElement.lang='fr'
 function attrs(el){
  for(const key of ['aria-label','title']){
   const s=el.getAttribute(key)
   if(s){const result=t(s);if(s!==result)el.setAttribute(key,result)}
  }
 }
 function visit(n){
  if(n.nodeType===3){
   const original=n.nodeValue
   if(original&&/[a-z]/i.test(original)){
    const translated=t(original)
    if(original!==translated)n.nodeValue=translated
   }
  }else if(n.nodeType===1){attrs(n);for(const child of n.childNodes)visit(child)}
 }
 visit(root)
 const observer=new MutationObserver(records=>{
  observer.disconnect()
  for(const r of records){
    if(r.type==='attributes')attrs(r.target)
    else if(r.type==='characterData')visit(r.target)
    else for(const n of r.addedNodes)if(n.isConnected)visit(n)
  }
  listen()
 })
 function listen(){observer.observe(root,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['aria-label','title']})}
 listen()
}
