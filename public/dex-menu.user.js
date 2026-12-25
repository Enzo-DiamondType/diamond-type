// ==UserScript==
// @name         Dex Menu
// @namespace    https://greasyfork.org/en/users/dextrous
// @version      5.0.3
// @description  Blook value calculator with missing-blook highlighting, catalog, leaderboard, compare tool and built-in pack opener for Blacket. CTRL+E toggles the menu.
// @author       Dextrous
// @match        *://blacket.org/*
// @match        *://*.blacket.org/*
// @icon         https://blacket.org/content/tokenIcon.webp
// @grant        none
// @run-at       document-start
// @noframes
// ==/UserScript==

/*!
 * Dex Menu. Copyright (c) 2026 Dextrous. All rights reserved.
 * @license Proprietary
 *
 * You may install and run this script for your own personal use.
 * Without written permission from Dextrous you may NOT copy, re-upload,
 * redistribute, sell, or publish modified versions of it, in whole or part.
 * Official source: https://greasyfork.org/en/scripts/607160-dex-menu
 * Provided "as is", without warranty of any kind.
 */
/*
 * ==========================================================================
 *  DEX MENU  -  Blacket value calculator, missing blooks and pack opener
 * ==========================================================================
 *
 *  You are using the copy-and-paste version. It works, but you have to
 *  paste it into the console every single time you load a Blacket page.
 *
 *  There is an easier way. Install Dex Menu from Greasy Fork once and it
 *  runs on every Blacket page by itself: stats, trades, market, bazaar,
 *  leaderboard, chat, inventory, all of them. No pasting, no Google Doc,
 *  and when I fix a price or add a new blook it updates on its own.
 *
 *  It is the exact same menu, so you lose nothing by switching.
 *
 *      https://greasyfork.org/en/scripts/607160-dex-menu
 *
 *  You will need a userscript manager like Tampermonkey or Violentmonkey.
 *  Install one, open the link above and hit Install.
 *
 *  Still want to use this copy? Keep going, the code starts below.
 *  Press Ctrl+E to open or close the menu.
 *
 *  - Dextrous
 * ==========================================================================
 */

(function () {
  'use strict';

  function boot() {
    const START_VISIBLE = true;
    if (typeof window.__dexCleanup === 'function') {
      try {
        window.__dexCleanup();
      } catch (e) {}
    }
    const CUSTOM_PRICES = {
      "Clark": 25,
      "Mary Kline": 25,
      "Entity Bait": 25,
      "ASYNC Rover": 25,
      "ASYNC Employee": 50,
      "Found Footage": 50,
      "The Green Glow": 50,
      "NULL Zone": 100,
      "Lifeform": 500,
      "Pirate Clark": 7500,
      "Still Life Zoey": 40000,
      "KV31 Prototype": 100000,
      "10k": 7500,
      "Lunar Frog": 30000,
      "Lovely Planet": 15000,
      "Lucky Hamster": 7250,
      "Champagne Zoey": 5000,
      "Chocolate Rabbit": 4500,
      "Tung Tung Tung Sahur": 10,
      "Candy Heart": 1500,
      "Box of Chocolates": 2750,
      "Pink Bunny Peep": 7000,
      "White Bunny Peep": 7000,
      "Yellow Bunny Peep": 7000,
      "Ant": 5,
      "Fly": 5,
      "Ladybug": 5,
      "Lucky Boot": 100,
      "Lucky Socks": 50,
      "Pot o' Gold": 550,
      "Gold Gremlin": 550,
      "Rhino Beetle": 5,
      "Clover Knight": 550,
      "Amber": 5,
      "Ice Bat": 5,
      "Ice Bug": 5,
      "Lil Bot": 5,
      "Chipmunk": 5,
      "Dino Egg": 5,
      "Lollipop": 5,
      "Angry Bot": 5,
      "Happy Bot": 5,
      "Jellybean": 5,
      "Black Bear": 5,
      "Candy Corn": 5,
      "Cornucopia": 5,
      "Lovely Bot": 5,
      "Zigzag Egg": 500,
      "Checker Egg": 500,
      "Dino Fossil": 5,
      "Pumpkin Pie": 5,
      "Spotted Egg": 500,
      "Stegosaurus": 5,
      "Rock Monster": 5,
      "Ice Elemental": 5,
      "Unpainted Egg": 500,
      "Black Licorice": 5,
      "Alien": 5,
      "Dingo": 5,
      "Earth": 5,
      "Koala": 5,
      "Stars": 5,
      "Meteor": 5,
      "Echidna": 5,
      "Kookaburra": 5,
      "Spiked Boot": 5,
      "Air Elemental": 5,
      "Viking Helmet": 5,
      "Fire Elemental": 5,
      "Iron Chestplate": 5,
      "Silver Shuriken": 5,
      "Water Elemental": 5,
      "Nature Elemental": 5,
      "Pumpkin": 5,
      "Vampire": 5,
      "Frankenstein": 5,
      "Swamp Monster": 5,
      "Ankha": 500,
      "Donut": 5,
      "Cherry Pie": 5,
      "Mummy Ankha": 500,
      "Elderberry Pie": 5,
      "Realistic Ankha": 500,
      "EtchASketch": 5,
      "Cassette Tape": 5,
      "Dial Telephone": 5,
      "Seagull": 5,
      "Deckhand": 5,
      "Buccaneer": 5,
      "Slenderman": 200,
      "Swashbuckler": 5,
      "Treasure Map": 5,
      "Jeff the Killer": 200,
      "Apple": 5,
      "Two of Spades": 5,
      "Gravity Switcher": 5,
      "DNA": 5,
      "Crab": 5,
      "Flan": 5,
      "Frog": 5,
      "Jade": 5,
      "Lime": 5,
      "Onyx": 5,
      "Alice": 5,
      "Grape": 5,
      "Lemon": 5,
      "Panda": 5,
      "Scale": 5,
      "Sloth": 5,
      "Zebra": 5,
      "Beaker": 5,
      "Eat Me": 5,
      "Jasper": 5,
      "Magnet": 5,
      "Orange": 5,
      "Quartz": 5,
      "Tenrec": 5,
      "Battery": 5,
      "Baseball": 5,
      "Drink Me": 5,
      "Flamingo": 5,
      "Old Boot": 5,
      "Blood Bag": 5,
      "Clownfish": 5,
      "Golf Ball": 5,
      "Jellyfish": 5,
      "Red Robin": 30,
      "Basketball": 5,
      "Soccer Ball": 5,
      "Tennis Ball": 5,
      "Bag of Seeds": 30,
      "Lapis Lazuli": 5,
      "Watering Can": 20,
      "Glowing Ankha": 500,
      "Polaroid Camera": 5,
      "Queen of Hearts": 5,
      "Magnifying Glass": 5,
      "Object Maximizer": 5,
      "Potted Sunflower": 20,
      "Holographic Display": 5,
      "Object Miniaturizer": 5,
      "Stealth Disguise Kit": 5,
      "Drums": 5,
      "Popsicle": 5,
      "Stocking": 5,
      "Xylophone": 5,
      "Beach Ball": 5,
      "Music Disc": 5,
      "Snow Globe": 5,
      "Sand Bucket": 5,
      "Sheet Music": 5,
      "Holiday Gift": 5,
      "Hot Chocolate": 5,
      "Holiday Wreath": 5,
      "Plastic Shovel": 5,
      "Pac-Man": 5,
      "Among Us": 5,
      "Hourglass": 2000,
      "Poke Ball": 5,
      "Fairy Dust": 5,
      "TamaGotchi": 20,
      "Cursed Ring": 5,
      "Flappy Bird": 5,
      "Analog Clock": 2000,
      "Cuckoo Clock": 2000,
      "Pocket Watch": 2000,
      "Space Invader": 5,
      "Calendar Scroll": 2000,
      "Magic Spellbook": 5,
      "Bubbling Cauldron": 5,
      "Pablo": 50,
      "fristic": 50,
      "Minesraft2": 50,
      "yesbutterjeff": 50,
      "Magic Scroll": 5,
      "Elf": 5,
      "Fairy": 5,
      "Witch": 5,
      "Wizard": 5,
      "Slime Monster": 5,
      "Milk": 5,
      "Toast": 5,
      "Cereal": 5,
      "Yogurt": 5,
      "Orange Juice": 5,
      "Breakfast Combo": 5,
      "Pink Chick Peep": 12000,
      "Green Chick Peep": 12000,
      "Yellow Chick Peep": 12000,
      "Crow": 20,
      "Mummy": 20,
      "Zombie": 20,
      "UFO": 20,
      "Planet": 20,
      "Watson": 20,
      "Buddy Bot": 20,
      "GameBlook": 20,
      "Horseshoe": 20,
      "Tan Blook": 1000,
      "Dust Blook": 1000,
      "Gray Blook": 1000,
      "Lime Blook": 1000,
      "Mark Ankha": 500,
      "Brown Blook": 1000,
      "Knight Sword": 20,
      "Maroon Blook": 1000,
      "Orange Blook": 1000,
      "Ankha's House": 350,
      "Knight Shield": 20,
      "Rabbit's Foot": 50,
      "Lava Elemental": 20,
      "Baby Blue Blook": 1000,
      "Dull Blue Blook": 1000,
      "Frost Elemental": 20,
      "Vending Machine": 20,
      "Light Blue Blook": 1000,
      "Donkey Kong Machine": 20,
      "Bee": 20,
      "Worm": 20,
      "Queen": 20,
      "Dragon": 20,
      "Goomba": 20,
      "Jester": 20,
      "Waffle": 20,
      "Creeper": 20,
      "Pancakes": 20,
      "Autumn Cat": 20,
      "Big Shield": 20,
      "Brontosaurus": 20,
      "Velociraptor": 20,
      "Pumpkin Puppy": 20,
      "Chocolate Ice Cream": 20,
      "Strawberry Ice Cream": 20,
      "Dink": 20,
      "Donk": 20,
      "Chocolate": 20,
      "Peppermint": 20,
      "Orrey": 3000,
      "Emerald": 50,
      "Triangle": 20,
      "Astrolabe": 3000,
      "Metronome": 20,
      "Life Float": 20,
      "Siren Head": 100,
      "Conch Shell": 20,
      "Pirate Ship": 20,
      "Crystal Ball": 20,
      "Fred the Egg": 200,
      "Jolly Pirate": 20,
      "Time Capsule": 3000,
      "Ancient Runes": 20,
      "Chocolate Egg": 20,
      "Magician's Wand": 20,
      "St. Patrick's Hat": 200,
      "Reindeer": 20,
      "Gingerbread Man": 20,
      "Gingerbread House": 20,
      "Joey": 20,
      "Lemur": 20,
      "Peacock": 20,
      "Elephant": 20,
      "Football": 20,
      "Kangaroo": 20,
      "Platypus": 20,
      "Sprinkler": 20,
      "Fruit Tart": 20,
      "Bowling Ball": 20,
      "Pot of Honey": 50,
      "Ping Pong Racket": 20,
      "Ruby": 20,
      "Topaz": 20,
      "Sapphire": 20,
      "Skeleton": 20,
      "Caramel Apple": 20,
      "Cherry": 20,
      "Dormouse": 20,
      "Raspberry": 20,
      "Flying Car": 20,
      "Strawberry": 20,
      "Void Pistol": 20,
      "Cheshire Cat": 20,
      "White Rabbit": 20,
      "Red Lightsaber": 20,
      "Octopus": 20,
      "Blobfish": 20,
      "Pufferfish": 20,
      "Snowman": 75,
      "Unicorn": 75,
      "Werewolf": 75,
      "Blue Blook": 1500,
      "Mint Blook": 1500,
      "Teal Blook": 1500,
      "Green Blook": 1500,
      "French Toast": 75,
      "Salmon Blook": 1500,
      "Burgandy Blook": 1500,
      "Spaceship": 75,
      "Gummy Worm": 75,
      "Bush Monster": 75,
      "Space Elemental": 75,
      "Fragment Grenade": 75,
      "High Ankha": 1005,
      "Raspberry Macaroon": 75,
      "Amethyst": 75,
      "Brainy Bot": 75,
      "Triceratops": 75,
      "Sea Monster": 75,
      "Crocodile": 75,
      "Atom": 20,
      "BoomBox": 75,
      "Eyeball": 20,
      "Bacteria": 20,
      "Microscope": 20,
      "Test Tubes": 20,
      "Bunsen Burner": 20,
      "Chameleon": 75,
      "Curling Stone": 75,
      "Speaker": 75,
      "Surfboard": 75,
      "Mantis": 75,
      "Dolphin": 75,
      "Narwhal": 75,
      "Spring Gnome": 175,
      "Easter Basket": 275,
      "Harp o' Clovers": 275,
      "Strength Potion": 75,
      "Enchantment Hall": 75,
      "Autumn Crow": 75,
      "Cerulean": 175,
      "iBlooket": 175,
      "Red Blook": 4000,
      "Mad Hatter": 75,
      "Watermelon": 75,
      "Black Ankha": 175,
      "Caterpillar": 75,
      "Dragon Fruit": 75,
      "Purple Blook": 4000,
      "Yellow Blook": 4000,
      "Plague Doctor": 375,
      "Hijacked Radio": 75,
      "Neural Implant": 75,
      "Grandfather Clock": 7500,
      "Telescope": 75,
      "Light Prism": 75,
      "Toxic Waste": 75,
      "Pizza": 75,
      "Shamrock Shake": 205,
      "Red Bird": 75,
      "Companion Cube": 75,
      "King": 200,
      "Turkey": 200,
      "Sandwich": 200,
      "Santa Claus": 200,
      "Melted Blue Peep": 20000,
      "Melted Pink Peep": 20000,
      "Valentines Day Present": 4000,
      "Box of White Chocolates": 2000,
      "Ghost": 200,
      "Skull": 200,
      "Lightbulb": 200,
      "Brain": 200,
      "Cake": 200,
      "Lion": 275,
      "Opal": 275,
      "root": 2000,
      "Enderman": 275,
      "Shamrock": 1000,
      "Butterfly": 425,
      "Baby Shark": 200,
      "Faberge Egg": 500,
      "White Blook": 8000,
      "Golden Ankha": 6000,
      "Spring Rabbit": 2000,
      "Magician's Hat": 475,
      "Michael Meyers": 1000,
      "Football Helmet": 450,
      "Astronaut": 200,
      "M12 Shotgun": 275,
      "CRT Television": 325,
      "Electric Elemental": 425,
      "Piano": 425,
      "Clock Tower": 5000,
      "Sand Castle": 275,
      "Sugar Glider": 425,
      "Yeti": 425,
      "Rock Candy": 425,
      "Master Chief": 425,
      "Mega Bot": 425,
      "Starfruit": 425,
      "King of Hearts": 425,
      "Four Leaf Clover": 1000,
      "Tyrannosaurus Rex": 425,
      "Captain Blackbeard": 1000,
      "Eternal Prism Blade": 425,
      "envi": 2025,
      "Megalodon": 250,
      "Moonstone": 425,
      "Black Blook": 9000,
      "Mama Chick Egg": 10000,
      "Chip the Egg": 35000,
      "Dead the Egg": 35000,
      "Pack of Peeps": 450000,
      "Scuba the Egg": 35000,
      "Eugene the Egg": 35000,
      "Tim the Aliegg": 35000,
      "Engagement Ring": 70000,
      "Shannon the Egg": 80000,
      "Ice Slime": 1000,
      "Lovely Frog": 320,
      "White Chocolate": 4050,
      "Flask": 425,
      "Lucky Frog": 325,
      "Petri Dish": 425,
      "Isaac Newton": 3050,
      "Nikola Tesla": 3050,
      "Gregor Mendel": 3050,
      "Charles Darwin": 3050,
      "Albert Einstein": 3050,
      "Stephen Hawking": 3050,
      "Neil deGrasse Tyson": 3050,
      "Spring Frog": 325,
      "50k": 15000,
      "GAMERYT": 2000,
      "Pirahnna": 1000,
      "Wise Owl": 1000,
      "Agent Owl": 1000,
      "Lemon Crab": 400,
      "Master Elf": 1000,
      "Pink Blook": 12000,
      "Green Apple": 1250,
      "M67 Grenade": 2050,
      "Rose Quartz": 1550,
      "Santa Claws": 305,
      "Golden Amber": 7000,
      "Red Licorice": 800,
      "Autumn Wreath": 2000,
      "Frozen Fossil": 1500,
      "Red Astronaut": 325,
      "Blue Astronaut": 325,
      "Chocolate Milk": 4000,
      "Cyan Astronaut": 325,
      "Donut Blobfish": 425,
      "Lime Astronaut": 325,
      "Pink Astronaut": 325,
      "Black Astronaut": 325,
      "Brown Astronaut": 325,
      "Crimson Octopus": 425,
      "Golden Among Us": 2500,
      "Green Astronaut": 425,
      "Haunted Pumpkin": 425,
      "Rainbow Narwhal": 425,
      "Egypt Snow Globe": 305,
      "Japan Snow Globe": 305,
      "Orange Astronaut": 325,
      "Paris Snow Globe": 305,
      "Plasma Elemental": 6000,
      "Poison Dart Frog": 350,
      "Purple Astronaut": 325,
      "Yellow Astronaut": 325,
      "Evil Fred the Egg": 50000,
      "London Snow Globe": 305,
      "Rainbow Jellyfish": 450,
      "Blizzard Clownfish": 325,
      "New York Snow Globe": 305,
      "Cookies Combo": 305,
      "Dinah": 4000,
      "Catson": 4000,
      "Time Stone": 21000,
      "White Piano": 4000,
      "Frost Wreath": 325,
      "Teal Platypus": 7000,
      "Blue Butterfly": 8000,
      "Pumpkin Cookie": 600,
      "Blue Lightsaber": 2000,
      "Chilly Flamingo": 350,
      "GameBlook Color": 2000,
      "Spooky Skeleton": 1000,
      "Coconut Cocktail": 2000,
      "Pirate Pufferfish": 4000,
      "Mummy Cookie": 500,
      "Ice Crab": 7000,
      "March Hare": 10000,
      "Zone Ankha": 10000,
      "Tiger Zebra": 7000,
      "Ghost Cookie": 1250,
      "Rainbow Panda": 7000,
      "White Peacock": 7000,
      "Jason Voorhees": 11000,
      "PacMan Machine": 3000,
      "Red Gummy Bear": 1250,
      "Tropical Globe": 375,
      "Blue Gummy Bear": 1250,
      "Blue Gummy Worm": 4500,
      "Green Gummy Bear": 1250,
      "Red Bowling Ball": 13000,
      "Blueberry Macaroon": 3000,
      "Golden Pumpkin Pie": 5000,
      "Sentient Spellbook": 1500,
      "Snowy Bush Monster": 500,
      "Red Sweater Snowman": 400,
      "Blue Sweater Snowman": 400,
      "Hijacked Neural Implant": 4000,
      "Owl Sheriff": 1000,
      "Chick Chicken": 1000,
      "Chicken Chick": 1000,
      "Haunted Cookie": 1000,
      "Raccoon Bandit": 1000,
      "Anaconda Wizard": 1000,
      "Pumpkin King": 1200,
      "Vampire Frog": 1000,
      "Spooky Cookie": 1400,
      "Spooky Pumpkin": 1400,
      "iPilgrim": 50000,
      "Puffed Pig": 8000,
      "Golden Gift": 1250,
      "Lucky Ankha": 90000,
      "Lunar Ankha": 130000,
      "Lovely Ankha": 500000,
      "Spooky Mummy": 2500,
      "Spring Ankha": 90000,
      "Turkey Ankha": 400000,
      "Birthday Cake": 6000,
      "Festive Ankha": 5000000,
      "Lovely zastix": 200000,
      "Naughty Ankha": 3000000,
      "Ukraine Ankha": 130000,
      "Ankha Cerulean": 110000,
      "Blue Raspberry": 7000,
      "Golden Griffin": 25000,
      "Space Terminal": 3000,
      "Patriotic Piotr": 2500000,
      "Nutcracker Koala": 1250,
      "Elf Sweater Snowman": 1250,
      "Golden Magician's Wand": 3500,
      "American Ankha": 100000,
      "Vampire Ankha": 130000,
      "Lucky Pablo": 120000,
      "Space Debugger": 7000,
      "Chocolate Zoey": 130000,
      "Tung Tung Tung God": 25000,
      "Mint Chocolate Zoey": 80000,
      "zastix": 20000,
      "Lava Lamp": 14000,
      "Diamond Gift": 7000,
      "Phantom King": 13500,
      "Spooky Ghost": 15000,
      "Cooked Turkey": 80000,
      "Rainbow Blook": 100000,
      "Tim the Alien": 12000,
      "Cookies and Cream Zoey": 50000,
      "Blackintosh": 35000,
      "Time Machine": 600000,
      "Tropical Pig": 40500,
      "Forgotten Bot": 45000,
      "Black Opal": 45000,
      "Golden Opal": 45000,
      "Celestial Oracle Staff": 36000,
      "Kraken": 15000,
      "Dark Dragon": 27000,
      "Gaming Mouse": 40000,
      "Rainbow Ankha": 55000,
      "Xotic": 50000,
      "Demogorgon": 120000,
      "Lovely Zoey": 450000,
      "Golden Apple": 45000,
      "Hamsta Claus": 15000,
      "Beating Heart": 30000,
      "Diamond Sword": 35000,
      "Magic Chocolate": 45000,
      "Rainbow Astronaut": 22000,
      "Unwrapped": 120000,
      "Lucky Zoey": 65000,
      "Spring Zoey": 50000,
      "Invisibility Cloak": 50000,
      "Piotr Riding A Patriotic Turkey": 750000,
      "Pinwheel": 220000,
      "Ghostface": 1500000,
      "OneDumbElf": 70000,
      "Chest Mimic": 250000,
      "Mug of Beer": 2000000,
      "Festive Xotic": 3500000,
      "Golden Shuriken": 46000,
      "20k": 17000,
      "Bia": 55000000,
      "Ditto": 500000,
      "Eevee": 30000,
      "Gengar": 200000,
      "Mewtwo": 50000,
      "Eclipse": 10000,
      "Lopunny": 30000,
      "Pikachu": 4000000,
      "Snorlax": 42000,
      "Gyarados": 40000,
      "Bulbasaur": 10000,
      "Charizard": 14000000,
      "Party Pig": 1000000,
      "Jigglypuff": 32000,
      "Leprechaun": 3000,
      "Zoey Plush": 800000,
      "Golden Crab": 1200000,
      "Spring Globe": 14000000,
      "Gold Doubloon": 19500000,
      "Golden Shovel": 100000,
      "Fireworks 2025": 4250,
      "Lovely Peacock": 3000,
      "Patriotic Zoey": 35000,
      "Treasure Chest": 125000,
      "Golden Seashell": 8500000,
      "Tropical Island": 27000000,
      "Vase of Flowers": 1050,
      "Statue of Yapbot": 1400000,
      "The Constitution": 5000,
      "Golden Harp": 45000,
      "Dinner Roll": 20,
      "Acorn": 20,
      "Cranberry Sauce": 20,
      "Apple Cider": 50,
      "Maple Leaf": 50,
      "Pumpkin Spice Latte": 100,
      "Pilgrim": 300,
      "Cinnamon Roll": 2000,
      "Hungry Zoey": 40000,
      "The Mayflower": 100000
    };
    const RAW_SELL_PRICES = {
      "Mythical": 1000,
      "Supreme": 300,
      "Chroma": 300,
      "Legendary": 200,
      "Epic": 75,
      "Rare": 20,
      "Uncommon": 5,
      "Common": 0
    };
    const PRICE_LC = {};
    Object.keys(CUSTOM_PRICES).forEach(function (k) {
      PRICE_LC[k.toLowerCase()] = k;
    });
    function canonicalName(name) {
      return PRICE_LC[String(name).toLowerCase()] || name;
    }
    function getUnitPrice(name) {
      const k = PRICE_LC[String(name).toLowerCase()];
      return k ? CUSTOM_PRICES[k] : null;
    }
    const rarityOrder = {
      "iridescent": 1,
      "mythical": 2,
      "myth": 2,
      "unique": 3,
      "supreme": 4,
      "chroma": 5,
      "legendary": 6,
      "epic": 7,
      "rare": 8,
      "uncommon": 9,
      "common": 10,
      "unknown": 11
    };
    const rarityColors = {
      "iridescent": "#b98bd6",
      "mythical": "#d67ba8",
      "unique": "#8a8a8a",
      "supreme": "#c1483f",
      "chroma": "#3f8fae",
      "legendary": "#c98a3a",
      "epic": "#8a5fb0",
      "rare": "#3f61ad",
      "uncommon": "#4c9e5a",
      "common": "#9a9a9a",
      "unknown": "#5c5c5c"
    };
    const TOKEN_ICON = 'https://blacket.org/content/tokenIcon.webp';
    const RECENT_SEARCH_KEY = 'bcv_recent_searches';
    const RECENT_SEARCH_MAX = 6;
    const HISTORY_KEY_PREFIX = 'bcv_history_';
    const HISTORY_MAX_POINTS = 100;
    const WHALE_KEY = 'bcv_whale_leaderboard';
    const WHALE_MAX_ENTRIES = 500;
    const THEME_KEY = 'bcv_theme';
    const WIN_KEY = 'bcv_window';
    const MISSING_KEY = 'bcv_show_missing';
    const CACHE_TTL_MS = 60 * 1000;
    let currentBlookData = [];
    let ownedItems = [];
    let lastProfile = null;
    let currentSortMode = 'rarity';
    let blookSearchQuery = '';
    let currentViewMode = 'user';
    let currentWhaleSortMode = 'value';
    let activeRarityFilters = new Set();
    let filterDebounceTimer = null;
    let compareProfiles = {
      a: null,
      b: null
    };
    let toastTimer = null;
    let panelVisible = START_VISIBLE;
    const userDataCache = new Map();
    function lsGet(key, fallback) {
      try {
        const v = localStorage.getItem(key);
        return v === null ? fallback : v;
      } catch (e) {
        return fallback;
      }
    }
    function lsSet(key, val) {
      try {
        localStorage.setItem(key, val);
      } catch (e) {}
    }
    function lsGetJson(key, fallback) {
      try {
        const v = localStorage.getItem(key);
        return v ? JSON.parse(v) : fallback;
      } catch (e) {
        return fallback;
      }
    }
    function $(id) {
      return document.getElementById(id);
    }
    function fmt(n) {
      return Number(n || 0).toLocaleString();
    }
    function clamp(n, a, b) {
      return Math.max(a, Math.min(b, n));
    }
    function sleep(ms) {
      return new Promise(function (r) {
        setTimeout(r, ms);
      });
    }
    function escapeHtml(str) {
      if (str === null || str === undefined) return '';
      return String(str).replace(/[&<>"']/g, function (ch) {
        switch (ch) {
          case '&':
            return '&amp;';
          case '<':
            return '&lt;';
          case '>':
            return '&gt;';
          case '"':
            return '&quot;';
          case "'":
            return '&#39;';
          default:
            return ch;
        }
      });
    }
    function debounce(fn, ms) {
      return function () {
        const args = arguments,
          ctx = this;
        clearTimeout(filterDebounceTimer);
        filterDebounceTimer = setTimeout(function () {
          fn.apply(ctx, args);
        }, ms);
      };
    }
    function toast(msg) {
      const el = $('bcv-toast');
      if (!el) return;
      el.textContent = msg;
      el.classList.add('bcv-toast-show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () {
        el.classList.remove('bcv-toast-show');
      }, 2200);
    }
    function fixBlookImageName(name) {
      if (!name) return name;
      return name.replaceAll(".", "").replaceAll("\u0060", "").replaceAll("Elemental", "Elemental1").replaceAll("Fireworks 2025", "Fireworks").replaceAll("TamaGotchi", "Tamagotchi").replaceAll("Pot o' Gold", "Pot O Gold").replaceAll("Gold Gremlin", "Gremlin").replaceAll("Unwrapped", "SantaUnblooked").replaceAll("Ankha Cerulean", "Cerulean Ankha");
    }
    function resolveWorkerUrl(path, defaultName, defaultFolder) {
      if (!path) return 'https://blacket.org/content/' + defaultFolder + '/' + encodeURIComponent(defaultName) + '.webp';
      if (path.startsWith('http://') || path.startsWith('https://')) return path;
      if (path.startsWith('/')) return 'https://blacket.org' + path;
      return 'https://blacket.org/content/' + defaultFolder + '/' + encodeURIComponent(path) + '.webp';
    }
    function getBlookImgUrl(name) {
      const g = findGameBlook(gameData().blooks, name);
      if (g.image) return resolveWorkerUrl(g.image, name, 'blooks');
      return 'https://blacket.org/content/blooks/' + encodeURIComponent(fixBlookImageName(name)) + '.webp';
    }
    function handleBlookImgErr(img) {
      if (!img.dataset.extCycle) {
        img.dataset.extCycle = JSON.stringify([{
          ext: ".gif",
          dir: "blooks"
        }, {
          ext: ".png",
          dir: "blooks"
        }, {
          ext: ".jpg",
          dir: "blooks"
        }, {
          ext: ".webp",
          dir: "avatars"
        }, {
          ext: ".gif",
          dir: "avatars"
        }, {
          ext: ".png",
          dir: "avatars"
        }, {
          ext: ".jpg",
          dir: "avatars"
        }, {
          ext: "fallback",
          dir: ""
        }]);
      }
      const cycle = JSON.parse(img.dataset.extCycle);
      if (cycle.length === 0) return;
      const next = cycle.shift();
      img.dataset.extCycle = JSON.stringify(cycle);
      if (next.ext === "fallback") {
        img.src = 'https://blacket.org/content/blooks/Astronaut.webp';
      } else {
        const src = img.src;
        const file = src.substring(src.lastIndexOf('/') + 1);
        const base = file.substring(0, file.lastIndexOf('.'));
        img.src = 'https://blacket.org/content/' + next.dir + '/' + base + next.ext;
      }
    }
    function getStoredTheme() {
      return lsGet(THEME_KEY, 'dark');
    }
    function setStoredTheme(t) {
      lsSet(THEME_KEY, t);
    }
    function getRecentSearches() {
      return lsGetJson(RECENT_SEARCH_KEY, []);
    }
    function addRecentSearch(name) {
      let list = getRecentSearches().filter(function (n) {
        return n.toLowerCase() !== name.toLowerCase();
      });
      list.unshift(name);
      list = list.slice(0, RECENT_SEARCH_MAX);
      lsSet(RECENT_SEARCH_KEY, JSON.stringify(list));
      renderRecentSearches();
    }
    function renderRecentSearches() {
      const wrap = $('recent-search-chips');
      if (!wrap) return;
      const list = getRecentSearches();
      wrap.innerHTML = list.map(function (n) {
        return "<button class=\"bcv-recent-chip\" data-user=\"".concat(escapeHtml(n), "\">").concat(escapeHtml(n), "</button>");
      }).join('');
    }
    function getHistory(username) {
      return lsGetJson(HISTORY_KEY_PREFIX + username.toLowerCase(), []);
    }
    function addHistorySnapshot(username, value) {
      let hist = getHistory(username);
      hist.push({
        t: Date.now(),
        v: value
      });
      if (hist.length > HISTORY_MAX_POINTS) hist = hist.slice(hist.length - HISTORY_MAX_POINTS);
      lsSet(HISTORY_KEY_PREFIX + username.toLowerCase(), JSON.stringify(hist));
    }
    function getWhaleLeaderboard() {
      return lsGetJson(WHALE_KEY, {});
    }
    function updateWhaleLeaderboard(entry) {
      const board = getWhaleLeaderboard();
      board[entry.username.toLowerCase()] = entry;
      const keys = Object.keys(board);
      if (keys.length > WHALE_MAX_ENTRIES) {
        keys.sort(function (a, b) {
          return (board[a].timestamp || 0) - (board[b].timestamp || 0);
        });
        const toRemove = keys.length - WHALE_MAX_ENTRIES;
        for (let i = 0; i < toRemove; i++) delete board[keys[i]];
      }
      lsSet(WHALE_KEY, JSON.stringify(board));
    }
    function normalizeRarity(clientConfig, gameRarities) {
      if (!clientConfig || !clientConfig.rarity) return {
        rName: 'Unknown',
        rKey: 'unknown'
      };
      const rar = gameRarities[clientConfig.rarity];
      let rName = rar && rar.name || clientConfig.rarity;
      let rKey = String(rName).toLowerCase().trim();
      if (rKey.includes('myth')) {
        rKey = 'mythical';
        rName = 'Mythical';
      }
      if (!Object.prototype.hasOwnProperty.call(rarityOrder, rKey)) rKey = 'unknown';
      return {
        rName: rName,
        rKey: rKey
      };
    }
    function findGameBlook(gameBlooks, name) {
      if (gameBlooks[name]) return gameBlooks[name];
      const lower = String(name).toLowerCase();
      const keys = Object.keys(gameBlooks);
      for (let i = 0; i < keys.length; i++) {
        const g = gameBlooks[keys[i]];
        if (keys[i].toLowerCase() === lower || g && g.name && g.name.toLowerCase() === lower) return g;
      }
      return {};
    }
    async function loadUserProfile(targetUser, forceRefresh) {
      const cacheKey = targetUser.toLowerCase();
      let userData;
      const cached = userDataCache.get(cacheKey);
      if (!forceRefresh && cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
        userData = cached.payload;
      } else {
        const userRes = await fetch('https://blacket.org/worker2/user/' + encodeURIComponent(targetUser));
        if (!userRes.ok) throw new Error('Profile name could not be located.');
        const resData = await userRes.json();
        userData = resData.user || resData.data || resData || {};
        userDataCache.set(cacheKey, {
          timestamp: Date.now(),
          payload: userData
        });
      }
      const gameBlooks = gameData().blooks;
      const gameRarities = gameData().rarities;
      const stats = userData.stats || {};
      const tokens = Number(userData.tokens ?? userData.money ?? stats.tokens) || 0;
      const exp = userData.exp ?? userData.experience ?? stats.exp ?? 0;
      const userBlooks = userData.blooks || userData.inventory || {};
      const blookList = Array.isArray(userBlooks) ? userBlooks.map(function (i) {
        return {
          name: typeof i === 'object' ? i.name || i.blook : i,
          count: (typeof i === 'object' ? i.count : null) || 1
        };
      }) : Object.entries(userBlooks).map(function (kv) {
        return {
          name: kv[0],
          count: typeof kv[1] === 'object' ? kv[1].count || 1 : kv[1]
        };
      });
      let totalBlookValue = 0;
      for (let i = blookList.length - 1; i >= 0; i--) {
        blookList[i].count = Number(blookList[i].count);
        if (!(blookList[i].count > 0)) blookList.splice(i, 1);
      }
      const uniqueBlookCount = blookList.length;
      const rarityTotals = {};
      const items = blookList.map(function (b) {
        const nr = normalizeRarity(findGameBlook(gameBlooks, b.name), gameRarities);
        const matchName = canonicalName(b.name);
        const unitValue = getUnitPrice(b.name);
        const totalVal = unitValue * b.count;
        totalBlookValue += totalVal;
        if (!rarityTotals[nr.rKey]) rarityTotals[nr.rKey] = {
          rName: nr.rName,
          count: 0,
          value: 0
        };
        rarityTotals[nr.rKey].count += b.count;
        rarityTotals[nr.rKey].value += totalVal;
        return {
          name: matchName,
          rarity: nr.rName,
          rKey: nr.rKey,
          count: b.count,
          owned: true,
          unitValue: unitValue,
          totalValue: totalVal,
          weight: rarityOrder[nr.rKey] || 11
        };
      });
      const grandTotalValue = totalBlookValue + tokens;
      const avatarVal = userData.avatar || userData.avatarId || stats.avatar;
      const bannerVal = userData.banner || userData.bannerId || stats.banner;
      const avatarUrl = resolveWorkerUrl(avatarVal, "Astronaut", "blooks");
      const bannerUrl = resolveWorkerUrl(bannerVal, "Default", "banners");
      const profile = {
        username: targetUser,
        tokens: tokens,
        exp: exp,
        totalBlookValue: totalBlookValue,
        grandTotalValue: grandTotalValue,
        uniqueBlookCount: uniqueBlookCount,
        avatarUrl: avatarUrl,
        bannerUrl: bannerUrl,
        items: items,
        rarityTotals: rarityTotals
      };
      addRecentSearch(targetUser);
      updateWhaleLeaderboard({
        username: targetUser,
        totalValue: grandTotalValue,
        tokens: tokens,
        blookValue: totalBlookValue,
        uniqueBlooks: uniqueBlookCount,
        avatar: avatarUrl,
        timestamp: Date.now()
      });
      addHistorySnapshot(targetUser, grandTotalValue);
      return profile;
    }
    function getCatalogNames() {
      const gb = gameData().blooks;
      const keys = Object.keys(gb);
      return keys.length ? keys : Object.keys(CUSTOM_PRICES);
    }
    function buildMissingItems() {
      const gameBlooks = gameData().blooks;
      const gameRarities = gameData().rarities;
      const have = new Set(ownedItems.map(function (b) {
        return b.name.toLowerCase();
      }));
      const out = [];
      getCatalogNames().forEach(function (name) {
        const matchName = canonicalName(name);
        if (have.has(matchName.toLowerCase()) || have.has(String(name).toLowerCase())) return;
        const nr = normalizeRarity(gameBlooks[name] || {}, gameRarities);
        out.push({
          name: matchName,
          rarity: nr.rName,
          rKey: nr.rKey,
          count: 0,
          owned: false,
          unitValue: getUnitPrice(name),
          totalValue: 0,
          weight: rarityOrder[nr.rKey] || 11
        });
      });
      return out;
    }
    function rebuildUserData() {
      currentBlookData = showMissing ? ownedItems.concat(buildMissingItems()) : ownedItems.slice();
    }
    let showMissing = lsGet(MISSING_KEY, '0') === '1';
    function updateMissingBtn() {
      const btn = $('missing-toggle-btn');
      if (!btn) return;
      btn.classList.toggle('bcv-toggle-on', showMissing);
      btn.setAttribute('aria-pressed', showMissing ? 'true' : 'false');
    }
    function sortItems(list, mode) {
      const val = function (b) {
        return b.owned === false ? b.unitValue : b.totalValue;
      };
      const byMode = {
        price: function (a, b) {
          return val(b) - val(a) || b.unitValue - a.unitValue || a.weight - b.weight || a.name.localeCompare(b.name);
        },
        quantity: function (a, b) {
          return b.count - a.count || b.totalValue - a.totalValue || a.weight - b.weight || a.name.localeCompare(b.name);
        },
        name: function (a, b) {
          return a.name.localeCompare(b.name);
        },
        rarity: function (a, b) {
          return a.weight - b.weight || val(b) - val(a) || a.name.localeCompare(b.name);
        }
      };
      const cmp = byMode[mode] || byMode.rarity;
      const owned = list.filter(function (b) {
        return b.owned !== false;
      }).sort(cmp);
      const missing = list.filter(function (b) {
        return b.owned === false;
      }).sort(cmp);
      return owned.concat(missing);
    }
    // bcv-upgraded
    let fetched = { blooks: {}, rarities: {} };
    let gdCache = null, gdKey = null;
    let newNames = new Set();
    let extraFilter = 'all';
    function gameData() {
      const b = window.blacket || {};
      if (gdCache && gdKey === b.blooks) return gdCache;
      const merge = function (x, y) {
        const o = Object.assign({}, x || {});
        Object.keys(y).forEach(function (k) { o[k] = Object.assign({}, o[k], y[k]); });
        return o;
      };
      gdKey = b.blooks;
      gdCache = { blooks: merge(b.blooks, fetched.blooks), rarities: merge(b.rarities, fetched.rarities) };
      return gdCache;
    }
    function toMap(v) {
      if (!Array.isArray(v)) return v || {};
      const o = {};
      v.forEach(function (i) {
        const n = typeof i === 'string' ? i : i && i.name;
        if (n) o[n] = typeof i === 'string' ? {} : i;
      });
      return o;
    }
    function markNew() {
      const names = Object.keys(gameData().blooks);
      if (!names.length) return;
      const stored = lsGetJson('bcv_seen', null);
      const seen = stored || {};
      const now = Date.now();
      names.forEach(function (n) {
        if (!(n in seen)) seen[n] = stored ? now : 0;
        if (now - seen[n] < 7 * 864e5) newNames.add(n.toLowerCase());
      });
      lsSet('bcv_seen', JSON.stringify(seen));
    }
    async function syncGameData() {
      try {
        const res = await fetch('https://blacket.org/data/index.json', { cache: 'no-store' });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const d = await res.json();
        fetched = { blooks: toMap(d.blooks), rarities: toMap(d.rarities) };
        gdCache = null;
        toast('Blook list synced');
      } catch (e) {
        console.warn('[dex-menu] sync failed, using page data:', e);
      }
      markNew();
      if (currentViewMode === 'catalog') fetchBlacketGameCatalog();
      else if (currentViewMode === 'user' && lastProfile) {
        loadUserProfile(lastProfile.username, false).then(function (p) {
          lastProfile = p;
          if (currentViewMode === 'user') renderUserProfile(p);
        }).catch(function () {});
      }
    }
    function applyExtra(list) {
      return list.filter(function (b) {
        if (extraFilter === 'dupes') return b.owned !== false && b.count > 1;
        if (extraFilter === 'unpriced') return b.unitValue === null;
        if (extraFilter === 'new') return newNames.has(b.name.toLowerCase());
        return true;
      });
    }
    function cardHtml(b, mode) {
      let html = baseCardHtml(b, mode);
      if (b.unitValue === null) {
        html = html.replace(/(<div class="bcv-card-price">)[\s\S]*(<\/div>\s*<\/div>\s*)/,'1<div class="bcv-price-main bcv-noprice">No price</div>$2');
      }
      if (newNames.has(b.name.toLowerCase())) {
        html = html.replace('<div class="bcv-card-top">', '<span class="bcv-new">New</span><div class="bcv-card-top">');
      }
      return html;
    }
    function baseCardHtml(b, mode) {
      const swatch = rarityColors[b.rKey] || '#4a4a4a';
      const isIrid = b.rKey === 'iridescent';
      const missing = b.owned === false;
      const showQty = mode === 'user' || mode === 'opener';
      const safeName = escapeHtml(b.name);
      const safeRarity = escapeHtml(String(b.rarity).toUpperCase());
      let badge = '';
      if (missing) badge = '<span class="bcv-qty-badge bcv-missing-badge">MISSING</span>';else if (showQty) badge = "<span class=\"bcv-qty-badge\">x".concat(b.count, "</span>");
      const tokenImg = "<img src=\"".concat(TOKEN_ICON, "\" class=\"bcv-token-icon\" alt=\"\">");
      const tokenImgSm = "<img src=\"".concat(TOKEN_ICON, "\" class=\"bcv-token-icon-sm\" alt=\"\">");
      const priceSection = !missing && b.count > 1 && showQty ? "<div class=\"bcv-price-main\">".concat(tokenImg, " ").concat(fmt(b.totalValue), "</div>\n               <div class=\"bcv-price-unit\">").concat(tokenImgSm, " ").concat(fmt(b.unitValue), " ea</div>") : "<div class=\"bcv-price-main\">".concat(tokenImg, " ").concat(fmt(b.unitValue), "</div>");
      return "\n            <div class=\"bcv-card".concat(isIrid ? ' bcv-rarity-iridescent' : '').concat(missing ? ' bcv-card-missing' : '', "\" style=\"--bcv-rarity:").concat(swatch, "\">\n                ").concat(badge, "\n                <div class=\"bcv-card-top\">\n                    <img src=\"").concat(getBlookImgUrl(b.name), "\" class=\"bcv-card-img\" alt=\"").concat(safeName, "\" loading=\"lazy\">\n                </div>\n                <div class=\"bcv-card-name\">").concat(safeName, "</div>\n                <span class=\"bcv-rarity-tag").concat(isIrid ? ' bcv-rarity-tag-iridescent' : '', "\">").concat(safeRarity, "</span>\n                <div class=\"bcv-card-price\">").concat(priceSection, "</div>\n            </div>");
    }
    function toggleRarityFilter(rKey) {
      if (activeRarityFilters.has(rKey)) activeRarityFilters.delete(rKey);else activeRarityFilters.add(rKey);
      renderBlookGrid();
      renderRarityLegend();
    }
    function renderRarityLegend() {
      const legendArea = $('calc-rarity-legend');
      if (!legendArea) return;
      const present = new Set(currentBlookData.map(function (b) {
        return b.rKey;
      }));
      const keys = Object.keys(rarityOrder).filter(function (k) {
        return present.has(k);
      }).sort(function (a, b) {
        return rarityOrder[a] - rarityOrder[b];
      });
      if (keys.length === 0) {
        legendArea.innerHTML = '';
        return;
      }
      legendArea.innerHTML = keys.map(function (k) {
        const active = activeRarityFilters.size === 0 || activeRarityFilters.has(k);
        const iridClass = k === 'iridescent' ? ' bcv-chip-iridescent' : '';
        return "<button class=\"bcv-legend-chip".concat(iridClass).concat(active ? ' bcv-legend-chip-active' : '', "\" style=\"--chip-color:").concat(rarityColors[k] || '#4a4a4a', "\" data-rkey=\"").concat(k, "\">").concat(escapeHtml(k), "</button>");
      }).join('');
    }
    function renderBlookGrid() {
      const gridArea = $('calc-blooks-grid');
      if (!gridArea) return;
      try {
        if (currentBlookData.length === 0) {
          gridArea.innerHTML = '<div class="bcv-empty">No blooks discovered or logged.</div>';
          updateSummaryBar([]);
          return;
        }
        let list = currentBlookData.slice();
        if (blookSearchQuery) {
          const q = blookSearchQuery.toLowerCase().trim();
          list = list.filter(function (b) {
            return b.name.toLowerCase().includes(q);
          });
        }
        list = applyExtra(list);
        if (activeRarityFilters.size > 0) {
          list = list.filter(function (b) {
            return activeRarityFilters.has(b.rKey);
          });
        }
        if (list.length === 0) {
          gridArea.innerHTML = '<div class="bcv-empty">No matching blooks found.</div>';
          updateSummaryBar([]);
          return;
        }
        const sorted = sortItems(list, currentSortMode);
        gridArea.innerHTML = sorted.map(function (b) {
          return cardHtml(b, currentViewMode);
        }).join('');
        updateSummaryBar(sorted);
      } catch (err) {
        console.error('[dex-menu] render failed:', err);
        gridArea.innerHTML = '<div class="bcv-empty">Something went wrong rendering the grid. Check the console for details.</div>';
      }
    }
    function renderWhaleHeader() {
      const infoArea = $('calc-info-profile');
      if (!infoArea) return;
      infoArea.classList.add('bcv-info-flat');
      infoArea.style.backgroundImage = 'none';
      const count = Object.keys(getWhaleLeaderboard()).length;
      const sortLabelMap = {
        value: 'total value',
        tokens: 'tokens',
        unique: 'unique blook count'
      };
      const btn = function (key, label) {
        return "<button class=\"bcv-mini-btn".concat(currentWhaleSortMode === key ? ' bcv-mini-btn-active' : '', "\" data-whale-sort=\"").concat(key, "\">").concat(label, "</button>");
      };
      infoArea.innerHTML = "\n            <div style=\"width:100%;\">\n                <div style=\"display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px;\">\n                    <div>\n                        <h2 class=\"bcv-info-title\">Whale Leaderboard</h2>\n                        <span class=\"bcv-info-sub\">".concat(fmt(count), " tracked user").concat(count === 1 ? '' : 's', ", ranked by ").concat(sortLabelMap[currentWhaleSortMode], ".</span>\n                    </div>\n                    <div class=\"bcv-whale-sort-group\">").concat(btn('value', 'VALUE')).concat(btn('tokens', 'TOKENS')).concat(btn('unique', 'UNIQUE'), "</div>\n                </div>\n            </div>");
    }
    function renderWhaleGrid() {
      const gridArea = $('calc-blooks-grid');
      if (!gridArea) return;
      try {
        let entries = Object.values(getWhaleLeaderboard());
        if (blookSearchQuery) {
          const q = blookSearchQuery.toLowerCase().trim();
          entries = entries.filter(function (e) {
            return e.username.toLowerCase().includes(q);
          });
        }
        if (entries.length === 0) {
          gridArea.innerHTML = '<div class="bcv-empty">No searches tracked yet. Search users in INVENTORY to populate the leaderboard.</div>';
          updateWhaleSummaryBar([]);
          return;
        }
        entries.sort(function (a, b) {
          if (currentWhaleSortMode === 'tokens') return (b.tokens || 0) - (a.tokens || 0);
          if (currentWhaleSortMode === 'unique') return (b.uniqueBlooks || 0) - (a.uniqueBlooks || 0);
          return (b.totalValue || 0) - (a.totalValue || 0);
        });
        gridArea.innerHTML = entries.map(function (e, idx) {
          const safeName = escapeHtml(e.username);
          const avatarUrl = escapeHtml(e.avatar || 'https://blacket.org/content/blooks/Astronaut.webp');
          const lastSeen = e.timestamp ? new Date(e.timestamp).toLocaleDateString() : '-';
          return "\n                    <div class=\"bcv-card bcv-whale-card\" data-user=\"".concat(safeName, "\">\n                        <span class=\"bcv-rank-badge\">#").concat(idx + 1, "</span>\n                        <div class=\"bcv-card-top\"><img src=\"").concat(avatarUrl, "\" class=\"bcv-card-img\" alt=\"").concat(safeName, "\"></div>\n                        <div class=\"bcv-card-name\">").concat(safeName, "</div>\n                        <span class=\"bcv-rarity-tag bcv-rarity-tag-whale\">SEEN ").concat(escapeHtml(lastSeen), "</span>\n                        <div class=\"bcv-card-price\">\n                            <div class=\"bcv-price-main\"><img src=\"").concat(TOKEN_ICON, "\" class=\"bcv-token-icon\" alt=\"\"> ").concat(fmt(e.totalValue), "</div>\n                            <div class=\"bcv-price-unit\">").concat(fmt(e.tokens), " tokens &middot; ").concat(fmt(e.uniqueBlooks), " unique</div>\n                        </div>\n                    </div>");
        }).join('');
        updateWhaleSummaryBar(entries);
      } catch (err) {
        console.error('[dex-menu] whale leaderboard render failed:', err);
        gridArea.innerHTML = '<div class="bcv-empty">Something went wrong rendering the leaderboard.</div>';
      }
    }
    async function fetchCompareUser(slot) {
      const input = $(slot === 'a' ? 'compare-username-a' : 'compare-username-b');
      if (!input) return;
      const targetUser = input.value.trim();
      if (!targetUser) return;
      const resultsArea = $('calc-compare-results');
      if (resultsArea && !compareProfiles.a && !compareProfiles.b) {
        resultsArea.innerHTML = '<div class="bcv-info-loading">Fetching account data...</div>';
      }
      try {
        compareProfiles[slot] = await loadUserProfile(targetUser, false);
        renderCompareView();
      } catch (err) {
        const msg = escapeHtml(err && err.message ? err.message : 'Unknown error.');
        if (resultsArea) resultsArea.innerHTML = "<div class=\"bcv-error\">Error loading ".concat(escapeHtml(targetUser), ": ").concat(msg, "</div>");
      }
    }
    function renderCompareCol(p, other) {
      if (!p) return '<div class="bcv-compare-col bcv-compare-col-empty">No user searched yet.</div>';
      const win = function (x, y) {
        return other && x > y ? ' bcv-compare-win' : '';
      };
      const safeUser = escapeHtml(p.username);
      return "\n            <div class=\"bcv-compare-col\">\n                <img src=\"".concat(escapeHtml(p.avatarUrl), "\" class=\"bcv-avatar\" alt=\"").concat(safeUser, "\">\n                <h3 class=\"bcv-username\">").concat(safeUser, "</h3>\n                <div class=\"bcv-compare-stat").concat(other ? win(p.grandTotalValue, other.grandTotalValue) : '', "\">Total Value: ").concat(fmt(p.grandTotalValue), "</div>\n                <div class=\"bcv-compare-stat").concat(other ? win(p.totalBlookValue, other.totalBlookValue) : '', "\">Blook Value: ").concat(fmt(p.totalBlookValue), "</div>\n                <div class=\"bcv-compare-stat").concat(other ? win(p.tokens, other.tokens) : '', "\">Tokens: ").concat(fmt(p.tokens), "</div>\n                <div class=\"bcv-compare-stat").concat(other ? win(p.uniqueBlookCount, other.uniqueBlookCount) : '', "\">Unique Blooks: ").concat(fmt(p.uniqueBlookCount), "</div>\n            </div>");
    }
    function renderCompareView() {
      const resultsArea = $('calc-compare-results');
      if (!resultsArea) return;
      const a = compareProfiles.a,
        b = compareProfiles.b;
      if (!a && !b) {
        resultsArea.innerHTML = '<div class="bcv-empty">Search two usernames above to compare.</div>';
        return;
      }
      let html = "<div class=\"bcv-compare-cols\">".concat(renderCompareCol(a, b)).concat(renderCompareCol(b, a), "</div>");
      if (a && b) {
        const rarityKeys = Array.from(new Set(Object.keys(a.rarityTotals).concat(Object.keys(b.rarityTotals)))).sort(function (x, y) {
          return (rarityOrder[x] || 11) - (rarityOrder[y] || 11);
        });
        if (rarityKeys.length > 0) {
          html += "<table class=\"bcv-compare-table\"><thead><tr><th>Rarity</th><th>".concat(escapeHtml(a.username), "</th><th>").concat(escapeHtml(b.username), "</th></tr></thead><tbody>");
          rarityKeys.forEach(function (k) {
            const aInfo = a.rarityTotals[k] || {
              rName: k,
              count: 0,
              value: 0
            };
            const bInfo = b.rarityTotals[k] || {
              rName: k,
              count: 0,
              value: 0
            };
            const swatch = rarityColors[k] || '#4a4a4a';
            html += "<tr>\n                        <td><span class=\"bcv-compare-rarity-dot\" style=\"background:".concat(swatch, "\"></span>").concat(escapeHtml(aInfo.rName || bInfo.rName || k), "</td>\n                        <td class=\"").concat(aInfo.value > bInfo.value ? 'bcv-compare-win' : '', "\">").concat(fmt(aInfo.count), " (").concat(fmt(aInfo.value), ")</td>\n                        <td class=\"").concat(bInfo.value > aInfo.value ? 'bcv-compare-win' : '', "\">").concat(fmt(bInfo.count), " (").concat(fmt(bInfo.value), ")</td>\n                    </tr>");
          });
          html += '</tbody></table>';
        }
      }
      resultsArea.innerHTML = html;
    }
    function renderPortfolioChart(username) {
      const wrap = $('calc-portfolio-chart');
      if (!wrap) return;
      const history = getHistory(username);
      if (history.length < 2) {
        wrap.innerHTML = "<div class=\"bcv-chart-empty\">Not enough history yet (".concat(history.length, " snapshot").concat(history.length === 1 ? '' : 's', "). Every search saves a snapshot. Search this user again later to build a value-over-time chart.</div>");
        return;
      }
      const W = 760,
        H = 170,
        PAD = 26;
      const values = history.map(function (h) {
        return h.v;
      });
      const minV = Math.min.apply(null, values),
        maxV = Math.max.apply(null, values);
      const spanV = maxV - minV || 1;
      const minT = history[0].t,
        maxT = history[history.length - 1].t;
      const spanT = maxT - minT || 1;
      const points = history.map(function (h) {
        return {
          x: (PAD + (h.t - minT) / spanT * (W - PAD * 2)).toFixed(1),
          y: (H - PAD - (h.v - minV) / spanV * (H - PAD * 2)).toFixed(1),
          t: h.t,
          v: h.v
        };
      });
      const line = points.map(function (p) {
        return p.x + ',' + p.y;
      }).join(' ');
      const area = PAD + ',' + (H - PAD) + ' ' + line + ' ' + (W - PAD).toFixed(1) + ',' + (H - PAD);
      const dots = points.map(function (p) {
        return "<circle cx=\"".concat(p.x, "\" cy=\"").concat(p.y, "\" r=\"3\" class=\"bcv-chart-dot\"><title>").concat(escapeHtml(new Date(p.t).toLocaleString()), ": ").concat(escapeHtml(fmt(p.v)), "</title></circle>");
      }).join('');
      wrap.innerHTML = "\n            <div class=\"bcv-chart-header\">\n                <span class=\"bcv-chart-title\">Total Value Over Time</span>\n                <span class=\"bcv-chart-range\">".concat(fmt(minV), " - ").concat(fmt(maxV), "</span>\n            </div>\n            <svg viewBox=\"0 0 ").concat(W, " ").concat(H, "\" class=\"bcv-chart-svg\" preserveAspectRatio=\"none\">\n                <polyline points=\"").concat(area, "\" class=\"bcv-chart-area\"></polyline>\n                <polyline points=\"").concat(line, "\" class=\"bcv-chart-line\"></polyline>\n                ").concat(dots, "\n            </svg>\n            <div class=\"bcv-chart-footer\">\n                <span>").concat(escapeHtml(new Date(minT).toLocaleDateString()), "</span>\n                <span>").concat(history.length, " snapshots</span>\n                <span>").concat(escapeHtml(new Date(maxT).toLocaleDateString()), "</span>\n            </div>");
    }
    function updateSummaryBar(visible) {
      const bar = $('calc-summary-bar');
      if (!bar) return;
      const ownedVisible = visible.filter(function (b) {
        return b.owned !== false;
      });
      const visibleValue = ownedVisible.reduce(function (s, b) {
        return s + b.totalValue;
      }, 0);
      const visibleCount = ownedVisible.reduce(function (s, b) {
        return s + (b.count || 0);
      }, 0);
      let progress = '';
      if (currentViewMode === 'user' && showMissing && currentBlookData.length > 0) {
        progress = " &middot; Missing value: <strong>" + fmt(visible.reduce(function (s, b) { return s + (b.owned === false ? b.unitValue || 0 : 0); }, 0)) + "</strong> &middot; Collection: <strong>".concat(fmt(ownedItems.length), " / ").concat(fmt(currentBlookData.length), "</strong>");
      }
      bar.innerHTML = "\n            <span>Showing <strong>".concat(fmt(visible.length), "</strong> entries (").concat(fmt(visibleCount), " items) &middot; Filtered value:\n            <strong><img src=\"").concat(TOKEN_ICON, "\" class=\"bcv-token-icon-sm\" alt=\"\"> ").concat(fmt(visibleValue), "</strong>").concat(progress, "</span>\n            <div class=\"bcv-summary-actions\">\n                <button class=\"bcv-mini-btn\" id=\"btn-copy-total\">COPY TOTAL</button>\n                <button class=\"bcv-mini-btn\" id=\"btn-export-csv\">EXPORT CSV</button>\n            </div>");
      const copyBtn = $('btn-copy-total');
      if (copyBtn) copyBtn.onclick = function () {
        copyToClipboard(String(visibleValue), copyBtn);
      };
      const exportBtn = $('btn-export-csv');
      if (exportBtn) exportBtn.onclick = function () {
        exportCsv(ownedVisible);
      };
    }
    function updateWhaleSummaryBar(entries) {
      const bar = $('calc-summary-bar');
      if (!bar) return;
      if (entries.length === 0) {
        bar.innerHTML = '';
        return;
      }
      const combined = entries.reduce(function (s, e) {
        return s + (e.totalValue || 0);
      }, 0);
      bar.innerHTML = "\n            <span>Tracking <strong>".concat(fmt(entries.length), "</strong> user(s) &middot; Combined value:\n            <strong><img src=\"").concat(TOKEN_ICON, "\" class=\"bcv-token-icon-sm\" alt=\"\"> ").concat(fmt(combined), "</strong></span>");
    }
    function copyToClipboard(text, btn) {
      const done = function () {
        toast('Copied to clipboard');
        if (!btn) return;
        const original = btn.textContent;
        btn.textContent = 'COPIED!';
        setTimeout(function () {
          btn.textContent = original;
        }, 1200);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(function () {
          fallbackCopy(text, done);
        });
      } else {
        fallbackCopy(text, done);
      }
    }
    function fallbackCopy(text, done) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        done();
      } catch (e) {}
      document.body.removeChild(ta);
    }
    function exportCsv(items) {
      if (!items || items.length === 0) {
        toast('Nothing to export');
        return;
      }
      const rows = [['Name', 'Rarity', 'Quantity', 'Unit Value', 'Total Value']];
      items.forEach(function (b) {
        rows.push([b.name, b.rarity, b.count, b.unitValue, b.totalValue]);
      });
      const csv = rows.map(function (r) {
        return r.map(function (cell) {
          const s = String(cell);
          return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
        }).join(',');
      }).join('\n');
      const blob = new Blob([csv], {
        type: 'text/csv;charset=utf-8;'
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'blook-values-' + currentViewMode + '-' + Date.now() + '.csv';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast('CSV exported');
    }
    function renderSkeleton(count) {
      const gridArea = $('calc-blooks-grid');
      if (!gridArea) return;
      gridArea.innerHTML = Array.from({
        length: count || 12
      }).map(function () {
        return '<div class="bcv-card bcv-skeleton"><div class="bcv-skel-img"></div><div class="bcv-skel-line"></div><div class="bcv-skel-line short"></div></div>';
      }).join('');
    }
    function setViewMode(mode) {
      currentViewMode = mode;
      activeRarityFilters = new Set();
      blookSearchQuery = '';
      const filterInputEl = $('calc-blook-filter');
      if (filterInputEl) {
        filterInputEl.value = '';
        filterInputEl.placeholder = mode === 'whales' ? 'Filter by username...' : 'Filter blooks...';
      }
      const searchBox = $('user-search-wrapper');
      const sortGroup = $('calc-sort-group');
      const missingBtn = $('missing-toggle-btn');
      const toolbar = $('bcv-toolbar');
      const filterBoxWrapper = $('filter-box-wrapper');
      const legendArea = $('calc-rarity-legend');
      const summaryBar = $('calc-summary-bar');
      const gridArea = $('calc-blooks-grid');
      const compareView = $('calc-compare-view');
      const openerView = $('calc-opener-view');
      const infoArea = $('calc-info-profile');
      ['user', 'catalog', 'whales', 'compare', 'opener'].forEach(function (m) {
        const b = $('view-btn-' + m);
        if (b) b.classList.toggle('bcv-tab-active', mode === m);
      });
      const pageLabels = {
        user: 'Inventory',
        catalog: 'Catalog',
        whales: 'Leaderboard',
        compare: 'Compare',
        opener: 'Opener'
      };
      const topbarPageEl = $('dex-topbar-page');
      if (topbarPageEl) topbarPageEl.textContent = pageLabels[mode] || '';
      toolbar.style.display = '';
      legendArea.style.display = '';
      summaryBar.style.display = '';
      gridArea.style.display = '';
      infoArea.style.display = '';
      compareView.style.display = 'none';
      openerView.style.display = 'none';
      searchBox.style.display = 'none';
      sortGroup.style.display = 'none';
      missingBtn.style.display = 'none';
      filterBoxWrapper.style.display = 'flex';
      if (mode === 'catalog') {
        sortGroup.style.display = 'flex';
        fetchBlacketGameCatalog();
      } else if (mode === 'whales') {
        currentBlookData = [];
        renderRarityLegend();
        renderWhaleHeader();
        renderWhaleGrid();
      } else if (mode === 'compare') {
        toolbar.style.display = 'none';
        legendArea.style.display = 'none';
        summaryBar.style.display = 'none';
        gridArea.style.display = 'none';
        compareView.style.display = 'block';
        infoArea.classList.add('bcv-info-flat');
        infoArea.style.backgroundImage = 'none';
        infoArea.innerHTML = '<span class="bcv-info-placeholder">Search two usernames below to compare their inventories.</span>';
        currentBlookData = [];
        renderRarityLegend();
        compareProfiles = {
          a: null,
          b: null
        };
        renderCompareView();
      } else if (mode === 'opener') {
        toolbar.style.display = 'none';
        legendArea.style.display = 'none';
        summaryBar.style.display = 'none';
        gridArea.style.display = 'none';
        infoArea.style.display = 'none';
        openerView.style.display = 'flex';
        populateOpenerPacks();
        renderOpener();
      } else {
        searchBox.style.display = 'flex';
        sortGroup.style.display = 'flex';
        missingBtn.style.display = 'inline-flex';
        if (lastProfile) {
          renderUserProfile(lastProfile);
        } else {
          infoArea.classList.add('bcv-info-flat');
          infoArea.style.backgroundImage = 'none';
          infoArea.innerHTML = '<span class="bcv-info-placeholder">Enter a username above to get started.</span>';
          gridArea.innerHTML = '';
          summaryBar.innerHTML = '';
          currentBlookData = [];
          renderRarityLegend();
        }
      }
    }
    function setSortMode(mode) {
      currentSortMode = mode;
      ['rarity', 'price', 'quantity', 'name'].forEach(function (m) {
        const btn = $('sort-btn-' + m);
        if (btn) btn.classList.toggle('bcv-sort-active', m === mode);
      });
      renderBlookGrid();
    }
    function fetchBlacketGameCatalog() {
      const infoArea = $('calc-info-profile');
      const gameBlooks = gameData().blooks;
      const gameRarities = gameData().rarities;
      const hasGameData = Object.keys(gameBlooks).length > 0;
      infoArea.style.backgroundImage = 'none';
      infoArea.classList.add('bcv-info-flat');
      currentBlookData = getCatalogNames().map(function (name) {
        const nr = normalizeRarity(gameBlooks[name] || {}, gameRarities);
        const matchName = canonicalName(name);
        const unitValue = getUnitPrice(name);
        return {
          name: matchName,
          rarity: nr.rName,
          rKey: nr.rKey,
          count: 1,
          owned: true,
          unitValue: unitValue,
          totalValue: unitValue,
          weight: rarityOrder[nr.rKey] || 11
        };
      });
      const warning = hasGameData ? '' : "<div class=\"bcv-warning\">Game rarity data (<code>window.blacket</code>) wasn't found on this page, so rarities show as \"Unknown.\" Run this on a blacket.org page for full rarity/color info.</div>";
      infoArea.innerHTML = "\n            <div>\n                <h2 class=\"bcv-info-title\">Global Blook Catalog</h2>\n                <span class=\"bcv-info-sub\">".concat(fmt(currentBlookData.length), " blooks registered.</span>\n                ").concat(warning, "\n            </div>");
      renderRarityLegend();
      renderBlookGrid();
    }
    function renderUserProfile(profile) {
      const infoArea = $('calc-info-profile');
      ownedItems = profile.items;
      rebuildUserData();
      const missingPriceCount = ownedItems.filter(function (b) {
        return b.unitValue === null;
      }).length;
      infoArea.classList.remove('bcv-info-flat');
      infoArea.style.backgroundImage = "linear-gradient(rgba(15,16,18,0.86), rgba(15,16,18,0.86)), url(\"".concat(profile.bannerUrl, "\")");
      infoArea.style.backgroundSize = 'cover';
      infoArea.style.backgroundPosition = 'center';
      const stat = function (cls, icon, text) {
        return "<span class=\"bcv-stat ".concat(cls, "\"><img src=\"https://blacket.org/content/").concat(icon, ".webp\" class=\"bcv-token-icon\" alt=\"\">").concat(text, "</span>");
      };
      let statsHtml = '';
      statsHtml += stat('bcv-stat-primary', 'tokenIcon', 'Total Value: ' + fmt(profile.grandTotalValue));
      statsHtml += stat('bcv-stat-accent', 'tokenIcon', 'Blook Value: ' + fmt(profile.totalBlookValue));
      statsHtml += stat('', 'unlockIcon', 'Unique Blooks: ' + fmt(profile.uniqueBlookCount));
      statsHtml += stat('', 'tokenIcon', 'Tokens: ' + fmt(profile.tokens));
      statsHtml += stat('', 'levelStar', 'EXP: ' + fmt(profile.exp));
      if (missingPriceCount > 0) {
        statsHtml += "<span class=\"bcv-stat bcv-stat-warn\">".concat(missingPriceCount, " blook(s) with no known price (counted as 0)</span>");
      }
      const safeUser = escapeHtml(profile.username);
      infoArea.innerHTML = "\n            <img src=\"".concat(escapeHtml(profile.avatarUrl), "\" class=\"bcv-avatar\" alt=\"").concat(safeUser, "\">\n            <div style=\"flex:1; min-width:0;\">\n                <div style=\"display:flex; align-items:baseline; justify-content:space-between; gap:8px; flex-wrap:wrap;\">\n                    <h2 class=\"bcv-username\">").concat(safeUser, "</h2>\n                    <div style=\"display:flex; gap:6px;\">\n                        <button class=\"bcv-mini-btn\" id=\"btn-toggle-chart\" title=\"View value history for this user\">CHART</button>\n                        <button class=\"bcv-mini-btn\" id=\"btn-refresh-user\" title=\"Bypass cache and refetch\">REFRESH</button>\n                    </div>\n                </div>\n                <div class=\"bcv-stat-row\">").concat(statsHtml, "</div>\n                <div id=\"calc-portfolio-chart\" class=\"bcv-chart-wrap\" style=\"display:none;\"></div>\n            </div>");
      const refreshBtn = $('btn-refresh-user');
      if (refreshBtn) refreshBtn.onclick = function () {
        fetchBlacketUserValue(true);
      };
      const chartBtn = $('btn-toggle-chart');
      const chartWrap = $('calc-portfolio-chart');
      if (chartBtn && chartWrap) {
        chartBtn.onclick = function () {
          if (chartWrap.style.display !== 'none') {
            chartWrap.style.display = 'none';
          } else {
            renderPortfolioChart(profile.username);
            chartWrap.style.display = 'block';
          }
        };
      }
      renderRarityLegend();
      renderBlookGrid();
    }
    async function fetchBlacketUserValue(forceRefresh) {
      const inputField = $('calc-username-search');
      const targetUser = inputField.value.trim();
      const infoArea = $('calc-info-profile');
      const gridArea = $('calc-blooks-grid');
      if (!targetUser) {
        infoArea.innerHTML = '<span class="bcv-info-placeholder">Enter a username above to get started.</span>';
        return;
      }
      infoArea.style.backgroundImage = 'none';
      infoArea.classList.add('bcv-info-flat');
      infoArea.innerHTML = '<span class="bcv-info-loading">Fetching account data...</span>';
      renderSkeleton(12);
      currentBlookData = [];
      activeRarityFilters = new Set();
      try {
        const profile = await loadUserProfile(targetUser, forceRefresh === true);
        lastProfile = profile;
        renderUserProfile(profile);
      } catch (err) {
        lastProfile = null;
        ownedItems = [];
        infoArea.style.backgroundImage = 'none';
        infoArea.classList.add('bcv-info-flat');
        const msg = escapeHtml(err && err.message ? err.message : 'Unknown error.');
        infoArea.innerHTML = "\n                <div>\n                    <span class=\"bcv-error\">Error: ".concat(msg, "</span><br>\n                    <button class=\"bcv-mini-btn\" id=\"btn-retry-user\" style=\"margin-top:8px;\">RETRY</button>\n                </div>");
        const retryBtn = $('btn-retry-user');
        if (retryBtn) retryBtn.onclick = function () {
          fetchBlacketUserValue(true);
        };
        gridArea.innerHTML = '';
        renderRarityLegend();
      }
    }
    function toggleShowMissing() {
      showMissing = !showMissing;
      lsSet(MISSING_KEY, showMissing ? '1' : '0');
      updateMissingBtn();
      if (!lastProfile) {
        toast('Search a user first, then missing blooks will show greyed out');
        return;
      }
      activeRarityFilters = new Set();
      rebuildUserData();
      renderRarityLegend();
      renderBlookGrid();
      toast(showMissing ? 'Showing missing blooks (greyed out)' : 'Hiding missing blooks');
    }
    const opener = {
      running: false,
      runId: 0,
      pulled: {},
      opened: 0,
      target: 0,
      spent: 0,
      rawSell: 0,
      actual: 0,
      bestKey: null,
      bestName: '',
      topName: '',
      topValue: 0,
      pauseWhenHidden: true,
      sort: 'rarity',
      status: 'Idle',
      renderQueued: false
    };
    function getBlacket() {
      return window.blacket || null;
    }
    function populateOpenerPacks() {
      const sel = $('opener-pack');
      if (!sel) return;
      const b = getBlacket();
      const packs = b && b.packs ? b.packs : {};
      const names = Object.keys(packs);
      const previous = sel.value;
      if (names.length === 0) {
        sel.innerHTML = '<option value="">(game data not found)</option>';
        return;
      }
      sel.innerHTML = names.map(function (n) {
        return "<option value=\"".concat(escapeHtml(n), "\">").concat(escapeHtml(n), " - ").concat(fmt(packs[n].price), "</option>");
      }).join('');
      if (previous && packs[previous]) sel.value = previous;
    }
    function openerMax() {
      const b = getBlacket();
      const sel = $('opener-pack');
      if (!b || !b.packs || !sel || !b.packs[sel.value] || !b.user) return 0;
      const price = b.packs[sel.value].price;
      return price > 0 ? Math.floor(b.user.tokens / price) : 0;
    }
    function renderOpenerInfo() {
      const el = $('opener-info');
      if (!el) return;
      const b = getBlacket();
      if (!b || !b.user) {
        el.textContent = 'Blacket game data not found. Use this on blacket.org while logged in.';
        return;
      }
      const sel = $('opener-pack');
      const pack = sel && b.packs ? b.packs[sel.value] : null;
      el.innerHTML = 'Tokens: <strong>' + fmt(b.user.tokens) + '</strong>' + (pack ? ' &middot; Pack price: <strong>' + fmt(pack.price) + '</strong> &middot; You can afford: <strong>' + fmt(openerMax()) + '</strong>' : '');
    }
    function renderOpenerStats() {
      const el = $('opener-stats');
      if (!el) return;
      const b = getBlacket();
      const net = opener.actual - opener.spent;
      const tokensLeft = b && b.user ? b.user.tokens : 0;
      const bestColor = opener.bestKey ? rarityColors[opener.bestKey] || 'inherit' : 'inherit';
      const tiles = [['Packs Opened', fmt(opener.opened) + ' / ' + fmt(opener.target), ''], ['Tokens Spent', fmt(opener.spent), ''], ['Tokens Left', fmt(tokensLeft), ''], ['Raw Sell Value', fmt(opener.rawSell), ''], ['Actual Value', fmt(opener.actual), ''], ['Net Profit / Loss', (net >= 0 ? '+' : '-') + fmt(Math.abs(net)), net >= 0 ? 'bcv-opener-pos' : 'bcv-opener-neg'], ['Best Rarity', opener.bestKey ? escapeHtml(opener.bestName) : 'None', '', bestColor], ['Top Value Pull', opener.topName ? escapeHtml(opener.topName) + ' (' + fmt(opener.topValue) + ')' : 'None', '']];
      el.innerHTML = tiles.map(function (t) {
        return "<div class=\"bcv-opener-tile\"><div class=\"bcv-opener-tile-label\">".concat(t[0], "</div><div class=\"bcv-opener-tile-value ").concat(t[2], "\"").concat(t[3] ? " style=\"color:".concat(t[3], "\"") : '', ">").concat(t[1], "</div></div>");
      }).join('');
      const bar = $('opener-progress-bar');
      if (bar) bar.style.width = (opener.target > 0 ? Math.min(100, opener.opened / opener.target * 100) : 0) + '%';
      const status = $('opener-status');
      if (status) status.textContent = opener.status;
      renderOpenerInfo();
    }
    function renderOpenerResults() {
      const el = $('opener-results');
      if (!el) return;
      const items = Object.keys(opener.pulled).map(function (k) {
        return opener.pulled[k];
      });
      if (items.length === 0) {
        el.innerHTML = '<div class="bcv-empty">Nothing opened yet. Pick a pack and hit START.</div>';
        return;
      }
      el.innerHTML = sortItems(items, opener.sort).map(function (i) {
        return cardHtml(i, 'opener');
      }).join('');
    }
    function renderOpener() {
      renderOpenerStats();
      renderOpenerResults();
      setOpenerButtons();
    }
    function queueOpenerRender() {
      if (opener.renderQueued) return;
      opener.renderQueued = true;
      const run = function () {
        opener.renderQueued = false;
        if (currentViewMode === 'opener') {
          renderOpenerStats();
          renderOpenerResults();
        }
      };
      if (typeof requestAnimationFrame === 'function') requestAnimationFrame(run);else setTimeout(run, 16);
    }
    function setOpenerButtons() {
      const start = $('opener-start'),
        stop = $('opener-stop');
      if (start) start.disabled = opener.running;
      if (stop) stop.disabled = !opener.running;
      ['opener-pack', 'opener-amount', 'opener-max'].forEach(function (id) {
        const e = $(id);
        if (e) e.disabled = opener.running;
      });
    }
    function resetOpenerStats() {
      opener.pulled = {};
      opener.opened = 0;
      opener.spent = 0;
      opener.rawSell = 0;
      opener.actual = 0;
      opener.bestKey = null;
      opener.bestName = '';
      opener.topName = '';
      opener.topValue = 0;
    }
    function openPackRequest(pack) {
      return new Promise(function (resolve, reject) {
        try {
          window.blacket.requests.post('/worker3/open', {
            pack: pack
          }, function (d) {
            if (!d || d.error) {
              reject(new Error('Open request failed'));
              return;
            }
            resolve(d.blook);
          });
        } catch (e) {
          reject(e);
        }
      });
    }
    async function startOpener() {
      if (opener.running) return;
      const b = getBlacket();
      const sel = $('opener-pack');
      if (!b || !b.packs || !b.requests || !b.user) {
        toast('Blacket game data not found. Use this on blacket.org.');
        return;
      }
      const pack = sel ? sel.value : '';
      if (!pack || !b.packs[pack]) {
        toast('Pick a pack first');
        return;
      }
      const price = b.packs[pack].price;
      const max = Math.floor(b.user.tokens / price);
      let amount = parseInt($('opener-amount').value, 10);
      if (!(amount >= 1)) {
        toast('Enter how many packs to open');
        return;
      }
      if (max <= 0) {
        toast("You don't have enough tokens for that pack");
        return;
      }
      if (amount > max) {
        amount = max;
        $('opener-amount').value = String(max);
        toast('Lowered to what you can afford: ' + fmt(max));
      }
      resetOpenerStats();
      opener.target = amount;
      opener.running = true;
      const myRun = ++opener.runId;
      opener.status = 'Opening ' + pack + '...';
      setOpenerButtons();
      renderOpenerStats();
      renderOpenerResults();
      let errors = 0;
      let stoppedReason = '';
      while (opener.running && opener.runId === myRun && opener.opened < amount) {
        if (opener.pauseWhenHidden && !panelVisible) {
          opener.status = 'Paused (menu hidden)';
          queueOpenerRender();
          await sleep(200);
          continue;
        }
        opener.status = 'Opening ' + pack + '...';
        try {
          const blook = await openPackRequest(pack);
          if (!(opener.running && opener.runId === myRun)) break;
          errors = 0;
          const gb = findGameBlook(gameData().blooks, blook);
          const nr = normalizeRarity(gb || {}, gameData().rarities);
          b.user.tokens -= price;
          opener.spent += price;
          opener.opened++;
          const rawPrice = gb && RAW_SELL_PRICES[gb.rarity] || 0;
          opener.rawSell += rawPrice;
          const unit = getUnitPrice(blook);
          opener.actual += unit;
          const key = canonicalName(blook);
          if (!opener.pulled[key]) {
            opener.pulled[key] = {
              name: key,
              rarity: nr.rName,
              rKey: nr.rKey,
              count: 0,
              owned: true,
              unitValue: unit,
              totalValue: 0,
              weight: rarityOrder[nr.rKey] || 11
            };
          }
          opener.pulled[key].count++;
          opener.pulled[key].totalValue = opener.pulled[key].unitValue * opener.pulled[key].count;
          const w = rarityOrder[nr.rKey] || 11;
          if (!opener.bestKey || w < (rarityOrder[opener.bestKey] || 11)) {
            opener.bestKey = nr.rKey;
            opener.bestName = nr.rName;
          }
          if (unit > opener.topValue) {
            opener.topValue = unit;
            opener.topName = key;
          }
          queueOpenerRender();
        } catch (e) {
          errors++;
          if (errors >= 10) {
            stoppedReason = 'Stopped after 10 failed requests in a row';
            break;
          }
          await sleep(400);
        }
      }
      if (opener.runId === myRun) {
        opener.running = false;
        if (stoppedReason) opener.status = stoppedReason;else if (opener.opened >= amount) opener.status = 'Complete';else opener.status = 'Stopped';
        setOpenerButtons();
        renderOpenerStats();
        renderOpenerResults();
        toast('Opener: ' + opener.status.toLowerCase());
      }
    }
    function stopOpener() {
      if (!opener.running) return;
      opener.running = false;
      opener.runId++;
      opener.status = 'Stopped';
      setOpenerButtons();
      renderOpenerStats();
      renderOpenerResults();
    }
    ['blacket-calc-overlay', 'blacket-calc-panel', 'bcv-style-tag', 'bcv-launcher'].forEach(function (id) {
      const old = document.getElementById(id);
      if (old) old.remove();
    });
    if (!document.getElementById('bcv-fa-cdn')) {
      const faLink = document.createElement('link');
      faLink.id = 'bcv-fa-cdn';
      faLink.rel = 'stylesheet';
      faLink.href = 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css';
      (document.head || document.documentElement).appendChild(faLink);
    }
    const styleTag = document.createElement('style');
    styleTag.id = 'bcv-style-tag';
    styleTag.textContent = "\n        #blacket-calc-overlay {\n            position: fixed;\n            inset: 0;\n            width: 100vw;\n            height: 100vh;\n            background: rgba(0,0,0,0.6);\n            z-index: 999999;\n            display: flex;\n            align-items: center;\n            justify-content: center;\n            padding: 3vh 3vw;\n            box-sizing: border-box;\n        }\n        #blacket-calc-panel {\n            /* --- dark theme (default), matches blacket's #1f/#2f/#3f gray staircase --- */\n            --bcv-bg-0: #1f1f1f;\n            --bcv-bg-1: #2a2a2a;\n            --bcv-bg-2: #262626;\n            --bcv-bg-2-alt: #383838;\n            --bcv-bg-3: #333333;\n            --bcv-border-strong: rgba(0,0,0,0.5);\n            --bcv-text: #ffffff;\n            --bcv-text-muted: rgba(255,255,255,0.7);\n            --bcv-text-faint: rgba(255,255,255,0.5);\n            --bcv-text-faint-2: rgba(255,255,255,0.32);\n            --bcv-accent: #0bc2cf;\n            --bcv-accent-hover: #3ddbe6;\n            --bcv-accent-text: #ffffff;\n            --bcv-green: #4c9e5a;\n            --bcv-red: #c1483f;\n            --bcv-orange: #c98a3a;\n            --bcv-shadow: inset 0 -3px rgba(0,0,0,0.2), 0 0 3px rgba(0,0,0,0.15);\n\n            width: 940px;\n            height: 620px;\n            max-width: 96vw;\n            max-height: 92vh;\n            background: var(--bcv-bg-1);\n            color: var(--bcv-text);\n            display: flex;\n            flex-direction: column;\n            font-family: 'Quicksand', \"Segoe UI\", Roboto, Helvetica, Arial, sans-serif;\n            border-radius: 12px;\n            overflow: hidden;\n            box-shadow: 0 20px 60px rgba(0,0,0,0.5);\n            transition: width .25s ease, height .25s ease;\n        }\n        #blacket-calc-panel.bcv-maximized {\n            width: 96vw;\n            height: 92vh;\n        }\n        #blacket-calc-panel.bcv-minimized {\n            height: 40px !important;\n        }\n        #blacket-calc-panel.bcv-minimized .dex-body { display: none; }\n        #blacket-calc-panel.bcv-theme-light {\n            --bcv-bg-0: #ececec;\n            --bcv-bg-1: #ffffff;\n            --bcv-bg-2: #f5f5f5;\n            --bcv-bg-2-alt: #e7e7e7;\n            --bcv-bg-3: #eeeeee;\n            --bcv-border-strong: rgba(0,0,0,0.18);\n            --bcv-text: #3a3a3a;\n            --bcv-text-muted: rgba(58,58,58,0.75);\n            --bcv-text-faint: rgba(58,58,58,0.55);\n            --bcv-text-faint-2: rgba(58,58,58,0.35);\n        }\n\n        /* --- topbar: mac-style traffic lights + brand --- */\n        .dex-topbar {\n            height: 40px;\n            min-height: 40px;\n            background: var(--bcv-bg-3);\n            display: flex;\n            align-items: center;\n            gap: 12px;\n            padding: 0 14px;\n            box-shadow: inset 0 -3px rgba(0,0,0,0.15);\n            cursor: default;\n            -webkit-user-select: none;\n            user-select: none;\n        }\n        .dex-traffic { display: flex; align-items: center; gap: 8px; }\n        .dex-dot {\n            width: 12px;\n            height: 12px;\n            border-radius: 50%;\n            border: none;\n            padding: 0;\n            display: flex;\n            align-items: center;\n            justify-content: center;\n            cursor: pointer;\n            box-shadow: inset 0 1px 1px rgba(255,255,255,0.3), inset 0 -1px 1px rgba(0,0,0,0.25);\n        }\n        .dex-dot i { font-size: 6px; opacity: 0; transition: opacity .12s ease; color: rgba(0,0,0,0.6); }\n        .dex-topbar:hover .dex-dot i { opacity: 1; }\n        .dex-dot-close { background: #ff5f57; }\n        .dex-dot-min   { background: #febc2e; }\n        .dex-dot-max   { background: #28c840; }\n        .dex-dot:active { filter: brightness(0.85); }\n        .dex-topbar-title {\n            font-size: 14px;\n            font-weight: 400;\n            letter-spacing: 0.3px;\n            font-family: 'Puffet', 'Quicksand', sans-serif;\n            color: #fff;\n            background-image: url(\"https://blacket.org/content/rainbow.webp\");\n            background-size: 200% 100%;\n            -webkit-background-clip: text;\n            background-clip: text;\n            -webkit-text-fill-color: transparent;\n            filter: drop-shadow(1px 1px 2px rgba(0,0,0,0.35));\n            animation: bcv-text-shine 4s linear infinite;\n        }\n        @keyframes bcv-text-shine {\n            0% { background-position: 0% 50%; }\n            100% { background-position: 200% 50%; }\n        }\n        .dex-topbar-page {\n            font-size: 10px;\n            font-weight: 700;\n            font-family: 'Quicksand', sans-serif;\n            color: var(--bcv-text-faint);\n            text-transform: uppercase;\n            letter-spacing: 0.5px;\n        }\n        .dex-topbar-spacer { flex: 1; }\n        .dex-hotkey-hint {\n            font-size: 9px;\n            color: var(--bcv-text-faint);\n            font-family: \"Consolas\", \"Courier New\", monospace;\n            background: var(--bcv-bg-2);\n            border-radius: 4px;\n            padding: 2px 6px;\n            box-shadow: var(--bcv-shadow);\n        }\n\n        /* --- body: hover-reveal sidebar + main content --- */\n        .dex-body {\n            flex: 1;\n            display: flex;\n            min-height: 0;\n        }\n        .dex-sidebar {\n            width: 52px;\n            flex-shrink: 0;\n            background: var(--bcv-bg-3);\n            display: flex;\n            flex-direction: column;\n            align-items: stretch;\n            padding: 10px 0;\n            gap: 2px;\n            overflow: hidden;\n            white-space: nowrap;\n            transition: width .2s cubic-bezier(0.39, 0.5, 0.15, 1.36);\n            box-shadow: inset -3px 0 rgba(0,0,0,0.15);\n        }\n        .dex-sidebar:hover { width: 172px; }\n        .dex-sidebar-spacer { flex: 1; }\n        .bcv-tab {\n            display: flex;\n            align-items: center;\n            justify-content: center;\n            gap: 0;\n            background: transparent;\n            color: var(--bcv-text-muted);\n            border: none;\n            border-radius: 7px;\n            margin: 0 7px;\n            width: calc(100% - 14px);\n            padding: 9px 0;\n            cursor: pointer;\n            font-weight: 700;\n            font-family: 'Quicksand', sans-serif;\n            font-size: 11px;\n            letter-spacing: 0.2px;\n            text-align: left;\n            box-sizing: border-box;\n            transition: background-color .15s ease, color .15s ease, justify-content .2s ease, padding-left .2s ease, gap .2s ease;\n        }\n        .dex-sidebar:hover .bcv-tab { justify-content: flex-start; padding-left: 11px; gap: 11px; }\n        .bcv-tab i { width: 16px; text-align: center; font-size: 13px; flex-shrink: 0; }\n        .dex-nav-label {\n            display: inline-block;\n            width: 0;\n            opacity: 0;\n            overflow: hidden;\n            white-space: nowrap;\n            flex-shrink: 0;\n            transition: opacity .15s ease, width .2s ease;\n        }\n        .dex-sidebar:hover .dex-nav-label { opacity: 1; width: 112px; }\n        .bcv-tab:hover { background: rgba(127,127,127,0.12); color: var(--bcv-text); }\n        .bcv-tab-active, .bcv-tab-active:hover {\n            background: var(--bcv-accent);\n            color: var(--bcv-accent-text);\n        }\n        #theme-toggle-btn {\n            justify-content: center;\n            width: 100%;\n            margin: 4px 0 0;\n            border-radius: 0;\n            border-top: 1px solid rgba(127,127,127,0.15);\n            padding-top: 14px;\n            padding-bottom: 9px;\n        }\n        .dex-sidebar:hover #theme-toggle-btn { justify-content: flex-start; padding-left: 18px; }\n        .dex-main {\n            flex: 1;\n            display: flex;\n            flex-direction: column;\n            min-width: 0;\n            background: var(--bcv-bg-0);\n        }\n        .bcv-toolbar {\n            background: var(--bcv-bg-2);\n            padding: 10px 16px;\n            display: flex;\n            align-items: center;\n            justify-content: space-between;\n            gap: 10px;\n            flex-wrap: wrap;\n        }\n        .bcv-search-box, .bcv-filter-box {\n            display: flex;\n            align-items: center;\n            gap: 6px;\n            background: var(--bcv-bg-0);\n            border-radius: 6px;\n            box-shadow: inset 0 0 0 1px rgba(0,0,0,0.17);\n            padding: 3px 3px 3px 10px;\n        }\n        .bcv-search-box { min-width: 200px; flex-direction: column; align-items: stretch; padding: 6px 8px; gap: 5px; }\n        .bcv-search-input-row { display: flex; align-items: center; gap: 6px; }\n        .bcv-filter-box { min-width: 140px; }\n        .bcv-search-box input, .bcv-filter-box input {\n            flex: 1;\n            background: transparent;\n            border: none;\n            color: var(--bcv-text);\n            font-size: 12px;\n            font-weight: 700;\n            outline: none;\n            padding: 6px 0;\n            font-family: 'Quicksand', sans-serif;\n        }\n        .bcv-filter-box input { color: var(--bcv-accent); }\n        .bcv-search-box input::placeholder, .bcv-filter-box input::placeholder { color: var(--bcv-text-faint-2); }\n        .bcv-btn-search {\n            background: var(--bcv-accent);\n            color: var(--bcv-accent-text);\n            border: none;\n            border-radius: 6px;\n            padding: 7px 13px;\n            cursor: pointer;\n            font-weight: 700;\n            font-family: 'Quicksand', sans-serif;\n            font-size: 10px;\n            box-shadow: var(--bcv-shadow);\n        }\n        .bcv-btn-search:hover { background: var(--bcv-accent-hover); transform: scale(1.05); }\n        .bcv-recent-chips { display: flex; flex-wrap: wrap; gap: 5px; }\n        .bcv-recent-chip {\n            background: var(--bcv-bg-2);\n            color: var(--bcv-text-muted);\n            border: none;\n            border-radius: 10px;\n            padding: 2px 8px;\n            font-size: 9px;\n            cursor: pointer;\n            font-weight: 700;\n            font-family: 'Quicksand', sans-serif;\n            box-shadow: var(--bcv-shadow);\n        }\n        .bcv-recent-chip:hover { color: var(--bcv-accent); transform: scale(1.05); }\n        .bcv-sort-group {\n            display: flex;\n            align-items: center;\n            gap: 3px;\n        }\n        .bcv-sort-label {\n            font-size: 9px;\n            font-weight: 700;\n            font-family: 'Quicksand', sans-serif;\n            color: var(--bcv-text-faint);\n            text-transform: uppercase;\n            padding: 0 5px;\n            letter-spacing: 0.5px;\n        }\n        .bcv-sort-btn {\n            background: var(--bcv-bg-2);\n            color: var(--bcv-text-muted);\n            border: none;\n            border-radius: 6px;\n            padding: 7px 10px;\n            cursor: pointer;\n            font-weight: 700;\n            font-family: 'Quicksand', sans-serif;\n            font-size: 10px;\n            box-shadow: var(--bcv-shadow);\n        }\n        .bcv-sort-btn:hover { background: var(--bcv-bg-2-alt); color: var(--bcv-text); transform: scale(1.05); }\n        .bcv-sort-active, .bcv-sort-active:hover {\n            background: var(--bcv-accent);\n            color: var(--bcv-accent-text);\n        }\n        .bcv-mini-btn {\n            background: var(--bcv-bg-2);\n            color: var(--bcv-accent);\n            border: none;\n            border-radius: 6px;\n            padding: 4px 9px;\n            cursor: pointer;\n            font-weight: 700;\n            font-family: 'Quicksand', sans-serif;\n            font-size: 9px;\n            white-space: nowrap;\n            box-shadow: var(--bcv-shadow);\n        }\n        .bcv-mini-btn:hover { background: var(--bcv-accent); color: var(--bcv-accent-text); transform: scale(1.08); }\n        .bcv-mini-btn-active { background: var(--bcv-accent); color: var(--bcv-accent-text); }\n        .bcv-whale-sort-group { display: flex; gap: 5px; }\n\n        /* --- shared button polish (blacket recipe: scale on hover, shrink on press) --- */\n        .bcv-tab, .bcv-sort-btn, .bcv-btn-search, .bcv-mini-btn, .bcv-recent-chip, .bcv-legend-chip {\n            transition: background-color .15s ease, color .15s ease, transform .2s cubic-bezier(0.39, 0.5, 0.15, 1.36), box-shadow .15s ease;\n        }\n        .bcv-sort-btn:active, .bcv-btn-search:active, .bcv-mini-btn:active, .bcv-recent-chip:active, .bcv-legend-chip:active {\n            transform: scale(0.94);\n        }\n        .bcv-tab:focus-visible, .bcv-sort-btn:focus-visible, .bcv-btn-search:focus-visible,\n        .bcv-mini-btn:focus-visible, .bcv-recent-chip:focus-visible, .bcv-legend-chip:focus-visible {\n            outline: 2px solid var(--bcv-accent);\n            outline-offset: 2px;\n        }\n\n        .bcv-info-panel {\n            padding: 12px 16px;\n            display: flex;\n            align-items: center;\n            gap: 14px;\n            min-height: 70px;\n        }\n        .bcv-info-flat { background: var(--bcv-bg-2); }\n        .bcv-info-placeholder, .bcv-info-loading { color: var(--bcv-text-faint); font-weight: 700; font-family: 'Quicksand', sans-serif; font-size: 12px; }\n        .bcv-error { color: var(--bcv-red); font-weight: 700; font-family: 'Quicksand', sans-serif; }\n        .bcv-warning {\n            margin-top: 6px;\n            font-size: 10px;\n            font-family: 'Quicksand', sans-serif;\n            color: var(--bcv-orange);\n            background: var(--bcv-bg-0);\n            border-radius: 6px;\n            padding: 6px 10px;\n            max-width: 460px;\n            box-shadow: var(--bcv-shadow);\n        }\n        .bcv-warning code { color: var(--bcv-text); }\n        .bcv-info-title { margin: 0; font-size: 15px; font-family: 'Puffet', 'Quicksand', sans-serif; color: var(--bcv-text); font-weight: 400; letter-spacing: 0.3px; }\n        .bcv-info-sub { color: var(--bcv-text-muted); font-size: 11px; font-weight: 700; font-family: 'Quicksand', sans-serif; }\n        .bcv-avatar {\n            width: 46px;\n            height: 46px;\n            background: var(--bcv-bg-2-alt);\n            object-fit: contain;\n            padding: 3px;\n            border-radius: 7px;\n            box-shadow: var(--bcv-shadow);\n            flex-shrink: 0;\n        }\n        .bcv-username {\n            margin: 0;\n            font-size: 16px;\n            font-family: 'Puffet', 'Quicksand', sans-serif;\n            color: var(--bcv-text);\n            font-weight: 400;\n            letter-spacing: 0.3px;\n        }\n        .bcv-stat-row { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 5px; }\n        .bcv-stat {\n            display: inline-flex;\n            align-items: center;\n            gap: 4px;\n            background: var(--bcv-bg-0);\n            color: var(--bcv-text);\n            border-radius: 6px;\n            padding: 4px 8px;\n            font-size: 11px;\n            font-weight: 700;\n            font-family: 'Quicksand', sans-serif;\n            box-shadow: var(--bcv-shadow);\n        }\n        .bcv-stat-primary { color: var(--bcv-accent); }\n        .bcv-stat-accent { color: var(--bcv-green); }\n        .bcv-stat-warn { color: var(--bcv-orange); }\n        .bcv-token-icon { width: 12px; height: 12px; }\n        .bcv-token-icon-sm { width: 8px; height: 8px; }\n\n        /* --- portfolio chart --- */\n        .bcv-chart-wrap {\n            margin-top: 8px;\n            background: var(--bcv-bg-0);\n            border-radius: 7px;\n            padding: 10px 12px;\n            box-shadow: var(--bcv-shadow);\n        }\n        .bcv-chart-header { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 4px; flex-wrap: wrap; gap: 6px; }\n        .bcv-chart-title { font-size: 10px; font-weight: 700; font-family: 'Quicksand', sans-serif; color: var(--bcv-text-muted); text-transform: uppercase; letter-spacing: 0.4px; }\n        .bcv-chart-range { font-size: 10px; color: var(--bcv-accent); font-weight: 700; font-family: 'Quicksand', sans-serif; }\n        .bcv-chart-stats { display: flex; flex-wrap: wrap; gap: 6px; margin: 6px 0; }\n        .bcv-chart-stat {\n            background: var(--bcv-bg-2);\n            border-radius: 6px;\n            padding: 4px 9px;\n            display: flex;\n            flex-direction: column;\n            gap: 2px;\n            min-width: 66px;\n            box-shadow: var(--bcv-shadow);\n        }\n        .bcv-chart-stat-label { font-size: 8px; color: var(--bcv-text-faint); text-transform: uppercase; letter-spacing: 0.4px; font-weight: 700; font-family: 'Quicksand', sans-serif; }\n        .bcv-chart-stat-value { font-weight: 700; color: var(--bcv-text); font-size: 11px; font-family: 'Quicksand', sans-serif; }\n        .bcv-chart-up { color: var(--bcv-green) !important; }\n        .bcv-chart-down { color: var(--bcv-red) !important; }\n        .bcv-chart-svg { width: 100%; height: 120px; display: block; }\n        .bcv-chart-line { fill: none; stroke: var(--bcv-accent); stroke-width: 2; }\n        .bcv-chart-area { fill: color-mix(in srgb, var(--bcv-accent) 15%, transparent); stroke: none; }\n        .bcv-chart-dot { fill: var(--bcv-accent); cursor: pointer; }\n        .bcv-chart-dot-selected { fill: #ffffff; stroke: var(--bcv-accent); stroke-width: 2; }\n        .bcv-chart-hit { fill: transparent; cursor: pointer; }\n        .bcv-chart-point-detail {\n            margin-top: 6px;\n            background: var(--bcv-bg-2);\n            border-radius: 6px;\n            padding: 6px 9px;\n            font-size: 10px;\n            font-family: 'Quicksand', sans-serif;\n            color: var(--bcv-text-muted);\n            font-weight: 600;\n            box-shadow: var(--bcv-shadow);\n        }\n        .bcv-chart-point-detail-active { color: var(--bcv-text); }\n        .bcv-chart-footer { display: flex; justify-content: space-between; font-size: 9px; color: var(--bcv-text-faint); margin-top: 5px; font-family: 'Quicksand', sans-serif; }\n        .bcv-chart-empty { font-size: 11px; color: var(--bcv-text-faint); font-weight: 600; padding: 8px 2px; font-family: 'Quicksand', sans-serif; }\n\n        /* --- compare view --- */\n        .bcv-compare-view {\n            flex: 1;\n            overflow-y: auto;\n            padding: 16px;\n            background: var(--bcv-bg-0);\n            box-sizing: border-box;\n        }\n        .bcv-compare-search-row {\n            display: flex;\n            align-items: center;\n            justify-content: center;\n            gap: 12px;\n            margin-bottom: 16px;\n            flex-wrap: wrap;\n        }\n        .bcv-compare-search-box {\n            display: flex;\n            align-items: center;\n            gap: 6px;\n            background: var(--bcv-bg-2);\n            border-radius: 6px;\n            box-shadow: inset 0 0 0 1px rgba(0,0,0,0.17);\n            padding: 5px 5px 5px 10px;\n        }\n        .bcv-compare-search-box input {\n            background: transparent;\n            border: none;\n            color: var(--bcv-text);\n            font-size: 12px;\n            font-weight: 700;\n            outline: none;\n            padding: 6px 0;\n            font-family: 'Quicksand', sans-serif;\n            min-width: 140px;\n        }\n        .bcv-compare-search-box input::placeholder { color: var(--bcv-text-faint-2); }\n        .bcv-compare-vs {\n            font-weight: 800;\n            color: var(--bcv-accent);\n            font-size: 14px;\n            font-family: 'Puffet', 'Quicksand', sans-serif;\n            display: inline-block;\n            animation: bcv-float 2.5s ease-in-out infinite;\n        }\n        @keyframes bcv-float {\n            0% { transform: translateY(-3px); }\n            50% { transform: translateY(3px); }\n            100% { transform: translateY(-3px); }\n        }\n        .bcv-compare-cols {\n            display: grid;\n            grid-template-columns: 1fr 1fr;\n            gap: 12px;\n            margin-bottom: 16px;\n        }\n        .bcv-compare-col {\n            background: var(--bcv-bg-2);\n            border-radius: 8px;\n            padding: 14px;\n            display: flex;\n            flex-direction: column;\n            align-items: center;\n            gap: 5px;\n            text-align: center;\n            box-shadow: var(--bcv-shadow);\n        }\n        .bcv-compare-col-empty {\n            justify-content: center;\n            color: var(--bcv-text-faint);\n            font-weight: 600;\n            font-family: 'Quicksand', sans-serif;\n            min-height: 120px;\n        }\n        .bcv-compare-stat {\n            width: 100%;\n            box-sizing: border-box;\n            background: var(--bcv-bg-0);\n            border-radius: 6px;\n            padding: 6px 10px;\n            font-size: 12px;\n            font-weight: 700;\n            font-family: 'Quicksand', sans-serif;\n            color: var(--bcv-text-muted);\n        }\n        .bcv-compare-win { color: var(--bcv-green) !important; }\n        .bcv-compare-table { width: 100%; border-collapse: separate; border-spacing: 0 4px; font-size: 12px; font-family: 'Quicksand', sans-serif; }\n        .bcv-compare-table th, .bcv-compare-table td {\n            padding: 7px 10px;\n            text-align: left;\n            color: var(--bcv-text-muted);\n            background: var(--bcv-bg-2);\n        }\n        .bcv-compare-table th {\n            background: transparent;\n            color: var(--bcv-text-faint);\n            text-transform: uppercase;\n            font-size: 10px;\n            letter-spacing: 0.4px;\n        }\n        .bcv-compare-table td:first-child { border-radius: 6px 0 0 6px; }\n        .bcv-compare-table td:last-child { border-radius: 0 6px 6px 0; }\n        .bcv-compare-table td.bcv-compare-win { color: var(--bcv-green); font-weight: 700; }\n        .bcv-compare-rarity-dot {\n            display: inline-block;\n            width: 8px;\n            height: 8px;\n            border-radius: 50%;\n            margin-right: 6px;\n        }\n        @media (max-width: 640px) {\n            .bcv-compare-cols { grid-template-columns: 1fr; }\n        }\n\n        /* --- iridescent rainbow (cards, tags, legend chips) --- */\n        @keyframes bcv-iridescent-shift {\n            0% { background-position: 0 0, 0% 50%; }\n            100% { background-position: 0 0, 300% 50%; }\n        }\n        .bcv-card.bcv-rarity-iridescent {\n            border: 2px solid transparent;\n            background-image:\n                linear-gradient(var(--bcv-bg-2), var(--bcv-bg-2)),\n                linear-gradient(120deg, #ff5f6d, #ffc371, #f9f871, #47e0a0, #38a3ff, #a56bff, #ff5f6d);\n            background-origin: padding-box, border-box;\n            background-clip: padding-box, border-box;\n            background-size: 100% 100%, 300% 300%;\n            animation: bcv-iridescent-shift 5s linear infinite;\n        }\n        .bcv-rarity-tag-iridescent {\n            background-image: linear-gradient(120deg, #ff5f6d, #ffc371, #f9f871, #47e0a0, #38a3ff, #a56bff, #ff5f6d) !important;\n            background-size: 300% 100%;\n            animation: bcv-iridescent-shift 5s linear infinite;\n            color: #1f1f1f !important;\n        }\n        .bcv-legend-chip.bcv-chip-iridescent {\n            border: 1px solid transparent;\n            background-image:\n                linear-gradient(var(--bcv-bg-2), var(--bcv-bg-2)),\n                linear-gradient(120deg, #ff5f6d, #ffc371, #f9f871, #47e0a0, #38a3ff, #a56bff, #ff5f6d);\n            background-origin: padding-box, border-box;\n            background-clip: padding-box, border-box;\n            background-size: 100% 100%, 300% 100%;\n            animation: bcv-iridescent-shift 5s linear infinite;\n        }\n        .bcv-legend-chip.bcv-chip-iridescent.bcv-legend-chip-active { color: #fff; }\n\n        .bcv-rarity-legend {\n            display: flex;\n            flex-wrap: wrap;\n            gap: 5px;\n            padding: 9px 16px;\n            background: var(--bcv-bg-1);\n        }\n        .bcv-legend-chip {\n            background: var(--bcv-bg-2);\n            color: var(--bcv-text-faint);\n            border: none;\n            border-radius: 10px;\n            padding: 3px 9px;\n            font-size: 9px;\n            font-weight: 700;\n            font-family: 'Quicksand', sans-serif;\n            text-transform: uppercase;\n            cursor: pointer;\n            letter-spacing: 0.3px;\n            opacity: 0.5;\n            box-shadow: inset 0 0 0 1px var(--chip-color, var(--bcv-border-strong));\n        }\n        .bcv-legend-chip:hover { transform: scale(1.06); }\n        .bcv-legend-chip-active {\n            opacity: 1;\n            color: var(--chip-color, var(--bcv-text));\n            background: color-mix(in srgb, var(--chip-color, var(--bcv-border-strong)) 18%, var(--bcv-bg-2));\n        }\n        .bcv-summary-bar {\n            display: flex;\n            align-items: center;\n            justify-content: space-between;\n            gap: 10px;\n            padding: 8px 16px;\n            background: var(--bcv-bg-1);\n            font-size: 11px;\n            font-family: 'Quicksand', sans-serif;\n            color: var(--bcv-text-muted);\n            flex-wrap: wrap;\n        }\n        .bcv-summary-bar strong { color: var(--bcv-text); }\n        .bcv-summary-actions { display: flex; gap: 6px; }\n        .bcv-blooks-grid {\n            flex: 1;\n            overflow-y: auto;\n            padding: 14px;\n            display: grid;\n            grid-template-columns: repeat(auto-fill, 132px);\n            justify-content: center;\n            align-items: start;\n            gap: 10px;\n            background: var(--bcv-bg-0);\n        }\n        .bcv-empty {\n            color: var(--bcv-text-faint-2);\n            grid-column: 1 / -1;\n            text-align: center;\n            padding-top: 32px;\n            font-weight: 700;\n            font-family: 'Quicksand', sans-serif;\n        }\n        .bcv-card {\n            background: var(--bcv-bg-2);\n            border: 2px solid var(--bcv-rarity, #4a4a4a);\n            border-radius: 7px;\n            box-shadow: inset 0 -3px rgba(0,0,0,0.2), 0 0 12px -6px color-mix(in srgb, var(--bcv-rarity, #4a4a4a) 70%, transparent);\n            padding: 9px;\n            display: flex;\n            flex-direction: column;\n            align-items: center;\n            position: relative;\n            text-align: center;\n            width: 132px;\n            box-sizing: border-box;\n            transition: transform .2s cubic-bezier(0.39, 0.5, 0.15, 1.36), box-shadow .15s ease;\n        }\n        .bcv-card:hover {\n            transform: scale(1.04);\n            box-shadow: inset 0 -3px rgba(0,0,0,0.2), 0 0 18px -4px color-mix(in srgb, var(--bcv-rarity, #4a4a4a) 85%, transparent);\n        }\n        .bcv-card-top { width: 100%; display: flex; justify-content: center; margin-bottom: 8px; }\n        .bcv-card-img { width: 56px; height: 56px; object-fit: contain; }\n        .bcv-card-name {\n            font-weight: 700;\n            font-family: 'Quicksand', sans-serif;\n            font-size: 11px;\n            color: var(--bcv-text);\n            margin-bottom: 5px;\n            min-height: 28px;\n            display: flex;\n            align-items: center;\n            justify-content: center;\n            line-height: 1.2;\n        }\n        .bcv-rarity-tag {\n            background: var(--bcv-rarity, #4a4a4a);\n            color: #1f1f1f;\n            font-family: 'Quicksand', sans-serif;\n            font-size: 8px;\n            font-weight: 800;\n            border-radius: 9px;\n            padding: 2px 8px;\n            margin-bottom: 7px;\n            letter-spacing: 0.4px;\n        }\n        .bcv-rarity-tag-whale { background: var(--bcv-accent); }\n        .bcv-card-price {\n            margin-top: auto;\n            width: 100%;\n            background: var(--bcv-bg-0);\n            border-radius: 6px;\n            padding: 5px;\n            display: flex;\n            flex-direction: column;\n            align-items: center;\n            justify-content: center;\n            box-sizing: border-box;\n            box-shadow: var(--bcv-shadow);\n        }\n        .bcv-price-main {\n            font-size: 11px;\n            color: var(--bcv-green);\n            font-weight: 700;\n            font-family: 'Quicksand', sans-serif;\n            display: flex;\n            align-items: center;\n            justify-content: center;\n            gap: 4px;\n        }\n        .bcv-price-unit {\n            font-size: 9px;\n            color: var(--bcv-text-muted);\n            font-weight: 700;\n            font-family: 'Quicksand', sans-serif;\n            margin-top: 3px;\n        }\n        .bcv-qty-badge {\n            position: absolute;\n            top: 5px;\n            right: 5px;\n            background: var(--bcv-bg-0);\n            color: var(--bcv-text);\n            font-weight: 800;\n            font-family: 'Quicksand', sans-serif;\n            font-size: 10px;\n            border-radius: 9px;\n            padding: 2px 7px;\n            box-shadow: var(--bcv-shadow);\n        }\n        .bcv-rank-badge {\n            position: absolute;\n            top: 5px;\n            left: 5px;\n            background: var(--bcv-accent);\n            color: var(--bcv-accent-text);\n            font-weight: 800;\n            font-family: 'Quicksand', sans-serif;\n            font-size: 10px;\n            border-radius: 9px;\n            padding: 2px 7px;\n        }\n        .bcv-whale-card { cursor: pointer; }\n        .bcv-whale-card:hover { border-color: var(--bcv-accent); }\n        .bcv-skeleton { cursor: default; }\n        .bcv-skel-img, .bcv-skel-line {\n            background: linear-gradient(90deg, var(--bcv-bg-2-alt) 25%, var(--bcv-bg-3) 37%, var(--bcv-bg-2-alt) 63%);\n            background-size: 400% 100%;\n            border-radius: 6px;\n            animation: bcv-shimmer 1.4s ease infinite;\n        }\n        .bcv-skel-img { width: 56px; height: 56px; margin-bottom: 8px; border-radius: 7px; }\n        .bcv-skel-line { width: 100%; height: 10px; margin-bottom: 7px; }\n        .bcv-skel-line.short { width: 60%; }\n        @keyframes bcv-shimmer {\n            0% { background-position: 100% 0; }\n            100% { background-position: -100% 0; }\n        }\n    \n        /* ===== v5 additions ===== */\n        #blacket-calc-overlay {\n            background: transparent;\n            display: block;\n            padding: 0;\n            width: auto;\n            height: auto;\n            pointer-events: none;\n        }\n        #blacket-calc-panel {\n            position: fixed;\n            pointer-events: auto;\n            width: 940px;\n            height: 620px;\n            min-width: min(560px, 100vw);\n            min-height: min(360px, 100vh);\n            max-width: 100vw;\n            max-height: 100vh;\n            transition: none;\n        }\n        #blacket-calc-panel.bcv-maximized {\n            left: 2vw !important;\n            top: 2vh !important;\n            width: 96vw !important;\n            height: 96vh !important;\n        }\n        #blacket-calc-panel.bcv-minimized {\n            min-height: 0 !important;\n        }\n        #blacket-calc-panel.bcv-minimized .dex-resize,\n        #blacket-calc-panel.bcv-maximized .dex-resize { display: none; }\n        #blacket-calc-panel.bcv-dragging { user-select: none; -webkit-user-select: none; }\n        #blacket-calc-panel.bcv-dragging .dex-body { pointer-events: none; }\n        .dex-topbar { touch-action: none; cursor: grab; }\n        .bcv-dragging .dex-topbar { cursor: grabbing; }\n        .dex-resize {\n            position: absolute;\n            right: 0;\n            bottom: 0;\n            width: 18px;\n            height: 18px;\n            cursor: nwse-resize;\n            z-index: 5;\n            touch-action: none;\n            background: linear-gradient(135deg, transparent 0 52%, var(--bcv-text-faint) 52% 60%, transparent 60% 72%, var(--bcv-text-faint) 72% 80%, transparent 80%);\n            border-bottom-right-radius: 12px;\n        }\n        #bcv-launcher {\n            position: fixed;\n            right: 16px;\n            bottom: 16px;\n            z-index: 999998;\n            background: #0bc2cf;\n            color: #fff;\n            border: none;\n            border-radius: 20px;\n            padding: 9px 16px;\n            font-weight: 800;\n            font-size: 12px;\n            letter-spacing: 0.6px;\n            font-family: 'Quicksand', \"Segoe UI\", sans-serif;\n            cursor: pointer;\n            box-shadow: inset 0 -3px rgba(0,0,0,0.2), 0 6px 18px rgba(0,0,0,0.35);\n            transition: transform .2s cubic-bezier(0.39, 0.5, 0.15, 1.36), background-color .15s ease;\n        }\n        #bcv-launcher:hover { transform: scale(1.08); background: #3ddbe6; }\n        #bcv-launcher:active { transform: scale(0.94); }\n\n        .bcv-toast {\n            position: absolute;\n            left: 50%;\n            bottom: 18px;\n            transform: translate(-50%, 12px);\n            background: var(--bcv-bg-3);\n            color: var(--bcv-text);\n            font-family: 'Quicksand', sans-serif;\n            font-size: 11px;\n            font-weight: 700;\n            border-radius: 8px;\n            padding: 8px 14px;\n            box-shadow: var(--bcv-shadow), 0 6px 18px rgba(0,0,0,0.3);\n            opacity: 0;\n            pointer-events: none;\n            transition: opacity .2s ease, transform .2s ease;\n            z-index: 6;\n            max-width: 80%;\n            text-align: center;\n        }\n        .bcv-toast-show { opacity: 1; transform: translate(-50%, 0); }\n\n        .bcv-toggle {\n            display: inline-flex;\n            align-items: center;\n            gap: 8px;\n            background: var(--bcv-bg-0);\n            color: var(--bcv-text-faint);\n            border: none;\n            border-radius: 6px;\n            padding: 7px 10px;\n            cursor: pointer;\n            font-weight: 700;\n            font-family: 'Quicksand', sans-serif;\n            font-size: 10px;\n            letter-spacing: 0.3px;\n            box-shadow: var(--bcv-shadow);\n            transition: color .15s ease, transform .2s cubic-bezier(0.39, 0.5, 0.15, 1.36);\n        }\n        .bcv-toggle:hover { transform: scale(1.04); color: var(--bcv-text); }\n        .bcv-toggle:active { transform: scale(0.95); }\n        .bcv-toggle:focus-visible { outline: 2px solid var(--bcv-accent); outline-offset: 2px; }\n        .bcv-toggle-track {\n            position: relative;\n            width: 24px;\n            height: 13px;\n            border-radius: 8px;\n            background: rgba(127,127,127,0.4);\n            transition: background-color .15s ease;\n            flex-shrink: 0;\n        }\n        .bcv-toggle-track::after {\n            content: '';\n            position: absolute;\n            top: 2px;\n            left: 2px;\n            width: 9px;\n            height: 9px;\n            border-radius: 50%;\n            background: #fff;\n            transition: transform .15s ease;\n        }\n        .bcv-toggle-on { color: var(--bcv-text); }\n        .bcv-toggle-on .bcv-toggle-track { background: var(--bcv-accent); }\n        .bcv-toggle-on .bcv-toggle-track::after { transform: translateX(11px); }\n\n        .bcv-card-missing { filter: grayscale(1); opacity: 0.45; }\n        .bcv-card-missing:hover { opacity: 0.85; }\n        .bcv-missing-badge { font-size: 8px; letter-spacing: 0.4px; color: var(--bcv-text-faint); }\n\n        /* --- opener --- */\n        .bcv-opener-view {\n            flex: 1;\n            overflow-y: auto;\n            padding: 16px;\n            background: var(--bcv-bg-0);\n            box-sizing: border-box;\n            flex-direction: column;\n            gap: 10px;\n        }\n        .bcv-opener-config {\n            display: flex;\n            align-items: flex-end;\n            gap: 12px;\n            flex-wrap: wrap;\n            background: var(--bcv-bg-2);\n            border-radius: 8px;\n            padding: 12px;\n            box-shadow: var(--bcv-shadow);\n        }\n        .bcv-field { display: flex; flex-direction: column; gap: 4px; font-family: 'Quicksand', sans-serif; }\n        .bcv-field > span { font-size: 9px; font-weight: 700; color: var(--bcv-text-faint); text-transform: uppercase; letter-spacing: 0.5px; }\n        .bcv-select, .bcv-num {\n            background: var(--bcv-bg-0);\n            color: var(--bcv-text);\n            border: none;\n            border-radius: 6px;\n            box-shadow: inset 0 0 0 1px rgba(0,0,0,0.17);\n            padding: 8px 10px;\n            font-size: 12px;\n            font-weight: 700;\n            font-family: 'Quicksand', sans-serif;\n            outline: none;\n        }\n        .bcv-select { min-width: 190px; cursor: pointer; }\n        .bcv-select option { background: var(--bcv-bg-1); color: var(--bcv-text); }\n        .bcv-num { width: 90px; }\n        .bcv-select:focus-visible, .bcv-num:focus-visible { box-shadow: inset 0 0 0 2px var(--bcv-accent); }\n        .bcv-select:disabled, .bcv-num:disabled { opacity: 0.55; cursor: not-allowed; }\n        .bcv-amount-row { display: flex; align-items: center; gap: 6px; }\n        .bcv-opener-actions { display: flex; gap: 6px; margin-left: auto; }\n        .bcv-btn-search:disabled, .bcv-btn-stop:disabled, .bcv-mini-btn:disabled { opacity: 0.45; cursor: not-allowed; transform: none; }\n        .bcv-btn-stop {\n            background: var(--bcv-red);\n            color: #fff;\n            border: none;\n            border-radius: 6px;\n            padding: 7px 13px;\n            cursor: pointer;\n            font-weight: 700;\n            font-family: 'Quicksand', sans-serif;\n            font-size: 10px;\n            box-shadow: var(--bcv-shadow);\n            transition: transform .2s cubic-bezier(0.39, 0.5, 0.15, 1.36), filter .15s ease;\n        }\n        .bcv-btn-stop:hover:not(:disabled) { transform: scale(1.05); filter: brightness(1.1); }\n        .bcv-btn-stop:active:not(:disabled) { transform: scale(0.94); }\n        .bcv-opener-sub {\n            display: flex;\n            align-items: center;\n            justify-content: space-between;\n            gap: 10px;\n            flex-wrap: wrap;\n            font-size: 11px;\n            font-weight: 700;\n            font-family: 'Quicksand', sans-serif;\n            color: var(--bcv-text-muted);\n        }\n        .bcv-opener-sub strong { color: var(--bcv-text); }\n        .bcv-check { display: inline-flex; align-items: center; gap: 6px; cursor: pointer; font-size: 10px; color: var(--bcv-text-faint); }\n        .bcv-check input { accent-color: var(--bcv-accent); cursor: pointer; }\n        .bcv-progress { height: 8px; background: var(--bcv-bg-2); border-radius: 5px; overflow: hidden; box-shadow: var(--bcv-shadow); }\n        .bcv-progress-bar { height: 100%; width: 0; background: var(--bcv-accent); border-radius: 5px; transition: width .15s ease; }\n        .bcv-opener-stats {\n            display: grid;\n            grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));\n            gap: 8px;\n        }\n        .bcv-opener-tile {\n            background: var(--bcv-bg-2);\n            border-radius: 7px;\n            padding: 8px 10px;\n            box-shadow: var(--bcv-shadow);\n            min-width: 0;\n        }\n        .bcv-opener-tile-label { font-size: 9px; font-weight: 700; font-family: 'Quicksand', sans-serif; color: var(--bcv-text-faint); text-transform: uppercase; letter-spacing: 0.4px; }\n        .bcv-opener-tile-value { margin-top: 3px; font-size: 13px; font-weight: 800; font-family: 'Quicksand', sans-serif; color: var(--bcv-text); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n        .bcv-opener-pos { color: var(--bcv-green) !important; }\n        .bcv-opener-neg { color: var(--bcv-red) !important; }\n        .bcv-opener-results-head { display: flex; align-items: center; gap: 8px; margin-top: 4px; }\n        .bcv-opener-grid {\n            display: grid;\n            grid-template-columns: repeat(auto-fill, 132px);\n            justify-content: center;\n            align-items: start;\n            gap: 10px;\n            padding-bottom: 6px;\n        }\n\n        #blacket-calc-overlay { z-index: 2147483647; }\n        #bcv-launcher { z-index: 2147483646; box-sizing: border-box; }\n";
    styleTag.textContent += "\n#blacket-calc-panel{border:1px solid rgba(255,255,255,.12);border-radius:16px;box-shadow:0 2px 4px rgba(0,0,0,.4),0 18px 40px rgba(0,0,0,.45),0 40px 90px rgba(0,0,0,.45),inset 0 1px rgba(255,255,255,.12)}\n#blacket-calc-panel .dex-topbar{background:linear-gradient(180deg,var(--bcv-bg-2-alt),var(--bcv-bg-3));box-shadow:0 4px 12px rgba(0,0,0,.3),inset 0 1px rgba(255,255,255,.1);position:relative;z-index:3}\n#blacket-calc-panel .dex-sidebar{background:linear-gradient(180deg,var(--bcv-bg-3),var(--bcv-bg-1));box-shadow:5px 0 16px rgba(0,0,0,.28);z-index:2}\n#blacket-calc-panel .bcv-tab-active{box-shadow:0 4px 12px rgba(11,194,207,.4),inset 0 -3px rgba(0,0,0,.2)}\n#blacket-calc-panel .bcv-toolbar,#blacket-calc-panel .bcv-summary-bar{box-shadow:0 3px 10px rgba(0,0,0,.2);position:relative;z-index:1}\n#blacket-calc-panel .bcv-blooks-grid,#blacket-calc-panel .bcv-opener-view,#blacket-calc-panel .bcv-compare-view{box-shadow:inset 0 8px 18px -8px rgba(0,0,0,.45);background:radial-gradient(ellipse at 50% 0,var(--bcv-bg-2-alt),var(--bcv-bg-0) 65%)}\n#blacket-calc-panel .bcv-card:not(.bcv-rarity-iridescent){background:linear-gradient(165deg,color-mix(in srgb,var(--bcv-rarity) 24%,var(--bcv-bg-2)),var(--bcv-bg-2) 60%)}\n#blacket-calc-panel .bcv-card{border-radius:12px;box-shadow:0 5px 0 color-mix(in srgb,var(--bcv-rarity) 45%,#000),0 12px 20px rgba(0,0,0,.35),inset 0 1px rgba(255,255,255,.14)}\n#blacket-calc-panel .bcv-card:hover{transform:translateY(-5px)}\n#blacket-calc-panel .bcv-card-img{width:64px;height:64px;filter:drop-shadow(0 7px 5px rgba(0,0,0,.45))}\n#blacket-calc-panel .bcv-noprice{color:var(--bcv-orange)}\n#blacket-calc-panel .bcv-new{position:absolute;top:5px;left:5px;background:var(--bcv-orange);color:#1f1f1f;font-size:9px;font-weight:800;border-radius:8px;padding:2px 6px}\n";
    styleTag.textContent += "\n#blacket-calc-panel{--bcv-bg-0:#12141c;--bcv-bg-1:#181b25;--bcv-bg-2:#1f2330;--bcv-bg-2-alt:#2a2f40;--bcv-bg-3:#161923;--bcv-text:#f1f3f9;--bcv-text-muted:#b4bacb;--bcv-text-faint:#848ba1;--bcv-accent:#3cc8d4;--bcv-accent-hover:#63dbe5;--bcv-accent-text:#08262a;--bcv-shadow:0 1px 2px rgba(0,0,0,.25);font-family:'Inter','Segoe UI',system-ui,sans-serif}\n#blacket-calc-panel.bcv-theme-light{--bcv-bg-0:#f3f5f9;--bcv-bg-1:#fff;--bcv-bg-2:#fff;--bcv-bg-2-alt:#e8ebf2;--bcv-bg-3:#fafbfd;--bcv-text:#1b1f2b;--bcv-text-muted:#4d5468;--bcv-text-faint:#737a8e}\n#blacket-calc-panel *:not(i){font-family:inherit}\n#blacket-calc-panel .dex-topbar{height:46px;background:var(--bcv-bg-3);box-shadow:0 1px 0 rgba(127,127,127,.18)}\n#blacket-calc-panel .dex-topbar-title{background:none;animation:none;filter:none;-webkit-text-fill-color:currentColor;color:var(--bcv-text);font-weight:700}\n#blacket-calc-panel .dex-sidebar,#blacket-calc-panel .dex-sidebar:hover{width:172px;background:var(--bcv-bg-3);box-shadow:1px 0 0 rgba(127,127,127,.18)}\n#blacket-calc-panel .dex-sidebar .bcv-tab{justify-content:flex-start;gap:11px;padding:10px 12px;font-size:13px;font-weight:600}\n#blacket-calc-panel .dex-sidebar .dex-nav-label{width:auto;opacity:1}\n#blacket-calc-panel .dex-sidebar .bcv-tab-active{background:color-mix(in srgb,var(--bcv-accent) 18%,transparent);color:var(--bcv-accent);box-shadow:none}\n#blacket-calc-panel .bcv-toolbar,#blacket-calc-panel .bcv-summary-bar,#blacket-calc-panel .bcv-rarity-legend{background:var(--bcv-bg-1);box-shadow:none}\n#blacket-calc-panel .bcv-blooks-grid,#blacket-calc-panel .bcv-opener-view,#blacket-calc-panel .bcv-compare-view,#blacket-calc-panel .x-page{background:var(--bcv-bg-0);box-shadow:none}\n#blacket-calc-panel button:not(.dex-dot){border-radius:9px}\n#blacket-calc-panel .bcv-sort-btn,#blacket-calc-panel .bcv-mini-btn{font-size:11px;padding:7px 11px}\n#blacket-calc-panel .bcv-search-box,#blacket-calc-panel .bcv-filter-box,#blacket-calc-panel .bcv-select,#blacket-calc-panel .bcv-num{border-radius:10px;border:1px solid rgba(127,127,127,.25);box-shadow:none}\n#blacket-calc-panel .bcv-card{border-radius:14px;border:1px solid rgba(127,127,127,.18);border-bottom:3px solid var(--bcv-rarity,#666);box-shadow:0 4px 14px rgba(0,0,0,.18)}\n#blacket-calc-panel .bcv-card:not(.bcv-rarity-iridescent){background:var(--bcv-bg-2)}\n#blacket-calc-panel .bcv-card:hover{transform:translateY(-3px)}\n#blacket-calc-panel .bcv-card-price{background:transparent;box-shadow:none}\n#blacket-calc-panel .bcv-rarity-tag{background:color-mix(in srgb,var(--bcv-rarity) 22%,transparent);color:var(--bcv-text)}\n#blacket-calc-panel .x-page{flex:1;overflow:auto;padding:20px}\n#blacket-calc-panel .x-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:12px 0}\n#blacket-calc-panel .x-preview{height:90px;border-radius:14px;margin:12px 0}\n#blacket-calc-panel .x-sample{font-size:24px;font-weight:800;text-align:center;-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent}\n#blacket-calc-panel .x-stops{display:flex;flex-wrap:wrap;gap:10px;margin-top:14px}\n#blacket-calc-panel .x-stop{display:flex;gap:6px;align-items:center;background:var(--bcv-bg-2);padding:6px;border-radius:12px}\n#blacket-calc-panel input[type=color]{width:38px;height:34px;border:0;background:none;padding:0;cursor:pointer}\n#blacket-calc-panel input[type=range]{flex:1;accent-color:var(--bcv-accent)}\n#blacket-calc-panel .x-code{flex:1;width:auto;min-width:180px}\n#blacket-calc-panel .x-saved{display:flex;flex-wrap:wrap;gap:8px}\n#blacket-calc-panel .x-chip{display:flex;gap:2px}\n#blacket-calc-panel .x-listing{display:flex;justify-content:space-between;padding:9px 0;border-bottom:1px solid rgba(127,127,127,.2)}\n@media(max-width:700px){#blacket-calc-panel .dex-sidebar,#blacket-calc-panel .dex-sidebar:hover{width:52px}#blacket-calc-panel .dex-sidebar .dex-nav-label{display:none}}\n";
    styleTag.textContent += "\n#blacket-calc-panel .dex-sidebar{width:52px}\n#blacket-calc-panel .dex-sidebar:hover{width:172px}\n#blacket-calc-panel .dex-sidebar .bcv-tab{justify-content:center;gap:0;padding:10px 0;font-size:12px}\n#blacket-calc-panel .dex-sidebar:hover .bcv-tab{justify-content:flex-start;gap:11px;padding-left:11px}\n#blacket-calc-panel .dex-sidebar .dex-nav-label{width:0;opacity:0}\n#blacket-calc-panel .dex-sidebar:hover .dex-nav-label{display:inline-block;width:112px;opacity:1}\n#blacket-calc-panel .dex-sidebar .bcv-tab-active{background:linear-gradient(180deg,var(--bcv-accent-hover),var(--bcv-accent));color:var(--bcv-accent-text);box-shadow:0 4px 0 #1b737b,0 8px 14px rgba(0,0,0,.3)}\n#blacket-calc-panel .bcv-mini-btn,#blacket-calc-panel .bcv-sort-btn,#blacket-calc-panel .bcv-btn-search,#blacket-calc-panel .bcv-btn-stop,#blacket-calc-panel .bcv-toggle,#blacket-calc-panel .bcv-recent-chip{border:1px solid rgba(255,255,255,.1);background-image:linear-gradient(180deg,rgba(255,255,255,.14),rgba(255,255,255,0));box-shadow:0 4px 0 rgba(0,0,0,.45),0 7px 12px rgba(0,0,0,.25),inset 0 1px rgba(255,255,255,.18);margin-bottom:4px;transition:transform .08s,box-shadow .08s,filter .15s}\n#blacket-calc-panel .bcv-mini-btn:hover,#blacket-calc-panel .bcv-sort-btn:hover,#blacket-calc-panel .bcv-btn-search:hover,#blacket-calc-panel .bcv-btn-stop:hover{filter:brightness(1.12);transform:translateY(-1px)}\n#blacket-calc-panel .bcv-mini-btn:active,#blacket-calc-panel .bcv-sort-btn:active,#blacket-calc-panel .bcv-btn-search:active,#blacket-calc-panel .bcv-btn-stop:active,#blacket-calc-panel .bcv-toggle:active,#blacket-calc-panel .bcv-recent-chip:active{transform:translateY(4px);box-shadow:0 0 0 rgba(0,0,0,.45),inset 0 2px 5px rgba(0,0,0,.35)}\n#blacket-calc-panel .bcv-sort-active,#blacket-calc-panel .bcv-btn-search{background-color:var(--bcv-accent);color:var(--bcv-accent-text)}\n#blacket-calc-panel .x-tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px;margin:14px 0}\n#blacket-calc-panel .x-tile{background:linear-gradient(160deg,var(--bcv-bg-2-alt),var(--bcv-bg-2));border-radius:14px;padding:12px;box-shadow:0 4px 0 rgba(0,0,0,.35),0 10px 18px rgba(0,0,0,.25),inset 0 1px rgba(255,255,255,.1)}\n#blacket-calc-panel .x-tile small{display:block;color:var(--bcv-text-faint);font-size:11px}\n#blacket-calc-panel .x-tile b{display:block;font-size:17px;margin-top:4px;overflow-wrap:anywhere}\n#blacket-calc-panel .x-bar .x-listing{border:0;padding:6px 0 3px;font-size:12px}\n#blacket-calc-panel .x-track{height:8px;border-radius:5px;background:var(--bcv-bg-2);box-shadow:inset 0 1px 3px rgba(0,0,0,.4);overflow:hidden}\n#blacket-calc-panel .x-track div{height:100%;border-radius:5px}\n";
    styleTag.textContent += "/* bcv-v4 */\n#blacket-calc-panel{--bcv-accent:#0bc2cf;--bcv-accent-hover:#3ddbe6;--bcv-accent-text:#fff;--bcv-shadow:inset 0 -3px rgba(0,0,0,.2),0 0 3px rgba(0,0,0,.15)}\n#blacket-calc-panel .bcv-mini-btn,#blacket-calc-panel .bcv-sort-btn,#blacket-calc-panel .bcv-btn-search,#blacket-calc-panel .bcv-btn-stop,#blacket-calc-panel .bcv-toggle,#blacket-calc-panel .bcv-recent-chip{border:0;border-radius:6px;background-image:none;box-shadow:var(--bcv-shadow);margin-bottom:0;filter:none;transition:background-color .15s,color .15s,transform .2s cubic-bezier(.39,.5,.15,1.36)}\n#blacket-calc-panel .bcv-recent-chip{border-radius:10px}\n#blacket-calc-panel .bcv-mini-btn:hover,#blacket-calc-panel .bcv-sort-btn:hover,#blacket-calc-panel .bcv-btn-search:hover,#blacket-calc-panel .bcv-btn-stop:hover:not(:disabled){filter:none;transform:scale(1.05)}\n#blacket-calc-panel .bcv-mini-btn:active,#blacket-calc-panel .bcv-sort-btn:active,#blacket-calc-panel .bcv-btn-search:active,#blacket-calc-panel .bcv-btn-stop:active,#blacket-calc-panel .bcv-toggle:active,#blacket-calc-panel .bcv-recent-chip:active{transform:scale(.94);box-shadow:var(--bcv-shadow)}\n#blacket-calc-panel .dex-sidebar .bcv-tab{border-radius:7px;font-size:11px;font-weight:700;padding-top:9px;padding-bottom:9px}\n#blacket-calc-panel .dex-sidebar .bcv-tab-active{background:var(--bcv-accent);color:#fff;box-shadow:none}\n\n#blacket-calc-panel .bcv-card{overflow:hidden;isolation:isolate;border:2px solid var(--bcv-rarity,#666);border-radius:10px;box-shadow:inset 0 -4px rgba(0,0,0,.22),0 0 14px -5px var(--bcv-rarity,#666)}\n#blacket-calc-panel .bcv-card:not(.bcv-rarity-iridescent){background:radial-gradient(circle at 50% 24%,color-mix(in srgb,var(--bcv-rarity,#666) 55%,transparent),transparent 55%),linear-gradient(180deg,color-mix(in srgb,var(--bcv-rarity,#666) 32%,var(--bcv-bg-2)),color-mix(in srgb,var(--bcv-rarity,#666) 12%,var(--bcv-bg-2)))}\n#blacket-calc-panel .bcv-card:hover{transform:translateY(-3px);box-shadow:inset 0 -4px rgba(0,0,0,.22),0 0 22px -3px var(--bcv-rarity,#666)}\n#blacket-calc-panel .bcv-card-price{background:rgba(0,0,0,.2);border-radius:7px}\n#blacket-calc-panel.bcv-theme-light .bcv-card-price{background:rgba(255,255,255,.6)}\n#blacket-calc-panel .bcv-rarity-tag{background:var(--bcv-rarity,#666);color:#161616}\n#blacket-calc-panel .bcv-card.bcv-rarity-iridescent{border-color:transparent;background:linear-gradient(125deg,rgba(255,95,109,.22),rgba(255,195,113,.18),rgba(71,224,160,.2),rgba(56,163,255,.22),rgba(165,107,255,.24),rgba(255,95,109,.22)) padding-box,linear-gradient(var(--bcv-bg-2),var(--bcv-bg-2)) padding-box,linear-gradient(125deg,#ff8fa0,#ffd59a,#8ff0c4,#86c4ff,#c6a0ff,#ff8fa0) border-box;background-size:300% 300%,auto,300% 300%;animation:x-irid 9s ease-in-out infinite;box-shadow:inset 0 -4px rgba(0,0,0,.18),0 0 16px -4px rgba(165,140,255,.7)}\n#blacket-calc-panel .bcv-card.bcv-rarity-iridescent::after{content:'';position:absolute;inset:0;pointer-events:none;background:linear-gradient(115deg,transparent 38%,rgba(255,255,255,.22) 50%,transparent 62%);transform:translateX(-120%);animation:x-shine 4.5s ease-in-out infinite}\n@keyframes x-irid{0%,100%{background-position:0% 50%,0 0,0% 50%}50%{background-position:100% 50%,0 0,100% 50%}}\n@keyframes x-shine{0%,35%{transform:translateX(-120%)}75%,100%{transform:translateX(120%)}}\n@media(prefers-reduced-motion:reduce){#blacket-calc-panel .bcv-card.bcv-rarity-iridescent,#blacket-calc-panel .bcv-card.bcv-rarity-iridescent::after{animation:none}}\n";
    styleTag.textContent += "/* bcv-v5 */\n#blacket-calc-panel .bcv-blooks-grid,#blacket-calc-panel .bcv-opener-grid{grid-auto-rows:max-content;align-content:start}\n#blacket-calc-panel .bcv-card{overflow:visible;min-height:max-content}\n#blacket-calc-panel .bcv-card.bcv-rarity-iridescent::after{transform:none;border-radius:8px;background:linear-gradient(115deg,transparent 38%,rgba(255,255,255,.22) 50%,transparent 62%) no-repeat;background-size:250% 100%;animation:x-shine2 4.5s ease-in-out infinite}\n@keyframes x-shine2{0%,35%{background-position:170% 0}75%,100%{background-position:-70% 0}}\n@media(prefers-reduced-motion:reduce){#blacket-calc-panel .bcv-card.bcv-rarity-iridescent::after{animation:none;opacity:0}}\n";
    (document.head || document.documentElement).appendChild(styleTag);
    const overlay = document.createElement('div');
    overlay.id = 'blacket-calc-overlay';
    const panel = document.createElement('div');
    panel.id = 'blacket-calc-panel';
    panel.innerHTML = "\n        <div class=\"dex-topbar\" id=\"dex-topbar\" title=\"Drag to move. Double-click to maximize.\">\n            <div class=\"dex-traffic\">\n                <button class=\"dex-dot dex-dot-close\" id=\"dex-dot-close\" title=\"Close\"><i class=\"fa-solid fa-xmark\"></i></button>\n                <button class=\"dex-dot dex-dot-min\" id=\"dex-dot-min\" title=\"Minimize\"><i class=\"fa-solid fa-minus\"></i></button>\n                <button class=\"dex-dot dex-dot-max\" id=\"dex-dot-max\" title=\"Maximize\"><i class=\"fa-solid fa-expand\"></i></button>\n            </div>\n            <span class=\"dex-topbar-title\">Dex Menu</span>\n            <span class=\"dex-topbar-page\" id=\"dex-topbar-page\">Inventory</span>\n            <div class=\"dex-topbar-spacer\"></div>\n            <span class=\"dex-hotkey-hint\">CTRL+E &middot; ESC</span>\n        </div>\n        <div class=\"dex-body\">\n            <div class=\"dex-sidebar\">\n                <button id=\"view-btn-user\" class=\"bcv-tab bcv-tab-active\" title=\"Inventory\">\n                    <i class=\"fa-solid fa-boxes-stacked\"></i><span class=\"dex-nav-label\">Inventory</span>\n                </button>\n                <button id=\"view-btn-catalog\" class=\"bcv-tab\" title=\"Catalog\">\n                    <i class=\"fa-solid fa-book\"></i><span class=\"dex-nav-label\">Catalog</span>\n                </button>\n                <button id=\"view-btn-whales\" class=\"bcv-tab\" title=\"Leaderboard\">\n                    <i class=\"fa-solid fa-trophy\"></i><span class=\"dex-nav-label\">Leaderboard</span>\n                </button>\n                <button id=\"view-btn-compare\" class=\"bcv-tab\" title=\"Compare\">\n                    <i class=\"fa-solid fa-arrow-right-arrow-left\"></i><span class=\"dex-nav-label\">Compare</span>\n                </button>\n                <button id=\"view-btn-opener\" class=\"bcv-tab\" title=\"Pack Opener\">\n                    <i class=\"fa-solid fa-box-open\"></i><span class=\"dex-nav-label\">Opener</span>\n                </button>\n                <div class=\"dex-sidebar-spacer\"></div>\n                <button id=\"theme-toggle-btn\" class=\"bcv-tab\" title=\"Toggle theme\">\n                    <i class=\"fa-solid fa-circle-half-stroke\"></i><span class=\"dex-nav-label\">Light Mode</span>\n                </button>\n            </div>\n            <div class=\"dex-main\">\n                <div class=\"bcv-toolbar\" id=\"bcv-toolbar\">\n                    <div id=\"user-search-wrapper\" class=\"bcv-search-box\">\n                        <div class=\"bcv-search-input-row\">\n                            <input id=\"calc-username-search\" type=\"text\" placeholder=\"Username...\" />\n                            <button class=\"bcv-btn-search\" id=\"btn-user-go\">GO</button>\n                        </div>\n                        <div id=\"recent-search-chips\" class=\"bcv-recent-chips\"></div>\n                    </div>\n                    <div id=\"filter-box-wrapper\" class=\"bcv-filter-box\">\n                        <input id=\"calc-blook-filter\" type=\"text\" placeholder=\"Filter blooks...\" />\n                    </div>\n                    <button id=\"missing-toggle-btn\" class=\"bcv-toggle\" title=\"Show blooks this user does not own, greyed out\" aria-pressed=\"false\">\n                        <span class=\"bcv-toggle-track\"></span><span>SHOW MISSING</span>\n                    </button>\n                    <div id=\"calc-sort-group\" class=\"bcv-sort-group\">\n                        <span class=\"bcv-sort-label\">Sort</span>\n                        <button id=\"sort-btn-rarity\" class=\"bcv-sort-btn bcv-sort-active\" data-sort=\"rarity\">Rarity</button>\n                        <button id=\"sort-btn-price\" class=\"bcv-sort-btn\" data-sort=\"price\">Price</button>\n                        <button id=\"sort-btn-quantity\" class=\"bcv-sort-btn\" data-sort=\"quantity\">Qty</button>\n                        <button id=\"sort-btn-name\" class=\"bcv-sort-btn\" data-sort=\"name\">Name</button>\n                    </div>\n                </div>\n                <div id=\"calc-rarity-legend\" class=\"bcv-rarity-legend\"></div>\n                <div id=\"calc-info-profile\" class=\"bcv-info-panel bcv-info-flat\">\n                    <span class=\"bcv-info-placeholder\">Enter a username above to get started.</span>\n                </div>\n                <div id=\"calc-summary-bar\" class=\"bcv-summary-bar\"></div>\n                <div id=\"calc-blooks-grid\" class=\"bcv-blooks-grid\"></div>\n\n                <div id=\"calc-compare-view\" class=\"bcv-compare-view\" style=\"display:none;\">\n                    <div class=\"bcv-compare-search-row\">\n                        <div class=\"bcv-compare-search-box\">\n                            <input id=\"compare-username-a\" type=\"text\" placeholder=\"User A...\" />\n                            <button class=\"bcv-mini-btn\" id=\"btn-compare-search-a\">GO</button>\n                        </div>\n                        <span class=\"bcv-compare-vs\">VS</span>\n                        <div class=\"bcv-compare-search-box\">\n                            <input id=\"compare-username-b\" type=\"text\" placeholder=\"User B...\" />\n                            <button class=\"bcv-mini-btn\" id=\"btn-compare-search-b\">GO</button>\n                        </div>\n                    </div>\n                    <div id=\"calc-compare-results\" class=\"bcv-compare-results\">\n                        <div class=\"bcv-empty\">Search two usernames above to compare.</div>\n                    </div>\n                </div>\n\n                <div id=\"calc-opener-view\" class=\"bcv-opener-view\" style=\"display:none;\">\n                    <div class=\"bcv-opener-config\">\n                        <label class=\"bcv-field\"><span>Pack</span><select id=\"opener-pack\" class=\"bcv-select\"></select></label>\n                        <label class=\"bcv-field\"><span>Amount</span>\n                            <div class=\"bcv-amount-row\">\n                                <input id=\"opener-amount\" type=\"number\" min=\"1\" value=\"10\" class=\"bcv-num\" />\n                                <button class=\"bcv-mini-btn\" id=\"opener-max\">MAX</button>\n                            </div>\n                        </label>\n                        <div class=\"bcv-opener-actions\">\n                            <button class=\"bcv-btn-search\" id=\"opener-start\">START</button>\n                            <button class=\"bcv-btn-stop\" id=\"opener-stop\" disabled>STOP</button>\n                        </div>\n                    </div>\n                    <div class=\"bcv-opener-sub\">\n                        <span id=\"opener-info\"></span>\n                        <label class=\"bcv-check\"><input id=\"opener-pause-hidden\" type=\"checkbox\" checked /> Pause while menu hidden</label>\n                    </div>\n                    <div class=\"bcv-opener-statusrow\"><span id=\"opener-status\" class=\"bcv-info-sub\">Idle</span></div>\n                    <div class=\"bcv-progress\"><div id=\"opener-progress-bar\" class=\"bcv-progress-bar\"></div></div>\n                    <div id=\"opener-stats\" class=\"bcv-opener-stats\"></div>\n                    <div class=\"bcv-opener-results-head\">\n                        <span class=\"bcv-sort-label\">Pulls</span>\n                        <select id=\"opener-sort\" class=\"bcv-select\">\n                            <option value=\"rarity\">Rarity (best first)</option>\n                            <option value=\"quantity\">Quantity (most first)</option>\n                            <option value=\"price\">Value (highest first)</option>\n                            <option value=\"name\">Name (A-Z)</option>\n                        </select>\n                        <button class=\"bcv-mini-btn\" id=\"opener-clear\">CLEAR</button>\n                    </div>\n                    <div id=\"opener-results\" class=\"bcv-opener-grid\"></div>\n                </div>\n            </div>\n        </div>\n        <div class=\"dex-resize\" id=\"dex-resize\" title=\"Drag to resize\"></div>\n        <div class=\"bcv-toast\" id=\"bcv-toast\"></div>\n    ";
    overlay.appendChild(panel);
    document.documentElement.appendChild(overlay);
    const launcher = document.createElement('button');
    launcher.id = 'bcv-launcher';
    launcher.type = 'button';
    launcher.title = 'Open Dex Menu (CTRL+E)';
    launcher.textContent = 'DEX';
    document.documentElement.appendChild(launcher);
    function setPanelVisible(visible) {
      panelVisible = visible;
      overlay.style.display = visible ? 'block' : 'none';
      launcher.style.display = visible ? 'none' : 'block';
    }
    function togglePanel() {
      setPanelVisible(!panelVisible);
    }
    window.toggleDextrousPanel = togglePanel;
    if (getStoredTheme() === 'light') panel.classList.add('bcv-theme-light');
    const themeBtn = $('theme-toggle-btn');
    function updateThemeBtnLabel() {
      const isLight = panel.classList.contains('bcv-theme-light');
      const icon = themeBtn.querySelector('i');
      const label = themeBtn.querySelector('.dex-nav-label');
      if (icon) icon.className = isLight ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
      if (label) label.textContent = isLight ? 'Light Mode' : 'Dark Mode';
      themeBtn.title = isLight ? 'Switch to dark mode' : 'Switch to light mode';
    }
    updateThemeBtnLabel();
    themeBtn.addEventListener('click', function () {
      panel.classList.toggle('bcv-theme-light');
      setStoredTheme(panel.classList.contains('bcv-theme-light') ? 'light' : 'dark');
      updateThemeBtnLabel();
    });
    const DEFAULT_W = 940,
      DEFAULT_H = 620,
      MIN_W = 560,
      MIN_H = 360;
    let winState = lsGetJson(WIN_KEY, null) || {};
    function isFloating() {
      return !panel.classList.contains('bcv-maximized') && !panel.classList.contains('bcv-minimized');
    }
    function applyWindowState() {
      const vw = window.innerWidth,
        vh = window.innerHeight;
      const minW = Math.min(MIN_W, vw),
        minH = Math.min(MIN_H, vh);
      const w = clamp(Number(winState.w) || DEFAULT_W, minW, vw);
      const h = clamp(Number(winState.h) || DEFAULT_H, minH, vh);
      let x = typeof winState.x === 'number' ? winState.x : Math.round((vw - w) / 2);
      let y = typeof winState.y === 'number' ? winState.y : Math.round((vh - h) / 2);
      x = clamp(x, 80 - w, vw - 80);
      y = clamp(y, 0, vh - 40);
      panel.style.width = w + 'px';
      panel.style.height = h + 'px';
      panel.style.left = x + 'px';
      panel.style.top = y + 'px';
      winState = {
        x: x,
        y: y,
        w: w,
        h: h
      };
    }
    function persistWindow() {
      if (!isFloating()) return;
      const r = panel.getBoundingClientRect();
      winState = {
        x: Math.round(r.left),
        y: Math.round(r.top),
        w: Math.round(r.width),
        h: Math.round(r.height)
      };
      lsSet(WIN_KEY, JSON.stringify(winState));
    }
    applyWindowState();
    const topbar = $('dex-topbar');
    let dragging = false,
      dragDX = 0,
      dragDY = 0;
    topbar.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || e.target.closest('.dex-dot') || !isFloating()) return;
      dragging = true;
      const r = panel.getBoundingClientRect();
      dragDX = e.clientX - r.left;
      dragDY = e.clientY - r.top;
      try {
        topbar.setPointerCapture(e.pointerId);
      } catch (err) {}
      panel.classList.add('bcv-dragging');
      e.preventDefault();
    });
    topbar.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      const w = panel.offsetWidth;
      panel.style.left = clamp(e.clientX - dragDX, 80 - w, window.innerWidth - 80) + 'px';
      panel.style.top = clamp(e.clientY - dragDY, 0, window.innerHeight - 40) + 'px';
    });
    function endDrag(e) {
      if (!dragging) return;
      dragging = false;
      panel.classList.remove('bcv-dragging');
      try {
        topbar.releasePointerCapture(e.pointerId);
      } catch (err) {}
      persistWindow();
    }
    topbar.addEventListener('pointerup', endDrag);
    topbar.addEventListener('pointercancel', endDrag);
    const resizeHandle = $('dex-resize');
    let resizing = false,
      rsX = 0,
      rsY = 0,
      rsW = 0,
      rsH = 0;
    resizeHandle.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || !isFloating()) return;
      resizing = true;
      rsX = e.clientX;
      rsY = e.clientY;
      rsW = panel.offsetWidth;
      rsH = panel.offsetHeight;
      try {
        resizeHandle.setPointerCapture(e.pointerId);
      } catch (err) {}
      panel.classList.add('bcv-dragging');
      e.preventDefault();
    });
    resizeHandle.addEventListener('pointermove', function (e) {
      if (!resizing) return;
      const left = panel.getBoundingClientRect().left,
        top = panel.getBoundingClientRect().top;
      const minW = Math.min(MIN_W, window.innerWidth),
        minH = Math.min(MIN_H, window.innerHeight);
      panel.style.width = clamp(rsW + (e.clientX - rsX), minW, Math.max(minW, window.innerWidth - left)) + 'px';
      panel.style.height = clamp(rsH + (e.clientY - rsY), minH, Math.max(minH, window.innerHeight - top)) + 'px';
    });
    function endResize(e) {
      if (!resizing) return;
      resizing = false;
      panel.classList.remove('bcv-dragging');
      try {
        resizeHandle.releasePointerCapture(e.pointerId);
      } catch (err) {}
      persistWindow();
    }
    resizeHandle.addEventListener('pointerup', endResize);
    resizeHandle.addEventListener('pointercancel', endResize);
    function onWindowResize() {
      if (isFloating()) applyWindowState();
    }
    window.addEventListener('resize', onWindowResize);
    $('dex-dot-close').addEventListener('click', function () {
      setPanelVisible(false);
    });
    $('dex-dot-min').addEventListener('click', function () {
      panel.classList.remove('bcv-maximized');
      panel.classList.toggle('bcv-minimized');
    });
    function toggleMaximize() {
      panel.classList.remove('bcv-minimized');
      panel.classList.toggle('bcv-maximized');
    }
    $('dex-dot-max').addEventListener('click', toggleMaximize);
    topbar.addEventListener('dblclick', function (e) {
      if (e.target.closest('.dex-dot')) return;
      toggleMaximize();
    });
    launcher.addEventListener('click', function () {
      setPanelVisible(true);
    });
    function onKeyDown(e) {
      if ((e.ctrlKey || e.metaKey) && e.key && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        togglePanel();
      } else if (e.key === 'Escape' && panelVisible) {
        setPanelVisible(false);
      }
    }
    window.addEventListener('keydown', onKeyDown, true);
    panel.addEventListener('error', function (e) {
      const t = e.target;
      if (t && t.tagName === 'IMG' && (t.classList.contains('bcv-card-img') || t.classList.contains('bcv-avatar'))) {
        handleBlookImgErr(t);
      }
    }, true);
    ['user', 'catalog', 'whales', 'compare', 'opener'].forEach(function (m) {
      $('view-btn-' + m).addEventListener('click', function () {
        setViewMode(m);
      });
    });
    $('btn-user-go').addEventListener('click', function () {
      fetchBlacketUserValue();
    });
    $('calc-username-search').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') fetchBlacketUserValue();
    });
    $('recent-search-chips').addEventListener('click', function (e) {
      const btn = e.target.closest('.bcv-recent-chip');
      if (!btn) return;
      $('calc-username-search').value = btn.dataset.user;
      fetchBlacketUserValue();
    });
    $('calc-sort-group').addEventListener('click', function (e) {
      const btn = e.target.closest('.bcv-sort-btn');
      if (btn) setSortMode(btn.dataset.sort);
    });
    $('calc-rarity-legend').addEventListener('click', function (e) {
      const chip = e.target.closest('.bcv-legend-chip');
      if (chip) toggleRarityFilter(chip.dataset.rkey);
    });
    $('missing-toggle-btn').addEventListener('click', toggleShowMissing);
    updateMissingBtn();
    $('calc-blook-filter').addEventListener('input', debounce(function (e) {
      blookSearchQuery = e.target.value;
      if (currentViewMode === 'whales') renderWhaleGrid();else renderBlookGrid();
    }, 150));
    $('calc-info-profile').addEventListener('click', function (e) {
      const btn = e.target.closest('[data-whale-sort]');
      if (!btn || currentViewMode !== 'whales') return;
      currentWhaleSortMode = btn.dataset.whaleSort;
      renderWhaleHeader();
      renderWhaleGrid();
    });
    $('calc-blooks-grid').addEventListener('click', function (e) {
      const card = e.target.closest('.bcv-whale-card');
      if (!card || currentViewMode !== 'whales') return;
      const username = card.dataset.user;
      setViewMode('user');
      $('calc-username-search').value = username;
      fetchBlacketUserValue();
    });
    $('btn-compare-search-a').addEventListener('click', function () {
      fetchCompareUser('a');
    });
    $('btn-compare-search-b').addEventListener('click', function () {
      fetchCompareUser('b');
    });
    $('compare-username-a').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') fetchCompareUser('a');
    });
    $('compare-username-b').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') fetchCompareUser('b');
    });
    $('opener-start').addEventListener('click', startOpener);
    $('opener-stop').addEventListener('click', stopOpener);
    $('opener-max').addEventListener('click', function () {
      const m = openerMax();
      $('opener-amount').value = String(Math.max(1, m));
      renderOpenerInfo();
    });
    $('opener-pack').addEventListener('change', renderOpenerInfo);
    $('opener-pause-hidden').addEventListener('change', function (e) {
      opener.pauseWhenHidden = e.target.checked;
    });
    $('opener-sort').addEventListener('change', function (e) {
      opener.sort = e.target.value;
      renderOpenerResults();
    });
    $('opener-clear').addEventListener('click', function () {
      if (opener.running) {
        toast('Stop the opener first');
        return;
      }
      resetOpenerStats();
      opener.target = 0;
      opener.status = 'Idle';
      renderOpener();
    });
    renderRecentSearches();
    setPanelVisible(START_VISIBLE);
    const extraSel = document.createElement('select');
    extraSel.className = 'bcv-select';
    extraSel.innerHTML = '<option value="all">All blooks</option><option value="dupes">Duplicates</option><option value="unpriced">No price</option><option value="new">New this week</option>';
    extraSel.addEventListener('change', function () {
      extraFilter = extraSel.value;
      renderBlookGrid();
    });
    const unpricedBtn = document.createElement('button');
    unpricedBtn.className = 'bcv-mini-btn';
    unpricedBtn.textContent = 'COPY UNPRICED';
    unpricedBtn.addEventListener('click', function () {
      const lines = getCatalogNames().filter(function (n) { return getUnitPrice(n) === null; })
        .map(function (n) { return JSON.stringify(n) + ': null,'; });
      if (lines.length) copyToClipboard(lines.join('\n'), unpricedBtn);
      else toast('Every blook has a price');
    });
    $('bcv-toolbar').append(extraSel, unpricedBtn);
    markNew();
    syncGameData();
    // bcv-v2
    const main = panel.querySelector('.dex-main');
    const side = panel.querySelector('.dex-sidebar');
    const pages = [];
    const el = function (tag, cls, text) {
      const n = document.createElement(tag);
      if (cls) n.className = cls;
      if (text) n.textContent = text;
      return n;
    };
    const btn = function (text, fn, cls) {
      const b = el('button', cls || 'bcv-mini-btn', text);
      b.type = 'button';
      b.addEventListener('click', fn);
      return b;
    };
    const addPage = function (mode, label, icon) {
      const page = el('div', 'x-page');
      page.style.display = 'none';
      main.appendChild(page);
      const tab = el('button', 'bcv-tab');
      tab.title = label;
      tab.append(el('i', 'fa-solid ' + icon), el('span', 'dex-nav-label', label));
      tab.addEventListener('click', function () {
        currentViewMode = mode;
        Array.from(main.children).forEach(function (c) { c.style.display = c === page ? 'block' : 'none'; });
        side.querySelectorAll('.bcv-tab').forEach(function (t) { t.classList.toggle('bcv-tab-active', t === tab); });
        $('dex-topbar-page').textContent = label;
      });
      side.insertBefore(tab, side.querySelector('.dex-sidebar-spacer'));
      pages.push({ page: page, tab: tab });
      return page;
    };
    side.querySelectorAll('[id^="view-btn-"]').forEach(function (t) {
      t.addEventListener('click', function () {
        pages.forEach(function (p) { p.page.style.display = 'none'; p.tab.classList.remove('bcv-tab-active'); });
      }, true);
    });

    // Gradient maker
    const gp = addPage('gradient', 'Gradients', 'fa-palette');
    const HEX = /^#[0-9a-f]{6}$/i;
    let stops = ['#ff5f6d', '#ffc371', '#38a3ff'];
    let angle = 45;
    const preview = el('div', 'x-preview');
    const sample = el('div', 'x-sample', 'Your chat name looks like this');
    const list = el('div', 'x-stops');
    const code = el('input', 'bcv-num x-code');
    const slider = el('input');
    slider.type = 'range';
    slider.min = 0;
    slider.max = 360;
    const angleLabel = el('span');
    const value = function () { return 'gradient=[' + angle + 'deg: ' + stops.join(', ') + ']'; };
    const paint = function () {
      const css = 'linear-gradient(' + angle + 'deg,' + stops.join(',') + ')';
      preview.style.background = css;
      sample.style.backgroundImage = css;
      code.value = value();
      slider.value = angle;
      angleLabel.textContent = 'Angle ' + angle + '°';
    };
    const draw = function () {
      list.textContent = '';
      stops.forEach(function (c, i) {
        const row = el('div', 'x-stop');
        const pick = el('input');
        pick.type = 'color';
        pick.value = c;
        const hex = el('input', 'bcv-num');
        hex.value = c;
        hex.maxLength = 7;
        pick.addEventListener('input', function () { stops[i] = hex.value = pick.value; paint(); });
        hex.addEventListener('input', function () {
          let v = hex.value.trim();
          if (v[0] !== '#') v = '#' + v;
          if (HEX.test(v)) { stops[i] = pick.value = v.toLowerCase(); paint(); }
        });
        const del = btn('✕', function () { stops.splice(i, 1); draw(); });
        del.disabled = stops.length <= 2;
        row.append(pick, hex, del);
        list.appendChild(row);
      });
      paint();
    };
    const load = function (text) {
      const m = /^gradient=\[(\d{1,3})deg:\s*(.+)\]$/.exec(String(text).trim());
      const cols = m ? m[2].split(',').map(function (x) { return x.trim(); }) : [];
      if (cols.length < 2 || !cols.every(function (x) { return HEX.test(x); })) return false;
      angle = clamp(Number(m[1]), 0, 360);
      stops = cols;
      draw();
      return true;
    };
    slider.addEventListener('input', function () { angle = Number(slider.value); paint(); });
    code.addEventListener('change', function () { if (!load(code.value)) { toast('That code is not valid'); paint(); } });
    const saved = el('div', 'x-saved');
    const nameBox = el('input', 'bcv-num x-code');
    nameBox.placeholder = 'Name this gradient';
    const readSaved = function () {
      const v = lsGetJson('bcv_gradients', []);
      return Array.isArray(v) ? v : [];
    };
    const drawSaved = function () {
      saved.textContent = '';
      readSaved().forEach(function (g, i) {
        const chip = el('div', 'x-chip');
        const use = btn(g.name, function () { load(g.value); });
        const m = /^gradient=\[(\d+)deg: ([#0-9a-f, ]+)\]$/i.exec(g.value);
        if (m) use.style.borderBottom = '4px solid ' + m[2].split(',')[0];
        chip.append(use, btn('✕', function () {
          const all = readSaved();
          all.splice(i, 1);
          lsSet('bcv_gradients', JSON.stringify(all));
          drawSaved();
        }));
        saved.appendChild(chip);
      });
    };
    const randomHex = function () { return '#' + Math.floor(Math.random() * 16777216).toString(16).padStart(6, '0'); };
    const row = function () {
      const r = el('div', 'x-row');
      r.append.apply(r, arguments);
      return r;
    };
    gp.append(
      el('h2', 'bcv-info-title', 'Gradient maker'), preview, sample, list,
      row(btn('Add color', function () {
        if (stops.length >= 8) return toast('8 colors is the limit');
        stops.push(randomHex());
        draw();
      }), btn('Reverse', function () { stops.reverse(); draw(); }), btn('Randomize', function () { stops = stops.map(randomHex); draw(); })),
      row(angleLabel, slider),
      row(code, btn('Copy', function () { copyToClipboard(value()); }),
        btn('Use in chat', function () { lsSet('chatColor', value()); toast('Saved as your chat color'); }, 'bcv-btn-search'),
        btn('Reset chat color', function () { try { localStorage.removeItem('chatColor'); } catch (e) {} toast('Chat color reset'); })),
      row(nameBox, btn('Save', function () {
        const n = nameBox.value.trim();
        if (!n) return toast('Enter a name first');
        const all = readSaved().filter(function (g) { return g.name !== n; });
        all.unshift({ name: n, value: value() });
        lsSet('bcv_gradients', JSON.stringify(all));
        nameBox.value = '';
        drawSaved();
      })), saved
    );
    draw();
    drawSaved();

    // Bazaar price check (read only)
    const bp = addPage('bazaar', 'Bazaar', 'fa-store');
    const q = el('input', 'bcv-num x-code');
    q.placeholder = 'Exact blook name';
    const out = el('div', 'x-results');
    const search = async function () {
      const name = canonicalName(q.value.trim());
      if (!name) return;
      out.textContent = 'Searching...';
      try {
        const res = await fetch('https://blacket.org/worker/bazaar?item=' + encodeURIComponent(name));
        const data = await res.json();
        if (data.error || !Array.isArray(data.bazaar)) throw new Error('Bad response');
        const rows = data.bazaar.filter(function (l) { return String(l.item).toLowerCase() === name.toLowerCase(); })
          .sort(function (a, b) { return a.price - b.price; });
        const unit = getUnitPrice(name);
        out.textContent = '';
        out.appendChild(el('strong', '', rows.length + ' listings. Your price: ' + (unit === null ? 'none' : fmt(unit))));
        rows.slice(0, 50).forEach(function (l) {
          const r = el('div', 'x-listing');
          r.append(el('span', '', String(l.seller || 'Unknown')), el('b', '', fmt(l.price)));
          out.appendChild(r);
        });
      } catch (e) {
        out.textContent = 'Could not load listings. Check you are logged in and try again.';
      }
    };
    q.addEventListener('keydown', function (e) { if (e.key === 'Enter') search(); });
    bp.append(el('h2', 'bcv-info-title', 'Bazaar price check'), row(q, btn('Search', search, 'bcv-btn-search')), out);

    // bcv-v3
    const ip = addPage('insights', 'Insights', 'fa-chart-pie');
    const drawInsights = function () {
      ip.textContent = '';
      ip.appendChild(el('h2', 'bcv-info-title', 'Insights'));
      const p = lastProfile;
      if (!p) { ip.appendChild(el('p', '', 'Search a user on the Inventory page first.')); return; }
      ip.appendChild(el('p', 'bcv-info-sub', p.username));
      const items = p.items;
      const catalog = getCatalogNames();
      const sum = function (f) { return items.reduce(function (t, b) { return t + f(b); }, 0); };
      const top = function (f) { return items.slice().sort(function (a, b) { return f(b) - f(a); }); };
      const copies = sum(function (b) { return b.count; });
      const spare = sum(function (b) { return Math.max(0, b.count - 1); });
      const spareValue = sum(function (b) { return Math.max(0, b.count - 1) * (b.unitValue || 0); });
      const have = new Set(items.map(function (b) { return b.name.toLowerCase(); }));
      const missing = catalog.filter(function (n) { return !have.has(canonicalName(n).toLowerCase()); });
      const missingValue = missing.reduce(function (t, n) { return t + (getUnitPrice(n) || 0); }, 0);
      const history = getHistory(p.username);
      const change = history.length > 1 ? history[history.length - 1].v - history[history.length - 2].v : null;
      const rank = Object.values(getWhaleLeaderboard()).filter(function (e) { return e.totalValue > p.grandTotalValue; }).length + 1;
      const best = top(function (b) { return b.unitValue || 0; });
      const stack = top(function (b) { return b.count; })[0];
      const tiles = el('div', 'x-tiles');
      [
        ['Total value', fmt(p.grandTotalValue)],
        ['Blook value', fmt(p.totalBlookValue)],
        ['Tokens', fmt(p.tokens)],
        ['Change since last check', change === null ? 'No history yet' : (change > 0 ? '+' : '') + fmt(change)],
        ['Rank among your searches', '#' + rank],
        ['Collection', catalog.length ? (100 * (catalog.length - missing.length) / catalog.length).toFixed(1) + '%' : 'Unknown'],
        ['Blooks missing', fmt(missing.length)],
        ['Value of missing', fmt(missingValue)],
        ['Total copies', fmt(copies)],
        ['Spare copies', fmt(spare)],
        ['Spare copies value', fmt(spareValue)],
        ['Average per copy', fmt(copies ? Math.round(p.totalBlookValue / copies) : 0)],
        ['Biggest stack', stack ? stack.name + ' x' + fmt(stack.count) : 'None'],
        ['Without a price', fmt(items.filter(function (b) { return b.unitValue === null; }).length)]
      ].forEach(function (t) {
        const tile = el('div', 'x-tile');
        tile.append(el('small', '', t[0]), el('b', '', t[1]));
        tiles.appendChild(tile);
      });
      ip.appendChild(tiles);
      const bar = function (label, right, percent, color) {
        const wrap = el('div', 'x-bar');
        const head = el('div', 'x-listing');
        head.append(el('span', '', label), el('b', '', right));
        const track = el('div', 'x-track');
        const fill = el('div');
        fill.style.width = percent + '%';
        fill.style.background = color;
        track.appendChild(fill);
        wrap.append(head, track);
        ip.appendChild(wrap);
      };
      ip.appendChild(el('h3', '', 'Completion by rarity'));
      const totals = {};
      catalog.forEach(function (n) {
        const k = normalizeRarity(findGameBlook(gameData().blooks, n), gameData().rarities).rKey;
        totals[k] = totals[k] || { all: 0, got: 0 };
        totals[k].all++;
        if (have.has(canonicalName(n).toLowerCase())) totals[k].got++;
      });
      Object.keys(totals).sort(function (a, b) { return rarityOrder[a] - rarityOrder[b]; }).forEach(function (k) {
        const t = totals[k];
        const worth = p.rarityTotals[k] ? p.rarityTotals[k].value : 0;
        bar(k.toUpperCase(), t.got + ' / ' + t.all + '  (' + fmt(worth) + ')', 100 * t.got / t.all, rarityColors[k]);
      });
      ip.appendChild(el('h3', '', 'Top 10 most valuable'));
      best.slice(0, 10).forEach(function (b, i) {
        bar((i + 1) + '. ' + b.name + ' x' + b.count, b.unitValue === null ? 'No price' : fmt(b.unitValue),
          100 * (b.unitValue || 0) / (best[0].unitValue || 1), rarityColors[b.rKey]);
      });
    };
    pages[pages.length - 1].tab.addEventListener('click', drawInsights);

    const watchdog = setInterval(function () {
      try {
        if (!styleTag.isConnected) (document.head || document.documentElement).appendChild(styleTag);
        if (!overlay.isConnected) document.documentElement.appendChild(overlay);
        if (!launcher.isConnected) document.documentElement.appendChild(launcher);
      } catch (e) {}
    }, 1000);
    window.__dexCleanup = function () {
      clearInterval(watchdog);
      opener.running = false;
      opener.runId++;
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('resize', onWindowResize);
      overlay.remove();
      launcher.remove();
      styleTag.remove();
      delete window.__dexCleanup;
    };
  }
  function safeBoot() {
    try {
      boot();
    } catch (e) {
      console.error('[Dex Menu] failed to start:', e);
    }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', safeBoot, {
      once: true
    });
  } else {
    safeBoot();
  }
})();
