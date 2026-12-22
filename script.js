// SC Combat Analyzer
//
// Two parties, left (blue) and right (red), each with a weapon and a ship. The page
// refers to each by its ship's name (see partyLabel).
// Each party's column shows its own ship dodging the OTHER party's weapon at
// the shared distance: the ship starts on the aim point and accelerates side,
// up or forward for as long as the projectile takes to arrive.

// ---------------------------------------------------------------------------
// Presets and slider definitions
// ---------------------------------------------------------------------------

// sprayAngle: the game's spread value in degrees, taken as the full width of the
// cone (an in-game test at 500 m fitted this, not the center-to-edge angle).
const weaponPresets = {
    weapon1: { name: 'CF337', speed: 1480, sprayAngle: 0.6 },
    weapon2: { name: 'NDB30', speed: 1258, sprayAngle: 0.55 },
    m5a: { name: 'M5A', speed: 1184, sprayAngle: 0.4 },
};

// The L21's own guns, offered instead of the list above while it is selected.
const l21WeaponPresets = {
    relentless: { name: 'Relentless', speed: 1296, sprayAngle: 0.6 },
    axiom: { name: 'Axiom', speed: 1440, sprayAngle: 0.55 },
};

// The Perseus adds its turret cannons to the usual list.
const perseusWeaponPresets = {
    ...weaponPresets,
    medusa: { name: 'Medusa', speed: 1016, sprayAngle: 0.25 },
};

// acceleration: the G used when a preset has no per-direction figures.
// g: per-direction thruster acceleration in G at full boost. measured: true means read in
// game; otherwise predicted from the game's p4k data (thrust of the thrusters that can push
// that way, swivels included, x scale x boost / mass with the default loadout).
// boost: the boost multiplier included in each g; divided out when Boost is off
// rates: maximum pitch / yaw / roll rates in degrees per second without boost, from the game's
// flight controller; rateBoost: their boost multiplier (one number for all three, or per axis).
// model: id of an extracted silhouette in ships/models/<id>.js, used as its hitbox.
// weapons: the ship's own weapon list, if it can't use the usual weaponPresets.
const shipPresets = {
    gladius: { name: 'Aegis Gladius', acceleration: 13.4, g: { forward: 21.1, up: 13.4, side: 12.9 }, boost: { forward: 1.55, up: 1.35, side: 1.3 }, rates: { pitch: 68, yaw: 52, roll: 200 }, rateBoost: 1.2, measured: true, model: 'gladius' },
    sabre: { name: 'Aegis Sabre', acceleration: 11.6, g: { forward: 19.0, up: 11.6, side: 11.7 }, boost: { forward: 1.55, up: 1.35, side: 1.35 }, rates: { pitch: 62, yaw: 48, roll: 160 }, rateBoost: 1.2, model: 'sabre' },
    "sabre-firebird": { name: 'Aegis Sabre Firebird', acceleration: 7.9, g: { forward: 25.4, up: 7.9, side: 6.7 }, boost: { forward: 1.7, up: 1.35, side: 1.35 }, rates: { pitch: 49, yaw: 41, roll: 160 }, rateBoost: 1.2, model: 'sabre-firebird' },
    "sabre-raven": { name: 'Aegis Sabre Raven EX', acceleration: 8.8, g: { forward: 31.6, up: 8.8, side: 10.5 }, boost: { forward: 1.65, up: 1.35, side: 1.35 }, rates: { pitch: 56, yaw: 45, roll: 160 }, rateBoost: 1.2, model: 'sabre-raven' },
    "vanguard-harbinger": { name: 'Aegis Vanguard Harbinger', acceleration: 9.0, g: { forward: 14.3, up: 9.0, side: 8.7 }, boost: { forward: 1.5, up: 1.4, side: 1.35 }, rates: { pitch: 41, yaw: 35, roll: 120 }, rateBoost: 1.2, model: 'vanguard-harbinger' },
    "vanguard-sentinel": { name: 'Aegis Vanguard Sentinel', acceleration: 8.7, g: { forward: 14.0, up: 8.7, side: 8.4 }, boost: { forward: 1.5, up: 1.4, side: 1.35 }, rates: { pitch: 44, yaw: 39, roll: 126 }, rateBoost: 1.2, model: 'vanguard-sentinel' },
    "vanguard-warden": { name: 'Aegis Vanguard Warden', acceleration: 9.2, g: { forward: 14.7, up: 9.2, side: 8.9 }, boost: { forward: 1.5, up: 1.4, side: 1.35 }, rates: { pitch: 44, yaw: 38, roll: 124 }, rateBoost: 1.2, model: 'vanguard-warden' },
    arrow: { name: 'Anvil Arrow', acceleration: 14.6, g: { forward: 20.9, up: 14.6, side: 14.0 }, boost: { forward: 1.55, up: 1.35, side: 1.3 }, rates: { pitch: 75, yaw: 57, roll: 205 }, rateBoost: 1.2, measured: true, model: 'arrow' },
    hornet: { name: 'Anvil F7A Hornet Mk II', acceleration: 10.3, g: { forward: 16.6, up: 10.3, side: 9.9 }, boost: { forward: 1.55, up: 1.36, side: 1.36 }, rates: { pitch: 50, yaw: 40, roll: 143 }, rateBoost: 1.2, measured: true, model: 'f7a-mk2' },
    "f7c-mk2": { name: 'Anvil F7C Hornet Mk II', acceleration: 10.8, g: { forward: 17.7, up: 10.8, side: 10.5 }, boost: { forward: 1.55, up: 1.35, side: 1.35 }, rates: { pitch: 52, yaw: 43, roll: 148 }, rateBoost: 1.2, model: 'f7c-mk2' },
    "f7cm-mk2": { name: 'Anvil F7C-M Super Hornet Mk II', acceleration: 9.5, g: { forward: 15.5, up: 9.5, side: 9.2 }, boost: { forward: 1.55, up: 1.35, side: 1.35 }, rates: { pitch: 50, yaw: 40, roll: 140 }, rateBoost: 1.2, model: 'f7cm-mk2' },
    "f7cs-mk2": { name: 'Anvil F7C-S Hornet Ghost Mk II', acceleration: 11.4, g: { forward: 17.9, up: 11.4, side: 11.1 }, boost: { forward: 1.55, up: 1.35, side: 1.35 }, rates: { pitch: 51, yaw: 42, roll: 147 }, rateBoost: 1.2, model: 'f7cs-mk2' },
    f8c: { name: 'Anvil F8C Lightning', acceleration: 9.0, g: { forward: 16.5, up: 9.0, side: 8.6 }, boost: { forward: 1.5, up: 1.41, side: 1.34 }, rates: { pitch: 42, yaw: 37, roll: 150 }, rateBoost: 1.2, measured: true, model: 'f8c' },
    hawk: { name: 'Anvil Hawk', acceleration: 12.9, g: { forward: 19.5, up: 12.9, side: 12.4 }, boost: { forward: 1.55, up: 1.35, side: 1.3 }, rates: { pitch: 63, yaw: 52, roll: 190 }, rateBoost: 1.2, model: 'hawk' },
    hurricane: { name: 'Anvil Hurricane', acceleration: 9.9, g: { forward: 15.3, up: 9.9, side: 9.8 }, boost: { forward: 1.55, up: 1.34, side: 1.33 }, rates: { pitch: 46, yaw: 37, roll: 130 }, rateBoost: 1.2, model: 'hurricane' },
    paladin: { name: 'Anvil Paladin', acceleration: 3.0, g: { forward: 6.9, up: 3.0, side: 3.4 }, boost: { forward: 1.5, up: 1.2, side: 1.35 }, rates: { pitch: 23, yaw: 19, roll: 45 }, rateBoost: 1.2, model: 'paladin' },
    "khartu-al": { name: 'Aopoa Khartu-al', acceleration: 16.8, g: { forward: 16.8, up: 16.8, side: 16.8 }, boost: { forward: 1.4, up: 1.4, side: 1.4 }, rates: { pitch: 67, yaw: 67, roll: 210 }, rateBoost: 1.2, measured: true, model: 'khartu-al' },
    santokyai: { name: "Aopoa San'tok.yāi", acceleration: 13.5, g: { forward: 18.6, up: 13.5, side: 16.6 }, boost: { forward: 1.55, up: 1.35, side: 1.35 }, rates: { pitch: 58, yaw: 58, roll: 160 }, rateBoost: 1.2, measured: true, model: 'santokyai' },
    defender: { name: 'Banu Defender', acceleration: 11.4, g: { forward: 17.7, up: 11.4, side: 11.4 }, boost: { forward: 1.55, up: 1.35, side: 1.35 }, rates: { pitch: 61, yaw: 61, roll: 170 }, rateBoost: 1.2, model: 'defender' },
    "mustang-delta": { name: 'C.O. Mustang Delta', acceleration: 10.5, g: { forward: 21.1, up: 10.5, side: 9.5 }, boost: { forward: 1.55, up: 1.35, side: 1.3 }, rates: { pitch: 69, yaw: 52, roll: 202 }, rateBoost: 1.2, model: 'mustang-delta' },
    "ares-inferno": { name: 'Crusader Ares Star Fighter Inferno', acceleration: 5.8, g: { forward: 11.3, up: 5.8, side: 7.4 }, boost: { forward: 1.3, up: 1.3, side: 1.35 }, rates: { pitch: 36, yaw: 36, roll: 105 }, rateBoost: 1.2, model: 'ares-inferno' },
    "ares-ion": { name: 'Crusader Ares Star Fighter Ion', acceleration: 5.8, g: { forward: 11.3, up: 5.8, side: 7.4 }, boost: { forward: 1.3, up: 1.3, side: 1.35 }, rates: { pitch: 36, yaw: 36, roll: 105 }, rateBoost: 1.2, model: 'ares-ion' },
    buccaneer: { name: 'Drake Buccaneer', acceleration: 8.1, g: { forward: 25.5, up: 8.1, side: 5.9 }, boost: { forward: 1.7, up: 1.35, side: 1.34 }, rates: { pitch: 49, yaw: 42, roll: 155 }, rateBoost: 1.2, measured: true, model: 'buccaneer' },
    marauder: { name: 'Drake Marauder', acceleration: 9.3, g: { forward: 18.9, up: 9.3, side: 9.3 }, boost: { forward: 1.55, up: 1.35, side: 1.35 }, rates: { pitch: 52, yaw: 40, roll: 160 }, rateBoost: 1.2, measured: true, model: 'marauder' },
    pitbull: { name: 'Drake Pitbull', acceleration: 14.1, g: { forward: 22.4, up: 14.1, side: 13.6 }, boost: { forward: 1.55, up: 1.35, side: 1.3 }, rates: { pitch: 77, yaw: 62, roll: 220 }, rateBoost: 1.2, model: 'pitbull' },
    blade: { name: 'Esperia Blade', acceleration: 13.1, g: { forward: 19.6, up: 13.1, side: 12.6 }, boost: { forward: 1.55, up: 1.35, side: 1.3 }, rates: { pitch: 70, yaw: 52, roll: 195 }, rateBoost: 1.2, model: 'blade' },
    glaive: { name: 'Esperia Glaive', acceleration: 11.5, g: { forward: 18.4, up: 11.5, side: 11.4 }, boost: { forward: 1.55, up: 1.35, side: 1.35 }, rates: { pitch: 60, yaw: 43, roll: 155 }, rateBoost: 1.2, model: 'glaive' },
    stinger: { name: 'Esperia Stinger', acceleration: 6.1, g: { forward: 10.5, up: 6.1, side: 5.9 }, boost: { forward: 1.5, up: 1.4, side: 1.35 }, rates: { pitch: 34, yaw: 28, roll: 95 }, rateBoost: 1.2, model: 'stinger' },
    talon: { name: 'Esperia Talon', acceleration: 13.9, g: { forward: 19.6, up: 13.9, side: 23.8 }, boost: { forward: 1.55, up: 1.35, side: 1.3 }, rates: { pitch: 68, yaw: 54, roll: 195 }, rateBoost: 1.2, model: 'talon' },
    basher: { name: "Grey's Basher", acceleration: 13.9, g: { forward: 22.2, up: 13.9, side: 13.4 }, boost: { forward: 1.55, up: 1.35, side: 1.3 }, rates: { pitch: 67, yaw: 50, roll: 205 }, rateBoost: 1.2, model: 'basher' },
    shiv: { name: "Grey's Shiv", acceleration: 9.1, g: { forward: 15.7, up: 9.1, side: 8.7 }, boost: { forward: 1.5, up: 1.4, side: 1.35 }, rates: { pitch: 50, yaw: 42, roll: 137 }, rateBoost: 1.2, model: 'shiv' },
    l21: { name: 'Kruger L-21 Wolf', acceleration: 13.6, g: { forward: 20.9, up: 13.6, side: 13.1 }, boost: { forward: 1.4, up: 1.4, side: 1.35 }, rates: { pitch: 72, yaw: 52, roll: 210 }, rateBoost: 1.2, measured: true, model: 'l21', weapons: l21WeaponPresets },
    l22: { name: 'Kruger L-22 Alpha Wolf', acceleration: 14.2, g: { forward: 19.4, up: 14.2, side: 13.7 }, boost: { forward: 1.4, up: 1.4, side: 1.35 }, rates: { pitch: 74, yaw: 54, roll: 210 }, rateBoost: 1.2, model: 'l22' },
    p52: { name: 'Kruger P-52 Merlin', acceleration: 7.4, g: { forward: 24.9, up: 7.4, side: 7.4 }, boost: { forward: 1.65, up: 1.35, side: 1.35 }, rates: { pitch: 58, yaw: 50, roll: 200 }, rateBoost: 1.2, model: 'p52' },
    s65: { name: 'Kruger S-65 Stingray', acceleration: 10.0, g: { forward: 16.2, up: 10.0, side: 10.0 }, boost: { forward: 1.55, up: 1.35, side: 1.35 }, rates: { pitch: 55, yaw: 42, roll: 185 }, rateBoost: 1.2, model: 's65' },
    fury: { name: 'Mirai Fury', acceleration: 14.0, g: { forward: 20.2, up: 14.0, side: 13.0 }, boost: { forward: 1.55, up: 1.3, side: 1.3 }, rates: { pitch: 69, yaw: 69, roll: 215 }, rateBoost: 1.2, measured: true, model: 'fury' },
    "fury-mx": { name: 'Mirai Fury MX', acceleration: 15.0, g: { forward: 20.1, up: 15.0, side: 21.7 }, boost: { forward: 1.55, up: 1.3, side: 1.3 }, rates: { pitch: 69, yaw: 69, roll: 215 }, rateBoost: 1.2, model: 'fury-mx' },
    guardian: { name: 'Mirai Guardian', acceleration: 12.0, g: { forward: 15.3, up: 12.0, side: 12.7 }, boost: { forward: 1.5, up: 1.4, side: 1.35 }, rates: { pitch: 45, yaw: 45, roll: 130 }, rateBoost: 1.2, model: 'guardian' },
    "guardian-mx": { name: 'Mirai Guardian MX', acceleration: 9.5, g: { forward: 13.6, up: 9.5, side: 9.2 }, boost: { forward: 1.49, up: 1.4, side: 1.35 }, rates: { pitch: 39, yaw: 39, roll: 120 }, rateBoost: 1.2, measured: true, model: 'guardian-mx' },
    "guardian-qi": { name: 'Mirai Guardian QI', acceleration: 11.9, g: { forward: 15.3, up: 11.9, side: 12.6 }, boost: { forward: 1.5, up: 1.4, side: 1.35 }, rates: { pitch: 42, yaw: 42, roll: 125 }, rateBoost: 1.2, model: 'guardian' },
    "razor-ex": { name: 'Mirai Razor EX', acceleration: 9.2, g: { forward: 26.6, up: 9.2, side: 9.2 }, boost: { forward: 1.65, up: 1.35, side: 1.35 }, rates: { pitch: 59, yaw: 52, roll: 205 }, rateBoost: 1.2, model: 'razor-ex' },
    "reliant-tana": { name: 'MISC Reliant Tana', acceleration: 17.9, g: { forward: 10.2, up: 17.9, side: 10.9 }, boost: { forward: 1.55, up: 1.35, side: 1.33 }, rates: { pitch: 58, yaw: 45, roll: 155 }, rateBoost: 1.2, model: 'reliant-tana' },
    "125a": { name: 'Origin 125a', acceleration: 9.1, g: { forward: 20.9, up: 9.1, side: 8.8 }, boost: { forward: 1.55, up: 1.35, side: 1.3 }, rates: { pitch: 65, yaw: 52, roll: 150 }, rateBoost: 1.2, model: '125a' },
    m60: { name: 'Origin M60', acceleration: 7.4, g: { forward: 30.5, up: 7.4, side: 7.4 }, boost: { forward: 1.65, up: 1.35, side: 1.35 }, rates: { pitch: 55, yaw: 55, roll: 200 }, rateBoost: 1.2, measured: true, model: 'm60' },
    m80: { name: 'Origin M80', acceleration: 6.2, g: { forward: 23.6, up: 6.2, side: 6.1 }, boost: { forward: 1.65, up: 1.41, side: 1.36 }, rates: { pitch: 38, yaw: 30, roll: 150 }, rateBoost: 1.2, measured: true, model: 'm80' },
    "aurora-mk2": { name: 'RSI Aurora Mk II', acceleration: 16.0, g: { forward: 21.0, up: 16.0, side: 14.2 }, boost: { forward: 1.65, up: 1.4, side: 1.35 }, rates: { pitch: 58, yaw: 52, roll: 140 }, rateBoost: 1.2, model: 'aurora-mk2' },
    meteor: { name: 'RSI Meteor', acceleration: 8.2, g: { forward: 26.0, up: 8.2, side: 6.2 }, boost: { forward: 1.67, up: 1.35, side: 1.35 }, rates: { pitch: 46, yaw: 38, roll: 155 }, rateBoost: 1.2, model: 'meteor' },
    perseus: { name: 'RSI Perseus', acceleration: 3.0, g: { forward: 8.3, up: 3.0, side: 2.7 }, boost: { forward: 1.5, up: 1.2, side: 1.35 }, rates: { pitch: 15, yaw: 15, roll: 25 }, rateBoost: { pitch: 1.5, yaw: 1.5, roll: 2 }, model: 'perseus', weapons: perseusWeaponPresets },
    scorpius: { name: 'RSI Scorpius', acceleration: 6.8, g: { forward: 28.2, up: 6.8, side: 10.6 }, boost: { forward: 1.65, up: 1.4, side: 1.35 }, rates: { pitch: 42, yaw: 34, roll: 145 }, rateBoost: 1.2, model: 'scorpius' },
    "scorpius-antares": { name: 'RSI Scorpius Antares', acceleration: 6.6, g: { forward: 27.4, up: 6.6, side: 10.3 }, boost: { forward: 1.65, up: 1.4, side: 1.35 }, rates: { pitch: 42, yaw: 34, roll: 145 }, rateBoost: 1.2, model: 'scorpius-antares' },
    skylark: { name: 'RSI Skylark', acceleration: 13.0, g: { forward: 20.9, up: 13.0, side: 13.0 }, boost: { forward: 1.55, up: 1.3, side: 1.3 }, rates: { pitch: 70, yaw: 58, roll: 212 }, rateBoost: 1.2, measured: true, model: 'skylark' },
};

// Suggested g values (full boost), used instead of each ship's own while "Use
// rebalanced G values" is on.
//  - forward: every ship except gunships, squeezed in proportion from the game's
//    16.3-29.3 G range into 19-24 G.
//  - up, side: match the evasion of an Arrow hitbox with 14.6 G up and 14 G side
//    against a CF337 at 500 m, with side capped at up. The interceptors (M60, M80,
//    Buccaneer) go halfway there from their own values.
// Ships not listed don't change.
const rebalancedG = {
    m60: { forward: 24.0, up: 10.6, side: 9.6 },
    skylark: { forward: 20.6, up: 14.2, side: 8.5 },
    arrow: { forward: 20.5, up: 14.6, side: 14.0 },
    l21: { forward: 20.7, up: 16.2, side: 13.4 },
    buccaneer: { forward: 22.3, up: 11.5, side: 10.5 },
    hornet: { forward: 19.5, up: 16.1, side: 16.1 },
    f8c: { forward: 19.0, up: 15.8, side: 15.8 },
    m80: { forward: 21.7, up: 10.8, side: 10.8 },
};
const rebalanceBox = document.getElementById('rebalanceBox');

// Sliders in each party's collapsed "Weapon stats" / "Ship stats" sections.
// spraySigmas: the spray circle's edge in standard deviations of a normal
// spread, which is cut off at the circle (no round lands outside it).
const WEAPON_SLIDERS = [
    { key: 'speed', label: 'Projectile Speed', unit: ' m/s', min: 1, max: 3000, step: 1, value: 1800, digits: 0 },
    { key: 'sprayAngle', label: 'Spray Angle', unit: '° (full width)', min: 0, max: 3, step: 0.01, value: 0.6, digits: 2 },
    { key: 'spraySigmas', label: 'Spray circle edge at', unit: 'σ of a normal spread (none land outside)', min: 1, max: 4, step: 0.1, value: 2, digits: 1 },
];
const SHIP_SLIDERS = [
    { key: 'sideG', label: 'Side Acceleration', unit: 'G', min: 0, max: 30, step: 0.1, value: 10, digits: 1 },
    { key: 'upG', label: 'Up Acceleration', unit: 'G', min: 0, max: 30, step: 0.1, value: 10, digits: 1 },
    { key: 'forwardG', label: 'Forward Acceleration', unit: 'G', min: 0, max: 40, step: 0.1, value: 10, digits: 1 },
    { key: 'pitchRate', label: 'Pitch Rate', unit: '°/s', min: 0, max: 150, step: 1, value: 60, digits: 0 },
    { key: 'yawRate', label: 'Yaw Rate', unit: '°/s', min: 0, max: 150, step: 1, value: 50, digits: 0 },
    { key: 'rollRate', label: 'Roll Rate', unit: '°/s', min: 0, max: 300, step: 1, value: 180, digits: 0 },
];
const ALL_SLIDERS = [...WEAPON_SLIDERS, ...SHIP_SLIDERS];

// The two parties. fill = RGB of their ship renders; defaults = the weapon and
// ship presets selected when the page loads.
const parties = [
    { key: 'pilot', title: 'Pilot', fill: [0, 123, 255], stroke: '#3d8bfd',
        defaults: { weapon: 'weapon1', ship: 'gladius' } },
    { key: 'opponent', title: 'Opponent', fill: [220, 53, 69], stroke: '#dc3545',
        defaults: { weapon: 'weapon1', ship: 'arrow' } },
];
const otherParty = (party) => parties[parties[0] === party ? 1 : 0];

let distanceMeters = parseFloat(document.getElementById('distanceSlider').value);

// ---------------------------------------------------------------------------
// View: zoom / pan per canvas
// ---------------------------------------------------------------------------

// Conversion at zoom 1: 30px = 1 meter
const PIXELS_PER_METER = 30;
const MIN_ZOOM = 0.05;
const MAX_ZOOM = 50;

function updateViewCenter(v) {
    v.centerX = v.baseCenterX + v.panX;
    v.centerY = v.baseCenterY + v.panY;
}

function resizeCanvas(party) {
    const { canvas, view } = party;
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.max(100, Math.floor(rect.width));
    canvas.height = Math.max(100, Math.floor(rect.height));
    view.baseCenterX = canvas.width / 2;
    view.baseCenterY = canvas.height / 2;
    updateViewCenter(view);
}
function resizeCanvases() {
    parties.forEach(resizeCanvas);
    redraw(parties[0], true);
}

// ---------------------------------------------------------------------------
// Ship model silhouettes (see tools/extract_ship.py and ships/models/)
// ---------------------------------------------------------------------------

// Each ship's silhouette is its own file, ships/models/<id>.js, loaded with a
// <script> tag (not fetch, so the page also works opened from disk) the first
// time the ship is picked. The file adds itself to window.SHIP_MODELS.
window.SHIP_MODELS = window.SHIP_MODELS || {};
const shipModelLoads = new Map();
function loadShipModel(id) {
    if (!shipModelLoads.has(id)) {
        shipModelLoads.set(id, new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = `ships/models/${encodeURIComponent(id)}.js`;
            script.onload = () => {
                if (window.SHIP_MODELS[id]) resolve(window.SHIP_MODELS[id]);
                else reject(new Error(`ships/models/${id}.js did not define model ${id}`));
            };
            script.onerror = () => {
                shipModelLoads.delete(id); // allow a retry on the next pick
                script.remove();
                reject(new Error(`could not load ships/models/${id}.js`));
            };
            document.head.appendChild(script);
        }));
    }
    return shipModelLoads.get(id);
}

// A model has a front view (seen from the nose) and side and top views (both
// nose to the right), each tinted in the party's colour.
function prepareShipModel(raw, fill) {
    return {
        ...raw,
        front: prepareShipView(raw.views.front, raw.res, fill),
        side: prepareShipView(raw.views.side, raw.res, fill),
        top: prepareShipView(raw.views.top, raw.res, fill),
    };
}

// Turn one view's run-length mask into what drawing and hit testing need:
// a tinted bitmap and the filled cell centres (metres, y up) relative to the
// middle of the silhouette's bounding box, which is the aim point.
function prepareShipView(raw, res, fill) {
    const { cols, rows, runs } = raw;
    const widthM = cols * res;
    const heightM = rows * res;
    const filled = [];
    const spans = []; // filled runs, for the ribbons: left x, right x, row middle y
    const mask = new Uint8Array(cols * rows);
    for (let y = 0; y < rows; y++) {
        let x = 0;
        let on = false;
        for (const n of runs[y]) {
            if (on && n) {
                spans.push(x * res - widthM / 2, (x + n) * res - widthM / 2, heightM / 2 - (y + 0.5) * res);
                for (let i = x; i < x + n; i++) {
                    mask[y * cols + i] = 1;
                    filled.push((i + 0.5) * res - widthM / 2, heightM / 2 - (y + 0.5) * res);
                }
            }
            x += n;
            on = !on;
        }
    }
    const image = document.createElement('canvas');
    image.width = cols;
    image.height = rows;
    const g = image.getContext('2d');
    const img = g.createImageData(cols, rows);
    for (let i = 0; i < mask.length; i++) {
        if (!mask[i]) continue;
        // Edge cells (an empty 4-neighbour) are drawn solid as an outline.
        const x = i % cols, y = (i - x) / cols;
        const edge = x === 0 || y === 0 || x === cols - 1 || y === rows - 1 ||
            !mask[i - 1] || !mask[i + 1] || !mask[i - cols] || !mask[i + cols];
        img.data.set([fill[0], fill[1], fill[2], edge ? 255 : 90], i * 4);
    }
    g.putImageData(img, 0, 0);
    return { res, widthM, heightM, cells: new Float32Array(filled), spans: new Float32Array(spans), image };
}

// Draw a view's silhouette centred on (x, y) in canvas pixels.
function drawShipImage(party, view, x, y) {
    const { ctx } = party;
    const ppm = party.view.pixelsPerMeter;
    const w = view.widthM * ppm;
    const h = view.heightM * ppm;
    ctx.save();
    // Crisp cells when zoomed in past one cell per pixel, smooth when zoomed out.
    ctx.imageSmoothingEnabled = view.res * ppm < 1;
    ctx.drawImage(view.image, x - w / 2, y - h / 2, w, h);
    ctx.restore();
}

// Nearest point of the moved silhouette to the aim point (the spray centre),
// for a displacement (dx, dy) in metres, y up.
function nearestShipPoint(view, dx, dy) {
    const cells = view.cells;
    let best = Infinity, bx = 0, by = 0;
    for (let i = 0; i < cells.length; i += 2) {
        const x = cells[i] + dx, y = cells[i + 1] + dy;
        const d = x * x + y * y;
        if (d < best) { best = d; bx = x; by = y; }
    }
    // Cells are res wide: measure to the cell's near edge, not its centre.
    const dist = Math.max(0, Math.sqrt(best) - view.res * Math.SQRT1_2);
    return { dist, x: bx, y: by };
}

// ---------------------------------------------------------------------------
// Hit probability with a normally distributed spray
// ---------------------------------------------------------------------------
//
// Rounds land around the aim point with a circular 2D normal distribution
// whose standard deviation sigma is the spray radius / spraySigmas, cut off
// at the spray circle: no round lands outside it, and the distribution inside
// is scaled up to still total 100%. The hit chance is the share of that
// distribution falling on the hitbox, summed over the hitbox's square cells:
//  - cells wholly inside the spray circle: integrated exactly with erf (so it
//    stays right even when sigma is smaller than a cell)
//  - cells wholly outside: nothing
//  - cells crossing the circle's edge: an 8x8 grid of samples inside the cell

// Error function, Abramowitz & Stegun 7.1.26 (max error 1.5e-7).
function erf(x) {
    const sign = x < 0 ? -1 : 1;
    x = Math.abs(x);
    const t = 1 / (1 + 0.3275911 * x);
    const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t
        - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
    return sign * y;
}

// Share of a 1D normal(0, sigma) between a and b.
function normalMass(a, b, sigma) {
    const k = 1 / (sigma * Math.SQRT2);
    return 0.5 * (erf(b * k) - erf(a * k));
}

// Probability that a round hits the view's hitbox moved by (dx, dy) metres,
// with the spray cut off at sprayRadius.
function hitProbability(view, dx, dy, sigma, sprayRadius) {
    const { cells, res } = view;
    const h = res / 2;
    // Floor sigma at 1% of a cell: zero spray then still counts a round that
    // lands exactly on a cell boundary (cell positions are float32, so
    // neighbouring cells can leave microscopic gaps).
    sigma = Math.max(sigma, res * 0.01);
    // A spray with (almost) no width is a point: no cut-off needed.
    const cut = sprayRadius > res * 0.05 ? sprayRadius : Infinity;
    const cut2 = cut * cut;
    const reach = Math.min(cut, res + 8 * sigma) + res; // further out gets ~0
    // Share of the uncut distribution inside the circle, to rescale by.
    const inside = cut === Infinity ? 1 : 1 - Math.exp(-cut2 / (2 * sigma * sigma));
    const k = -1 / (2 * sigma * sigma);
    const pdfNorm = 1 / (2 * Math.PI * sigma * sigma);
    const SUB = 8;
    const step = res / SUB;
    let p = 0;
    for (let i = 0; i < cells.length; i += 2) {
        const x = cells[i] + dx, y = cells[i + 1] + dy;
        if (Math.abs(x) > reach || Math.abs(y) > reach) continue;
        // Nearest and farthest points of the cell from the aim point.
        const nx = Math.max(0, Math.abs(x) - h), ny = Math.max(0, Math.abs(y) - h);
        const fx = Math.abs(x) + h, fy = Math.abs(y) + h;
        if (nx * nx + ny * ny >= cut2) continue; // wholly outside the spray
        if (fx * fx + fy * fy <= cut2) {
            // Wholly inside: exact
            p += normalMass(x - h, x + h, sigma) * normalMass(y - h, y + h, sigma);
        } else {
            // Crosses the edge: sample the part inside the circle
            let sum = 0;
            for (let a = 0; a < SUB; a++) {
                const sx = x - h + (a + 0.5) * step;
                for (let b = 0; b < SUB; b++) {
                    const sy = y - h + (b + 0.5) * step;
                    const r2 = sx * sx + sy * sy;
                    if (r2 <= cut2) sum += Math.exp(r2 * k);
                }
            }
            p += sum * pdfNorm * step * step;
        }
    }
    return Math.min(1, p / inside);
}

// ---------------------------------------------------------------------------
// Scene: one party's ship dodging the other party's weapon
// ---------------------------------------------------------------------------
//
// Dodges:
//  - side: strafe with side G, drawn to the left, front view
//  - up: thrust up with up G, drawn above, front view
//  - forward: thrust forward with forward G, drawn to the right using the
//    top view (the shooter is looking down on the ship from above)

// The physics: flight time, spray radius, and each dodge's displacement in
// metres (y up) relative to the aim point.
function computeScene(party, distance = distanceMeters) {
    return sceneFor(party.stats, otherParty(party).stats, distance);
}

// ship: { sideG, upG, forwardG }; weapon: { speed, sprayAngle, spraySigmas }.
function sceneFor(ship, weapon, distance) {
    const travel_time = distance / weapon.speed;
    const moveFor = (g) => 0.5 * 9.8 * g * Math.pow(travel_time, 2);
    // The spray angle is the full width of the cone, so the radius uses half of it.
    const sprayRadiusMeters = Math.tan(weapon.sprayAngle / 2 * Math.PI / 180) * distance;
    const dodges = [
        { key: 'side', label: 'Side', g: ship.sideG, dirX: -1, dirY: 0, view: 'front' },
        { key: 'up', label: 'Up', g: ship.upG, dirX: 0, dirY: 1, view: 'front' },
        { key: 'forward', label: 'Forward', g: ship.forwardG, dirX: 1, dirY: 0, view: 'top' },
    ].map((d) => {
        const displacement = moveFor(d.g);
        return { ...d, displacement, dxM: displacement * d.dirX, dyM: displacement * d.dirY };
    });
    return { travel_time, sprayRadiusMeters, spraySigmas: weapon.spraySigmas, dodges };
}

// Zoom and pan both canvases so every moved hitbox and the spray circle fit.
// Both use the same scale (the smaller of the two fits) so ships compare by size.
function fitViews() {
    if (parties.some((p) => p.view.baseCenterX === undefined)) return; // canvases not sized yet
    const fits = parties.map(measureFit);
    const zoom = Math.min(...fits.map((f) => f.zoom));
    parties.forEach((party, i) => {
        const { canvas, view: v } = party;
        v.zoom = zoom;
        v.pixelsPerMeter = PIXELS_PER_METER * zoom;
        v.panX = canvas.width / 2 - fits[i].midX * v.pixelsPerMeter - v.baseCenterX;
        v.panY = canvas.height / 2 + fits[i].midY * v.pixelsPerMeter - v.baseCenterY;
        updateViewCenter(v);
    });
}

// The zoom that would fit one party's scene, and the scene's middle in metres.
function measureFit(party) {
    const { canvas, shipModel } = party;
    const { sprayRadiusMeters, dodges } = computeScene(party);
    // Half-size of the hitbox drawn in a given view, in metres.
    const half = (view) => ({ w: shipModel[view].widthM / 2, h: shipModel[view].heightM / 2 });

    let minX = -sprayRadiusMeters, maxX = sprayRadiusMeters;
    let minY = -sprayRadiusMeters, maxY = sprayRadiusMeters;
    for (const d of dodges) {
        const h = half(d.view);
        minX = Math.min(minX, d.dxM - h.w);
        maxX = Math.max(maxX, d.dxM + h.w);
        minY = Math.min(minY, d.dyM - h.h);
        maxY = Math.max(maxY, d.dyM + h.h);
    }

    const margin = 50; // pixels, room for labels
    const availW = Math.max(10, canvas.width - 2 * margin);
    const availH = Math.max(10, canvas.height - 2 * margin);
    const spanX = Math.max(maxX - minX, 0.1);
    const spanY = Math.max(maxY - minY, 0.1);
    const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM,
        Math.min(availW / spanX, availH / spanY) / PIXELS_PER_METER));
    return { zoom, midX: (minX + maxX) / 2, midY: (minY + maxY) / 2 };
}

// Redraw a party's canvas, or with fit, re-fit and redraw both (they share a scale).
function redraw(party, fit) {
    if (parties.some((p) => !p.shipModel)) return; // silhouettes still loading
    if (fit) fitViews();
    (fit ? parties : [party]).forEach(drawScene);
}

function drawScene(party) {
    updateHeadings(party);
    const { ctx, canvas, shipModel } = party;
    const { centerX, centerY, pixelsPerMeter } = party.view;
    if (centerX === undefined) return; // canvas not sized yet
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawGrid(party);

    const { travel_time, sprayRadiusMeters, spraySigmas, dodges: scene } = computeScene(party);
    const sprayRadiusPixels = sprayRadiusMeters * pixelsPerMeter;
    // Canvas position (y down) of each moved hitbox.
    const dodges = scene.map((d) => ({
        ...d,
        x: centerX + d.dxM * pixelsPerMeter,
        y: centerY - d.dyM * pixelsPerMeter,
    }));

    // Spray area: an even orange tint inside the spray circle.
    if (sprayRadiusPixels > 1) {
        ctx.fillStyle = 'rgba(255, 152, 0, 0.07)';
        ctx.beginPath();
        ctx.arc(centerX, centerY, sprayRadiusPixels, 0, 2 * Math.PI);
        ctx.fill();
    }

    for (const d of dodges) {
        // Hitbox after dodging
        drawShipImage(party, shipModel[d.view], d.x, d.y);
        ctx.beginPath();
        ctx.arc(d.x, d.y, 3, 0, 2 * Math.PI);
        ctx.fillStyle = party.stroke;
        ctx.fill();

        // Displacement line and label
        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.lineTo(d.x, d.y);
        ctx.strokeStyle = '#28a745';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#28a745';
        ctx.font = '12px Arial';
        if (d.dirY) {
            ctx.textAlign = 'left';
            ctx.fillText(`${d.label} ${d.displacement.toFixed(2)}m`, centerX + 8, (centerY + d.y) / 2);
        } else {
            ctx.textAlign = 'center';
            ctx.fillText(`${d.label} ${d.displacement.toFixed(2)}m`, (centerX + d.x) / 2, centerY - 15);
        }
    }

    // Aim point
    ctx.beginPath();
    ctx.arc(centerX, centerY, 3, 0, 2 * Math.PI);
    ctx.fillStyle = '#fff';
    ctx.fill();

    // Spray circle around the aim point
    if (sprayRadiusMeters > 0) {
        ctx.beginPath();
        ctx.arc(centerX, centerY, sprayRadiusPixels, 0, 2 * Math.PI);
        ctx.strokeStyle = '#ff9800';
        ctx.lineWidth = 2;
        ctx.setLineDash([2, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#ff9800';
        ctx.font = '12px Arial';
        ctx.textAlign = 'right';
        // Upper-left of the circle, clear of the up and side dodge lines
        ctx.fillText(`${sprayRadiusMeters.toFixed(2)}m`,
            centerX - sprayRadiusPixels * Math.SQRT1_2 - 4,
            centerY - sprayRadiusPixels * Math.SQRT1_2 - 4);
    }

    // Mark the part of each moved ship closest to the aim point.
    for (const d of dodges) {
        d.nearest = nearestShipPoint(shipModel[d.view], d.dxM, d.dyM);
        const nx = centerX + d.nearest.x * pixelsPerMeter;
        const ny = centerY - d.nearest.y * pixelsPerMeter;
        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.lineTo(nx, ny);
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(nx, ny, 4, 0, 2 * Math.PI);
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.stroke();
    }

    // Hit chance for each dodge, and for the same view if the ship stays put.
    const sigma = sprayRadiusMeters / spraySigmas;
    for (const d of dodges) {
        const view = shipModel[d.view];
        d.hitChance = hitProbability(view, d.dxM, d.dyM, sigma, sprayRadiusMeters);
        d.stillChance = hitProbability(view, 0, 0, sigma, sprayRadiusMeters);
    }

    updateVerdict(party, travel_time, sprayRadiusMeters, spraySigmas, sigma, dodges);
}

const VERDICT_ORDER = ['forward', 'up', 'side']; // left to right

// Show, for each dodge, whether the ship can move its whole hitbox outside
// the spray circle before the projectile arrives, and the chance of being hit
// with a normally distributed spray. Shots are aimed at the ship's starting
// centre and can land anywhere in the spray circle, so a dodge works only if
// no part of the moved hitbox (its closest filled cell) is inside it.
function updateVerdict(party, travelTime, sprayRadiusMeters, spraySigmas, sigma, dodges) {
    const rows = VERDICT_ORDER.map((key) => dodges.find((d) => d.key === key)).map((d) => {
        const closest = d.nearest.dist;
        const margin = closest - sprayRadiusMeters;
        const ok = margin > 0;
        // Details go in the hover text; the box itself just says the result.
        const pct = (p) => `${(100 * p).toFixed(p < 0.1 ? 2 : 1)}%`;
        const details = [
            `Chance the ${partyLabel(otherParty(party))}'s ${weaponName(otherParty(party))} hits the ` +
                `${partyLabel(party)} (normal spray): ${pct(d.hitChance)}`,
            `Without dodging: ${pct(d.stillChance)}`,
            `Spray σ: ${sigma.toFixed(2)} m (cut off at the circle, ${spraySigmas.toFixed(1)}σ)`,
            `${ok ? 'Clears' : 'Short of'} the spray circle by ${Math.abs(margin).toFixed(2)} m`,
            `Acceleration: ${d.g.toFixed(1)} G`,
            `Moves ${d.displacement.toFixed(2)} m`,
            `Nearest part of ${party.shipModel.name}: ${closest.toFixed(2)} m from aim point`,
            `Spray radius: ${sprayRadiusMeters.toFixed(2)} m`,
            `Projectile flight: ${travelTime.toFixed(3)} s`,
        ].join('\n');
        return `<div class="verdict ${ok ? 'verdict-dodge' : 'verdict-hit'}" title="${details}">` +
            `<strong>${d.label}: ${ok ? 'MISS' : 'HIT'}</strong> · ${pct(d.hitChance)}</div>`;
    });
    party.els.verdicts.innerHTML = rows.join('');
}

// Centre lines through the aim point
function drawGrid(party) {
    const { ctx, canvas } = party;
    const { centerX, centerY } = party.view;
    ctx.strokeStyle = '#555';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(centerX, 0);
    ctx.lineTo(centerX, canvas.height);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, centerY);
    ctx.lineTo(canvas.width, centerY);
    ctx.stroke();
}

// Subtitle and the collapsed sections' current values.
// Ship names without the manufacturer ("Aegis Gladius" -> "Gladius"). Full names are kept
// only for the ship titles and the pickers.
const shortName = (name) => name.replace(/^\S+\s+/, '');
const shipName = (party, full = false) => (party.shipPreset === 'custom' ? 'custom ship'
    : (full ? (n) => n : shortName)(shipPresets[party.shipPreset].name));
// How the page names a party: its ship, plus its colour when both fly the same one.
const partyLabel = (party, full = false) => {
    const name = shipName(party, full);
    if (party.shipPreset !== otherParty(party).shipPreset) return name;
    return `${name} (${party === parties[0] ? 'blue' : 'red'})`;
};
const weaponName = (party) => (party.weaponPreset === 'custom' ? 'custom weapon' : party.weaponList[party.weaponPreset].name);
function updateHeadings(party) {
    const s = party.stats;
    const other = otherParty(party);
    party.els.title.textContent = partyLabel(party, true);
    party.els.subtitle.textContent = `Dodging the ${partyLabel(other)}'s ${weaponName(other)}`;
    document.getElementById(party === parties[0] ? 'legendLeft' : 'legendRight').textContent = partyLabel(party);
    party.els.weaponSummary.textContent =
        `— ${s.speed.toFixed(0)} m/s · ${s.sprayAngle.toFixed(2)}° · circle ${s.spraySigmas.toFixed(1)}σ`;
    party.els.shipSummary.textContent =
        (party.shipModel ? `— ${party.shipModel.name} model` : '') +
        (party.shipPreset === 'custom' ? '' : party.boostBox.checked ? ' · boost' : ' · no boost') +
        (rebalanceBox.checked && rebalancedG[party.shipPreset] ? ' · rebalanced' : '') +
        ` · side ${s.sideG.toFixed(1)} · up ${s.upG.toFixed(1)} · fwd ${s.forwardG.toFixed(1)} G` +
        ` · pitch ${s.pitchRate.toFixed(0)} · yaw ${s.yawRate.toFixed(0)} · roll ${s.rollRate.toFixed(0)} °/s`;
}

// ---------------------------------------------------------------------------
// Evasion ribbons above the distance slider
// ---------------------------------------------------------------------------
//
// Two ribbons, sampled every RIBBON_STEP metres: strafes and forward thrust.
// At each distance both ships dodge the other's weapon; the one with the lower
// hit chance has the advantage and colours that part of the ribbon. For
// strafes, each ship uses whichever of side / up dodges better there.

const RIBBON_ROWS = [
    { label: 'Strafes', keys: ['side', 'up'], help:
        'Which ship is harder to hit while strafing sideways or up. Based on projectile travel time, ' +
        'measures how much each ship\'s acceleration lets it displace its hitbox. The colour shows which ' +
        'ship is less likely to be hit by the other\'s shots there.' },
    { label: 'Forward', keys: ['forward'], help:
        'Same as Strafes, but the ship dodges by thrusting forward instead.' },
];
const RATE_HELP =
    'Can one ship circle the other faster than the other can turn to keep its guns on it? ' +
    'Both ships circle each other at full boost while aiming. Each must lead its target, aiming ahead ' +
    'of the other ship so its shots arrive where that ship will be; this points its nose off the ' +
    'circle\'s centre, so it also strafes to keep from spiralling in. Slower projectiles need more lead, ' +
    'which slows the fastest circle a ship can hold. Turn rate and thrust set the rest. ' +
    'The coloured ship out-rates the other there.';

// A row title with a (?) that explains the row: shown on hover, focus or tap.
function ribbonTitle(text, help) {
    const label = document.createElement('div');
    label.className = 'ribbon-label';
    const wrap = document.createElement('span');
    wrap.className = 'ribbon-help';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'help-button';
    button.textContent = '?';
    button.setAttribute('aria-label', `About ${text}`);
    button.setAttribute('aria-expanded', 'false');
    const pop = document.createElement('span');
    pop.className = 'help-pop';
    pop.id = `help-${text.toLowerCase()}`;
    pop.setAttribute('role', 'tooltip');
    pop.textContent = help;
    button.setAttribute('aria-describedby', pop.id);
    button.addEventListener('click', () => {
        const open = !wrap.classList.contains('open');
        document.querySelectorAll('.ribbon-help.open').forEach((w) => {
            w.classList.remove('open');
            w.querySelector('.help-button').setAttribute('aria-expanded', 'false');
        });
        wrap.classList.toggle('open', open);
        button.setAttribute('aria-expanded', String(open));
    });
    wrap.append(button, pop);
    label.append(text, ' ', wrap);
    return label;
}
// Tapping elsewhere or pressing Escape closes an open explanation.
function closeHelp(e) {
    if (e.type === 'keydown' ? e.key !== 'Escape' : e.target.closest('.ribbon-help')) return;
    document.querySelectorAll('.ribbon-help.open').forEach((w) => {
        w.classList.remove('open');
        w.querySelector('.help-button').setAttribute('aria-expanded', 'false');
    });
}
document.addEventListener('click', closeHelp);
document.addEventListener('keydown', closeHelp);
const MOVE_TEXT = { side: 'strafing sideways', up: 'strafing up', forward: 'thrusting forward' };
const RIBBON_STEP = 50;
const RIBBON_EVEN = 0.005; // hit chances closer than this (0.5 points) count as even
const RIBBON_FULL = 0.5; // difference in hit chance drawn at full strength
const distanceSlider = document.getElementById('distanceSlider');

// Same hit chance as hitProbability, but integrating each filled run of a row
// at once instead of cell by cell. Fast enough for every distance; the spray
// circle's edge is followed to within one row (2 cm on ship models).
function hitProbabilityFast(view, dx, dy, sigma, sprayRadius) {
    const { spans, res } = view;
    const h = res / 2;
    sigma = Math.max(sigma, res * 0.01);
    const cut = sprayRadius > res * 0.05 ? sprayRadius : Infinity;
    const inside = cut === Infinity ? 1 : 1 - Math.exp(-(cut * cut) / (2 * sigma * sigma));
    const reach = Math.min(cut, res + 8 * sigma);
    let p = 0;
    let rowY = NaN, rowMass = 0, half = 0; // values shared by runs in one row
    for (let i = 0; i < spans.length; i += 3) {
        const y = spans[i + 2] + dy;
        if (Math.abs(y) >= reach) continue;
        if (y !== rowY) {
            rowY = y;
            rowMass = normalMass(y - h, y + h, sigma);
            half = cut === Infinity ? Infinity : Math.sqrt(cut * cut - y * y);
        }
        const a = Math.max(spans[i] + dx, -half);
        const b = Math.min(spans[i + 1] + dx, half);
        if (b > a) p += rowMass * normalMass(a, b, sigma);
    }
    return Math.min(1, p / inside);
}

// One party's best dodge (lowest hit chance) for each ribbon at a distance.
function bestDodgesAt(party, distance) {
    const { sprayRadiusMeters, spraySigmas, dodges } = computeScene(party, distance);
    const options = dodges.map((d) => ({
        key: d.key,
        label: d.label,
        chance: hitProbabilityFast(
            party.shipModel[d.view],
            d.dxM, d.dyM, sprayRadiusMeters / spraySigmas, sprayRadiusMeters),
    }));
    return RIBBON_ROWS.map(({ keys }) => options
        .filter((o) => keys.includes(o.key))
        .reduce((best, o) => (o.chance < best.chance ? o : best)));
}

// Distance (to 1 m) past which a party can no longer be hit on a ribbon row,
// or null if it still can be at the slider's maximum. chances are its hit
// chances at each of ribbonDistances.
function missDistance(party, row, chances) {
    let i = chances.length - 1;
    while (i >= 0 && chances[i] === 0) i--; // the last sample that can still be hit
    if (i === chances.length - 1) return null;
    if (i < 0) return ribbonDistances[0];
    let hit = ribbonDistances[i], miss = ribbonDistances[i + 1];
    while (miss - hit > 1) {
        const mid = Math.round((hit + miss) / 2);
        if (bestDodgesAt(party, mid)[row].chance > 0) hit = mid;
        else miss = mid;
    }
    return miss;
}

const ribbonDistances = []; // sample distances, refilled when the range changes (setRange)
for (let m = Number(distanceSlider.min); m <= Number(distanceSlider.max); m += RIBBON_STEP) ribbonDistances.push(m);

// (Re)fill a ribbon with one segment per sample distance, ahead of its markers.
// Each sample colours the 25 m either side of it; the ends get half.
function makeSegments(ribbon) {
    ribbon.querySelectorAll(':scope > div').forEach((d) => d.remove());
    const before = ribbon.firstChild; // the first marker, if any
    return ribbonDistances.map((m, i) => {
        const seg = document.createElement('div');
        seg.style.flexGrow = i === 0 || i === ribbonDistances.length - 1 ? 0.5 : 1;
        ribbon.insertBefore(seg, before);
        return seg;
    });
}
let ribbons = []; // per RIBBON_ROWS entry: the ribbon element and its segments

function buildRibbons() {
    const marker = document.getElementById('ribbonMarker');
    ribbons = RIBBON_ROWS.map(({ label: text, keys, help }, row) => {
        const label = ribbonTitle(text, help);
        label.style.gridRow = row + 1;
        const ribbon = document.createElement('div');
        ribbon.className = 'ribbon';
        ribbon.style.gridRow = row + 1;
        ribbon.setAttribute('role', 'img');
        const segments = makeSegments(ribbon);
        const missMarkers = parties.map((p) => {
            const el = document.createElement('span');
            el.className = 'miss-marker';
            el.style.backgroundColor = p.stroke;
            ribbon.appendChild(el);
            return el;
        });
        marker.before(label, ribbon);
        return { label: text, keys, ribbon, segments, missMarkers };
    });
    buildRateRibbon(marker, RIBBON_ROWS.length + 1);
}

// ---------------------------------------------------------------------------
// Rate ribbon: which ship out-turns the other while both circle a common point
// ---------------------------------------------------------------------------
//
// Both ships orbit the point midway between them, on opposite sides of a circle
// of radius r = distance / 2, each aiming at the other. Holding aim means pitching
// at the orbit's angular rate ω. Circling the same way on opposite sides, the target
// moves sideways at 2v (v = ωr) relative to the shooter, so the shooter leads it by
// θ with sin θ = 2v / projectile speed (shots carry the shooter's own velocity).
// The nose is then θ off the centre, and forward thrust alone would also push the
// ship along its path and spiral it inwards. To hold the circle the net thrust must
// point at the centre with size ω²r: forward thrust ω²r·cos θ plus strafe thrust
// ω²r·sin θ, using whichever of up and side thrust is stronger (the ship rolls
// so that axis faces the inside of the turn).
// Each ship's fastest orbit is the largest ω within its pitch rate, forward and
// strafe thrust, with 2v below its projectile speed. A ship out-rates
// the other only when its orbit is faster than the other's maximum pitch rate, so
// the other cannot turn its nose quickly enough to follow it.

const RATE_EVEN = 0.01; // an orbit must beat the other's pitch rate by 1% to count
const RATE_FULL = 0.5; // an orbit 50% faster than the other's pitch rate is drawn at full strength
let rateRibbon = null; // { ribbon, segments, markers }

function buildRateRibbon(before, gridRow) {
    const label = ribbonTitle('Rate', RATE_HELP);
    label.style.gridRow = gridRow;
    const ribbon = document.createElement('div');
    ribbon.className = 'ribbon';
    ribbon.style.gridRow = gridRow;
    ribbon.setAttribute('role', 'img');
    const segments = makeSegments(ribbon);
    before.before(label, ribbon);
    rateRibbon = { ribbon, segments, markers: [] };
}

// A ship's fastest circular orbit at a distance from the other ship (see above).
// stats: forwardG, upG, sideG, pitchRate (°/s) and speed (its projectile speed, m/s).
function orbitAt(stats, distance) {
    const r = Math.max(distance / 2, 0.01);
    const forward = stats.forwardG * 9.81, strafe = Math.max(stats.upG, stats.sideG) * 9.81;
    const needs = (omega) => {
        const lead = Math.min(1, 2 * omega * r / stats.speed); // sin θ
        const a = omega * omega * r;
        return { lead, forward: a * Math.sqrt(1 - lead * lead), strafe: a * lead };
    };
    const fits = (omega) => {
        const n = needs(omega);
        return n.lead < 1 && n.forward <= forward && n.strafe <= strafe;
    };
    // Forward need rises then falls as the lead grows, so step down from the
    // fastest possible orbit to the first that fits, then refine.
    const cap = Math.min(stats.pitchRate * Math.PI / 180, 0.999999 * stats.speed / (2 * r));
    const STEPS = 200;
    let lo = 0, hi = cap;
    for (let i = STEPS; i >= 0; i--) {
        const w = cap * i / STEPS;
        if (fits(w)) { lo = w; hi = i === STEPS ? w : cap * (i + 1) / STEPS; break; }
    }
    for (let k = 0; k < 30 && hi - lo > 1e-6; k++) {
        const mid = (lo + hi) / 2;
        if (fits(mid)) lo = mid; else hi = mid;
    }
    return { omega: lo };
}

// The Rate ribbon always uses full boost, whatever each party's Boost box says.
// A Custom ship has no boost figures, so it uses its slider values as they are.
function boostedStats(party) {
    const key = party.shipPreset;
    if (!shipPresets[key]) return party.stats;
    const g = presetG(key, true);
    return { forwardG: g.forwardG, upG: g.upG, sideG: g.sideG, pitchRate: presetRates(key, true).pitchRate, speed: party.stats.speed };
}
const pitchRadians = (party) => boostedStats(party).pitchRate * Math.PI / 180;

// How far a party's fastest orbit exceeds the other's pitch rate, as a fraction
// of the orbit rate (0 when the other can keep up).
function rateMargin(k, distance) {
    const omega = orbitAt(boostedStats(parties[k]), distance).omega;
    const follow = pitchRadians(parties[1 - k]);
    return omega > follow * (1 + RATE_EVEN) ? (omega - follow) / omega : 0;
}

// Index of the party that out-rates the other at a distance, or -1 if neither
// does. Both cannot: each orbit is capped by its own pitch rate.
function rateLeader(distance) {
    if (rateMargin(0, distance) > 0) return 0;
    if (rateMargin(1, distance) > 0) return 1;
    return -1;
}

function updateRateRibbon() {
    if (!rateRibbon) return;
    const { ribbon, segments } = rateRibbon;
    const degrees = (w) => `${(w * 180 / Math.PI).toFixed(1)}°/s`;
    segments.forEach((seg, i) => {
        const m = ribbonDistances[i];
        const orbits = parties.map((p) => orbitAt(boostedStats(p), m));
        const lead = rateLeader(m);
        if (lead >= 0) {
            const strength = 0.3 + 0.7 * Math.min(1, rateMargin(lead, m) / RATE_FULL);
            seg.style.backgroundColor = `rgba(${parties[lead].fill.join(', ')}, ${strength.toFixed(3)})`;
        } else {
            seg.style.backgroundColor = '';
        }
        // Hover text: how far the leader's orbit beats the other's pitch rate (0 when
        // each can follow the other, matching the grey).
        seg.title = lead >= 0
            ? `Rate at ${m} m: ${partyLabel(parties[lead])} +${degrees(orbits[lead].omega - pitchRadians(parties[1 - lead]))}`
            : `Rate at ${m} m: 0°/s (each can follow the other)`;
    });
    // A marker where each stretch of out-rating starts or ends inside the range,
    // found to the metre.
    for (const el of rateRibbon.markers) el.remove();
    const min = Number(distanceSlider.min), max = Number(distanceSlider.max);
    const stretches = [];
    let current = null;
    for (let m = min; m <= max; m++) {
        const lead = rateLeader(m);
        if (current && current.lead === lead) { current.to = m; continue; }
        current = { lead, from: m, to: m };
        stretches.push(current);
    }
    const text = (st) => `${partyLabel(parties[st.lead])} out-rates ` +
        `${partyLabel(otherParty(parties[st.lead]))} ` +
        (st.to === max ? `from ${st.from} m on` : `from ${st.from} to ${st.to} m`);
    const leading = stretches.filter((st) => st.lead >= 0);
    const edges = leading.flatMap((st) => [
        ...(st.from > min ? [{ st, at: st.from }] : []),
        ...(st.to < max ? [{ st, at: st.to }] : []),
    ]);
    rateRibbon.markers = edges.map(({ st, at }) => {
        const el = document.createElement('span');
        el.className = 'rate-marker';
        el.style.backgroundColor = parties[st.lead].stroke;
        el.style.left = `${100 * (at - min) / (max - min)}%`;
        el.title = `${at === st.from ? 'Out-rating starts' : 'Out-rating ends'} at ${at} m\n${text(st)}`;
        ribbon.appendChild(el);
        return el;
    });
    // A bar where each ship's fastest orbit stops being its full pitch rate:
    // closer in its turn rate limits it, further out its thrust does.
    const peaks = parties.map((p) => {
        const stats = boostedStats(p);
        const pitch = pitchRadians(p);
        let last = null; // furthest distance still orbiting at the full pitch rate
        for (let m = min; m <= max; m++) {
            if (orbitAt(stats, m).omega < pitch * 0.999) break;
            last = m;
        }
        if (last === null || last >= max) return null; // no change inside the range
        const el = document.createElement('span');
        el.className = 'peak-marker';
        el.style.backgroundColor = p.stroke;
        el.style.left = `${100 * (last - min) / (max - min)}%`;
        el.title = `${partyLabel(p)} orbits at its full pitch rate (${degrees(pitch)}) ` +
            `out to ${last} m; further out its thrust limits it`;
        ribbon.appendChild(el);
        rateRibbon.markers.push(el);
        return el.title;
    }).filter(Boolean);
    ribbon.setAttribute('aria-label', 'Rate: ' +
        (leading.length ? leading.map(text).join('. ') : 'each can follow the other at every distance') +
        (peaks.length ? `. ${peaks.join('. ')}` : '') + '.');
}

function updateRibbons() {
    updateRateRibbon(); // needs only the ships' stats
    if (parties.some((p) => !p.shipModel)) return; // silhouettes still loading
    const chances = ribbonDistances.map((m) => parties.map((p) => bestDodgesAt(p, m)));
    const pct = (p) => `${(100 * p).toFixed(p < 0.1 ? 2 : 1)}%`;
    ribbons.forEach(({ label, keys, ribbon, segments, missMarkers }, row) => {
        const count = parties.map(() => 0);
        segments.forEach((seg, i) => {
            const best = chances[i].map((c) => c[row]);
            const [a, b] = best.map((o) => o.chance);
            const diff = Math.abs(a - b);
            const winner = diff < RIBBON_EVEN ? null : parties[a < b ? 0 : 1];
            if (winner) {
                count[parties.indexOf(winner)]++;
                const strength = 0.3 + 0.7 * Math.min(1, diff / RIBBON_FULL);
                seg.style.backgroundColor = `rgba(${winner.fill.join(', ')}, ${strength.toFixed(3)})`;
            } else {
                seg.style.backgroundColor = '';
            }
            seg.title = [
                `${label} at ${ribbonDistances[i]} m: ` +
                    (winner ? `the ${partyLabel(winner)} is harder to hit` : 'even'),
                // Each line: the chance one ship's shot hits the other, and how that one dodges.
                ...parties.map((p, k) => `${partyLabel(otherParty(p))} hits ${partyLabel(p)}: ` +
                    `${pct(best[k].chance)} (${partyLabel(p)} ${MOVE_TEXT[best[k].key]})`),
            ].join('\n');
        });
        const min = Number(distanceSlider.min), max = Number(distanceSlider.max);
        const missAt = parties.map((p, k) => missDistance(p, row, chances.map((c) => c[k][row].chance)));
        const misses = parties.map((p, k) => {
            const at = missAt[k];
            const el = missMarkers[k];
            el.hidden = at === null;
            const ship = partyLabel(p);
            const weapon = weaponName(otherParty(p));
            const move = at === null ? '' : MOVE_TEXT[bestDodgesAt(p, at)[row].key];
            const text = at === null
                ? `${ship} can still be hit at ${max} m`
                : `Theoretical miss from ${at} m\n${ship} avoids every ${weapon} shot by ${move}`;
            if (at !== null) el.style.left = `${100 * (at - min) / (max - min)}%`;
            el.title = text;
            return text;
        });
        // Markers (almost) on top of each other: show one in both colours.
        const front = missMarkers[1];
        const overlap = missAt.every((at) => at !== null) && Math.abs(missAt[0] - missAt[1]) <= 5;
        front.style.backgroundImage = overlap
            ? `linear-gradient(45deg, ${parties[0].stroke} 50%, ${parties[1].stroke} 50%)` : '';
        if (overlap) front.title = misses.join('\n\n');
        missMarkers[0].hidden = overlap || missAt[0] === null;
        ribbon.setAttribute('aria-label', `${label}: ` +
            parties.map((p, i) => `${partyLabel(p)} has the advantage at ${count[i]}`).join(', ') +
            ` of ${segments.length} distances. ${misses.join('. ').replace(/\n/g, ': ')}.`);
    });
}

// Recalculate at most once per frame, however many settings just changed.
let ribbonsPending = false;
function queueRibbons() {
    if (ribbonsPending) return;
    ribbonsPending = true;
    requestAnimationFrame(() => {
        ribbonsPending = false;
        updateRibbons();
    });
}

function updateRibbonMarker() {
    const min = Number(distanceSlider.min), max = Number(distanceSlider.max);
    document.getElementById('ribbonMarker').style.setProperty('--at', (distanceMeters - min) / (max - min));
}

// ---------------------------------------------------------------------------
// Weapons and Ships tabs: one hit-chance ribbon per row
// ---------------------------------------------------------------------------
//
// Weapons tab: every ship against one weapon. Ships tab: one ship against every
// weapon. Each ship strafes (sideways or up, whichever dodges better at that
// distance, as on the Strafes ribbon) away from the weapon. The ribbon's colour
// is its hit chance there, sampled every RIBBON_STEP metres.

// Every weapon any ship offers, once each.
const allWeapons = Object.assign({}, ...Object.values(shipPresets).map((p) => p.weapons || weaponPresets), weaponPresets);
const SPRAY_SIGMAS = WEAPON_SLIDERS.find((d) => d.key === 'spraySigmas').value;
const spanCache = new Map(); // model id -> { front, top } hit-test spans, shared by both tabs
const fleet = {
    weaponSelect: document.getElementById('fleetWeapon'),
    boostBox: document.getElementById('fleetBoost'),
    list: document.getElementById('fleetRibbons'),
    rows: [], // per ship: key, model id, segments, miss marker
    built: false,
    run: 0, // bumped on every change; an older recalculation stops
};
const shipView = {
    shipSelect: document.getElementById('shipViewShip'),
    boostBox: document.getElementById('shipViewBoost'),
    gNote: document.getElementById('shipViewGNote'),
    list: document.getElementById('shipViewRibbons'),
    rows: [], // per weapon: key, segments, miss marker
    built: false,
    run: 0,
};

// Hit chance colour: the "even" grey at 0%, through amber to red at 100%.
const HIT_COLOURS = [[0, [58, 65, 82]], [0.25, [255, 152, 0]], [1, [220, 53, 69]]];
function hitColour(p) {
    let i = 1;
    while (i < HIT_COLOURS.length - 1 && p > HIT_COLOURS[i][0]) i++;
    const [p0, c0] = HIT_COLOURS[i - 1], [p1, c1] = HIT_COLOURS[i];
    const t = Math.min(1, Math.max(0, (p - p0) / (p1 - p0)));
    return `rgb(${c0.map((c, k) => Math.round(c + (c1[k] - c) * t)).join(', ')})`;
}
const pctText = (p) => `${(100 * p).toFixed(p < 0.1 ? 2 : 1)}%`;

// Only the filled runs are needed here (no tinted bitmaps).
function viewSpans(raw, res) {
    const { cols, rows, runs } = raw;
    const spans = [];
    for (let y = 0; y < rows; y++) {
        let x = 0, on = false;
        for (const n of runs[y]) {
            if (on && n) spans.push((x - cols / 2) * res, (x + n - cols / 2) * res, (rows / 2 - y - 0.5) * res);
            x += n;
            on = !on;
        }
    }
    return { res, spans: new Float32Array(spans) };
}

// A ship's hit-test spans, worked out once its silhouette has loaded.
function loadSpans(id) {
    return loadShipModel(id).then((raw) => {
        if (!spanCache.has(id)) {
            spanCache.set(id, { front: viewSpans(raw.views.front, raw.res), top: viewSpans(raw.views.top, raw.res) });
        }
        return spanCache.get(id);
    });
}
const loadedSpans = (id) => spanCache.get(id) || null;

// The better strafe (side or up) for one ship at one distance.
function bestStrafeAt(spans, ship, weapon, distance) {
    const { sprayRadiusMeters, spraySigmas, dodges } = sceneFor(ship, weapon, distance);
    return dodges.filter((d) => d.key !== 'forward')
        .map((d) => ({
            key: d.key,
            chance: hitProbabilityFast(spans[d.view], d.dxM, d.dyM, sprayRadiusMeters / spraySigmas, sprayRadiusMeters),
        }))
        .reduce((best, o) => (o.chance < best.chance ? o : best));
}

// A "predicted" tag for ships whose G values aren't measured in game.
function predictedTag(key) {
    if (shipPresets[key].measured) return null;
    const tag = document.createElement('span');
    tag.className = 'predicted-tag';
    tag.textContent = 'predicted';
    tag.title = 'G values predicted from game data, not measured in game';
    tag.hidden = !isPredicted(key);
    return tag;
}

// One labelled row: name, ribbon (loading until drawn) and miss marker.
function makeHitRow(list, name, tag) {
    const label = document.createElement('div');
    label.className = 'ribbon-label';
    label.textContent = name;
    if (tag) label.append(' ', tag);
    const ribbon = document.createElement('div');
    ribbon.className = 'ribbon fleet-ribbon loading';
    ribbon.setAttribute('role', 'img');
    ribbon.setAttribute('aria-label', `${name}: loading`);
    const segments = makeSegments(ribbon);
    const marker = document.createElement('span');
    marker.className = 'miss-marker';
    marker.hidden = true;
    ribbon.appendChild(marker);
    list.append(label, ribbon);
    return { name, ribbon, segments, marker, tag };
}

// Distance scale under the last ribbon of a list, replacing any earlier one.
function buildHitAxis(list) {
    list.querySelector('.fleet-axis')?.remove();
    const min = Number(distanceSlider.min), max = Number(distanceSlider.max);
    const step = max - min > 1500 ? 500 : 250;
    const axis = document.createElement('div');
    axis.className = 'fleet-axis';
    for (let m = min; m <= max; m += step) {
        const tick = document.createElement('span');
        tick.textContent = `${m} m`;
        tick.style.left = `${100 * (m - min) / (max - min)}%`;
        axis.appendChild(tick);
    }
    list.append(axis);
}

// Draw a list's rows a few per frame; a newer call for the same list stops an older one.
function drawRowsInFrames(state, jobs) {
    const run = ++state.run;
    const step = () => {
        if (run !== state.run) return;
        const until = performance.now() + 12;
        while (jobs.length && performance.now() < until) jobs.shift()();
        if (jobs.length) requestAnimationFrame(step);
    };
    step();
}

// Colour one row: one ship (spans + G) strafing away from one weapon.
function drawHitRow(row, spans, ship, weapon, shipName, weaponName) {
    const min = Number(distanceSlider.min), max = Number(distanceSlider.max);
    const best = ribbonDistances.map((m) => bestStrafeAt(spans, ship, weapon, m));
    row.ribbon.classList.remove('loading');
    row.segments.forEach((seg, i) => {
        seg.style.backgroundColor = best[i].chance > 0 ? hitColour(best[i].chance) : '';
        seg.title = `${weaponName} hits ${shipName} at ${ribbonDistances[i]} m: ` +
            `${pctText(best[i].chance)} (${shipName} ${MOVE_TEXT[best[i].key]})`;
    });
    // Where the hit chance reaches 0 for good, to the metre.
    let i = best.length - 1;
    while (i >= 0 && best[i].chance === 0) i--;
    let missAt = null;
    if (i < 0) missAt = ribbonDistances[0];
    else if (i < best.length - 1) {
        let hit = ribbonDistances[i], miss = ribbonDistances[i + 1];
        while (miss - hit > 1) {
            const mid = Math.round((hit + miss) / 2);
            if (bestStrafeAt(spans, ship, weapon, mid).chance > 0) hit = mid;
            else miss = mid;
        }
        missAt = miss;
    }
    row.marker.hidden = missAt === null;
    if (missAt !== null) {
        row.marker.style.left = `${100 * (missAt - min) / (max - min)}%`;
        row.marker.title = `Theoretical miss from ${missAt} m\n${shipName} avoids every ${weaponName} shot by strafing`;
    }
    const worst = Math.max(...best.map((b) => b.chance));
    row.ribbon.setAttribute('aria-label', `${weaponName} hits ${shipName}: up to ${pctText(worst)}` +
        (missAt === null ? `, still hit at ${max} m` : `, theoretical miss from ${missAt} m`));
}

const withSpray = (key) => ({ ...allWeapons[key], spraySigmas: SPRAY_SIGMAS });

// Weapons tab
function buildFleet() {
    fleet.built = true;
    fleet.weaponSelect.replaceChildren(...Object.entries(allWeapons).map(([k, w]) => new Option(w.name, k)));
    fleet.rows = Object.entries(shipPresets).map(([key, preset]) =>
        ({ key, model: preset.model, ...makeHitRow(fleet.list, preset.name, predictedTag(key)) }));
    buildHitAxis(fleet.list);
    fleet.weaponSelect.addEventListener('change', updateFleet);
    fleet.boostBox.addEventListener('change', updateFleet);
    // Silhouettes arrive one by one; the rows fill in as they do.
    for (const id of new Set(fleet.rows.map((r) => r.model))) {
        loadSpans(id).then(() => updateFleet(), (err) => console.error(err));
    }
}

// Recalculate the ribbons whose silhouettes are loaded.
function updateFleet() {
    const key = fleet.weaponSelect.value;
    const weapon = withSpray(key);
    const jobs = fleet.rows.filter((r) => loadedSpans(r.model)).map((row) => () =>
        drawHitRow(row, loadedSpans(row.model), presetG(row.key, fleet.boostBox.checked), weapon,
            shortName(row.name), allWeapons[key].name));
    drawRowsInFrames(fleet, jobs);
}

// Ships tab
function buildShipView() {
    shipView.built = true;
    shipView.shipSelect.replaceChildren(...Object.entries(shipPresets).map(([k, p]) => new Option(p.name, k)));
    shipView.shipSelect.value = 'gladius';
    shipView.rows = Object.entries(allWeapons).map(([key, w]) => ({ key, ...makeHitRow(shipView.list, w.name) }));
    buildHitAxis(shipView.list);
    shipView.shipSelect.addEventListener('change', updateShipView);
    shipView.boostBox.addEventListener('change', updateShipView);
    updateShipView();
}

function updateShipView() {
    const key = shipView.shipSelect.value;
    const preset = shipPresets[key];
    shipView.gNote.hidden = !isPredicted(key);
    const spans = loadedSpans(preset.model);
    if (!spans) {
        ++shipView.run; // stop drawing the previous ship
        for (const row of shipView.rows) row.ribbon.classList.add('loading');
        loadSpans(preset.model).then(() => {
            if (shipView.shipSelect.value === key) updateShipView();
        }, (err) => console.error(err));
        return;
    }
    const ship = presetG(key, shipView.boostBox.checked);
    drawRowsInFrames(shipView, shipView.rows.map((row) => () =>
        drawHitRow(row, spans, ship, withSpray(row.key), shortName(preset.name), row.name)));
}

// ---------------------------------------------------------------------------
// Tabs
// ---------------------------------------------------------------------------

const tabs = [...document.querySelectorAll('.tabs [role="tab"]')];
function showTab(tab) {
    for (const t of tabs) {
        const on = t === tab;
        t.setAttribute('aria-selected', on);
        t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    }
    history.replaceState(null, '', tab.dataset.hash ? `#${tab.dataset.hash}` : location.pathname + location.search);
    if (tab.id === 'tabFleet' && !fleet.built) buildFleet();
    if (tab.id === 'tabShips' && !shipView.built) buildShipView();
    if (tab.id === 'tabDuel') resizeCanvases(); // canvases have no size while hidden
}
tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => showTab(tab));
    tab.addEventListener('keydown', (e) => {
        const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (!d) return;
        const next = tabs[(i + d + tabs.length) % tabs.length];
        next.focus();
        showTab(next);
    });
});

// ---------------------------------------------------------------------------
// Changes
// ---------------------------------------------------------------------------

// A party's weapon is what the OTHER party dodges, so it changes the other
// canvas; a party's ship changes its own. Content changes re-fit both views.
function weaponChanged(party, fit = true) {
    redraw(otherParty(party), fit);
    updateHeadings(party);
    queueRibbons();
}
function shipChanged(party) {
    redraw(party, true);
    queueRibbons();
}

function setStat(party, key, value) {
    const def = ALL_SLIDERS.find((d) => d.key === key);
    party.stats[key] = value;
    party.sliders[key].value = value;
    party.valueEls[key].textContent = value.toFixed(def.digits);
}

function applyWeaponPreset(party, key) {
    party.weaponPreset = key;
    const preset = party.weaponList[key];
    if (preset) {
        party.lastWeapon.set(party.weaponList, key);
        setStat(party, 'speed', preset.speed);
        setStat(party, 'sprayAngle', preset.sprayAngle);
    }
    weaponChanged(party);
}

// Show the weapon list that goes with the party's ship. Each list remembers its
// last pick (see lastWeapon for the starting picks); a Custom weapon is left alone.
function useWeaponList(party, list) {
    if (party.weaponList === list) return;
    party.weaponList = list;
    const key = party.weaponPreset === 'custom' ? 'custom' : party.lastWeapon.get(list) || Object.keys(list)[0];
    fillPresetSelect(party.els.weaponPresets, list, key);
    applyWeaponPreset(party, key);
}

// A ship preset's { sideG, upG, forwardG }. Presets without measured
// per-direction figures use their one value for all; without boost, the
// boost multiplier is taken back out.
function presetG(key, boosted) {
    const preset = shipPresets[key];
    const g = (rebalanceBox.checked && rebalancedG[key]) || preset.g;
    const accel = (dir) => (g ? g[dir] : preset.acceleration) /
        (preset.boost && !boosted ? preset.boost[dir] : 1);
    return { sideG: accel('side'), upG: accel('up'), forwardG: accel('forward') };
}

// A preset's pitch / yaw / roll rates in degrees per second, with or without boost.
function presetRates(key, boosted) {
    const { rates, rateBoost } = shipPresets[key];
    const rate = (axis) => rates[axis] *
        (boosted ? (typeof rateBoost === 'number' ? rateBoost : rateBoost[axis]) : 1);
    return { pitchRate: rate('pitch'), yawRate: rate('yaw'), rollRate: rate('roll') };
}

// True when a preset's G values in use are predicted rather than measured in game.
const isPredicted = (key) => {
    const preset = shipPresets[key];
    return Boolean(preset && !preset.measured && !(rebalanceBox.checked && rebalancedG[key]));
};

function applyShipPreset(party, key) {
    party.shipPreset = key;
    const preset = shipPresets[key];
    party.boostBox.disabled = !preset; // Custom uses its slider values as they are
    party.els.gNote.hidden = !isPredicted(key);
    if (preset) {
        const g = presetG(key, party.boostBox.checked);
        setStat(party, 'sideG', g.sideG);
        setStat(party, 'upG', g.upG);
        setStat(party, 'forwardG', g.forwardG);
        for (const [k, v] of Object.entries(presetRates(key, party.boostBox.checked))) setStat(party, k, v);
        // Custom keeps the list of the ship it was adjusted from.
        useWeaponList(party, preset.weapons || weaponPresets);
        // Until the silhouette arrives, the previous one stays on screen.
        const request = (party.modelRequest = {});
        loadShipModel(preset.model).then((model) => {
            if (party.modelRequest !== request) return; // another ship was picked meanwhile
            party.shipModel = prepareShipModel({ ...model, name: shortName(preset.name) }, party.fill);
            shipChanged(party);
        }, (err) => console.error(err));
    }
    shipChanged(party);
}

// Moving a slider by hand switches that group's preset to Custom.
function markCustom(party, group) {
    party[group === 'weapon' ? 'weaponPreset' : 'shipPreset'] = 'custom';
    party.els[`${group}Presets`].value = 'custom';
    if (group === 'ship') {
        party.boostBox.disabled = true;
        party.els.gNote.hidden = true;
    }
}

// ---------------------------------------------------------------------------
// Building each party's column
// ---------------------------------------------------------------------------

function fillPresetSelect(select, presets, selected = 'custom') {
    const options = [...Object.entries(presets).map(([key, p]) => [key, p.name]), ['custom', 'Custom']];
    select.replaceChildren(...options.map(([value, text]) => new Option(text, value)));
    select.value = selected;
}

function buildSliders(container, party, group, defs) {
    for (const def of defs) {
        const id = `${party.key}-${def.key}`;
        const wrap = document.createElement('div');
        wrap.className = 'control-group';
        const label = document.createElement('label');
        label.htmlFor = id;
        const value = document.createElement('span');
        value.textContent = def.value.toFixed(def.digits);
        label.append(`${def.label}: `, value, def.unit);
        const input = document.createElement('input');
        Object.assign(input, { type: 'range', id, min: def.min, max: def.max, step: def.step, value: def.value });
        wrap.append(label, input);
        container.appendChild(wrap);

        party.stats[def.key] = def.value;
        party.sliders[def.key] = input;
        party.valueEls[def.key] = value;
        input.addEventListener('input', () => {
            party.stats[def.key] = parseFloat(input.value);
            value.textContent = party.stats[def.key].toFixed(def.digits);
            markCustom(party, group);
            if (group === 'ship') shipChanged(party);
            // The spray σ only changes hit chances, not the layout.
            else weaponChanged(party, def.key !== 'spraySigmas');
        });
    }
}

// Mouse wheel zoom, drag to pan and double-click to re-fit, per canvas.
function attachViewControls(party) {
    const { canvas, view: v } = party;
    const point = (e) => {
        const rect = canvas.getBoundingClientRect();
        return {
            x: (e.clientX - rect.left) * (canvas.width / rect.width),
            y: (e.clientY - rect.top) * (canvas.height / rect.height),
        };
    };
    canvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        const p = point(e);
        const newZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, v.zoom * Math.exp(-e.deltaY * 0.0015)));
        const f = newZoom / v.zoom;
        // Keep the world point under the cursor fixed on screen
        v.panX = p.x - v.baseCenterX - (p.x - v.centerX) * f;
        v.panY = p.y - v.baseCenterY - (p.y - v.centerY) * f;
        v.zoom = newZoom;
        v.pixelsPerMeter = PIXELS_PER_METER * v.zoom;
        updateViewCenter(v);
        drawScene(party);
    }, { passive: false });

    let dragStart = null;
    canvas.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        const p = point(e);
        dragStart = { x: p.x, y: p.y, panX: v.panX, panY: v.panY, moved: false };
        canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', (e) => {
        if (!dragStart) return;
        const p = point(e);
        const dx = p.x - dragStart.x;
        const dy = p.y - dragStart.y;
        if (!dragStart.moved && Math.hypot(dx, dy) < 3) return; // ignore tiny jitter
        dragStart.moved = true;
        canvas.classList.add('panning');
        v.panX = dragStart.panX + dx;
        v.panY = dragStart.panY + dy;
        updateViewCenter(v);
        drawScene(party);
    });
    const endDrag = (e) => {
        if (!dragStart) return;
        dragStart = null;
        canvas.classList.remove('panning');
        if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
    };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
    canvas.addEventListener('dblclick', () => redraw(party, true));
}

function buildParty(party) {
    const root = document.querySelector(`.party[data-party="${party.key}"]`);
    root.appendChild(document.getElementById('partyTemplate').content.cloneNode(true));
    root.style.setProperty('--party-color', party.stroke);
    Object.assign(party, {
        root,
        canvas: root.querySelector('.party-canvas'),
        boostBox: root.querySelector('.boost-box'),
        stats: {},
        sliders: {},
        valueEls: {},
        weaponPreset: 'custom',
        weaponList: weaponPresets,
        // weapon list -> last preset picked from it; lists not here start on their first weapon
        lastWeapon: new Map([[perseusWeaponPresets, 'medusa']]),
        shipPreset: 'custom',
        shipModel: null,
        view: { zoom: 1, pixelsPerMeter: PIXELS_PER_METER, panX: 0, panY: 0 },
        els: {
            title: root.querySelector('.party-title'),
            subtitle: root.querySelector('.party-subtitle'),
            verdicts: root.querySelector('.verdicts'),
            shipPresets: root.querySelector('.ship-presets'),
            weaponPresets: root.querySelector('.weapon-presets'),
            weaponSummary: root.querySelector('.weapon-summary'),
            shipSummary: root.querySelector('.ship-summary'),
            gNote: root.querySelector('.g-note'),
        },
    });
    party.ctx = party.canvas.getContext('2d');
    party.els.title.textContent = party.title; // replaced by the ship's name once it loads
    fillPresetSelect(party.els.weaponPresets, weaponPresets);
    fillPresetSelect(party.els.shipPresets, shipPresets);
    party.els.weaponPresets.addEventListener('change', (e) => applyWeaponPreset(party, e.target.value));
    party.els.shipPresets.addEventListener('change', (e) => applyShipPreset(party, e.target.value));
    buildSliders(root.querySelector('.weapon-sliders'), party, 'weapon', WEAPON_SLIDERS);
    buildSliders(root.querySelector('.ship-sliders'), party, 'ship', SHIP_SLIDERS);
    party.boostBox.addEventListener('change', () => applyShipPreset(party, party.shipPreset));
    attachViewControls(party);
}

// ---------------------------------------------------------------------------
// Start up
// ---------------------------------------------------------------------------

parties.forEach(buildParty);
buildRibbons();
updateRibbonMarker();

// Select each party's default presets (dropdowns and values).
for (const party of parties) {
    for (const [group, key] of Object.entries(party.defaults)) {
        party.els[`${group}Presets`].value = key;
        if (group === 'weapon') applyWeaponPreset(party, key);
        else applyShipPreset(party, key);
    }
}

document.getElementById('distanceSlider').addEventListener('input', (e) => {
    distanceMeters = parseFloat(e.target.value);
    document.getElementById('distanceValue').textContent = distanceMeters.toFixed(0);
    updateRibbonMarker();
    redraw(parties[0], true);
});

// "Long range" stretches the distance slider and every ribbon from 1 km to 3 km.
const RANGE_SHORT = 1000, RANGE_LONG = 3000;
function setRange(max) {
    distanceSlider.max = max;
    if (distanceMeters > max) {
        distanceSlider.value = max;
        distanceMeters = max;
        document.getElementById('distanceValue').textContent = max.toFixed(0);
    }
    ribbonDistances.length = 0;
    for (let m = Number(distanceSlider.min); m <= max; m += RIBBON_STEP) ribbonDistances.push(m);
    for (const r of ribbons) r.segments = makeSegments(r.ribbon);
    rateRibbon.segments = makeSegments(rateRibbon.ribbon);
    updateRibbonMarker();
    redraw(parties[0], true);
    queueRibbons();
    if (fleet.built) {
        for (const row of fleet.rows) row.segments = makeSegments(row.ribbon);
        buildHitAxis(fleet.list);
        updateFleet();
    }
    if (shipView.built) {
        for (const row of shipView.rows) row.segments = makeSegments(row.ribbon);
        buildHitAxis(shipView.list);
        updateShipView();
    }
}
// One setting, a checkbox on each tab: keep them in step.
const longRangeBoxes = ['longRangeBox', 'fleetLongRangeBox', 'shipViewLongRangeBox'].map((id) => document.getElementById(id));
for (const box of longRangeBoxes) {
    box.addEventListener('change', () => {
        for (const other of longRangeBoxes) other.checked = box.checked;
        setRange(box.checked ? RANGE_LONG : RANGE_SHORT);
    });
}

rebalanceBox.addEventListener('change', () => {
    for (const party of parties) applyShipPreset(party, party.shipPreset);
    if (fleet.built) {
        for (const row of fleet.rows) if (row.tag) row.tag.hidden = !isPredicted(row.key);
        updateFleet();
    }
    if (shipView.built) updateShipView();
});

window.addEventListener('resize', resizeCanvases);

// Keyboard: left/right arrow keys adjust the left (blue) ship's side G.
window.addEventListener('keydown', (e) => {
    const pilot = parties[0];
    const steps = { ArrowRight: ['sideG', 0.1], ArrowLeft: ['sideG', -0.1] };
    const step = steps[e.key];
    if (!step || e.target.matches('input, select, [role="tab"]')) return; // these handle their own keys
    if (document.getElementById('pageDuel').hidden) return;
    const [key, delta] = step;
    const s = pilot.sliders[key];
    setStat(pilot, key, Math.min(parseFloat(s.max), Math.max(parseFloat(s.min), pilot.stats[key] + delta)));
    markCustom(pilot, 'ship');
    shipChanged(pilot);
});

resizeCanvases();
// data-old-hash: links made before a tab was renamed still open it.
const linkedTab = tabs.find((t) => [t.dataset.hash, t.dataset.oldHash].some((h) => h && `#${h}` === location.hash));
if (linkedTab) showTab(linkedTab);

// ---------------------------------------------------------------------------
// Unused: earlier work drawing arrow.png on the ship positions. Kept for
// reference; it predates the two-party layout and uses old variable names.
// ---------------------------------------------------------------------------
/*
    // Draw the arrow image centered on the canvas origin (on top of everything)
    if (arrowImage.complete && arrowImage.naturalWidth > 0) {
        // Calculate image dimensions while preserving aspect ratio
        const maxImageSize = 400; // Maximum size in pixels
        const imageAspectRatio = arrowImage.naturalWidth / arrowImage.naturalHeight;

        let imageWidth, imageHeight;

        if (imageAspectRatio > 1) {
            // Image is wider than tall
            imageWidth = maxImageSize;
            imageHeight = maxImageSize / imageAspectRatio;
        } else {
            // Image is taller than wide or square
            imageHeight = maxImageSize;
            imageWidth = maxImageSize * imageAspectRatio;
        }

        // Save canvas state before rotation
        ctx.save();

        // Translate to the center point where we want to rotate around
        ctx.translate(centerX, centerY);

        // Rotate 90 degrees clockwise (Math.PI / 2 radians)
        ctx.rotate(Math.PI / 2);

        // Draw image centered on origin (0, 0 after translation)
        const x = -imageWidth / 2;
        const y = -imageHeight / 2;
        ctx.drawImage(arrowImage, x, y, imageWidth, imageHeight);

        // Draw a red border around where the image should be for debugging
        ctx.strokeStyle = 'red';
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, imageWidth, imageHeight);

        // Restore canvas state (undo rotation and translation)
        ctx.restore();

        // Draw second copy of the image centered on the second circle with 50% alpha
        if (sideG > 0) {
            const secondCircleX = centerX + aPixels;
            const secondCircleY = centerY;

            // Save canvas state for second image
            ctx.save();

            // Set alpha to 50%
            ctx.globalAlpha = 0.8;

            // Translate to the second circle center
            ctx.translate(secondCircleX, secondCircleY);

            // Rotate 90 degrees clockwise (same rotation as first image)
            ctx.rotate(Math.PI / 2);

            // Draw second image centered on second circle (0, 0 after translation)
            const x = -imageWidth / 2;
            const y = -imageHeight / 2;
            ctx.drawImage(arrowImage, x, y, imageWidth, imageHeight);

            // Draw a blue border around the second image for debugging
            ctx.strokeStyle = 'blue';
            ctx.lineWidth = 2;
            ctx.strokeRect(x, y, imageWidth, imageHeight);

            // Restore canvas state (undo alpha, rotation and translation)
            ctx.restore();
        }
    }
*/
