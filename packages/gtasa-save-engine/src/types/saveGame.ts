export interface Vec2 {
    x: number;
    y: number;
}

export interface Vec3 {
    x: number;
    y: number;
    z: number;
}

export type ParsedPrimitive = number | boolean | string;

export type ParsedFlags = Record<string, boolean>;

export interface ParsedStruct {
    [key: string]: ParsedValue;
}

export type ParsedValue =
    | ParsedPrimitive
    | Vec2
    | Vec3
    | ParsedFlags
    | ParsedStruct
    | ParsedValue[];

export interface CarFlags {
    bulletproof: boolean;
    fireproof: boolean;
    explosionProof: boolean;
    collisionProof: boolean;
    meleeProof: boolean;
    bassBoost: boolean;
    hydraulics: boolean;
    nitrousFlag: boolean;
}

export interface DoorFlags {
    isDoorOpen: boolean;
    usedModShop: boolean;
    inactiveDoor: boolean;
    usedPayNSpray: boolean;
    smallDoor: boolean;
    upAndInDoor: boolean;
    cameraFollowsPlayer: boolean;
    isDoorClosed: boolean;
    girlfriendPnS: boolean;
}

export interface StoredCar {
    coords: Vec3;
    handlingFlags: number;
    carFlags: CarFlags;
    unknown1: number;
    modelId: number;
    mods: number[];
    colors: number[];
    radioStation: number;
    variation: number[];
    bombType: number;
    paintjob: number;
    nitrousCount: number;
    vectorRotation: number[];
}

export interface SaveGarage {
    garageType: number;
    doorFlags: DoorFlags;
    llX: number;
    llY: number;
    zFloor: number;
    forwardDir: Vec2;
    rightDir: Vec2;
    zCeiling: number;
    width: number;
    depth: number;
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
    doorState: number;
    doorTimer: number;
    garageName: string;
    originalType: number;
}

export interface Block00_SimpleVars {
    versionId: number;
    saveName: string;
    currentMissionPack: number;
    currentTown: number;
    cameraCoords: Vec3;
    minuteLength: number;
    weatherTimer: number;
    month: number;
    day: number;
    hour: number;
    minute: number;
    weekday: number;
    monthCopy: number;
    dayCopy: number;
    hourCopy: number;
    minuteCopy: number;
    timeCopyFlag: boolean;
    padMode: number;
    hasEverCheated: boolean;
    globalTimer: number;
    gameSpeed: number;
    frameDeltaTime: number;
    tickTime: number;
    framesProcessed: number;
    previousWeatherId: number;
    currentWeatherId: number;
    forcedWeatherId: number;
    weatherInterpolation: number;
    weatherTypeInList: number;
    rainAmount: number;
    vehicleCameraView: number;
    onfootCameraView: number;
    currentInterior: number;
    invertLook: boolean;
    extraColorId: number;
    extraColorToggle: number;
    extraColorInterpolation: number;
    extraColorWeatherId: number;
    currentWaterConfig: number;
    riotModeFlag: boolean;
    riotUnknownFlag: boolean;
    maxWantedLevel: number;
    maxChaos: number;
    isFrenchLanguage: boolean;
    isGermanGame: boolean;
    censorFlag: boolean;
    _unknownGap6: string;
    cinematicCameraHelpLeft: number;
    sysYear: number;
    sysMonth: number;
    sysDayOfWeek: number;
    sysDay: number;
    sysHour: number;
    sysMinute: number;
    sysSecond: number;
    sysMilliseconds: number;
    playerTargetMarkerHandle: number;
    vehicleStealingHelpShown: boolean;
    allTaxisHaveNitro: boolean;
    prostitutesPayYou: boolean;
}

export interface Block03_Garages {
    numberOfGarages: number;
    freeBombs: number;
    freeResprays: number;
    respraysDisabled: boolean;
    carsCollected: number;
    bankVansCollected: number;
    policeCarsCollected: number;
    carTypesCollected: number[];
    lastGarageHelpTime: number;
    storedCars: StoredCar[][];
    garages: SaveGarage[];
}

export interface DummyBlock {
    rawScriptData?: string;
    rawPlayerData?: string;
}

export interface GtaSave {
    simpleVars: Block00_SimpleVars;
    scripts_dummy: DummyBlock;
    playerPed_dummy: DummyBlock;
    garages: Block03_Garages;
    [blockId: string]: unknown;
}
