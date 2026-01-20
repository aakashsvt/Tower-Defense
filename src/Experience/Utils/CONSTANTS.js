export const TOWER_TYPES = {
    WIZARD: 'wizard',
    CANNON: 'cannon',
    ARCHER: 'archer',
    FREEZE: 'freeze',
}

export const ENEMY_TYPES = {
    GAURDAMON: 'gaurdamon',
    GOBLIMON: 'goblimon',
    RED_PANTHER: 'redPanther',
}

export const BlockType = {
    PATH: 'path',
    TOWER: 'tower',
    TREE: 'tree',
    STONE: 'stone',
    CASTLE: 'castle',
    HOUSE: 'house',
}

export function angleDelta(a, b) {
    return ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
}