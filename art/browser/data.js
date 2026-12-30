// Frontier: every word and number on the page. No drawing code lives here.
// Tree nodes are 'name|column 0-2|row 0-3|needs (node numbers from 0)|cost|what it does'.
const tree = s => s.trim().split('\n').map((l, id) => {
  const [n, c, r, q, cost, d] = l.trim().split('|')
  return { id, n, c: +c, r: +r, q: q ? q.split(',').map(Number) : [], cost, d }
})

export const PILLARS = ['Loot', 'Base building', 'Tech tree', 'Skill tree', 'Survival', 'Gunplay']

export const RARITY = [
  { n: 'Worn', c: '#8d8a84', w: 46, m: 1 },
  { n: 'Sound', c: '#2f9e6b', w: 32, m: 1.14 },
  { n: 'Fine', c: '#3b7ddd', w: 16, m: 1.3 },
  { n: 'Storied', c: '#e0572b', w: 6, m: 1.55 },
]

export const GAMES = [
  {
    id: 'blackstrap', name: 'Blackstrap', lead: 'The loot one',
    line: 'A weird western about a mine with no bottom, and what your guns are worth down there.',
    vitals: [['Health', 82], ['Lamp oil', 46], ['Pack weight', 71]], ammo: '7 / 32', job: 'The winch leaves in 4:10',
    chest: 'Open the strongbox', stages: ['Claim', 'Camp', 'Town'],
    pitch: 'You own the claim above a shaft that nobody has mapped. Each run goes down through chambers dealt fresh from a deck, for about fifteen minutes. What you winch up is yours. What you drop stays down there, and the next thing you meet may be carrying it.',
    loop: [['Load out', 'Pick two guns, a lamp and how much oil you can bear to carry.'], ['Descend', 'Chambers are dealt, so the route changes and the rules do not.'], ['Fill the pack', 'Ore pays for the town. Guns pay for the next run.'], ['Push or winch', 'Every fifty metres, one choice: leave with it, or go deeper for better.'], ['Spend it', 'Refine, build and hire before the lamp is lit again.']],
    base: 'The town grows around the shaft, and every building changes the next run. An assay office shows what a gun is before you carry it out. A second winch opens a mid-level start. Whatever follows you up has to come through the main street.',
    stageText: ['A tent, a fire and a windlass. Loot goes in a chest you can be robbed of.', 'Bunkhouse and water tower. Hired hands dig while you sleep.', 'Assay office, palisade and a gun on a post. The mine starts sending things up to you.'],
    loot: 'Guns are assembled from a frame and three parts, and any part can be pulled and refitted at the bench. Storied guns remember one thing they have done, and that becomes their perk.',
    threat: 'The Pale: blind, quick, and drawn to sound. A loud gun is a real decision.',
    rpg: 'Three buyers want what is at the bottom: the railroad, the chapel and the miners who went in first. Selling to one closes doors with the others.',
    slice: ['One shaft with three chamber types and one winch choice', 'Three gun frames, nine parts, one bench', 'Tent to bunkhouse, with one night attack', 'The Pale, plus one that carries your dropped gun'],
    hard: 'Darkness and sound do the scaring, so both need to be right early. Few outdoor views means it is the lightest of the four to run in a browser.',
    weight: [5, 3, 3, 4, 2, 5],
    guns: { frames: [['Lever rifle', 46, 48, 66], ['Coach gun', 88, 24, 22], ['Long revolver', 38, 62, 40]], parts: [['Octagon barrel', 8, -4, 14], ['Sawn barrel', 14, 4, -16], ['Brass receiver', 0, 12, 0], ['Mule-ear hammer', 10, -6, 0], ['Bone stock', 0, 6, 6], ['Peep sight', 0, 0, 16]], perks: ['Quiet for the first shot', 'Reloads one round per kill', 'Burns brighter as the lamp runs low', 'Hits harder the heavier your pack'], names: ['Widow Agnes', 'Second Opinion', 'Sunday Best', 'The Apology'] },
    tech: tree(`Windlass|0|0||20 timber|Winch out from any depth marker.
      Carbide lamps|1|0||12 ore|Oil lasts a third longer.
      Gun bench|2|0||8 brass|Pull one part from a gun without breaking it.
      Steam winch|0|1|0|40 ore, 6 brass|Leaves with you or your pack, twice as fast.
      Assay office|1|1|1|30 ore|Shows rarity before you pick a gun up.
      Rifling lathe|2|1|2|14 brass|Re-roll one part.
      Mid-level station|0|2|3|60 ore|Start a run at 150 metres.
      Black powder works|1|2|4|20 sulphur|Open sealed chambers.
      Smokeless rounds|2|2|5,7|30 sulphur|Halves the noise of every shot.
      The deep shaft|1|3|6,7|1 storied part|A new deck of chambers, and no map.`),
    skill: tree(`Steady hand|0|0||1 point|Less sway when you stand still.
      Strong back|1|0||1 point|Carry one more gun out.
      Cold blood|2|0||1 point|The Pale take longer to hear you.
      Fan the hammer|0|1|0|1 point|Empty a revolver in one breath.
      Pack mule|1|1|1|1 point|Pack weight no longer slows your turn.
      Dark eyes|2|1|2|1 point|See outlines with the lamp out.
      Dead man’s hand|0|2|3|1 point|The last round in any gun does triple.
      Prospector|1|2|4|1 point|Marks the best chest in each chamber.
      Knife work|2|2|5|1 point|Silent kills refill the lamp.
      Nothing to lose|1|3|6,7,8|2 points|Below 300 metres every drop is one grade better.`),
  },
  {
    id: 'long-muster', name: 'The Long Muster', lead: 'The survival one',
    line: 'One high-country valley, one flock, and four seasons that would all like you gone.',
    vitals: [['Health', 90], ['Warmth', 58], ['Food', 64]], ammo: '1 / 14', job: 'First snow in 6 days',
    chest: 'Search the swag', stages: ['Hut', 'Homestead', 'Station'],
    pitch: 'You take on an abandoned sheep station on an invented southern island, in the years after a gold rush went bad. The valley never changes shape, so you come to know it properly. The weather changes everything else. Get the flock, the stores and yourself through winter, and the next year starts harder.',
    loop: [['Read the sky', 'Tomorrow’s weather is visible today if you know the ridgeline.'], ['Ride out', 'Muster, hunt, or pick over the old diggings for iron and guns.'], ['Trouble', 'Rustlers, river crossings, and the eagle.'], ['Home by dark', 'Cold kills faster than anything with a gun.'], ['Put up stores', 'Everything built in summer is spent in winter.']],
    base: 'You build freely by hand, wall by wall, and the weather tests it. Rooms hold heat according to what they are made of and which way the door faces. A bad roof is found out in July.',
    stageText: ['One stone room, one fire. You can keep a single person warm.', 'Woodshed, yards and a rain tank. Shearing brings in money.', 'Woolshed, beacon and boundary walls. Neighbours start asking you for help.'],
    loot: 'Few guns, all kept for years. Each one gathers wear, repairs and engravings, so your rifle at year three is a record of the game. Rare finds are parts and patterns, not piles of rifles.',
    threat: 'A giant eagle that hunts by height. It takes sheep first, then you. Trees, eaves and gullies are cover.',
    rpg: 'Six neighbouring stations, each with a family, a grudge and a skill. Who you help in summer decides who comes through the snow for you.',
    slice: ['One square kilometre of valley and one hut', 'Autumn into first snow, with warmth and wind', 'One rifle, one horse, twenty sheep', 'The eagle, and a single rustler camp'],
    hard: 'Open country with long grass and long views is the heaviest thing here for a browser to draw. If the setting leans closer to the real South Island, it needs Māori advice from the start, not a late check.',
    weight: [2, 4, 3, 3, 5, 3],
    guns: { frames: [['Single-shot rifle', 78, 14, 82], ['Percussion carbine', 58, 26, 54], ['Fowling piece', 70, 20, 26]], parts: [['Re-bored barrel', 10, 0, 8], ['Whalebone foresight', 0, 0, 14], ['Set trigger', 4, 0, 10], ['Greenstone inlay', 2, 6, 2], ['Beech stock', 0, 8, 4], ['Oilskin wrap', 0, 10, 0]], perks: ['Never misfires in rain', 'Holds zero in high wind', 'Steadier on horseback', 'Second shot is faster on moving targets'], names: ['Old Reliable', 'Nor’wester', 'Mrs Tait’s Rifle', 'The Long Word'] },
    tech: tree(`Dry-stone walls|0|0||30 stone|Stops wind. Rooms cool more slowly.
      Drying rack|1|0||10 timber|Meat keeps for a month.
      Horse tack|2|0||6 leather|Ride, and carry a second pack.
      Iron range|0|1|0|12 iron|Heats two rooms and cooks.
      Root cellar|1|1|1|24 stone|Stores survive a hard frost.
      Dogs|2|1|2|Trust, not coin|One dog holds fifty sheep.
      Glasshouse|0|2|3,4|8 glass|Greens in winter.
      Woolshed|1|2|4|60 timber|Shear for real money.
      River ferry|2|2|5|20 timber, 6 iron|Opens the far bank in flood.
      Beacon line|1|3|6,7,8|All six stations|Call the valley when the worst storm comes.`),
    skill: tree(`Weather eye|0|0||1 point|See tomorrow’s wind on the ridges.
      Bushcraft|1|0||1 point|Light a fire in the wet.
      Stock sense|2|0||1 point|The flock panics less near you.
      Long shot|0|1|0|1 point|Hold your breath for a full second more.
      Hard feet|1|1|1|1 point|Rivers cost less warmth.
      Whistler|2|1|2|1 point|Dogs answer from twice as far.
      Still hunter|0|2|3|1 point|Animals settle if you do not move.
      Snow cave|1|2|4|1 point|Survive any one night outdoors.
      Drover|2|2|5|1 point|Move the flock in the dark.
      Of the valley|1|3|6,7,8|2 points|The eagle no longer counts you as prey.`),
  },
  {
    id: 'end-of-steel', name: 'End of Steel', lead: 'The base-building one',
    line: 'Your base is a train. The storm behind it never stops, so neither do you.',
    vitals: [['Health', 76], ['Boiler', 88], ['Coal', 39]], ammo: '18 / 90', job: 'Storm front, 11 km behind',
    chest: 'Crack the freight crate', stages: ['Runaway', 'Workshop', 'Armoured'],
    pitch: 'The railway was meant to cross the salt and never did. You run the last engine on it, laying track off the front and lifting it from behind, with a permanent storm eating the line in your wake. Every stop is a wreck, a depot or a town, and every minute stopped costs you distance.',
    loop: [['Pick the line', 'Two or three routes ahead, each with a rumour attached.'], ['Stop', 'The clock is the storm. You can see it from everywhere.'], ['Loot on foot', 'Wrecks, silos, dead towns. Drag back whatever fits.'], ['Get rolling', 'Raiders come while you build up steam.'], ['Build aboard', 'Refit cars between stops, with the country going past.']],
    base: 'Each carriage is a room you build inside, on a grid, and the order you couple them matters. The workshop wants to be near the boiler. The armoury wants to be near the back. Weight costs coal and speed, so a bigger base is a slower one.',
    stageText: ['Engine and a flat car. Everything you own is roped down.', 'Glass garden car and a workshop. You can eat and craft on the move.', 'Gun car and bunk car. Slow, hungry and very hard to stop.'],
    loot: 'Tools are weapons: rivet guns, flare launchers, coal-fired rifles. Bigger finds are whole carriages, abandoned on sidings and taken if you can couple them in time.',
    threat: 'Salt raiders in land yachts. They cannot outrun you on a straight, so they wait for curves.',
    rpg: 'Passengers. Each one takes a bunk, brings a trade and wants to go somewhere. You cannot carry everybody, and the line remembers who you left.',
    slice: ['One flat car, one buildable carriage, one engine', 'Three stops along a single line, with the storm closing', 'Rivet gun and one raider yacht type', 'One passenger with one request'],
    hard: 'Walking and building on something that moves is fiddly. The cure is a trick this page already uses: the train stands still and the world goes past it.',
    weight: [4, 5, 4, 3, 3, 4],
    guns: { frames: [['Rivet gun', 34, 78, 32], ['Coal rifle', 72, 28, 72], ['Flare launcher', 84, 14, 48]], parts: [['Boiler-tube barrel', 12, -6, 8], ['Pressure gauge', 4, 12, 0], ['Signal lens', 0, 0, 18], ['Drum feed', 0, 20, -6], ['Leather grip', 0, 6, 4], ['Copper coil', 8, 6, 0]], perks: ['Free shots while the whistle blows', 'Pins targets to whatever is behind them', 'Stronger the faster the train is going', 'Vents steam when empty'], names: ['Number Nine', 'Right of Way', 'Mind the Gap', 'Company Property'] },
    tech: tree(`Track layer|0|0||20 rail|Lay your own spur to reach a wreck.
      Tool car|1|0||16 scrap|Craft on the move.
      Sandbags|2|0||10 canvas|Cover on any open car.
      Big firebox|0|1|0|24 scrap|Steam up in half the time.
      Glass garden|1|1|1|12 glass|Food without stopping.
      Rail gun mount|2|1|2|18 scrap|One heavy weapon per car.
      Condenser|0|2|3,4|8 copper|Drink the storm.
      Bunk car|1|2|4|20 timber|Carry four passengers.
      Armour plate|2|2|5|40 scrap|Yachts can no longer board.
      Storm engine|1|3|6,7,8|A storm core|Turn round and drive into it.`),
    skill: tree(`Fireman|0|0||1 point|Shovel faster and waste less.
      Scrounger|1|0||1 point|One more item from every wreck.
      Brakeman|2|0||1 point|Cross between cars at a run.
      Hot barrel|0|1|0|1 point|Coal weapons gain damage as they heat.
      Good eye|1|1|1|1 point|Spot loot from the moving train.
      Roof runner|2|1|2|1 point|No slowdown on carriage roofs.
      Overpressure|0|2|3|1 point|Vent the boiler as a weapon.
      Quartermaster|1|2|4|1 point|Crates stack one higher.
      Boarding party|2|2|5|1 point|Jump to a yacht and take it.
      Driver|1|3|6,7,8|2 points|Give orders from anywhere on the train.`),
  },
  {
    id: 'second-dusk', name: 'Second Dusk', lead: 'The tech-tree one',
    line: 'A homestead on a world that wakes up hungry every time the big sun sets.',
    vitals: [['Health', 88], ['Air', 73], ['Power', 52]], ammo: '40 / 160', job: 'Second dusk in 9:30',
    chest: 'Pry open the drop pod', stages: ['Pod', 'Outpost', 'Colony'],
    pitch: 'Two suns, so two sunsets. After the first you have time to work. After the second, everything with legs comes for the warmest thing on the plain, which is your base. By day you explore, dig and automate. By night you find out whether you automated the right things.',
    loop: [['Survey', 'Scan plants, ruins and animals. Each scan opens part of the tech tree.'], ['Extract', 'Drills and belts feed the base while you are away.'], ['Fit out', 'Turn samples into ammunition, armour and turrets.'], ['Second dusk', 'Hold the walls for ten minutes.'], ['Pick through it', 'What you killed is what you research tomorrow.']],
    base: 'Part homestead, part factory. Power, air and belts all run on one grid, and the heat they make is what draws the swarm. A quiet base is attacked less. A loud base gets richer. You choose how loud.',
    stageText: ['A drop pod and a beacon. Hide more than you fight.', 'Dome, drill and belt. The first machines run without you.', 'Walls, turrets and a reactor. Loud enough to be seen from orbit.'],
    loot: 'Weapons take samples as ammunition, so the same coil rifle freezes, burns or grows thorns depending on what you fed it. Drop pods bring frames. The planet provides the rest.',
    threat: 'The swarm adapts. Lean on fire for three nights and the fourth wave is fireproof.',
    rpg: 'It could share its world with the Alien World RPG board game, with the same places and creatures. The colony has a contract to strip the planet, and you decide each season how much of it to honour.',
    slice: ['One plain, one ruin, one full day and night', 'Drill, belt, smelter, two turrets', 'Coil rifle with three sample types', 'Two swarm creatures, one adaptation'],
    hard: 'Factories and swarms both mean hundreds of moving things at once, so it needs careful engineering before it needs content. It is the largest build of the four.',
    weight: [3, 5, 5, 3, 3, 4],
    guns: { frames: [['Coil rifle', 48, 56, 70], ['Shard caster', 80, 26, 24], ['Arc pistol', 36, 72, 34]], parts: [['Cryo sample', 10, -4, 0], ['Thorn sample', 6, 10, -4], ['Ember sample', 14, 0, -6], ['Long rails', 4, -6, 18], ['Chitin shroud', 0, 8, 6], ['Survey optic', 0, 0, 16]], perks: ['Samples last twice as long at dusk', 'Arcs between wet targets', 'Marks weak points for turrets', 'Recharges near the reactor'], names: ['First Contact', 'Good Neighbour', 'Exhibit A', 'Terms and Conditions'] },
    tech: tree(`Field scanner|0|0||Start here|Scanning opens new branches.
      Drill|1|0||20 iron|Digs while you are away.
      Fence posts|2|0||10 iron|Slows the first wave.
      Xenobotany|0|1|0|3 plant scans|Grow ammunition.
      Belts|1|1|1|30 iron|Move anything to anything.
      Sentry turret|2|1|2|14 copper|Holds one side alone.
      Sample splicer|0|2|3|6 creature scans|Combine two effects in one gun.
      Reactor|1|2|4|1 ruin core|Triples power, and triples heat.
      Cold walls|2|2|5,7|20 cryo resin|Hides your heat from the swarm.
      Hive speech|1|3|6,7,8|The queen, alive|End the nights without a shot.`),
    skill: tree(`Marksman|0|0||1 point|Weak points glow when you aim.
      Engineer|1|0||1 point|Repair at a distance.
      Naturalist|2|0||1 point|Scan while moving.
      Double feed|0|1|0|1 point|Load two samples at once.
      Overseer|1|1|1|1 point|Turrets reload themselves.
      Light step|2|1|2|1 point|Small creatures ignore you.
      Killing frost|0|2|3|1 point|Frozen targets shatter outward.
      Drone wing|1|2|4|1 point|Three drones that build or shoot.
      Tamer|2|2|5|1 point|Keep one creature from each night.
      Governor|1|3|6,7,8|2 points|Command the whole colony from the field.`),
  },
]
