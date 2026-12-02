// Classic PC codes. Names describe the values reported by the original game and
// the corresponding reconstructed enum declarations.
export const radios = [
    "Emergency radio", "Playback FM", "K-Rose", "K-DST", "Bounce FM", "SF-UR", "Radio Los Santos",
    "Radio X", "CSR 103.9", "K-Jah West", "Master Sounds 98.3", "WCTR", "User Tracks", "Off",
];
export const gangs = [
    "Ballas", "Grove Street Families", "Los Santos Vagos", "San Fierro Rifa", "Da Nang Boys",
    "Mafia", "Triads", "Varrios Los Aztecas", "Russian Mafia slot", "Biker slot",
];
export const pedTypes = [
    "Player 1", "Player 2", "Network player", "Unused player", "Civilian male", "Civilian female",
    "Police", ...gangs, "Dealer", "Medic", "Firefighter", "Criminal", "Homeless", "Prostitute", "Special",
    ...Array.from({ length: 8 }, (_, i) => `Mission ${i + 1}`),
];
export const weaponSlots = [
    "Unarmed", "Melee", "Handgun", "Shotgun", "SMG", "Rifle", "Sniper", "Heavy",
    "Thrown", "Special", "Gift", "Parachute", "Detonator",
];

type Weapon = readonly [label: string]
    | readonly [label: string, technicalName: string, streetAmmo: number];

// Indexed by eWeaponType. Damage-only codes have a label with no weapon.dat name or ammunition.
export const weapons: readonly Weapon[] = [
    ["Unarmed", "UNARMED", 0],
    ["Brass knuckles", "BRASSKNUCKLE", 1],
    ["Golf club", "GOLFCLUB", 1],
    ["Nightstick", "NIGHTSTICK", 1],
    ["Knife", "KNIFE", 1],
    ["Baseball bat", "BASEBALLBAT", 1],
    ["Shovel", "SHOVEL", 1],
    ["Pool cue", "POOLCUE", 1],
    ["Katana", "KATANA", 1],
    ["Chainsaw", "CHAINSAW", 1],
    ["Dildo 1", "DILDO1", 1],
    ["Dildo 2", "DILDO2", 1],
    ["Vibrator 1", "VIBE1", 1],
    ["Vibrator 2", "VIBE2", 1],
    ["Flowers", "FLOWERS", 1],
    ["Cane", "CANE", 1],
    ["Grenade", "GRENADE", 8],
    ["Tear gas", "TEARGAS", 8],
    ["Molotov", "MOLOTOV", 8],
    ["Rocket", "ROCKET", 8],
    ["Homing rocket", "ROCKET_HS", 4],
    ["Free-fall bomb", "FREEFALL_BOMB", 4],
    ["Pistol", "PISTOL", 30],
    ["Silenced pistol", "PISTOL_SILENCED", 10],
    ["Desert Eagle", "DESERT_EAGLE", 10],
    ["Shotgun", "SHOTGUN", 15],
    ["Sawed-off shotgun", "SAWNOFF", 10],
    ["Combat shotgun", "SPAS12", 10],
    ["Micro Uzi", "MICRO_UZI", 60],
    ["MP5", "MP5", 60],
    ["AK-47", "AK47", 80],
    ["M4", "M4", 80],
    ["Tec-9", "TEC9", 60],
    ["Country rifle", "COUNTRYRIFLE", 20],
    ["Sniper rifle", "SNIPERRIFLE", 10],
    ["Rocket launcher", "RLAUNCHER", 4],
    ["Homing launcher", "RLAUNCHER_HS", 3],
    ["Flamethrower", "FTHROWER", 100],
    ["Minigun", "MINIGUN", 500],
    ["Satchel charge", "SATCHEL_CHARGE", 5],
    ["Detonator", "DETONATOR", 1],
    ["Spray can", "SPRAYCAN", 500],
    ["Fire extinguisher", "EXTINGUISHER", 500],
    ["Camera", "CAMERA", 36],
    ["Night vision", "NIGHTVISION", 0],
    ["Thermal goggles", "INFRARED", 0],
    ["Parachute", "PARACHUTE", 1],
    ["End of weapon range"],
    ["Armor"],
    ["Rammed by car"],
    ["Run over by car"],
    ["Explosion"],
    ["Drive-by Uzi"],
    ["Drowning"],
    ["Fall"],
    ["Unidentified damage"],
    ["Any melee weapon"],
    ["Any weapon"],
    ["Flare"],
];

export const propertyTextKeys = ["FESZ_CA", "PROP_3", "PROP_4"] as const;

export const pickupTypes = [
    "Unused", "In shop", "On street", "Once", "Once with timeout", "Once with slow timeout",
    "Collectable", "Shop out of stock", "Money", "Inactive mine", "Armed mine", "Inactive nautical mine",
    "Armed nautical mine", "Floating package", "Package afloat", "On street slow", "Asset revenue",
    "Locked property", "Property for sale", "Persistent money", "Snapshot", "Two-player", "Once for mission",
];
export const weather = [
    "Extra sunny LA", "Sunny LA", "Extra sunny smog LA", "Sunny smog LA", "Cloudy LA", "Sunny SF",
    "Extra sunny SF", "Cloudy SF", "Rainy SF", "Foggy SF", "Sunny Las Venturas", "Extra sunny Las Venturas",
    "Cloudy Las Venturas", "Extra sunny countryside", "Sunny countryside", "Cloudy countryside",
    "Rainy countryside", "Extra sunny desert", "Sunny desert", "Sandstorm", "Underwater",
    "Extra colors 1", "Extra colors 2",
];
export const garageTypes: Readonly<Record<number, string>> = {
    0: "Invalid garage", 1: "Target vehicle only", 2: "Timed bomb shop", 3: "Ignition bomb shop",
    4: "Remote bomb shop", 5: "Pay 'n' Spray", 14: "Target vehicle with player freeze",
    15: "Script-only open", 16: "Ganton safehouse", 17: "Santa Maria safehouse",
    18: "Rockshore safehouse", 19: "Script controlled", 20: "Stays open with vehicle inside",
    21: "Closes permanently with vehicle inside", 23: "Script open, freeze while closing",
    24: "Fort Carson safehouse", 25: "Verdant Meadows safehouse", 26: "Dillimore safehouse",
    27: "Prickle Pine safehouse", 28: "Whitewood safehouse", 29: "Palomino Creek safehouse",
    30: "Redsands West safehouse", 31: "El Corona safehouse", 32: "Mulholland safehouse",
    33: "Los Santos impound", 34: "San Fierro impound", 35: "Las Venturas impound",
    36: "Loco Low Co.", 37: "Wheel Arch Angels", 38: "TransFender", 39: "Calton Heights safehouse",
    40: "Paradiso safehouse", 41: "Doherty safehouse", 42: "Hashbury safehouse",
    43: "Burglary garage", 44: "AT-400 hangar", 45: "Abandoned airport hangar",
};
export const populationTypes = [
    "Business", "Desert", "Entertainment", "Countryside", "Rich residential", "Average residential",
    "Poor residential", "Gangland", "Beach", "Shopping", "Park", "Industry", "Busy entertainment",
    "Busy shopping", "Posh shopping", "Secluded rich residential", "Airport", "Golf club",
    "Out-of-town factory", "Runway",
];

export const radarSprites = [
    "None", "White", "Centre", "Map Here", "North", "Airyard", "Ammugun",
    "Barbers", "Bigsmoke", "Boatyard", "Burgershot", "Bulldozer", "Catalinapink", "Cesarviapando",
    "Chicken", "Cj", "Crash1", "Diner", "Emmetgun", "Enemyattack", "Fire",
    "Girlfriend", "Hostpital", "Logosyndicate", "Maddog", "Mafiacasino", "Mcstrap", "Modgarage",
    "Ogloc", "Pizza", "Police", "Propertyg", "Propertyr", "Race", "Ryder",
    "Savegame", "School", "Qmark", "Sweet", "Tattoo", "Thetruth", "Waypoint",
    "Torenoranch", "Triads", "Triadscasino", "Tshirt", "Woozie", "Zero", "Datedisco",
    "Datedrink", "Datefood", "Truck", "Cash", "Flag", "Gym", "Impound",
    "Light", "Runway", "Gangb", "Gangp", "Gangy", "Gangn", "Gangg",
    "Spray", "Toreno",
];
