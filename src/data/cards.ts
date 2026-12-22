import { CardData } from '@/types/game';

export const CARDS_DATABASE: CardData[] = [
  {
    id: 'c01',
    name: 'Inferno Dragon',
    atk: 2400,
    element: 'FIRE',
    rarity: 'LEGENDARY',
    image: '/cards/inferno-dragon.webp',
    effect: { type: 'PIERCE', value: 500, description: 'Deals +500 bonus direct LP damage when winning a column clash.' }
  },
  {
    id: 'c02',
    name: 'Abyssal Queen',
    atk: 1900,
    element: 'WATER',
    rarity: 'EPIC',
    image: '/cards/water-queen.webp',
    effect: { type: 'HEAL', value: 800, description: 'Restores 800 LP to you before combat begins.' }
  },
  {
    id: 'c03',
    name: 'Shadow Assassin',
    atk: 1700,
    element: 'DARK',
    rarity: 'RARE',
    image: '/cards/shadow-assassin.webp',
    effect: { type: 'DESTROY_OPP', value: 0, description: 'Destroys the opposing card in the same column before combat!' }
  },
  {
    id: 'c04',
    name: 'Radiant Paladin',
    atk: 1800,
    element: 'LIGHT',
    rarity: 'RARE',
    image: '/cards/light-warrior.webp',
    effect: { type: 'BOOST_ALL', value: 400, description: 'Increases ATK of all your active cards on the board by +400.' }
  },
  {
    id: 'c05',
    name: 'Ancient Golem',
    atk: 2100,
    element: 'EARTH',
    rarity: 'RARE',
    image: '/cards/stone-golem.webp',
    effect: { type: 'SHIELD', value: 1, description: 'Enters with a Shield that blocks one destruction effect or battle loss.' }
  },
  {
    id: 'c06',
    name: 'Crimson Vampire',
    atk: 2000,
    element: 'DARK',
    rarity: 'EPIC',
    image: '/cards/crimson-vampire.webp',
    effect: { type: 'DRAIN', value: 600, description: 'Drains 600 LP from your opponent and adds it to yours.' }
  },
  {
    id: 'c07',
    name: 'Gale Falcon',
    atk: 1600,
    element: 'WIND',
    rarity: 'COMMON',
    image: '/cards/gale-falcon.webp',
    effect: { type: 'SYNERGY', value: 300, description: 'Gains +300 ATK for each other WIND card on your board.' }
  },
  {
    id: 'c08',
    name: 'Magma Vanguard',
    atk: 2100,
    element: 'FIRE',
    rarity: 'RARE',
    image: '/cards/magma-vanguard.webp',
    effect: { type: 'COMEBACK', value: 450, description: 'Cornered, the vanguard burns hotter: gains +450 ATK while you have fewer life points than your opponent.' }
  },
  {
    id: 'c09',
    name: 'Frost Archmage',
    atk: 1500,
    element: 'WATER',
    rarity: 'COMMON',
    image: '/cards/frost-archmage.webp',
    effect: { type: 'WEAKEN', value: 600, description: 'Freezes the opposing card in this column, reducing its ATK by 600.' }
  },
  {
    id: 'c10',
    name: 'Solana Champion',
    atk: 2500,
    element: 'LIGHT',
    rarity: 'LEGENDARY',
    image: '/cards/solana-champion.webp',
    effect: { type: 'BOOST_ALL', value: 500, description: 'Empowers your entire board with +500 ATK.' }
  },
  {
    id: 'c11',
    name: 'Verdant Spirit',
    atk: 1400,
    element: 'EARTH',
    rarity: 'COMMON',
    image: '/cards/verdant-spirit.webp',
    effect: { type: 'HEAL', value: 1000, description: 'Heals 1000 LP upon activation.' }
  },
  {
    id: 'c12',
    name: 'Storm Sovereign',
    atk: 2050,
    element: 'WIND',
    rarity: 'EPIC',
    image: '/cards/storm-sovereign.webp',
    effect: { type: 'PIERCE', value: 400, description: 'Deals +400 extra LP damage when breaking through an enemy.' }
  },
  {
    id: 'c13',
    name: 'Hellfire Hound',
    atk: 1850,
    element: 'FIRE',
    rarity: 'COMMON',
    image: '/cards/hellfire-hound.webp',
    effect: { type: 'PIERCE', value: 300, description: 'Inflicts +300 bonus LP damage on column victory.' }
  },
  {
    id: 'c14',
    name: 'Tidal Guardian',
    atk: 1950,
    element: 'WATER',
    rarity: 'RARE',
    image: '/cards/tidal-guardian.webp',
    effect: { type: 'SHIELD', value: 1, description: 'Deploys with a protective Shield.' }
  },
  {
    id: 'c15',
    name: 'Dune Colossus',
    atk: 2100,
    element: 'EARTH',
    rarity: 'EPIC',
    image: '/cards/dune-colossus.webp',
    effect: { type: 'SYNERGY', value: 350, description: 'Gains +350 ATK for each other EARTH card on your board.' }
  },
  {
    id: 'c16',
    name: 'Tempest Striker',
    atk: 1750,
    element: 'WIND',
    rarity: 'RARE',
    image: '/cards/tempest-striker.webp',
    effect: { type: 'WEAKEN', value: 800, description: 'A cutting gale reduces the ATK of the opposing card by 800 before combat.' }
  },
  {
    id: 'c17',
    name: 'Seraph of Dawn',
    atk: 2150,
    element: 'LIGHT',
    rarity: 'EPIC',
    image: '/cards/seraph-of-dawn.webp',
    effect: { type: 'DRAIN', value: 500, description: 'Steals 500 LP from the opponent and restores 500 LP to you.' }
  },
  {
    id: 'c18',
    name: 'Abyssal Overlord',
    atk: 2600,
    element: 'DARK',
    rarity: 'LEGENDARY',
    image: '/cards/abyssal-overlord.webp',
    effect: { type: 'DRAIN', value: 700, description: 'Drains 700 LP from the opponent before combat.' }
  },
  {
    id: 'c19',
    name: 'Ember Imp',
    atk: 1350,
    element: 'FIRE',
    rarity: 'COMMON',
    image: '/cards/ember-imp.webp',
    effect: { type: 'SYNERGY', value: 250, description: 'Gains +250 ATK for each other FIRE card on your board.' }
  },
  {
    id: 'c20',
    name: 'Crystal Wyrm',
    atk: 2350,
    element: 'LIGHT',
    rarity: 'LEGENDARY',
    image: '/cards/crystal-wyrm.webp',
    effect: { type: 'SHIELD', value: 1, description: 'High ATK paired with a protective Shield.' }
  },
   {
    id: 'c21',
    name: 'Chronos Sentinel',
    atk: 2000,
    element: 'LIGHT',
    rarity: 'EPIC',
    image: '/cards/chronos-sentinel.webp',
    effect: { type: 'SHIELD', value: 1, description: 'Time bends around its armor: enters with a Shield that blocks one destruction effect or battle loss.' }
  },
  {
    id: 'c22',
    name: 'Solar Sovereign',
    atk: 2550,
    element: 'LIGHT',
    rarity: 'LEGENDARY',
    image: '/cards/solar-sovereign.webp',
    effect: { type: 'BOOST_ALL', value: 450, description: 'The eclipse crowns your army: all your cards on the board gain +450 ATK.' }
  },
  {
    id: 'c23',
    name: 'Void Weaver',
    atk: 1850,
    element: 'DARK',
    rarity: 'EPIC',
    image: '/cards/void-weaver.webp',
    effect: { type: 'DESTROY_OPP', value: 0, description: 'Tears a rift in space and destroys the opposing card in this column before combat.' }
  },
  {
    id: 'c24',
    name: 'Venom Stalker',
    atk: 1850,
    element: 'EARTH',
    rarity: 'RARE',
    image: '/cards/venom-stalker.webp',
    effect: { type: 'WEAKEN', value: 700, description: 'Its toxic bite withers the opposing card in this column, reducing its ATK by 700.' }
  },
  {
    id: 'c25',
    name: 'Hex Cultist',
    atk: 1450,
    element: 'DARK',
    rarity: 'COMMON',
    image: '/cards/hex-cultist.webp',
    effect: { type: 'DRAIN', value: 300, description: 'Drains 300 LP from your opponent and adds it to yours.' }
  },
  {
    id: 'c26',
    name: 'Magma Wyvern',
    atk: 2150,
    element: 'FIRE',
    rarity: 'EPIC',
    image: '/cards/magma-wyvern.webp',
    effect: { type: 'PIERCE', value: 450, description: 'Molten breath deals +450 bonus LP damage when breaking through an enemy.' }
  },
  {
    id: 'c27',
    name: 'Frost Valkyrie',
    atk: 1800,
    element: 'WATER',
    rarity: 'RARE',
    image: '/cards/frost-valkyrie.webp',
    effect: { type: 'HEAL', value: 700, description: 'Aurora light restores 700 LP to you before combat begins.' }
  },
  {
    id: 'c28',
    name: 'Ironclad Juggernaut',
    atk: 1900,
    element: 'EARTH',
    rarity: 'COMMON',
    image: '/cards/ironclad-juggernaut.webp',
    effect: { type: 'NONE', value: 0, description: 'Brute force and heavy iron. No tricks, just raw power.' }
  },
  {
    id: 'c29',
    name: 'Cybernet Beast',
    atk: 1650,
    element: 'WIND',
    rarity: 'COMMON',
    image: '/cards/cybernet-beast.webp',
    effect: { type: 'PIERCE', value: 250, description: 'Electrified claws deal +250 bonus LP damage on column victory.' }
  },
  {
    id: 'c30',
    name: 'Astral Phoenix',
    atk: 2400,
    element: 'FIRE',
    rarity: 'LEGENDARY',
    image: '/cards/astral-phoenix.webp',
    effect: { type: 'HEAL', value: 1000, description: 'Reborn among the stars: restores 1000 LP to you before combat begins.' }
  },
  {
    id: 'c31',
    name: 'Moonlit Banshee',
    atk: 1750,
    element: 'DARK',
    rarity: 'RARE',
    image: '/cards/moonlit-banshee.webp',
    effect: { type: 'DRAIN', value: 400, description: 'Her wail drains 400 LP from your opponent and adds it to yours.' }
  },
  {
    id: 'c32',
    name: 'Abyssal Leviathan',
    atk: 2600,
    element: 'WATER',
    rarity: 'LEGENDARY',
    image: '/cards/abyssal-leviathan.webp',
    effect: { type: 'PIERCE', value: 600, description: 'Rising from the deep, it deals +600 bonus LP damage when winning a column clash.' }
  },
  {
    id: 'c33',
    name: 'Starlight Ranger',
    atk: 1750,
    element: 'WIND',
    rarity: 'RARE',
    image: '/cards/starlight-ranger.webp',
    effect: { type: 'SYNERGY', value: 350, description: 'Her starlit volley chains with the wind: gains +350 ATK for each other WIND card on your board.' }
  },
  {
    id: 'c34',
    name: 'Ruin Goliath',
    atk: 2150,
    element: 'EARTH',
    rarity: 'EPIC',
    image: '/cards/ruin-goliath.webp',
    effect: { type: 'REFLECT', value: 500, description: 'Ancient stone armor bursts apart: if it loses its clash, the winning player takes 500 extra damage.' }
  },
  {
    id: 'c35',
    name: 'Storm Drake',
    atk: 2100,
    element: 'WIND',
    rarity: 'EPIC',
    image: '/cards/storm-drake.webp',
    effect: { type: 'PIERCE', value: 400, description: 'Lightning arcs through the defense: +400 bonus LP damage when breaking through an enemy.' }
  },
  {
    id: 'c36',
    name: 'Grave Warden',
    atk: 1500,
    element: 'DARK',
    rarity: 'COMMON',
    image: '/cards/grave-warden.webp',
    effect: { type: 'HEAL', value: 600, description: 'The lantern gathers lost souls and restores 600 LP to you before combat begins.' }
  },
  {
    id: 'c37',
    name: 'Prism Elemental',
    atk: 1900,
    element: 'LIGHT',
    rarity: 'EPIC',
    image: '/cards/prism-elemental.webp',
    effect: { type: 'BOOST_ALL', value: 350, description: 'Refracted light empowers your board: all your cards gain +350 ATK.' }
  },
  {
    id: 'c38',
    name: 'Iron Hydra',
    atk: 1800,
    element: 'FIRE',
    rarity: 'COMMON',
    image: '/cards/iron-hydra.webp',
    effect: { type: 'PIERCE', value: 300, description: 'Four furnace heads deal +300 bonus LP damage on column victory.' }
  },
  {
    id: 'c39',
    name: 'Neon Ronin',
    atk: 1500,
    element: 'DARK',
    rarity: 'COMMON',
    image: '/cards/neon-ronin.webp',
    effect: { type: 'WEAKEN', value: 700, description: 'One clean cut cripples the opposing card in this column, reducing its ATK by 700.' }
  },
  {
    id: 'c40',
    name: 'Cinder Berserker',
    atk: 1800,
    element: 'FIRE',
    rarity: 'RARE',
    image: '/cards/cinder-berserker.webp',
    effect: { type: 'COMEBACK', value: 500, description: 'Blood rage rises as he bleeds: gains +500 ATK while you have fewer life points than your opponent.' }
  },
  {
    id: 'c41',
    name: 'Void Titan',
    atk: 2550,
    element: 'DARK',
    rarity: 'LEGENDARY',
    image: '/cards/void-titan.webp',
    effect: { type: 'PIERCE', value: 700, description: 'A colossus forged from the cosmos: deals +700 bonus LP damage when winning a column clash.' }
  },
  {
    id: 'c42',
    name: 'Thorn Warden',
    atk: 2100,
    element: 'EARTH',
    rarity: 'EPIC',
    image: '/cards/thorn-warden.webp',
    effect: { type: 'REFLECT', value: 500, description: 'Living roots whip back: if it loses its clash, the winning player takes 500 extra damage.' }
  },
  {
    id: 'c43',
    name: 'Eclipse Seer',
    atk: 1800,
    element: 'DARK',
    rarity: 'RARE',
    image: '/cards/eclipse-seer.webp',
    effect: { type: 'SYNERGY', value: 400, description: 'Under the eclipse, the dark gathers: gains +400 ATK for each other DARK card on your board.' }
  },
  {
    id: 'c44',
    name: 'Ember Duelist',
    atk: 1700,
    element: 'FIRE',
    rarity: 'COMMON',
    image: '/cards/ember-duelist.webp',
    effect: { type: 'PIERCE', value: 250, description: 'A flaming blade deals +250 bonus LP damage on column victory.' }
  },
  {
    id: 'c45',
    name: 'Magma Basilisk',
    atk: 2000,
    element: 'FIRE',
    rarity: 'RARE',
    image: '/cards/magma-basilisk.webp',
    effect: { type: 'SHIELD', value: 1, description: 'Molten scales: enters with a Shield that blocks one destruction effect or battle loss.' }
  },
  {
    id: 'c46',
    name: 'Frostbite Revenant',
    atk: 2000,
    element: 'WATER',
    rarity: 'RARE',
    image: '/cards/frostbite-revenant.webp',
    effect: { type: 'COMEBACK', value: 400, description: 'The frozen dead refuse to fall: gains +400 ATK while you have fewer life points than your opponent.' }
  },
  {
    id: 'c47',
    name: 'Rift Engineer',
    atk: 1450,
    element: 'LIGHT',
    rarity: 'COMMON',
    image: '/cards/rift-engineer.webp',
    effect: { type: 'SYNERGY', value: 250, description: 'Her drones link up with allied tech: gains +250 ATK for each other LIGHT card on your board.' }
  },
  {
    id: 'c48',
    name: 'Tidecaller Siren',
    atk: 1850,
    element: 'WATER',
    rarity: 'EPIC',
    image: '/cards/tidecaller-siren.webp',
    effect: { type: 'HEAL', value: 900, description: 'The moonlit tide restores 900 LP to you before combat begins.' }
  },
  {
    id: 'c49',
    name: 'Nether Stalker',
    atk: 1450,
    element: 'DARK',
    rarity: 'COMMON',
    image: '/cards/nether-stalker.webp',
    effect: { type: 'SILENCE', value: 0, description: 'Slips through a rift and silences the opposing card in this column, so its effect does not fire this round.' }
  },
  {
    id: 'c50',
    name: 'Sunfire Wyrm',
    atk: 2150,
    element: 'LIGHT',
    rarity: 'EPIC',
    image: '/cards/sunfire-wyrm.webp',
    effect: { type: 'PIERCE', value: 450, description: 'Golden flames burn through defenses: +450 bonus LP damage when breaking through an enemy.' }
  },
    {
    id: 'c51',
    name: 'Ironclad Sentinel',
    atk: 2000,
    element: 'EARTH',
    rarity: 'RARE',
    image: '/cards/ironclad-sentinel.webp',
    effect: { type: 'SHIELD', value: 1, description: 'Holds the wall: enters with a Shield that blocks one destruction effect or battle loss.' }
  },
  {
    id: 'c52',
    name: 'Cinder Colossus',
    atk: 2100,
    element: 'FIRE',
    rarity: 'EPIC',
    image: '/cards/cinder-colossus.webp',
    effect: { type: 'SYNERGY', value: 400, description: 'Molten core stoked by its kin: gains +400 ATK for each other FIRE card on your board.' }
  },
  {
    id: 'c53',
    name: 'Rift Shaman',
    atk: 1500,
    element: 'WATER',
    rarity: 'COMMON',
    image: '/cards/rift-shaman.webp',
    effect: { type: 'SILENCE', value: 0, description: 'Spirit runes seal the enemy: silences the opposing card in this column, so its effect does not fire this round.' }
  },
  {
    id: 'c54',
    name: 'Nova Dragon',
    atk: 2450,
    element: 'FIRE',
    rarity: 'LEGENDARY',
    image: '/cards/nova-dragon.webp',
    effect: { type: 'PIERCE', value: 650, description: 'A breath of collapsing stars deals +650 bonus LP damage when winning a column clash.' }
  },
  {
    id: 'c55',
    name: 'Abyssal Specter',
    atk: 1700,
    element: 'DARK',
    rarity: 'RARE',
    image: '/cards/abyssal-specter.webp',
    effect: { type: 'SYNERGY', value: 350, description: 'The crypt calls its own: gains +350 ATK for each other DARK card on your board.' }
  },
  {
    id: 'c56',
    name: 'Solar Valkyrie',
    atk: 1900,
    element: 'LIGHT',
    rarity: 'RARE',
    image: '/cards/solar-valkyrie.webp',
    effect: { type: 'PIERCE', value: 400, description: 'Her spear of sunfire deals +400 bonus LP damage when winning a column clash.' }
  },
  {
    id: 'c57',
    name: 'Zephyr Ranger',
    atk: 1550,
    element: 'WIND',
    rarity: 'COMMON',
    image: '/cards/zephyr-ranger.webp',
    effect: { type: 'WEAKEN', value: 500, description: 'A gale-guided arrow pins the opposing card in this column, reducing its ATK by 500.' }
  },
  {
    id: 'c58',
    name: 'Coral Leviathan',
    atk: 2000,
    element: 'WATER',
    rarity: 'EPIC',
    image: '/cards/coral-leviathan.webp',
    effect: { type: 'SYNERGY', value: 400, description: 'The tide rises with the fleet: gains +400 ATK for each other WATER card on your board.' }
  },
  {
    id: 'c59',
    name: 'Astral Warden',
    atk: 1850,
    element: 'EARTH',
    rarity: 'RARE',
    image: '/cards/astral-warden.webp',
    effect: { type: 'BOOST_ALL', value: 300, description: 'Constellations guide your lines: all your cards on the board gain +300 ATK.' }
  },
  {
    id: 'c60',
    name: 'Bloodmoon Stalker',
    atk: 1700,
    element: 'DARK',
    rarity: 'COMMON',
    image: '/cards/bloodmoon-stalker.webp',
    effect: { type: 'COMEBACK', value: 400, description: 'Hunting beneath the red moon, it grows bolder when losing: gains +400 ATK while you have fewer life points than your opponent.' }
  },
  {
    id: 'c61',
    name: 'Dread Reaver',
    atk: 2150,
    element: 'DARK',
    rarity: 'EPIC',
    image: '/cards/dread-reaver.webp',
    effect: { type: 'COMEBACK', value: 600, description: 'His cursed axe hungers when wounded: gains +600 ATK while you have fewer life points than your opponent.' }
  },
  {
    id: 'c62',
    name: 'Pyre Witch',
    atk: 1750,
    element: 'FIRE',
    rarity: 'RARE',
    image: '/cards/pyre-witch.webp',
    effect: { type: 'WEAKEN', value: 700, description: 'Her scorching orbs burn the opposing card in this column, reducing its ATK by 700.' }
  },
  {
    id: 'c63',
    name: 'Gale Warden',
    atk: 1650,
    element: 'WIND',
    rarity: 'COMMON',
    image: '/cards/gale-warden.webp',
    effect: { type: 'PIERCE', value: 300, description: 'Spinning wind blades deal +300 bonus LP damage on column victory.' }
  },
  {
    id: 'c64',
    name: 'Dawnblade Vanguard',
    atk: 1500,
    element: 'LIGHT',
    rarity: 'COMMON',
    image: '/cards/dawnblade-vanguard.webp',
    effect: { type: 'HEAL', value: 700, description: 'The rising sun mends his wounds: restores 700 LP to you before combat begins.' }
  },
  {
    id: 'c65',
    name: 'Void Wraith',
    atk: 1750,
    element: 'DARK',
    rarity: 'RARE',
    image: '/cards/void-wraith.webp',
    effect: { type: 'REFLECT', value: 400, description: 'Half in another dimension: if it loses its clash, the winning player takes 400 extra damage.' }
  },
  {
    id: 'c66',
    name: 'Tidebreaker Knight',
    atk: 1950,
    element: 'WATER',
    rarity: 'EPIC',
    image: '/cards/tidebreaker-knight.webp',
    effect: { type: 'DESTROY_OPP', value: 0, description: 'A storm-charged trident strike destroys the opposing card in this column before combat.' }
  },
  {
    id: 'c67',
    name: 'Starforged Titan',
    atk: 2500,
    element: 'EARTH',
    rarity: 'LEGENDARY',
    image: '/cards/starforged-titan.webp',
    effect: { type: 'BOOST_ALL', value: 450, description: 'Orbiting rings of starlight empower your army: all your cards on the board gain +450 ATK.' }
  },
  {
    id: 'c68',
    name: 'Mire Stalker',
    atk: 1600,
    element: 'EARTH',
    rarity: 'COMMON',
    image: '/cards/mire-stalker.webp',
    effect: { type: 'DRAIN', value: 300, description: 'Its venomous bite drains 300 LP from your opponent and adds it to yours.' }
  },
  {
    id: 'c69',
    name: 'Glimmer Drake',
    atk: 2000,
    element: 'WIND',
    rarity: 'EPIC',
    image: '/cards/glimmer-drake.webp',
    effect: { type: 'SYNERGY', value: 400, description: 'It rides the night wind with its kin: gains +400 ATK for each other WIND card on your board.' }
  },
  {
    id: 'c70',
    name: 'Sunstone Golem',
    atk: 1850,
    element: 'EARTH',
    rarity: 'RARE',
    image: '/cards/sunstone-golem.webp',
    effect: { type: 'HEAL', value: 800, description: 'Desert sunstones glow with life: restores 800 LP to you before combat begins.' }
  },
    {
    id: 'c71',
    name: 'Shadow Harvester',
    atk: 2000,
    element: 'DARK',
    rarity: 'EPIC',
    image: '/cards/shadow-harvester.webp',
    effect: { type: 'DRAIN', value: 600, description: 'His scythe reaps life itself: drains 600 LP from your opponent and adds it to yours.' }
  },
  {
    id: 'c72',
    name: 'Radiant Seraph',
    atk: 1800,
    element: 'LIGHT',
    rarity: 'RARE',
    image: '/cards/radiant-seraph.webp',
    effect: { type: 'HEAL', value: 900, description: 'Golden light mends her allies: restores 900 LP to you before combat begins.' }
  },
  {
    id: 'c73',
    name: 'Aether Hound',
    atk: 1500,
    element: 'WIND',
    rarity: 'COMMON',
    image: '/cards/aether-hound.webp',
    effect: { type: 'SYNERGY', value: 250, description: 'It runs faster with the pack: gains +250 ATK for each other WIND card on your board.' }
  },
  {
    id: 'c74',
    name: 'Glacier Colossus',
    atk: 2100,
    element: 'WATER',
    rarity: 'RARE',
    image: '/cards/glacier-colossus.webp',
    effect: { type: 'REFLECT', value: 400, description: 'Armor of ancient ice shatters outward: if it loses its clash, the winning player takes 400 extra damage.' }
  },
  {
    id: 'c75',
    name: 'Obsidian Wyvern',
    atk: 1800,
    element: 'DARK',
    rarity: 'COMMON',
    image: '/cards/obsidian-wyvern.webp',
    effect: { type: 'PIERCE', value: 300, description: 'Razor wings of volcanic glass deal +300 bonus LP damage on column victory.' }
  },
  {
    id: 'c76',
    name: 'Verdant Dryad',
    atk: 1450,
    element: 'EARTH',
    rarity: 'COMMON',
    image: '/cards/verdant-dryad.webp',
    effect: { type: 'HEAL', value: 800, description: 'The forest answers her call: restores 800 LP to you before combat begins.' }
  },
  {
    id: 'c77',
    name: 'Hellstorm Fiend',
    atk: 2050,
    element: 'FIRE',
    rarity: 'EPIC',
    image: '/cards/hellstorm-fiend.webp',
    effect: { type: 'SYNERGY', value: 400, description: 'Burning chains call more fire: gains +400 ATK for each other FIRE card on your board.' }
  },
  {
    id: 'c78',
    name: 'Tempest Djinn',
    atk: 2450,
    element: 'WIND',
    rarity: 'LEGENDARY',
    image: '/cards/tempest-djinn.webp',
    effect: { type: 'WEAKEN', value: 900, description: 'The storm drains the strength of its foe: the opposing card in this column loses 900 ATK before combat.' }
  },
  {
    id: 'c79',
    name: 'Abyssal Kraken',
    atk: 2200,
    element: 'WATER',
    rarity: 'EPIC',
    image: '/cards/abyssal-kraken.webp',
    effect: { type: 'PIERCE', value: 550, description: 'Tentacles crush every defense: +550 bonus LP damage when winning a column clash.' }
  },
  {
    id: 'c80',
    name: 'Chronomancer',
    atk: 1700,
    element: 'WIND',
    rarity: 'RARE',
    image: '/cards/chronomancer.webp',
    effect: { type: 'RALLY', value: 350, description: 'He bends time in your favor: the cards in the lanes next to it gain +350 ATK.' }
  },
   {
    id: 'c81',
    name: 'Cloudbreak Monk',
    atk: 1750,
    element: 'WIND',
    rarity: 'RARE',
    image: '/cards/cloudbreak-monk.webp',
    effect: { type: 'SYNERGY', value: 350, description: 'Calm in the storm: gains +350 ATK for each other WIND card on your board.' }
  },
  {
    id: 'c82',
    name: 'Zephyr Corsair',
    atk: 1600,
    element: 'WIND',
    rarity: 'COMMON',
    image: '/cards/zephyr-corsair.webp',
    effect: { type: 'PIERCE', value: 250, description: 'A daring boarding strike deals +250 bonus LP damage on column victory.' }
  },
  {
    id: 'c83',
    name: 'Hollow Roc',
    atk: 2050,
    element: 'WIND',
    rarity: 'EPIC',
    image: '/cards/hollow-roc.webp',
    effect: { type: 'RALLY', value: 400, description: 'Its giant wings lift the lanes beside it: the cards in the lanes next to it gain +400 ATK.' }
  },
  {
    id: 'c84',
    name: 'Dustdevil Dancer',
    atk: 1500,
    element: 'WIND',
    rarity: 'COMMON',
    image: '/cards/dustdevil-dancer.webp',
    effect: { type: 'WEAKEN', value: 600, description: 'A blinding whirl of sand reduces the ATK of the opposing card in this column by 600.' }
  },
  {
    id: 'c85',
    name: 'Coral Warden',
    atk: 1850,
    element: 'WATER',
    rarity: 'RARE',
    image: '/cards/coral-warden.webp',
    effect: { type: 'SHIELD', value: 1, description: 'Living coral armor: enters with a Shield that blocks one destruction effect or battle loss.' }
  },
  {
    id: 'c86',
    name: 'Glacier Orca',
    atk: 2150,
    element: 'WATER',
    rarity: 'EPIC',
    image: '/cards/glacier-orca.webp',
    effect: { type: 'PIERCE', value: 400, description: 'Bursting through the ice wall deals +400 bonus LP damage when breaking through an enemy.' }
  },
  {
    id: 'c87',
    name: 'Rainbringer Druid',
    atk: 1400,
    element: 'WATER',
    rarity: 'COMMON',
    image: '/cards/rainbringer-druid.webp',
    effect: { type: 'HEAL', value: 600, description: 'Healing rain restores 600 LP to you before combat begins.' }
  },
  {
    id: 'c88',
    name: 'Geode Sentinel',
    atk: 2100,
    element: 'EARTH',
    rarity: 'EPIC',
    image: '/cards/geode-sentinel.webp',
    effect: { type: 'SHIELD', value: 1, description: 'Crystal-hard stone body: enters with a Shield that blocks one destruction effect or battle loss.' }
  },
  {
    id: 'c89',
    name: 'Barrow Tiller',
    atk: 1600,
    element: 'EARTH',
    rarity: 'COMMON',
    image: '/cards/barrow-tiller.webp',
    effect: { type: 'SYNERGY', value: 250, description: 'Rooted in the soil: gains +250 ATK for each other EARTH card on your board.' }
  },
  {
    id: 'c90',
    name: 'Rootbound Stag',
    atk: 1450,
    element: 'EARTH',
    rarity: 'COMMON',
    image: '/cards/rootbound-stag.webp',
    effect: { type: 'HEAL', value: 500, description: 'The ancient forest mends you: restores 500 LP before combat begins.' }
  },
  {
    id: 'c91',
    name: 'Quarry Behemoth',
    atk: 2000,
    element: 'EARTH',
    rarity: 'RARE',
    image: '/cards/quarry-behemoth.webp',
    effect: { type: 'PIERCE', value: 350, description: 'An unstoppable charge deals +350 bonus LP damage on column victory.' }
  },
  {
    id: 'c92',
    name: 'Forge Matron',
    atk: 2450,
    element: 'FIRE',
    rarity: 'LEGENDARY',
    image: '/cards/forge-matron.webp',
    effect: { type: 'BOOST_ALL', value: 500, description: 'Weapons forged in molten fire: all your active cards gain +500 ATK.' }
  },
  {
    id: 'c93',
    name: 'Lanternfly Swarm',
    atk: 1450,
    element: 'FIRE',
    rarity: 'COMMON',
    image: '/cards/lanternfly-swarm.webp',
    effect: { type: 'SYNERGY', value: 250, description: 'The swarm burns brighter with kin: gains +250 ATK for each other FIRE card on your board.' }
  },
  {
    id: 'c94',
    name: 'Ashborn Stalker',
    atk: 1800,
    element: 'FIRE',
    rarity: 'RARE',
    image: '/cards/ashborn-stalker.webp',
    effect: { type: 'PIERCE', value: 350, description: 'Ember claws strike from the smoke: +350 bonus LP damage on column victory.' }
  },
  {
    id: 'c95',
    name: 'Volt Striker',
    atk: 2000,
    element: 'WIND',
    rarity: 'EPIC',
    image: '/cards/volt-striker.webp',
    effect: { type: 'WEAKEN', value: 900, description: 'A high-voltage slash cripples the opposing card in this column, reducing its ATK by 900.' }
  },
  {
    id: 'c96',
    name: 'Lumen Cartographer',
    atk: 2350,
    element: 'LIGHT',
    rarity: 'LEGENDARY',
    image: '/cards/lumen-cartographer.webp',
    effect: { type: 'HEAL', value: 1100, description: 'Starlight charts the way back: restores 1100 LP to you before combat begins.' }
  },
  {
    id: 'c97',
    name: 'Chapel Hound',
    atk: 1400,
    element: 'LIGHT',
    rarity: 'COMMON',
    image: '/cards/chapel-hound.webp',
    effect: { type: 'REFLECT', value: 300, description: 'A loyal guardian: if it loses its clash, the winning player takes 300 extra damage.' }
  },
  {
    id: 'c98',
    name: 'Mirrorglass Duelist',
    atk: 1800,
    element: 'LIGHT',
    rarity: 'RARE',
    image: '/cards/mirrorglass-duelist.webp',
    effect: { type: 'SYNERGY', value: 350, description: 'Reflected radiance: gains +350 ATK for each other LIGHT card on your board.' }
  },
  {
    id: 'c99',
    name: 'Gravedigger Prophet',
    atk: 1550,
    element: 'DARK',
    rarity: 'COMMON',
    image: '/cards/gravedigger-prophet.webp',
    effect: { type: 'DRAIN', value: 300, description: 'Restless hands drain 300 LP from your opponent and add it to yours.' }
  },
  {
    id: 'c100',
    name: 'Inkblot Mimic',
    atk: 1900,
    element: 'DARK',
    rarity: 'RARE',
    image: '/cards/inkblot-mimic.webp',
    effect: { type: 'SILENCE', value: 0, description: 'It copies and corrupts: silences the opposing card in this column, so its effect does not fire this round.' }
  },
  {
    id: 'c101',
    name: 'Dune Nomad',
    atk: 1600,
    element: 'EARTH',
    rarity: 'COMMON',
    image: '/cards/dune-nomad.webp',
    effect: { type: 'PIERCE', value: 250, description: 'A rifle shot from the dunes deals +250 bonus LP damage on column victory.' }
  },
  {
    id: 'c102',
    name: 'Spore Matriarch',
    atk: 1950,
    element: 'EARTH',
    rarity: 'EPIC',
    image: '/cards/spore-matriarch.webp',
    effect: { type: 'HEAL', value: 900, description: 'Glowing spores mend your wounds: restores 900 LP to you before combat begins.' }
  },
  {
    id: 'c103',
    name: 'Blackplume Galesword',
    atk: 1800,
    element: 'WIND',
    rarity: 'RARE',
    image: '/cards/blackplume-galesword.webp',
    effect: { type: 'WEAKEN', value: 700, description: 'Twin wind-blades slash the opposing card in this column, reducing its ATK by 700.' }
  },
  {
    id: 'c104',
    name: 'Glass Golem',
    atk: 2000,
    element: 'LIGHT',
    rarity: 'RARE',
    image: '/cards/glass-golem.webp',
    effect: { type: 'SHIELD', value: 1, description: 'Prismatic crystal armor: enters with a Shield that blocks one destruction effect or battle loss.' }
  },
  {
    id: 'c105',
    name: 'Mire Angler',
    atk: 1500,
    element: 'WATER',
    rarity: 'COMMON',
    image: '/cards/mire-angler.webp',
    effect: { type: 'DRAIN', value: 300, description: 'Its swamp lantern lures prey and drains 300 LP from your opponent, adding it to yours.' }
  },
  {
    id: 'c106',
    name: 'Eclipse Vigilante',
    atk: 1850,
    element: 'DARK',
    rarity: 'RARE',
    image: '/cards/eclipse-vigilante.webp',
    effect: { type: 'PIERCE', value: 400, description: 'Striking from the rooftops, he deals +400 bonus LP damage when winning a column clash.' }
  },
  {
    id: 'c107',
    name: 'Arcane Grandmaster',
    atk: 2000,
    element: 'LIGHT',
    rarity: 'EPIC',
    image: '/cards/arcane-grandmaster.webp',
    effect: { type: 'BOOST_ALL', value: 350, description: 'A grand spell circle empowers your board: all your cards gain +350 ATK.' }
  },
  {
    id: 'c108',
    name: 'Echo Bard',
    atk: 1400,
    element: 'WIND',
    rarity: 'COMMON',
    image: '/cards/echo-bard.webp',
    effect: { type: 'RALLY', value: 250, description: 'Her moonlit melody lifts the lanes beside her: the cards in the lanes next to it gain +250 ATK.' }
  },
  {
    id: 'c109',
    name: 'Clockwork Alchemist',
    atk: 1450,
    element: 'FIRE',
    rarity: 'COMMON',
    image: '/cards/clockwork-alchemist.webp',
    effect: { type: 'HEAL', value: 500, description: 'A bubbling golden elixir restores 500 LP to you before combat begins.' }
  },
  {
    id: 'c110',
    name: 'Frostburn Monarch',
    atk: 2500,
    element: 'FIRE',
    rarity: 'LEGENDARY',
    image: '/cards/frostburn-monarch.webp',
    effect: { type: 'PIERCE', value: 650, description: 'Fire and ice collide in his blade: +650 bonus LP damage when winning a column clash.' }
  },
  {
    id: 'c111',
    name: 'Dark Dreadlord',
    atk: 2550,
    element: 'DARK',
    rarity: 'LEGENDARY',
    image: '/cards/dark-dreadlord.webp',
    effect: { type: 'DESTROY_OPP', value: 0, description: 'The throne of the void obeys him: destroys the opposing card in the same column before combat!' }
  },
  {
    id: 'c112',
    name: 'Doomking Necromancer',
    atk: 2500,
    element: 'DARK',
    rarity: 'LEGENDARY',
    image: '/cards/doomking-necromancer.webp',
    effect: { type: 'DRAIN', value: 700, description: 'Spectral souls feed their king: drains 700 LP from your opponent and adds it to yours.' }
  },
  {
    id: 'c113',
    name: 'Geomancer Hermit',
    atk: 1500,
    element: 'EARTH',
    rarity: 'COMMON',
    image: '/cards/geomancer-hermit.webp',
    effect: { type: 'SYNERGY', value: 250, description: 'Floating runestones answer his calm: gains +250 ATK for each other EARTH card on your board.' }
  },
  {
    id: 'c114',
    name: 'Crimson Shogun',
    atk: 2100,
    element: 'FIRE',
    rarity: 'EPIC',
    image: '/cards/crimson-shogun.webp',
    effect: { type: 'PIERCE', value: 450, description: 'One draw of the blade: +450 bonus LP damage when winning a column clash.' }
  },
  {
    id: 'c115',
    name: 'Valhalla Valkyrie',
    atk: 2050,
    element: 'WIND',
    rarity: 'EPIC',
    image: '/cards/valhalla-valkyrie.webp',
    effect: { type: 'COMEBACK', value: 600, description: 'The fallen answer her call: gains +600 ATK while you have fewer life points than your opponent.' }
  },
  {
    id: 'c116',
    name: 'Scrapyard Titan',
    atk: 2050,
    element: 'EARTH',
    rarity: 'RARE',
    image: '/cards/scrapyard-titan.webp',
    effect: { type: 'COMEBACK', value: 400, description: 'Pressure builds in the boiler: gains +400 ATK while you have fewer life points than your opponent.' }
  },
  {
    id: 'c117',
    name: 'Starlight Conductor',
    atk: 1700,
    element: 'LIGHT',
    rarity: 'RARE',
    image: '/cards/starlight-conductor.webp',
    effect: { type: 'RALLY', value: 350, description: 'He conducts the stars in harmony: the cards in the lanes next to it gain +350 ATK.' }
  },
  {
    id: 'c118',
    name: 'Mirage Illusionist',
    atk: 1750,
    element: 'DARK',
    rarity: 'RARE',
    image: '/cards/mirage-illusionist.webp',
    effect: { type: 'SILENCE', value: 0, description: 'A thousand masks confuse the enemy: silences the opposing card in this column, so its effect does not fire this round.' }
  },
  {
    id: 'c119',
    name: 'Mirrorforce Sentinel',
    atk: 2150,
    element: 'LIGHT',
    rarity: 'EPIC',
    image: '/cards/mirrorforce-sentinel.webp',
    effect: { type: 'SHIELD', value: 1, description: 'A barrier of living crystal: enters with a Shield that blocks one destruction effect or battle loss.' }
  },
  {
    id: 'c120',
    name: 'Venomous Orchid',
    atk: 1500,
    element: 'EARTH',
    rarity: 'COMMON',
    image: '/cards/venomous-orchid.webp',
    effect: { type: 'REFLECT', value: 300, description: 'Its crystal venom lingers: if it loses its clash, the winning player takes 300 extra damage.' }
  },
  {
    id: 'c121',
    name: 'Abyssal Buccaneer',
    atk: 1550,
    element: 'WATER',
    rarity: 'COMMON',
    image: '/cards/abyssal-buccaneer.webp',
    effect: { type: 'WEAKEN', value: 600, description: 'A cursed captain chills the crew across from him, reducing the ATK of the opposing card in this column by 600.' }
  },
  {
    id: 'c122',
    name: 'Porcelain Puppeteer',
    atk: 2000,
    element: 'DARK',
    rarity: 'EPIC',
    image: '/cards/porcelain-puppeteer.webp',
    effect: { type: 'SILENCE', value: 0, description: 'His silver strings bind the enemy: silences the opposing card in this column, so its effect does not fire this round.' }
  },
  {
    id: 'c123',
    name: 'Saguaro Outlaw',
    atk: 1900,
    element: 'EARTH',
    rarity: 'RARE',
    image: '/cards/saguaro-outlaw.webp',
    effect: { type: 'PIERCE', value: 350, description: 'Twin revolvers, one quick draw: +350 bonus LP damage when winning a column clash.' }
  },
  {
    id: 'c124',
    name: 'Chandelier Jellyfish',
    atk: 1650,
    element: 'WATER',
    rarity: 'RARE',
    image: '/cards/chandelier-jellyfish.webp',
    effect: { type: 'HEAL', value: 800, description: 'Its deep-sea glow mends your wounds: restores 800 LP to you before combat begins.' }
  },
  {
    id: 'c125',
    name: 'Rain-Soaked Gargoyle',
    atk: 2150,
    element: 'EARTH',
    rarity: 'EPIC',
    image: '/cards/rain-soaked-gargoyle.webp',
    effect: { type: 'REFLECT', value: 500, description: 'Cracked stone hides a storm-hardened core: if it loses its clash, the winning player takes 500 extra damage.' }
  },
  {
    id: 'c126',
    name: 'Scorpion Pharaoh',
    atk: 2500,
    element: 'WIND',
    rarity: 'LEGENDARY',
    image: '/cards/scorpion-pharaoh.webp',
    effect: { type: 'DESTROY_OPP', value: 0, description: 'A lightning-charged sting from the sandstorm destroys the opposing card in this column before combat.' }
  },
  {
    id: 'c127',
    name: 'Snapjaw Flytrap',
    atk: 1500,
    element: 'EARTH',
    rarity: 'COMMON',
    image: '/cards/snapjaw-flytrap.webp',
    effect: { type: 'REFLECT', value: 300, description: 'Its sticky jaws snap shut: if it loses its clash, the winning player takes 300 extra damage.' }
  },
  {
    id: 'c128',
    name: 'Crystal Glass Mantis',
    atk: 1750,
    element: 'WIND',
    rarity: 'RARE',
    image: '/cards/crystal-glass-mantis.webp',
    effect: { type: 'RALLY', value: 350, description: 'Moonlight splits through its crystal body: the cards in the lanes next to it gain +350 ATK.' }
  },
  {
    id: 'c129',
    name: 'Relic Chameleon',
    atk: 1700,
    element: 'LIGHT',
    rarity: 'RARE',
    image: '/cards/relic-chameleon.webp',
    effect: { type: 'SYNERGY', value: 300, description: 'Ancient runes light up beside its kin: gains +300 ATK for each other LIGHT card on your board.' }
  },
  {
    id: 'c130',
    name: 'Gargantuan Broodweaver',
    atk: 2250,
    element: 'DARK',
    rarity: 'EPIC',
    image: '/cards/gargantuan-broodweaver.webp',
    effect: { type: 'PIERCE', value: 500, description: 'Its webs span the whole valley: +500 bonus LP damage when breaking through an enemy.' }
  },
  {
    id: 'c131',
    name: 'Shadow Thief',
    atk: 1450,
    element: 'DARK',
    rarity: 'COMMON',
    image: '/cards/shadow-thief.webp',
    effect: { type: 'SILENCE', value: 0, description: 'Its living shadow smothers the foe: silences the opposing card in this column, so its effect does not fire this round.' }
  },
    {
    id: 'c132',
    name: 'Basalt Moss Crocodile',
    atk: 2000,
    element: 'EARTH',
    rarity: 'RARE',
    image: '/cards/basalt-moss-crocodile.webp',
    effect: { type: 'REFLECT', value: 400, description: 'Its mossy stone bones crack back at the attacker: if it loses its clash, the winning player takes 400 extra damage.' }
  },
  {
    id: 'c133',
    name: 'Flame-Hearted Glass Owl',
    atk: 1900,
    element: 'FIRE',
    rarity: 'EPIC',
    image: '/cards/flame-hearted-glass-owl.webp',
    effect: { type: 'SILENCE', value: 0, description: 'Its unblinking gaze freezes the foe: silences the opposing card in this column, so its effect does not fire this round.' }
  },
  {
    id: 'c134',
    name: 'Braided Cable Serpent',
    atk: 1550,
    element: 'WIND',
    rarity: 'COMMON',
    image: '/cards/braided-cable-serpent.webp',
    effect: { type: 'WEAKEN', value: 600, description: 'Steel coils tighten around the opposing card in this column, reducing its ATK by 600.' }
  },
  {
    id: 'c135',
    name: 'Ink Nebula Jellyfish',
    atk: 1950,
    element: 'WATER',
    rarity: 'EPIC',
    image: '/cards/ink-nebula-jellyfish.webp',
    effect: { type: 'DRAIN', value: 600, description: 'Its starlit tendrils siphon the dark: drains 600 LP from your opponent and adds it to yours.' }
  },
  {
    id: 'c136',
    name: 'Cursed Obsidian Queen',
    atk: 2550,
    element: 'DARK',
    rarity: 'LEGENDARY',
    image: '/cards/cursed-obsidian-queen.webp',
    effect: { type: 'RALLY', value: 450, description: 'Her cracked court of chess pieces answers the crown: the cards in the lanes next to her gain +450 ATK.' }
  },
  {
    id: 'c137',
    name: 'Ember Smoke Chameleon',
    atk: 1450,
    element: 'FIRE',
    rarity: 'COMMON',
    image: '/cards/ember-smoke-chameleon.webp',
    effect: { type: 'SYNERGY', value: 250, description: 'Its smoldering hide flares beside kin: gains +250 ATK for each other FIRE card on your board.' }
  },
    {
    id: 'c138',
    name: 'Coil-Spring Iron Roo',
    atk: 1600,
    element: 'EARTH',
    rarity: 'COMMON',
    image: '/cards/coil-spring-iron-roo.webp',
    effect: { type: 'PIERCE', value: 250, description: 'Spring-loaded legs launch a rusty charge: +250 bonus LP damage on column victory.' }
  },
  {
    id: 'c139',
    name: 'Basalt Magma Rhino',
    atk: 2050,
    element: 'FIRE',
    rarity: 'RARE',
    image: '/cards/basalt-magma-rhino.webp',
    effect: { type: 'PIERCE', value: 400, description: 'Its molten horn splits the line: +400 bonus LP damage when winning a column clash.' }
  },
  {
    id: 'c140',
    name: 'Methane Ice Swordfish',
    atk: 1650,
    element: 'WATER',
    rarity: 'COMMON',
    image: '/cards/methane-ice-swordfish.webp',
    effect: { type: 'PIERCE', value: 250, description: 'A frozen blade pierces the deep: +250 bonus LP damage on column victory.' }
  },
  {
    id: 'c141',
    name: 'Parchment Wax Bat',
    atk: 1450,
    element: 'DARK',
    rarity: 'COMMON',
    image: '/cards/parchment-wax-bat.webp',
    effect: { type: 'SILENCE', value: 0, description: 'Sealed wings muffle every spell: silences the opposing card in this column, so its effect does not fire this round.' }
  },
  {
    id: 'c142',
    name: 'Storm Cloud Manta',
    atk: 2000,
    element: 'WIND',
    rarity: 'EPIC',
    image: '/cards/storm-cloud-manta.webp',
    effect: { type: 'WEAKEN', value: 800, description: 'Lightning crackles through its body and drains the opposing card in this column, reducing its ATK by 800.' }
  },
  {
    id: 'c143',
    name: 'Fractured Marble Cobra',
    atk: 1500,
    element: 'LIGHT',
    rarity: 'COMMON',
    image: '/cards/fractured-marble-cobra.webp',
    effect: { type: 'SHIELD', value: 1, description: 'Cracked marble holds a green glow: enters with a Shield that blocks one destruction effect or battle loss.' }
  },
  {
    id: 'c144',
    name: 'Golden Silica Wasp',
    atk: 1500,
    element: 'LIGHT',
    rarity: 'COMMON',
    image: '/cards/golden-silica-wasp.webp',
    effect: { type: 'WEAKEN', value: 600, description: 'A glass-bright sting saps the opposing card in this column, reducing its ATK by 600.' }
  },
  {
    id: 'c145',
    name: 'Liquid Gold Ink Octopus',
    atk: 2450,
    element: 'WATER',
    rarity: 'LEGENDARY',
    image: '/cards/liquid-gold-ink-octopus.webp',
    effect: { type: 'DRAIN', value: 750, description: 'Golden ink seeps from every tentacle: drains 750 LP from your opponent and adds it to yours.' }
  },
  {
    id: 'c146',
    name: 'Shadow Resin Bear',
    atk: 2200,
    element: 'DARK',
    rarity: 'EPIC',
    image: '/cards/shadow-resin-bear.webp',
    effect: { type: 'REFLECT', value: 500, description: 'Tar clings to every blow: if it loses its clash, the winning player takes 500 extra damage.' }
  },
  {
    id: 'c147',
    name: 'Black Smoke Panther',
    atk: 1850,
    element: 'DARK',
    rarity: 'RARE',
    image: '/cards/black-smoke-panther.webp',
    effect: { type: 'PIERCE', value: 350, description: 'It strikes from the haze: +350 bonus LP damage when winning a column clash.' }
  },
  {
    id: 'c148',
    name: 'Cinder Tyrant',
    atk: 2600,
    element: 'FIRE',
    rarity: 'LEGENDARY',
    image: '/cards/cinder-tyrant.webp',
    effect: { type: 'PIERCE', value: 700, description: 'Deals +700 bonus direct LP damage when winning a column clash.' }
  },
  {
    id: 'c149',
    name: 'Dawnbreak Valkyrie',
    atk: 2400,
    element: 'LIGHT',
    rarity: 'LEGENDARY',
    image: '/cards/dawnbreak-valkyrie.webp',
    effect: { type: 'BOOST_ALL', value: 400, description: 'Increases ATK of all your active cards on the board by +400.' }
  },
  {
    id: 'c150',
    name: 'Tempest Archon',
    atk: 2200,
    element: 'WIND',
    rarity: 'EPIC',
    image: '/cards/tempest-archon.webp',
    effect: { type: 'SYNERGY', value: 400, description: 'Gains +400 ATK for each other WIND card on your board.' }
  },
  {
    id: 'c151',
    name: 'Cyclone Weaver',
    atk: 1900,
    element: 'WIND',
    rarity: 'EPIC',
    image: '/cards/cyclone-weaver.webp',
    effect: { type: 'RALLY', value: 300, description: 'The cards in the lanes right next to this one gain +300 ATK.' }
  },
  {
    id: 'c152',
    name: 'Solar Arbiter',
    atk: 2000,
    element: 'LIGHT',
    rarity: 'EPIC',
    image: '/cards/solar-arbiter.webp',
    effect: { type: 'SILENCE', value: 0, description: 'Silences the opposing card in this column. Its effect does nothing.' }
  },
  {
    id: 'c153',
    name: 'Gilded Monolith',
    atk: 1800,
    element: 'EARTH',
    rarity: 'EPIC',
    image: '/cards/gilded-monolith.webp',
    effect: { type: 'RALLY', value: 400, description: 'The cards in the lanes right next to this one gain +400 ATK.' }
  },
  {
    id: 'c154',
    name: 'Riptide Siren',
    atk: 1800,
    element: 'WATER',
    rarity: 'EPIC',
    image: '/cards/riptide-siren.webp',
    effect: { type: 'DRAIN', value: 600, description: 'Drains 600 LP from your opponent and adds it to yours.' }
  },
  {
    id: 'c155',
    name: 'Hollow Wraith',
    atk: 1900,
    element: 'DARK',
    rarity: 'EPIC',
    image: '/cards/hollow-wraith.webp',
    effect: { type: 'REFLECT', value: 600, description: 'If the opponent wins this column, they take 600 reflected damage.' }
  },
  {
    id: 'c156',
    name: 'Gale Phantom',
    atk: 1700,
    element: 'WIND',
    rarity: 'RARE',
    image: '/cards/gale-phantom.webp',
    effect: { type: 'SHIELD', value: 1, description: 'Enters with a Shield that blocks one destruction effect or battle loss.' }
  },
  {
    id: 'c157',
    name: 'Magma Crusher',
    atk: 2000,
    element: 'EARTH',
    rarity: 'RARE',
    image: '/cards/magma-crusher.webp',
    effect: { type: 'PIERCE', value: 400, description: 'Deals +400 bonus direct LP damage when winning a column clash.' }
  },
  {
    id: 'c158',
    name: 'Radiant Prism',
    atk: 1800,
    element: 'LIGHT',
    rarity: 'RARE',
    image: '/cards/radiant-prism.webp',
    effect: { type: 'REFLECT', value: 500, description: 'If the opponent wins this column, they take 500 reflected damage.' }
  },
  {
    id: 'c159',
    name: 'Blight Reaver',
    atk: 1800,
    element: 'DARK',
    rarity: 'RARE',
    image: '/cards/blight-reaver.webp',
    effect: { type: 'DRAIN', value: 400, description: 'Drains 400 LP from your opponent and adds it to yours.' }
  },
   {
    id: 'c160',
    name: 'Maelstrom Sovereign',
    atk: 2500,
    element: 'WATER',
    rarity: 'LEGENDARY',
    image: '/cards/maelstrom-sovereign.webp',
    effect: { type: 'DESTROY_OPP', value: 0, description: 'Drags the opposing card in this column into the vortex and destroys it before combat.' }
  },
  {
    id: 'c161',
    name: 'Zephyr Sovereign',
    atk: 2400,
    element: 'WIND',
    rarity: 'LEGENDARY',
    image: '/cards/zephyr-sovereign.webp',
    effect: { type: 'RALLY', value: 500, description: 'The cards in the lanes right next to this one gain +500 ATK.' }
  },
  {
    id: 'c162',
    name: 'Nightfall Executioner',
    atk: 2000,
    element: 'DARK',
    rarity: 'EPIC',
    image: '/cards/nightfall-executioner.webp',
    effect: { type: 'DESTROY_OPP', value: 0, description: 'Cuts down the opposing card in this column before combat.' }
  },
  {
    id: 'c163',
    name: 'Sunforged Sentinel',
    atk: 2100,
    element: 'LIGHT',
    rarity: 'EPIC',
    image: '/cards/sunforged-sentinel.webp',
    effect: { type: 'SHIELD', value: 1, description: 'Enters with a Shield that blocks one destruction effect or battle loss.' }
  },
  {
    id: 'c164',
    name: 'Canyon Warden',
    atk: 2000,
    element: 'EARTH',
    rarity: 'EPIC',
    image: '/cards/canyon-warden.webp',
    effect: { type: 'SYNERGY', value: 400, description: 'Gains +400 ATK for each other EARTH card on your board.' }
  },
  {
    id: 'c165',
    name: 'Lumen Inquisitor',
    atk: 1900,
    element: 'LIGHT',
    rarity: 'EPIC',
    image: '/cards/lumen-inquisitor.webp',
    effect: { type: 'WEAKEN', value: 700, description: 'The lantern light burns the opposing card, reducing its ATK by 700 before combat.' }
  },
  {
    id: 'c166',
    name: 'Brimstone Alchemist',
    atk: 1800,
    element: 'FIRE',
    rarity: 'EPIC',
    image: '/cards/brimstone-alchemist.webp',
    effect: { type: 'HEAL', value: 1000, description: 'Brews a restorative flask that heals 1000 LP on activation.' }
  },
  {
    id: 'c167',
    name: 'Stormwing Harpy',
    atk: 2000,
    element: 'WIND',
    rarity: 'RARE',
    image: '/cards/stormwing-harpy.webp',
    effect: { type: 'PIERCE', value: 400, description: 'Deals +400 bonus direct LP damage when winning a column clash.' }
  },
  {
    id: 'c168',
    name: 'Duskblade Stalker',
    atk: 1900,
    element: 'DARK',
    rarity: 'RARE',
    image: '/cards/duskblade-stalker.webp',
    effect: { type: 'PIERCE', value: 500, description: 'Strikes from the shadows for +500 bonus direct LP damage on a column win.' }
  },
  {
    id: 'c169',
    name: 'Ironbard Druids',
    atk: 1700,
    element: 'EARTH',
    rarity: 'RARE',
    image: '/cards/ironbard-druids.webp',
    effect: { type: 'RALLY', value: 300, description: 'The cards in the lanes right next to this one gain +300 ATK.' }
  },
  {
    id: 'c170',
    name: 'Shadowbound Acolyte',
    atk: 1700,
    element: 'DARK',
    rarity: 'RARE',
    image: '/cards/shadowbound-acolyte.webp',
    effect: { type: 'REFLECT', value: 500, description: 'If the opponent wins this column, they take 500 reflected damage.' }
  },
  {
    id: 'c171',
    name: 'Mist Strider',
    atk: 1500,
    element: 'WIND',
    rarity: 'RARE',
    image: '/cards/mist-strider.webp',
    effect: { type: 'SHIELD', value: 1, description: 'Enters with a Shield that blocks one destruction effect or battle loss.' }
  },
  {
    id: 'c172',
    name: 'Scorch Hound',
    atk: 1500,
    element: 'FIRE',
    rarity: 'COMMON',
    image: '/cards/scorch-hound.webp',
    effect: { type: 'PIERCE', value: 300, description: 'Deals +300 bonus direct LP damage when winning a column clash.' }
  },
  {
    id: 'c173',
    name: 'Glacial Sprite',
    atk: 1300,
    element: 'WATER',
    rarity: 'COMMON',
    image: '/cards/glacial-sprite.webp',
    effect: { type: 'WEAKEN', value: 300, description: 'Freezes the opposing card in this column, reducing its ATK by 300.' }
  },
  {
    id: 'c174',
    name: 'Phoenix Reborn',
    atk: 2000,
    element: 'FIRE',
    rarity: 'EPIC',
    image: '/cards/phoenix-reborn.webp',
    effect: { type: 'COMEBACK', value: 600, description: 'Reborn from the ashes: gains +600 ATK while you have fewer life points than your opponent.' }
  },
  {
    id: 'c175',
    name: 'Obsidian Warlord',
    atk: 2000,
    element: 'FIRE',
    rarity: 'RARE',
    image: '/cards/obsidian-warlord.webp',
    effect: { type: 'SHIELD', value: 1, description: 'Enters with a Shield that blocks one destruction effect or battle loss.' }
  },
  {
    id: 'c176',
    name: 'Obsidian Monarch',
    atk: 2150,
    element: 'FIRE',
    rarity: 'EPIC',
    image: '/cards/obsidian-monarch.webp',
    effect: { type: 'PIERCE', value: 450, description: 'Deals +450 bonus direct LP damage when winning a column clash.' }
  },
  {
    id: 'c177',
    name: 'Coral Mystic',
    atk: 1400,
    element: 'WATER',
    rarity: 'COMMON',
    image: '/cards/coral-mystic.webp',
    effect: { type: 'HEAL', value: 1000, description: 'Restores 1000 LP to you before combat begins.' }
  },
  {
    id: 'c178',
    name: 'Titan of the Mountain',
    atk: 2600,
    element: 'EARTH',
    rarity: 'LEGENDARY',
    image: '/cards/titan-of-the-mountain.webp',
    effect: { type: 'SHIELD', value: 1, description: 'Enters with a Shield that blocks one destruction effect or battle loss.' }
  },
  {
    id: 'c179',
    name: 'Tectonic Colossus',
    atk: 1900,
    element: 'EARTH',
    rarity: 'EPIC',
    image: '/cards/tectonic-colossus.webp',
    effect: { type: 'DESTROY_OPP', value: 0, description: 'Destroys the opposing card in the same column before combat!' }
  },
  {
    id: 'c180',
    name: 'Terracota Titan',
    atk: 2100,
    element: 'EARTH',
    rarity: 'RARE',
    image: '/cards/terracota-titan.webp',
    effect: { type: 'WEAKEN', value: 700, description: 'Freezes the opposing card in this column, reducing its ATK by 700.' }
  },
  {
    id: 'c181',
    name: 'Worldroot Behemoth',
    atk: 1900,
    element: 'EARTH',
    rarity: 'RARE',
    image: '/cards/worldroot-behemoth.webp',
    effect: { type: 'SYNERGY', value: 350, description: 'Gains +350 ATK for each other EARTH card on your board.' }
  },
  {
    id: 'c182',
    name: 'Cyclone Roc',
    atk: 2450,
    element: 'WIND',
    rarity: 'LEGENDARY',
    image: '/cards/cyclone-roc.webp',
    effect: { type: 'PIERCE', value: 600, description: 'Deals +600 bonus direct LP damage when winning a column clash.' }
  },
  {
    id: 'c183',
    name: 'Zephyr Dancer',
    atk: 1550,
    element: 'WIND',
    rarity: 'COMMON',
    image: '/cards/zephyr-dancer.webp',
    effect: { type: 'RALLY', value: 300, description: 'The cards in the lanes next to this one gain +300 ATK.' }
  },
  {
    id: 'c184',
    name: 'Plague Doctor of the Void',
    atk: 1900,
    element: 'DARK',
    rarity: 'EPIC',
    image: '/cards/plague-doctor-of-the-void.webp',
    effect: { type: 'DRAIN', value: 600, description: 'Drains 600 LP from your opponent and adds it to yours.' }
  },
  {
    id: 'c185',
    name: 'Wraith King',
    atk: 2400,
    element: 'DARK',
    rarity: 'LEGENDARY',
    image: '/cards/wraith-king.webp',
    effect: { type: 'DRAIN', value: 800, description: 'Drains 800 LP from your opponent and adds it to yours.' }
  },
  {
    id: 'c186',
    name: 'Eclipse Sovereign',
    atk: 2150,
    element: 'DARK',
    rarity: 'EPIC',
    image: '/cards/eclipse-sovereign.webp',
    effect: { type: 'SILENCE', value: 0, description: 'Beneath the black sun: silences the opposing card in this column, so its effect does not fire this round.' }
  },
  {
    id: 'c187',
    name: 'Prism Striker',
    atk: 1700,
    element: 'LIGHT',
    rarity: 'COMMON',
    image: '/cards/prism-striker.webp',
    effect: { type: 'PIERCE', value: 300, description: 'A shard of living light deals +300 bonus direct LP damage when winning a column clash.' }
  },
  {
    id: 'c188',
    name: 'Pearlbound Matron',
    atk: 1750,
    element: 'WATER',
    rarity: 'RARE',
    image: '/cards/pearlbound-matron.webp',
    effect: { type: 'RALLY', value: 350, description: 'Her drifting pearls guide the tide: the cards in the lanes next to her gain +350 ATK.' }
  },
  {
    id: 'c189',
    name: 'Gale Mender',
    atk: 1700,
    element: 'WIND',
    rarity: 'RARE',
    image: '/cards/gale-mender.webp',
    effect: { type: 'HEAL', value: 900, description: 'The wind chimes sing a healing tune: restores 900 LP to you before combat begins.' }
  },
  {
    id: 'c190',
    name: 'Quarry Crusher',
    atk: 1900,
    element: 'EARTH',
    rarity: 'RARE',
    image: '/cards/quarry-crusher.webp',
    effect: { type: 'REFLECT', value: 400, description: 'Its crystal shell throws force back: if the opponent wins this column, they take 400 reflected damage.' }
  },
  {
    id: 'c191',
    name: 'Rootweaver Lich',
    atk: 1800,
    element: 'EARTH',
    rarity: 'RARE',
    image: '/cards/rootweaver-lich.webp',
    effect: { type: 'DRAIN', value: 400, description: 'Roots pull life from the soil and the foe: drains 400 LP from your opponent and adds it to yours.' }
  },
  {
    id: 'c192',
    name: 'Tectonic Sovereign',
    atk: 2500,
    element: 'EARTH',
    rarity: 'LEGENDARY',
    image: '/cards/tectonic-sovereign.webp',
    effect: { type: 'REFLECT', value: 700, description: 'The mountain king does not break: if the opponent wins this column, they take 700 reflected damage.' }
  },
  {
    id: 'c193',
    name: 'Deepwood Empress',
    atk: 1900,
    element: 'EARTH',
    rarity: 'EPIC',
    image: '/cards/deepwood-empress.webp',
    effect: { type: 'HEAL', value: 1000, description: 'Amber sap flows through the old forest: restores 1000 LP to you before combat begins.' }
  },
  {
    id: 'c194',
    name: 'Granite Foundation Wyrm',
    atk: 2550,
    element: 'EARTH',
    rarity: 'LEGENDARY',
    image: '/cards/granite-foundation-wyrm.webp',
    effect: { type: 'PIERCE', value: 700, description: 'Its stone breath splits the ground: deals +700 bonus direct LP damage when winning a column clash.' }
  },
  {
    id: 'c195',
    name: 'Vortex Anchorwright',
    atk: 2000,
    element: 'WATER',
    rarity: 'RARE',
    image: '/cards/vortex-anchorwright.webp',
    effect: { type: 'WEAKEN', value: 600, description: 'A freshly forged anchor drags the foe down: the opposing card in this column loses 600 ATK before combat.' }
  },
  {
    id: 'c196',
    name: 'Rime Warden',
    atk: 2000,
    element: 'WATER',
    rarity: 'RARE',
    image: '/cards/rime-warden.webp',
    effect: { type: 'SHIELD', value: 1, description: 'Frostbound armor: enters with a Shield that blocks one destruction effect or battle loss.' }
  },
  {
    id: 'c197',
    name: 'Mirrorhex Knight',
    atk: 1900,
    element: 'DARK',
    rarity: 'RARE',
    image: '/cards/mirrorhex-knight.webp',
    effect: { type: 'REFLECT', value: 500, description: 'The cracked mirror shield bites back: if the opponent wins this column, they take 500 reflected damage.' }
  },
  {
    id: 'c198',
    name: 'Monolith Architect',
    atk: 2000,
    element: 'EARTH',
    rarity: 'EPIC',
    image: '/cards/monolith-architect.webp',
    effect: { type: 'BOOST_ALL', value: 350, description: 'Carved obelisks empower your lines: all your cards on the board gain +350 ATK.' }
  },
  {
    id: 'c199',
    name: 'Reef Spearwarden',
    atk: 1900,
    element: 'WATER',
    rarity: 'RARE',
    image: '/cards/reef-spearwarden.webp',
    effect: { type: 'PIERCE', value: 450, description: 'A trident thrown on the tide deals +450 bonus direct LP damage when winning a column clash.' }
  },
  {
    id: 'c200',
    name: 'Umbra Sentinel',
    atk: 1800,
    element: 'DARK',
    rarity: 'COMMON',
    image: '/cards/umbra-sentinel.webp',
    effect: { type: 'SHIELD', value: 1, description: 'Enters with a Shield that blocks one destruction effect or battle loss.' }
  }
];

/** A deck may contain at most this many copies of the same card. */
export const MAX_COPIES_PER_DECK = 2;

/**
 * Fixed starter deck: 12 different cards (10 Common + 2 Rare), 20 cards in total.
 * Nobody starts with Epic or Legendary cards, those come from booster packs.
 */
export const STARTER_DECK_LIST: Record<string, number> = {
  // Commons
  c07: 2, // Gale Falcon
  c09: 2, // Frost Archmage
  c11: 2, // Verdant Spirit
  c13: 2, // Hellfire Hound
  c19: 2, // Ember Imp
  c28: 2, // Ironclad Juggernaut
  c36: 1, // Grave Warden
  c38: 1, // Iron Hydra
  c44: 1, // Ember Duelist
  c47: 1, // Rift Engineer
  // Rares
  c04: 2, // Radiant Paladin
  c05: 2, // Ancient Golem
};

/** Starting collection of a new player: 2 copies of each starter card. */
export const STARTER_COLLECTION: Record<string, number> = Object.fromEntries(
  Object.keys(STARTER_DECK_LIST).map((id) => [id, 2])
);

/** The 20 card ids of the default starter deck. */
export function starterDeckIds(): string[] {
  const ids = Object.entries(STARTER_DECK_LIST).flatMap(([id, n]) => Array(n).fill(id) as string[]);
  if (ids.length >= 20) return ids.slice(0, 20);
  // Safety net: top up with Commons if the list is ever edited below 20 cards.
  const fill = CARDS_DATABASE.filter((c) => c.rarity === 'COMMON').map((c) => c.id);
  for (let i = 0; ids.length < 20 && i < fill.length * 2; i++) ids.push(fill[i % fill.length]);
  return ids;
}

// Shuffled starter deck, used by guests and by the AI opponent.
export function buildStarterDeck(): CardData[] {
  const deck = starterDeckIds()
    .map((id) => CARDS_DATABASE.find((c) => c.id === id))
    .filter((c): c is CardData => Boolean(c));
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}