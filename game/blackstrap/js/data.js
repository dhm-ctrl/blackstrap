// Blackstrap: every number, name and rule. No drawing or game logic here.
export const TILE = 4, W = 20, H = 14, PAD = 6          // town grid in tiles, and the wild ground around it
export const DAY = 210, NIGHT = 130                      // seconds
export const START = { timber: 24, stone: 12, ore: 0, brass: 6, sulphur: 0, aether: 0, food: 24, oil: 12, rounds: 70, tonic: 0 }
export const RES = {
  timber: { n: 'Timber', c: '#b9803f', s: 'xxx', max: 15 }, stone: { n: 'Stone', c: '#a59b90', s: 'x', max: 10 }, ore: { n: 'Ore', c: '#d8703c', s: 'xx', max: 12 }, brass: { n: 'Brass', c: '#e6b84c', s: 'x', max: 12 },
  sulphur: { n: 'Sulphur', c: '#e4dc4e', s: 'x', max: 10 }, aether: { n: 'Aether', c: '#54f0a4', s: 'x', max: 5 }, food: { n: 'Food', c: '#d8574a', s: 'x', max: 10 }, oil: { n: 'Lamp oil', c: '#f2a63c', s: 'x/x', max: 10 }, rounds: { n: 'Rounds', c: '#f0d08a', s: 'x', max: 60 }, tonic: { n: 'Tonic', c: '#7fd6c0', s: 'x', max: 4, heal: 55 },
}
// w is how often it turns up. from is the day plus mine level before it turns up at its full rate.
export const RARITY = [
  { n: 'Worn', c: '#dccfb8', m: 1, w: 64, a: 0, from: 0 }, { n: 'Sound', c: '#78cf5c', m: 1.13, w: 26, a: 1, from: 0 }, { n: 'Fine', c: '#55a9f0', m: 1.28, w: 7.5, a: 1, from: 5 },
  { n: 'Marked', c: '#c07af0', m: 1.46, w: 2, a: 2, from: 10 }, { n: 'Storied', c: '#ff9a34', m: 1.68, w: .5, a: 3, from: 15 }, { n: 'Aetherborn', c: '#46ffb4', m: 2, w: .08, a: 4, from: 20 },
]
export const STORIED = ['Widow Agnes', 'Second Opinion', 'Sunday Best', 'The Apology', 'Last Shift', 'Company Property', 'Old Testament', 'Quiet Word', 'Paid in Full', 'Mother’s Advice', 'Long Goodbye', 'The Foreclosure']

// Guns: damage, shots a second, magazine, reload seconds, spread in degrees, reach in metres, pellets.
export const GUNS = {
  revolver: { n: 'Revolver', s: 'xx/x.', dmg: 27, rate: 3.4, mag: 6, load: 1.5, spread: 1.1, reach: 42, pel: 1 },
  coach: { n: 'Coach gun', s: 'xxxx/x...', dmg: 11, rate: 1.7, mag: 2, load: 1.7, spread: 5.2, reach: 20, pel: 9 },
  lever: { n: 'Lever rifle', s: 'xxxxx/x....', dmg: 50, rate: 1.7, mag: 8, load: 2.3, spread: .5, reach: 70, pel: 1 },
  crank: { n: 'Crank gun', s: 'xxxx/xx..', dmg: 14, rate: 9, mag: 40, load: 3, spread: 2.4, reach: 38, pel: 1, auto: 1 },
  long: { n: 'Long Tom', s: 'xxxxxx/x.....', dmg: 135, rate: .75, mag: 3, load: 2.8, spread: .15, reach: 110, pel: 1, pierce: 2 },
}
// Every part is a real change. Numbers are percentages unless a comment says otherwise.
export const SLOTS = ['barrel', 'receiver', 'stock', 'sight', 'magazine', 'charm']
export const PARTS = {
  octagon: { n: 'Octagon barrel', k: 'barrel', s: 'xxx', dmg: 14, reach: 25, rate: -6 }, sawn: { n: 'Sawn barrel', k: 'barrel', s: 'xx', dmg: 26, spread: 45, reach: -30 }, fluted: { n: 'Fluted barrel', k: 'barrel', s: 'xxx', rate: 18, spread: -10 }, choked: { n: 'Choked barrel', k: 'barrel', s: 'xxx', spread: -45, reach: 15 }, twin: { n: 'Twin barrel', k: 'barrel', s: 'xxx/xxx', pel: 1, dmg: -18, spread: 20 },
  brassrec: { n: 'Brass receiver', k: 'receiver', s: 'xx', rate: 15 }, hair: { n: 'Hair trigger', k: 'receiver', s: 'x', rate: 28, spread: 22 }, heavy: { n: 'Mule-ear hammer', k: 'receiver', s: 'xx/x.', dmg: 22, rate: -8 }, fan: { n: 'Fan hammer', k: 'receiver', s: 'xx', rate: 12, auto: 1 },
  bone: { n: 'Bone stock', k: 'stock', s: 'xx/x.', load: -16, spread: -12 }, skeleton: { n: 'Skeleton stock', k: 'stock', s: 'xx/x.', speed: 7, load: -8 }, butcher: { n: 'Butcher’s stock', k: 'stock', s: 'xx/xx', dmg: 10, leech: 2 }, padded: { n: 'Padded stock', k: 'stock', s: 'xx/x.', spread: -28 },
  peep: { n: 'Peep sight', k: 'sight', s: 'x', spread: -20, crit: 5 }, scope: { n: 'Brass scope', k: 'sight', s: 'xx', crit: 10, reach: 30, zoom: 1 }, lampsight: { n: 'Lamp sight', k: 'sight', s: 'x', night: 22 },
  drum: { n: 'Drum', k: 'magazine', s: 'xx/xx', mag: 70, load: 18 }, loader: { n: 'Speed loader', k: 'magazine', s: 'x', load: -32 }, tube: { n: 'Long tube', k: 'magazine', s: 'xxx', mag: 40 },
  rabbit: { n: 'Rabbit’s foot', k: 'charm', s: 'x', luck: 12 }, tooth: { n: 'Pale tooth', k: 'charm', s: 'x', crit: 9 }, coal: { n: 'Coal heart', k: 'charm', s: 'x', burn: 12 }, frost: { n: 'Frost vial', k: 'charm', s: 'x', slow: 25 }, bell: { n: 'Dead bell', k: 'charm', s: 'x', chain: 20 },
}
export const DYES = [['Walnut', '#7a3f22'], ['Ebony', '#33292b'], ['Bone', '#d9cba8'], ['Oxblood', '#8a2420'], ['Pine green', '#3f5f3c'], ['Company blue', '#2f5372']]
export const PLATES = [['Gunmetal', '#5a5c66'], ['Brass', '#c08f38'], ['Rust', '#8f4a2a'], ['Nickel', '#c9ced2'], ['Blackened', '#2a2a30'], ['Verdigris', '#4f9482']]
// Flat bonuses a rarer thing can carry, with the size at rarity x1.
export const PERK = {
  dmg: ['damage', 7], rate: ['fire rate', 6], crit: ['critical chance', 4], leech: ['of damage healed', 1.5], burn: ['burn damage', 8], chain: ['chance to arc to another', 9], boom: ['chance to explode', 5], slow: ['slow on hit', 12], pierce: ['more pierced', 1], mag: ['magazine', 12], load: ['reload time', -8],
  hp: ['health', 10], armour: ['less damage taken', 4], speed: ['move speed', 4], mine: ['mining speed', 10], luck: ['luck', 7], oil: ['slower lamp burn', 12], regen: ['health a second', .4], haul: ['more from every node', 8],
}
export const GUNPERK = ['dmg', 'rate', 'crit', 'leech', 'burn', 'chain', 'boom', 'slow', 'pierce', 'mag', 'load'], GEARPERK = ['hp', 'armour', 'speed', 'mine', 'luck', 'oil', 'regen', 'haul', 'crit', 'dmg']
export const EQUIP = { head: 'Headgear', armour: 'Armour', clothes: 'Clothes', shoes: 'Shoes', utility: 'Utility', relic: 'Relic' }
export const GEAR = {
  slouch: { n: 'Slouch hat', k: 'head', s: 'xx', c: '#5a3c28', luck: 6 }, hardhat: { n: 'Miner’s helmet', k: 'head', s: 'xx/xx', c: '#c79a3c', armour: 4, oil: 15 }, mask: { n: 'Welder’s mask', k: 'head', s: 'xx/xx', c: '#4d5058', armour: 8, speed: -3 }, bowler: { n: 'Bowler', k: 'head', s: 'xx', c: '#2d2a30', crit: 5 },
  vest: { n: 'Hide vest', k: 'armour', s: 'xx/xx', c: '#8a5a34', armour: 7 }, boiler: { n: 'Boiler plate', k: 'armour', s: 'xxx/xxx', c: '#6a6c74', armour: 16, speed: -7 }, bib: { n: 'Chain bib', k: 'armour', s: 'xx/xx/.x', c: '#8f949c', armour: 11, speed: -3 },
  flannel: { n: 'Flannel shirt', k: 'clothes', s: 'xxx/.x.', c: '#a8352a', hp: 12, rows: 0 }, duster: { n: 'Duster coat', k: 'clothes', s: 'xxx/xxx/x.x', c: '#7d5b38', hp: 8, armour: 4, rows: 1 }, overalls: { n: 'Miner’s overalls', k: 'clothes', s: 'x.x/xxx/x.x', c: '#3c5a7a', mine: 10, rows: 2 },
  work: { n: 'Work boots', k: 'shoes', s: 'x./xx', c: '#5c3b24', speed: 5 }, spurs: { n: 'Spurred boots', k: 'shoes', s: 'x./xx', c: '#3a2a26', speed: 11 }, rubber: { n: 'Rubber boots', k: 'shoes', s: 'x./xx', c: '#4a5a3a', armour: 5, speed: 2 },
  dynamite: { n: 'Dynamite belt', k: 'utility', s: 'xx/xx', c: '#c23a24', cool: 9, d: 'Throws a lit stick.' }, decoy: { n: 'Decoy bell', k: 'utility', s: 'x/x', c: '#d9a441', cool: 16, d: 'Rings where it lands. Monsters go to it.' }, flask: { n: 'Hip flask', k: 'utility', s: 'x/x', c: '#b9c2c6', cool: 20, d: 'Heals 45 health.' }, flare: { n: 'Flare', k: 'utility', s: 'xx', c: '#ff6a4a', cool: 14, d: 'Lights a wide area. Monsters in it take a quarter more damage.' },
  canary: { n: 'Canary cage', k: 'relic', s: 'x/x', c: '#f2d64a', d: 'Shows monsters on your compass.', canary: 1 }, watch: { n: 'Company watch', k: 'relic', s: 'x', c: '#d9b45a', d: 'Every fifth shot is free.', watch: 1 }, finger: { n: 'Preacher’s finger', k: 'relic', s: 'x', c: '#e0cdb8', d: 'Kills heal 6.', finger: 6 }, saint: { n: 'Saint of shafts', k: 'relic', s: 'x/x', c: '#8fb4d8', d: 'You come up from the mine at once if you would have died there.', saint: 1 }, nugget: { n: 'Cursed nugget', k: 'relic', s: 'xx', c: '#54f0a4', d: 'A third more damage, and a quarter more taken.', curse: 1 }, shoe: { n: 'Lucky horseshoe', k: 'relic', s: 'xx/xx', c: '#a7a9b0', luck: 30, d: 'Finds better things.' },
}

// Buildings: size in tiles, cost, health. jobs is how many hands can work there.
export const BUILD = {
  bunkhouse: { n: 'Bunkhouse', w: 2, h: 2, cost: { timber: 24, stone: 6 }, hp: 260, c: '#3f7a74', hands: 2, d: 'Houses two hands a level. Hands do the town’s work, and eat.' },
  storehouse: { n: 'Storehouse', w: 2, h: 2, cost: { timber: 26, stone: 14 }, hp: 320, c: '#8f5a34', cap: 100, d: 'Holds 100 more of everything a level.' },
  workshop: { n: 'Workshop', w: 2, h: 2, cost: { timber: 20, brass: 6 }, hp: 260, c: '#8f3b2c', d: 'Fit, make and temper gun parts at the bench. A level makes tempering cheaper.' },
  sawmill: { n: 'Sawmill', w: 2, h: 2, cost: { timber: 18, stone: 10 }, hp: 240, c: '#a8794c', jobs: { timber: 2 }, d: 'Two more hands can cut timber.' },
  farm: { n: 'Farm', w: 2, h: 2, cost: { timber: 14, stone: 4 }, hp: 140, c: '#5f8a3c', jobs: { food: 2 }, d: 'Two hands can grow food here.' },
  assay: { n: 'Assay office', w: 2, h: 2, cost: { timber: 24, stone: 16, brass: 8 }, hp: 260, c: '#c8993f', luck: 14, tech: 'assaying', d: 'Everything you find is more likely to be rare.' },
  smithy: { n: 'Smithy', w: 2, h: 2, cost: { timber: 20, stone: 26 }, hp: 300, c: '#54504e', jobs: { brass: 2 }, tech: 'smelting', d: 'Two hands turn ore into brass.' },
  powder: { n: 'Powder works', w: 2, h: 2, cost: { timber: 24, stone: 20, brass: 10 }, hp: 200, c: '#7a6a2c', jobs: { rounds: 2 }, tech: 'powder', d: 'Two hands turn sulphur into rounds.' },
  saloon: { n: 'Saloon', w: 3, h: 2, cost: { timber: 44, stone: 14, brass: 6 }, hp: 320, c: '#7a2f4a', tech: 'hospitality', work: .25, hands: 1, d: 'Hands work a quarter faster, and one more moves in.' },
  chapel: { n: 'Chapel', w: 2, h: 3, cost: { timber: 40, stone: 30 }, hp: 340, c: '#d9d0bc', tech: 'faith', regen: 1, d: 'You heal over time in town, and lose less when you fall.' },
  tower: { n: 'Water tower', w: 2, h: 2, cost: { timber: 30, brass: 8 }, hp: 220, c: '#6b4630', tech: 'plumbing', mend: 1, d: 'Buildings slowly mend themselves.' },
  wall: { n: 'Palisade', w: 1, h: 1, cost: { timber: 3 }, hp: 130, c: '#7a5230', d: 'Monsters have to chew through it. Drag to place a line.' },
  gate: { n: 'Gate', w: 1, h: 1, cost: { timber: 6, brass: 1 }, hp: 150, c: '#a87a44', d: 'Opens for you and your hands only.' },
  stone: { n: 'Stone wall', w: 1, h: 1, cost: { stone: 6 }, hp: 420, c: '#8d867c', tech: 'masonry', d: 'Three times as tough as a palisade.' },
  lamppost: { n: 'Mini lamp', w: 1, h: 1, cost: { timber: 5, brass: 3 }, hp: 80, c: '#7dffb2', light: 11, d: 'Holds the night fog back around it, for 1 oil a night. Monsters in its light move slower and take a quarter more damage.' },
  gatling: { n: 'Gatling post', w: 1, h: 1, cost: { timber: 10, brass: 14 }, hp: 190, c: '#c08a34', tech: 'gatling', gun: { dmg: 11, rate: 5, reach: 24 }, d: 'Shoots on its own. Uses the town’s rounds.' },
  cannon: { n: 'Rail cannon', w: 1, h: 1, cost: { ore: 24, brass: 22, sulphur: 8 }, hp: 260, c: '#4a5a6a', tech: 'cannon', gun: { dmg: 95, rate: .55, reach: 32, boom: 3 }, d: 'Slow, and hits everything nearby.' },
}
export const FIXED = { shaft: { n: 'The shaft', w: 2, h: 2, c: '#54f0a4', d: 'The way down.' }, depot: { n: 'Depot', w: 2, h: 2, c: '#b9803f', d: 'Drop off what you carry, and refill rounds and oil.' }, store: { n: 'General store', w: 2, h: 2, c: '#3f8a80', d: 'New stock every morning. It pays brass for what you bring in.' }, lamp: { n: 'Town lamp', w: 1, h: 1, c: '#7dffb2', hp: 420, d: 'Holds the night fog off the middle of town. If it goes out, the fog comes in and the stores are looted.' } }
// The ghost town, as you find it.
export const RUINS = [['bunkhouse', 3, 3], ['workshop', 6, 3], ['storehouse', 15, 3], ['saloon', 3, 9], ['assay', 7, 9], ['smithy', 12, 9], ['chapel', 16, 9], ['farm', 8, 12], ['bunkhouse', 13, 12], ['tower', 0, 6]]
export const JOBS = { timber: ['Cut timber', .085, 2], stone: ['Break stone', .07, 2], ore: ['Dig ore', .05, 2], food: ['Farm', .13, 0], brass: ['Smelt brass', .05, 0], rounds: ['Load rounds', .28, 0], guard: ['Stand guard', 0, 6], mend: ['Mend walls', 0, 3] }   // name, made a second, places without a building

export const TECH = {
  hauling: ['Hauling', 0, 0, [], { timber: 20 }, 'Nodes give a fifth more.'], assaying: ['Assaying', 1, 0, [], { stone: 20, ore: 6 }, 'Unlocks the assay office.'], masonry: ['Masonry', 2, 0, [], { stone: 30 }, 'Unlocks stone walls.'], hospitality: ['Hospitality', 3, 0, [], { timber: 30, food: 16 }, 'Unlocks the saloon.'],
  winch: ['Steam winch', 0, 1, ['hauling'], { ore: 24, brass: 8 }, 'Ride to any level you have reached, not only the last one.'], smelting: ['Smelting', 1, 1, ['assaying'], { ore: 26, stone: 20 }, 'Unlocks the smithy.'], gatling: ['Gatling', 2, 1, ['masonry'], { ore: 18, brass: 14 }, 'Unlocks the Gatling post.'], plumbing: ['Plumbing', 3, 1, ['hospitality'], { brass: 14, timber: 30 }, 'Unlocks the water tower.'],
  carbide: ['Carbide lamps', 0, 2, ['winch'], { ore: 30, sulphur: 10 }, 'Your lamp lasts twice as long and lights further.'], powder: ['Powder', 1, 2, ['smelting'], { sulphur: 16, brass: 12 }, 'Unlocks the powder works.'], cannon: ['Rail cannon', 2, 2, ['gatling', 'smelting'], { ore: 50, brass: 30, sulphur: 14 }, 'Unlocks the rail cannon.'], faith: ['Faith', 3, 2, ['plumbing'], { timber: 60, aether: 2 }, 'Unlocks the chapel.'],
  aether: ['Aether lamps', 1, 3, ['carbide', 'powder'], { aether: 10, brass: 30 }, 'Mini lamps push the fog half as far again and burn monsters.'], deep: ['The deep shaft', 2, 3, ['cannon', 'powder'], { aether: 16, ore: 80 }, 'Levels below 5 open, with better finds.'],
}
export const SKILL = {
  steady: ['Steady hand', 0, 0, [], 'A quarter less spread.', { spread: -25 }], back: ['Strong back', 1, 0, [], 'One more row in your pack.', { rows: 1 }], mayor: ['Good word', 2, 0, [], 'Hands work 15% faster.', { work: .15 }],
  quick: ['Quick fingers', 0, 1, ['steady'], 'Reload a quarter faster.', { load: -25 }], pick: ['Prospector', 1, 1, ['back'], 'Mine a third faster.', { mine: 33 }], thrift: ['Thrift', 2, 1, ['mayor'], 'Buildings cost 15% less.', { thrift: .15 }],
  dead: ['Dead eye', 0, 2, ['quick'], '12% more critical chance.', { crit: 12 }], nose: ['Nose for it', 1, 2, ['pick'], 'Find rarer things.', { luck: 20 }], drill: ['Militia', 2, 2, ['thrift'], 'Guards and turrets hit 40% harder.', { militia: .4 }],
  fury: ['Last round', 0, 3, ['dead'], 'The last round in a magazine does triple.', { last: 1 }], tough: ['Too stubborn', 1, 3, ['nose'], '35 more health.', { hp: 35 }], walls: ['Built to last', 2, 3, ['drill'], 'Everything you build has half as much health again.', { sturdy: .5 }],
}

// Monsters: health, speed, damage, swing time, reach, xp, sprite pixels a metre, eye height of the sprite's middle.
export const FOES = {
  pale: { n: 'Pale', hp: 44, sp: 4.1, dmg: 9, rate: 1.1, reach: 2, xp: 8, ppm: 31, mid: .78, r: .65, h: 1.35, cost: 1, drop: .16 },
  hound: { n: 'Fog hound', hp: 70, sp: 5, dmg: 13, rate: 1.4, reach: 2.2, xp: 16, ppm: 34, mid: .95, r: .6, h: 1.6, cost: 2.2, drop: .2, leap: 8 },
  lamplighter: { n: 'Lamplighter', hp: 170, sp: 2.1, dmg: 15, rate: 2.2, reach: 17, xp: 30, ppm: 32, mid: 1.42, r: .5, h: 2.7, cost: 4, drop: .5, bolt: '#6dffb0' },
  jumper: { n: 'Claim jumper', hp: 62, sp: 3, dmg: 7, rate: 1.5, reach: 19, xp: 12, ppm: 42, mid: 1.06, r: .42, h: 1.9, cost: 1.6, drop: .34, bolt: '#ffd27a' },
  foreman: { n: 'The Foreman', hp: 1500, sp: 1.9, dmg: 42, rate: 1.7, reach: 3.4, xp: 260, ppm: 22, mid: 2.05, r: 1.3, h: 4, cost: 20, drop: 1, boss: 1 },
}
export const HANDS = ['Ada', 'Moses', 'Tilly', 'Gus', 'Wren', 'Otis', 'Nell', 'Barnaby', 'Ivy', 'Clem', 'Dot', 'Silas', 'Mabel', 'Ezra', 'Fern', 'Amos']
export const STEPS = [
  ['Cut some timber: hold fire with the pick (3) at a dead tree', S => S.flag.cut], ['Drop it off at the depot, by the headframe', S => S.flag.drop], ['Open the town plan (B) and restore a bunkhouse', S => S.built.some(b => b.t === 'bunkhouse' && !b.ruin)],
  ['Give your new hands a job in the town plan', S => Object.values(S.jobs).some(n => n > 0)], ['Go down the shaft for ore', S => S.deep > 0], ['Restore the workshop', S => S.built.some(b => b.t === 'workshop' && !b.ruin)], ['Last a night', S => S.day > 1], ['Unlock something in know-how (K)', S => S.tech.length > 0], ['Reach level 5 of the mine', S => S.deep >= 5], ['Beat the Foreman on night 5', S => S.flag.boss],
]

// ---- fog, in metres. By day it waits this far outside the town. By night only lamps hold it off.
export const FOG = { day: 17, lamp: 23, mini: 11.5, creep: 26 }   // creep: seconds it takes to come in, and to go

// ---- making things. rounds, oil and tonic go in your pack. need is the workshop level.
export const MAKE = {
  rounds: { out: ['res', 'rounds', 20], cost: { ore: 3, brass: 2 } }, oil: { out: ['res', 'oil', 3], cost: { food: 6, timber: 2 } }, tonic: { out: ['res', 'tonic', 1], cost: { food: 8, oil: 1 } },
  dynamite: { out: ['gear', 'dynamite'], cost: { sulphur: 12, brass: 4, timber: 4 }, need: 1 }, flare: { out: ['gear', 'flare'], cost: { oil: 4, sulphur: 4, brass: 2 }, need: 1 }, flask: { out: ['gear', 'flask'], cost: { brass: 10, food: 12 }, need: 1 }, decoy: { out: ['gear', 'decoy'], cost: { brass: 12, timber: 6 }, need: 1 },
  revolver: { out: ['gun', 'revolver'], cost: { ore: 12, brass: 8, timber: 4 }, need: 1 }, coach: { out: ['gun', 'coach'], cost: { ore: 18, brass: 10, timber: 10 }, need: 1 }, lever: { out: ['gun', 'lever'], cost: { ore: 28, brass: 16, timber: 12 }, need: 1 }, long: { out: ['gun', 'long'], cost: { ore: 44, brass: 26, timber: 14 }, need: 2 }, crank: { out: ['gun', 'crank'], cost: { ore: 52, brass: 40, timber: 10 }, need: 2 },
}
// The store. Prices are in brass: [price a lot, how many in a lot]. It buys for a good deal less.
export const GOODS = { rounds: [5, 30], oil: [4, 4], tonic: [5, 1], food: [3, 12], timber: [5, 15], stone: [5, 12], ore: [7, 10], sulphur: [8, 8], aether: [30, 1] }
export const SELL = { timber: [2, 15], stone: [2, 12], food: [1, 10], ore: [3, 10], sulphur: [4, 8], aether: [12, 1] }
export const PRICE = { revolver: 13, coach: 18, lever: 27, long: 42, crank: 52, part: 9, gear: 11 }, PRICEBY = [1, 1.9, 3.8, 8, 17, 36]
