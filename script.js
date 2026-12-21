// SC Combat Analyzer
//
// Two parties, Pilot (blue) and Opponent (red), each with a weapon and a ship.
// Each party's column shows its own ship dodging the OTHER party's weapon at
// the shared distance: the ship starts on the aim point and accelerates side,
// up or forward for as long as the projectile takes to arrive.

// ---------------------------------------------------------------------------
// Presets and slider definitions
// ---------------------------------------------------------------------------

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
// g: per-direction thruster acceleration in G at full boost, calculated from the game's p4k data
// (thrust x scale x boost / mass with the default loadout)
// boost: the boost multiplier included in each g; divided out when Boost is off
// model: id of an extracted silhouette in ships/ships.js to use instead of the circle.
// weapons: the ship's own weapon list, if it can't use the usual weaponPresets.
const shipPresets = {
    m60: { name: 'M60', acceleration: 7.4, g: { forward: 29.3, up: 7.4, side: 7.5 }, boost: { forward: 1.65, up: 1.35, side: 1.35 }, model: 'm60' },
    arrow: { name: 'Arrow', radius: 2.5, acceleration: 13.5, g: { forward: 20.3, up: 13.5, side: 14.9 }, boost: { forward: 1.55, up: 1.3, side: 1.3 }, model: 'arrow' },
    l21: { name: 'L21', acceleration: 13.2, g: { forward: 20.8, up: 13.2, side: 13.0 }, boost: { forward: 1.4, up: 1.3, side: 1.35 }, model: 'l21', weapons: l21WeaponPresets },
    hornet: { name: 'F7A MK2 Hornet', radius: 3.5, acceleration: 10.8, g: { forward: 17.6, up: 10.8, side: 10.4 }, boost: { forward: 1.55, up: 1.35, side: 1.35 }, model: 'f7a-mk2' },
    f8c: { name: 'F8C', radius: 4.5, acceleration: 8.3, g: { forward: 16.3, up: 8.3, side: 9.5 }, boost: { forward: 1.5, up: 1.3, side: 1.35 }, model: 'f8c' },
    paladin: { name: 'Paladin', radius: 15.0, acceleration: 4.5, g: { forward: 5.4, up: 4.5, side: 3.4 }, boost: { forward: 1.5, up: 1.3, side: 1.35 }, model: 'paladin' },
    perseus: { name: 'Perseus', acceleration: 3.4, g: { forward: 8.3, up: 3.4, side: 2.8 }, boost: { forward: 1.5, up: 1.3, side: 1.35 }, model: 'perseus', weapons: perseusWeaponPresets },
};

// Sliders in each party's collapsed "Weapon stats" / "Ship stats" sections.
// spraySigmas: the spray circle's edge in standard deviations of a normal
// spread, which is cut off at the circle (no round lands outside it).
const WEAPON_SLIDERS = [
    { key: 'speed', label: 'Projectile Speed', unit: ' m/s', min: 1000, max: 5000, step: 10, value: 1800, digits: 0 },
    { key: 'sprayAngle', label: 'Spray Angle', unit: '°', min: 0, max: 3, step: 0.01, value: 0.6, digits: 2 },
    { key: 'spraySigmas', label: 'Spray circle edge at', unit: 'σ of a normal spread (none land outside)', min: 1, max: 4, step: 0.1, value: 2, digits: 1 },
];
const SHIP_SLIDERS = [
    { key: 'radius', label: 'Hitbox Radius', unit: ' meters', min: 0.1, max: 20, step: 0.1, value: 2, digits: 1 },
    { key: 'sideG', label: 'Side Acceleration', unit: 'G', min: 0, max: 20, step: 0.1, value: 10, digits: 1 },
    { key: 'upG', label: 'Up Acceleration', unit: 'G', min: 0, max: 20, step: 0.1, value: 10, digits: 1 },
    { key: 'forwardG', label: 'Forward Acceleration', unit: 'G', min: 0, max: 40, step: 0.1, value: 10, digits: 1 },
];
const ALL_SLIDERS = [...WEAPON_SLIDERS, ...SHIP_SLIDERS];

// The two parties. fill = RGB of their ship renders; defaults = the weapon and
// ship presets selected when the page loads.
const parties = [
    { key: 'pilot', title: 'Pilot', fill: [0, 123, 255], stroke: '#3d8bfd',
        defaults: { weapon: 'weapon1', ship: 'm60' } },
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
// Ship model silhouettes (see tools/extract_ship.py and ships/ships.js)
// ---------------------------------------------------------------------------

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

// The hitbox circle as cells, so circle mode uses the same calculation.
const circleViewCache = new Map();
function circleView(radius) {
    if (circleViewCache.has(radius)) return circleViewCache.get(radius);
    const res = Math.max(0.01, radius / 60);
    const n = Math.ceil(radius / res);
    const cells = [];
    for (let i = -n; i < n; i++) {
        for (let j = -n; j < n; j++) {
            const x = (i + 0.5) * res, y = (j + 0.5) * res;
            if (x * x + y * y <= radius * radius) cells.push(x, y);
        }
    }
    const spans = [];
    for (let j = -n; j < n; j++) {
        const y = (j + 0.5) * res;
        const w = Math.sqrt(Math.max(0, radius * radius - y * y));
        if (w > 0) spans.push(-w, w, y);
    }
    const view = { radius, res, cells: new Float32Array(cells), spans: new Float32Array(spans) };
    if (circleViewCache.size > 8) circleViewCache.clear();
    circleViewCache.set(radius, view);
    return view;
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
    const ship = party.stats;
    const weapon = otherParty(party).stats;
    const travel_time = distance / weapon.speed;
    const moveFor = (g) => 0.5 * 9.8 * g * Math.pow(travel_time, 2);
    const sprayRadiusMeters = Math.tan(weapon.sprayAngle * Math.PI / 180) * distance;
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
    const half = (view) => shipModel
        ? { w: shipModel[view].widthM / 2, h: shipModel[view].heightM / 2 }
        : { w: party.stats.radius, h: party.stats.radius };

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
    const radiusMeters = party.stats.radius;
    const radiusPixels = radiusMeters * pixelsPerMeter;
    const sprayRadiusPixels = sprayRadiusMeters * pixelsPerMeter;
    // Canvas position (y down) of each moved hitbox.
    const dodges = scene.map((d) => ({
        ...d,
        x: centerX + d.dxM * pixelsPerMeter,
        y: centerY - d.dyM * pixelsPerMeter,
    }));

    // Spray area: an even orange tint inside the spray circle.
    if (sprayRadiusPixels > 1) {
        ctx.fillStyle = 'rgba(255, 152, 0, 0.15)';
        ctx.beginPath();
        ctx.arc(centerX, centerY, sprayRadiusPixels, 0, 2 * Math.PI);
        ctx.fill();
    }

    for (const d of dodges) {
        // Hitbox after dodging
        if (shipModel) {
            drawShipImage(party, shipModel[d.view], d.x, d.y);
        } else {
            ctx.beginPath();
            ctx.arc(d.x, d.y, radiusPixels, 0, 2 * Math.PI);
            ctx.strokeStyle = party.stroke;
            ctx.lineWidth = 2;
            ctx.setLineDash([3, 3]);
            ctx.stroke();
            ctx.setLineDash([]);
        }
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

    // With a ship model, mark the part of each moved ship closest to the aim point.
    for (const d of dodges) {
        d.nearest = null;
        if (!shipModel) continue;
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
        const view = shipModel ? shipModel[d.view] : circleView(radiusMeters);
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
// no part of the moved hitbox is inside it.
//  - circle: the closest point is (displacement - hitbox radius) away.
//  - ship model: the closest filled cell of the moved silhouette.
function updateVerdict(party, travelTime, sprayRadiusMeters, spraySigmas, sigma, dodges) {
    const radiusMeters = party.stats.radius;
    const rows = VERDICT_ORDER.map((key) => dodges.find((d) => d.key === key)).map((d) => {
        const closest = d.nearest ? d.nearest.dist : d.displacement - radiusMeters;
        const margin = closest - sprayRadiusMeters;
        const ok = margin > 0;
        const hitbox = d.nearest
            ? `Nearest part of ${party.shipModel.name}: ${closest.toFixed(2)} m from aim point`
            : `Hitbox radius: ${radiusMeters.toFixed(1)} m`;
        // Details go in the hover text; the box itself just says the result.
        const pct = (p) => `${(100 * p).toFixed(p < 0.1 ? 2 : 1)}%`;
        const details = [
            `Hit chance (normal spray): ${pct(d.hitChance)}`,
            `Hit chance without dodging: ${pct(d.stillChance)}`,
            `Spray σ: ${sigma.toFixed(2)} m (cut off at the circle, ${spraySigmas.toFixed(1)}σ)`,
            `${ok ? 'Clears' : 'Short of'} the spray circle by ${Math.abs(margin).toFixed(2)} m`,
            `Acceleration: ${d.g.toFixed(1)} G`,
            `Moves ${d.displacement.toFixed(2)} m`,
            hitbox,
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
const shipName = (party) => (party.shipPreset === 'custom' ? 'custom ship' : shipPresets[party.shipPreset].name);
const weaponName = (party) => (party.weaponPreset === 'custom' ? 'custom weapon' : party.weaponList[party.weaponPreset].name);
function updateHeadings(party) {
    const s = party.stats;
    const other = otherParty(party);
    party.els.subtitle.textContent = `${shipName(party)} dodging ${other.title}'s ${weaponName(other)}`;
    party.els.weaponSummary.textContent =
        `— ${s.speed.toFixed(0)} m/s · ${s.sprayAngle.toFixed(2)}° · circle ${s.spraySigmas.toFixed(1)}σ`;
    party.els.shipSummary.textContent =
        (party.shipModel ? `— ${party.shipModel.name} model` : `— r ${s.radius.toFixed(1)} m`) +
        (party.shipPreset === 'custom' ? '' : party.boostBox.checked ? ' · boost' : ' · no boost') +
        ` · side ${s.sideG.toFixed(1)} · up ${s.upG.toFixed(1)} · fwd ${s.forwardG.toFixed(1)} G`;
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
    { label: 'Strafes', keys: ['side', 'up'] },
    { label: 'Forward', keys: ['forward'] },
];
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
            party.shipModel ? party.shipModel[d.view] : circleView(party.stats.radius),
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

const ribbonDistances = [];
for (let m = Number(distanceSlider.min); m <= Number(distanceSlider.max); m += RIBBON_STEP) ribbonDistances.push(m);
let ribbons = []; // per RIBBON_ROWS entry: the ribbon element and its segments

function buildRibbons() {
    const marker = document.getElementById('ribbonMarker');
    ribbons = RIBBON_ROWS.map(({ label: text, keys }, row) => {
        const label = document.createElement('div');
        label.className = 'ribbon-label';
        label.textContent = text;
        label.style.gridRow = row + 1;
        const ribbon = document.createElement('div');
        ribbon.className = 'ribbon';
        ribbon.style.gridRow = row + 1;
        ribbon.setAttribute('role', 'img');
        const segments = ribbonDistances.map((m, i) => {
            const seg = document.createElement('div');
            // Each sample colours the 25 m either side of it; the ends get half.
            seg.style.flexGrow = i === 0 || i === ribbonDistances.length - 1 ? 0.5 : 1;
            ribbon.appendChild(seg);
            return seg;
        });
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
}

function updateRibbons() {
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
                `${label} at ${ribbonDistances[i]} m: ${winner ? `${winner.title} advantage` : 'even'}`,
                // Say which way each ship dodges when the ribbon has a choice.
                ...parties.map((p, k) => `${p.title} hit chance: ${pct(best[k].chance)}` +
                    (keys.length > 1 ? ` (${best[k].label.toLowerCase()})` : '')),
            ].join('\n');
        });
        const min = Number(distanceSlider.min), max = Number(distanceSlider.max);
        const missAt = parties.map((p, k) => missDistance(p, row, chances.map((c) => c[k][row].chance)));
        const misses = parties.map((p, k) => {
            const at = missAt[k];
            const el = missMarkers[k];
            el.hidden = at === null;
            const ship = `${p.title}'s ${shipName(p)}`;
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
            parties.map((p, i) => `${p.title} has the advantage at ${count[i]}`).join(', ') +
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

function applyShipPreset(party, key) {
    party.shipPreset = key;
    const preset = shipPresets[key];
    party.boostBox.disabled = !preset; // Custom uses its slider values as they are
    if (preset) {
        if (preset.radius !== undefined) setStat(party, 'radius', preset.radius);
        // Presets without measured per-direction figures use their one value for all.
        // Without boost, take the boost multiplier back out.
        const accel = (dir) => (preset.g ? preset.g[dir] : preset.acceleration) /
            (preset.boost && !party.boostBox.checked ? preset.boost[dir] : 1);
        setStat(party, 'sideG', accel('side'));
        setStat(party, 'upG', accel('up'));
        setStat(party, 'forwardG', accel('forward'));
        // Ships with an extracted model use its silhouette; others use the circle.
        const model = preset.model && (window.SHIP_MODELS || []).find((m) => m.id === preset.model);
        useShipModel(party, model ? { ...model, name: preset.name } : null);
        // Custom keeps the list of the ship it was adjusted from.
        useWeaponList(party, preset.weapons || weaponPresets);
    }
    shipChanged(party);
}

// Use an extracted ship model (from ships/ships.js), or null for the circle.
function useShipModel(party, raw) {
    party.shipModel = raw ? prepareShipModel(raw, party.fill) : null;
    party.sliders.radius.disabled = !!party.shipModel;
}

// Moving a slider by hand switches that group's preset to Custom.
function markCustom(party, group) {
    party[group === 'weapon' ? 'weaponPreset' : 'shipPreset'] = 'custom';
    party.els[`${group}Presets`].value = 'custom';
    if (group === 'ship') party.boostBox.disabled = true;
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
            subtitle: root.querySelector('.party-subtitle'),
            verdicts: root.querySelector('.verdicts'),
            shipPresets: root.querySelector('.ship-presets'),
            weaponPresets: root.querySelector('.weapon-presets'),
            weaponSummary: root.querySelector('.weapon-summary'),
            shipSummary: root.querySelector('.ship-summary'),
        },
    });
    party.ctx = party.canvas.getContext('2d');
    root.querySelector('.party-title').textContent = party.title;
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

window.addEventListener('resize', resizeCanvases);

// Keyboard: arrow keys adjust the Pilot's hitbox radius (up/down) and side G (left/right).
window.addEventListener('keydown', (e) => {
    const pilot = parties[0];
    const steps = { ArrowUp: ['radius', 0.1], ArrowDown: ['radius', -0.1], ArrowRight: ['sideG', 0.1], ArrowLeft: ['sideG', -0.1] };
    const step = steps[e.key];
    if (!step || e.target.matches('input, select')) return; // sliders and dropdowns handle their own keys
    const [key, delta] = step;
    const s = pilot.sliders[key];
    setStat(pilot, key, Math.min(parseFloat(s.max), Math.max(parseFloat(s.min), pilot.stats[key] + delta)));
    markCustom(pilot, 'ship');
    shipChanged(pilot);
});

resizeCanvases();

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
