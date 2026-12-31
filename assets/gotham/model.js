/*
 * Gotham City — a small, original, procedural 3D model for StarArena.
 * The geometry is deliberately made from simple boxes and pyramids so the
 * project works without downloaded game assets or a WebGL dependency.
 */

export const CITY_BOUNDS = Object.freeze({ minX: -100, maxX: 100, minZ: -80, maxZ: 80 });

export const LANDMARKS = Object.freeze([
  {
    id: 'city-hall',
    name: 'Gotham City Hall',
    short: 'City Hall',
    district: 'Centrum',
    x: -16,
    z: -16,
    w: 20,
    d: 15,
    markerY: 40,
    description: 'Klasycystyczna siedziba władz Gotham. Kolumny, kopuła i wieża nadają centrum miasta charakterystyczny, poważny wygląd.',
    meta: ['Centrum', 'Symbole władzy', 'Lokalizacja z Arkham Knight'],
  },
  {
    id: 'wayne-enterprises',
    name: 'Wayne Enterprises',
    short: 'Wayne Enterprises',
    district: 'Dzielnica finansowa',
    x: 15,
    z: 18,
    markerY: 51,
    description: 'Wysoka wieża korporacji Waynów. Stopniowana sylwetka i czerwony akcent na szczycie wyróżniają ją spośród pozostałych wieżowców.',
    meta: ['Wieżowiec', 'Dzielnica finansowa', 'Lokalizacja z Arkham Knight'],
  },
  {
    id: 'museum',
    name: 'Gotham Museum',
    short: 'Gotham Museum',
    district: 'Stare Miasto',
    x: -20,
    z: 28,
    w: 20,
    d: 14,
    markerY: 19,
    description: 'Muzeum o monumentalnej fasadzie. Rząd kolumn i niski dach tworzą kontrast dla nowoczesnych wież w centrum.',
    meta: ['Stare Miasto', 'Muzeum', 'Lokalizacja z Arkham Knight'],
  },
  {
    id: 'wayne-manor',
    name: 'Wayne Manor',
    short: 'Wayne Manor',
    district: 'Dzielnica Waynów',
    x: 78,
    z: 58,
    markerY: 27,
    description: 'Posiadłość Waynów po wschodniej stronie rzeki. Dwie wieże i szeroki dach nadają budynkowi rodzinny, rezydencjonalny charakter.',
    meta: ['Posiadłość', 'Wschodni brzeg', 'Lokalizacja z Arkham Knight'],
  },
  {
    id: 'arkham',
    name: 'Arkham Asylum',
    short: 'Arkham Asylum',
    district: 'Wzgórze Arkham',
    x: -72,
    z: -56,
    markerY: 38,
    description: 'Ośrodek na wzgórzu, otoczony masywnymi budynkami i wieżą. To jeden z najbardziej rozpoznawalnych punktów miasta z gry.',
    meta: ['Wzgórze', 'Ośrodek', 'Lokalizacja z Arkham Knight'],
  },
  {
    id: 'bridge',
    name: 'Gotham Bridge',
    short: 'Gotham Bridge',
    district: 'Gotham River',
    x: 48,
    z: 0,
    markerY: 10,
    description: 'Główna przeprawa nad Gotham River. Łączy dwie części miasta i prowadzi przez nią główna droga.',
    meta: ['Most', 'Gotham River', 'Lokalizacja z Arkham Knight'],
  },
]);

const BUILDING_COLORS = ['#34465a', '#3d4b5c', '#46515d', '#2f4054', '#505766', '#3b4c58', '#58606a'];
const ROAD_X = [-45, 0, 28, 75];
const ROAD_Z = [-40, 0, 40];

function createRandom(seed) {
  let value = seed >>> 0;
  return () => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

function hashString(value) {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function quad(x1, z1, x2, z2, y = 0) {
  return [[x1, y, z1], [x2, y, z1], [x2, y, z2], [x1, y, z2]];
}

function addBox(city, spec) {
  city.objects.push({ type: 'box', y: 0, windows: false, ...spec });
}

function addPyramid(city, spec) {
  city.objects.push({ type: 'pyramid', y: 0, ...spec });
}

function addCylinder(city, spec) {
  city.objects.push({ type: 'cylinder', y: 0, segments: 12, ...spec });
}

function overlapsRoad(x, z, w, d) {
  const margin = 4;
  return ROAD_X.some((roadX) => Math.abs(x - roadX) < w / 2 + margin)
    || ROAD_Z.some((roadZ) => Math.abs(z - roadZ) < d / 2 + margin);
}

function makeGroundAndRoads(city) {
  city.ground = [{ points: quad(-100, -80, 100, 80), fill: '#111c28' }];
  city.blocks = [];
  const xBlocks = [[-98, -49], [-41, -4], [4, 24], [64, 98]];
  const zBlocks = [[-78, -44], [-36, -4], [4, 36], [44, 78]];
  let blockIndex = 0;
  for (const [x1, x2] of xBlocks) {
    for (const [z1, z2] of zBlocks) {
      city.blocks.push({
        points: quad(x1, z1, x2, z2, 0.015),
        fill: blockIndex % 2 ? '#182633' : '#1a2935',
      });
      blockIndex += 1;
    }
  }

  city.river = [
    { points: quad(36, -80, 60, 80, 0.04), fill: '#0d2b40' },
    { points: quad(36, -80, 38, 80, 0.05), fill: '#34434b' },
    { points: quad(58, -80, 60, 80, 0.05), fill: '#34434b' },
  ];

  city.roads = [
    // The main road crosses the river on the bridge.
    { points: quad(-100, -4, 100, 4, 0.07), fill: '#303b47' },
    // The other east-west roads stop at the river banks.
    { points: quad(-100, -43, 34, -37, 0.07), fill: '#303b47' },
    { points: quad(62, -43, 100, -37, 0.07), fill: '#303b47' },
    { points: quad(-100, 37, 34, 43, 0.07), fill: '#303b47' },
    { points: quad(62, 37, 100, 43, 0.07), fill: '#303b47' },
    // North-south streets.
    { points: quad(-48, -80, -42, 80, 0.07), fill: '#303b47' },
    { points: quad(-4, -80, 4, 80, 0.07), fill: '#303b47' },
    { points: quad(25, -80, 31, 80, 0.07), fill: '#303b47' },
    { points: quad(72, -80, 78, 80, 0.07), fill: '#303b47' },
  ];

  city.markings = [];
  for (const z of ROAD_Z) {
    const segments = z === 0 ? [[-96, 96]] : [[-96, 30], [66, 96]];
    for (const [from, to] of segments) {
      for (let x = from; x < to; x += 12) {
        city.markings.push({ points: quad(x, z - 0.22, Math.min(x + 6, to), z + 0.22, 0.09), fill: '#8b8466' });
      }
    }
  }
  for (const x of ROAD_X) {
    for (let z = -76; z < 80; z += 12) {
      city.markings.push({ points: quad(x - 0.22, z, x + 0.22, Math.min(z + 6, 80), 0.09), fill: '#8b8466' });
    }
  }

  city.streetlights = [
    [-45, -40], [-45, 0], [-45, 40], [0, -40], [0, 40],
    [28, -40], [28, 40], [75, -40], [75, 0], [75, 40],
    [-20, 0], [20, 0], [-20, 40], [20, -40],
  ].map(([x, z]) => ({ x, z }));

  city.cars = [
    { axis: 'x', lane: -1.8, offset: 12, speed: 8, direction: 1, color: '#e8b85c' },
    { axis: 'x', lane: 1.8, offset: 92, speed: 10, direction: -1, color: '#b84c58' },
    { axis: 'x', lane: -1.8, offset: 145, speed: 7, direction: 1, color: '#7fb7d4' },
    { axis: 'x', lane: 1.8, offset: 38, speed: 9, direction: -1, color: '#d7d9d2' },
    { axis: 'z', lane: -1.8, offset: 20, speed: 8, direction: 1, color: '#c85c65' },
    { axis: 'z', lane: 1.8, offset: 104, speed: 9, direction: -1, color: '#e2b45e' },
    { axis: 'z', lane: -1.8, offset: 62, speed: 7, direction: 1, color: '#8ab6cc' },
    { axis: 'z', lane: 75 + 1.8, offset: 30, speed: 8, direction: -1, color: '#d7d9d2' },
  ];
}

function addLandmarkGeometry(city) {
  const hall = LANDMARKS.find((item) => item.id === 'city-hall');
  addBox(city, { id: 'city-hall', x: hall.x, z: hall.z, w: 20, d: 15, h: 10, color: '#59636d' });
  addBox(city, { id: 'city-hall', x: hall.x, z: hall.z, w: 16, d: 12, h: 10, y: 10, color: '#68727a', windows: true });
  addBox(city, { id: 'city-hall', x: hall.x, z: hall.z, w: 8, d: 8, h: 8, y: 20, color: '#75808a', windows: true });
  addCylinder(city, { id: 'city-hall', x: hall.x, z: hall.z, radius: 4.5, height: 4, y: 28, color: '#7c858b' });
  addPyramid(city, { id: 'city-hall', x: hall.x, z: hall.z, w: 9, d: 9, h: 4, y: 32, color: '#34404d' });
  addBox(city, { id: 'city-hall', x: hall.x, z: hall.z - 8.5, w: 18, d: 2, h: 1, color: '#8b8d88' });
  for (const offset of [-6, -3, 0, 3, 6]) {
    addBox(city, { id: 'city-hall', x: hall.x + offset, z: hall.z - 8.1, w: 1.1, d: 1.1, h: 8, y: 1, color: '#b0a895' });
  }

  const wayne = LANDMARKS.find((item) => item.id === 'wayne-enterprises');
  addBox(city, { id: 'wayne-enterprises', x: wayne.x, z: wayne.z, w: 14, d: 14, h: 30, color: '#354454', windows: true });
  addBox(city, { id: 'wayne-enterprises', x: wayne.x, z: wayne.z, w: 9, d: 9, h: 8, y: 30, color: '#425367', windows: true });
  addBox(city, { id: 'wayne-enterprises', x: wayne.x, z: wayne.z, w: 0.6, d: 0.6, h: 8, y: 38, color: '#9aa7b5' });
  addBox(city, { id: 'wayne-enterprises', x: wayne.x, z: wayne.z, w: 2, d: 2, h: 1, y: 37, color: '#d84b5c' });

  const museum = LANDMARKS.find((item) => item.id === 'museum');
  addBox(city, { id: 'museum', x: museum.x, z: museum.z, w: 20, d: 14, h: 9, color: '#8a8175' });
  addPyramid(city, { id: 'museum', x: museum.x, z: museum.z, w: 21, d: 15, h: 4, y: 9, color: '#4b5360' });
  addBox(city, { id: 'museum', x: museum.x, z: museum.z - 8.5, w: 20, d: 2, h: 1, color: '#a49a87' });
  for (const offset of [-7, -3.5, 0, 3.5, 7]) {
    addBox(city, { id: 'museum', x: museum.x + offset, z: museum.z - 7.4, w: 1.2, d: 1.2, h: 8, y: 1, color: '#c0b39a' });
  }

  const manor = LANDMARKS.find((item) => item.id === 'wayne-manor');
  addBox(city, { id: 'wayne-manor', x: manor.x, z: manor.z, w: 24, d: 18, h: 8, color: '#5c5960', windows: true });
  addBox(city, { id: 'wayne-manor', x: manor.x - 9, z: manor.z - 5, w: 5, d: 5, h: 14, color: '#68636a', windows: true });
  addBox(city, { id: 'wayne-manor', x: manor.x + 9, z: manor.z + 5, w: 5, d: 5, h: 12, color: '#68636a', windows: true });
  addPyramid(city, { id: 'wayne-manor', x: manor.x - 9, z: manor.z - 5, w: 6, d: 6, h: 5, y: 14, color: '#303b49' });
  addPyramid(city, { id: 'wayne-manor', x: manor.x + 9, z: manor.z + 5, w: 6, d: 6, h: 5, y: 12, color: '#303b49' });
  addPyramid(city, { id: 'wayne-manor', x: manor.x, z: manor.z, w: 25, d: 19, h: 4, y: 8, color: '#343e4b' });

  const arkham = LANDMARKS.find((item) => item.id === 'arkham');
  addCylinder(city, { id: 'arkham', x: arkham.x, z: arkham.z, radius: 24, height: 2, color: '#26372f' });
  addBox(city, { id: 'arkham', x: arkham.x, z: arkham.z, w: 26, d: 18, h: 13, y: 2, color: '#4c5558', windows: true });
  addBox(city, { id: 'arkham', x: arkham.x - 8, z: arkham.z + 4, w: 10, d: 12, h: 20, y: 2, color: '#535d60', windows: true });
  addBox(city, { id: 'arkham', x: arkham.x + 10, z: arkham.z - 4, w: 7, d: 7, h: 28, y: 2, color: '#5d6669', windows: true });
  addPyramid(city, { id: 'arkham', x: arkham.x + 10, z: arkham.z - 4, w: 8, d: 8, h: 5, y: 30, color: '#303b43' });

  const bridge = LANDMARKS.find((item) => item.id === 'bridge');
  addBox(city, { id: 'bridge', x: bridge.x, z: bridge.z, w: 38, d: 10, h: 1, y: 0.1, color: '#59636a' });
  addBox(city, { id: 'bridge', x: bridge.x, z: bridge.z - 5.2, w: 38, d: 0.5, h: 2, y: 1.1, color: '#a0a6a5' });
  addBox(city, { id: 'bridge', x: bridge.x, z: bridge.z + 5.2, w: 38, d: 0.5, h: 2, y: 1.1, color: '#a0a6a5' });
  for (const x of [38, 58]) {
    for (const z of [-4, 4]) {
      addBox(city, { id: 'bridge', x, z, w: 2, d: 2, h: 4, color: '#46515a' });
    }
  }
}

export function createCity() {
  const city = {
    bounds: { ...CITY_BOUNDS },
    objects: [],
    landmarks: LANDMARKS.map((item) => ({ ...item })),
  };
  makeGroundAndRoads(city);

  const random = createRandom(0x474f54484d);
  const occupied = LANDMARKS.map((item) => ({ ...item }));
  let buildingIndex = 0;
  for (let attempt = 0; attempt < 1400 && buildingIndex < 48; attempt += 1) {
    const x = -92 + random() * 184;
    const z = -72 + random() * 144;
    const w = 6 + random() * 7;
    const d = 6 + random() * 7;
    let h = 8 + random() * 23;
    if (random() > 0.82) h += 12;
    if (x - w / 2 < -98 || x + w / 2 > 98 || z - d / 2 < -78 || z + d / 2 > 78) continue;
    // Keep the river and its banks clear.
    if (x + w / 2 > 32 && x - w / 2 < 64) continue;
    if (overlapsRoad(x, z, w, d)) continue;
    const touchesLandmark = occupied.some((item) => (
      Math.abs(x - item.x) < (w + item.w) / 2 + 5
      && Math.abs(z - item.z) < (d + item.d) / 2 + 5
    ));
    if (touchesLandmark) continue;
    const touchesBuilding = city.objects.some((object) => object.type === 'box'
      && object.primary
      && object.id.startsWith('tower-')
      && Math.abs(x - object.x) < (w + object.w) / 2 + 3
      && Math.abs(z - object.z) < (d + object.d) / 2 + 3);
    if (touchesBuilding) continue;

    const id = `tower-${buildingIndex}`;
    const color = BUILDING_COLORS[Math.floor(random() * BUILDING_COLORS.length)];
    addBox(city, { id, x, z, w, d, h, color, windows: true, seed: buildingIndex + 1, primary: true });
    // A few setback roofs and antennas make the skyline less uniform.
    if (h > 20 && buildingIndex % 3 === 0) {
      addBox(city, {
        id,
        x: x + w * 0.16,
        z: z - d * 0.12,
        w: w * 0.42,
        d: d * 0.42,
        h: 3,
        y: h,
        color: '#273747',
      });
    }
    if (buildingIndex % 4 === 0) {
      addBox(city, { id, x: x - w * 0.25, z: z + d * 0.2, w: 0.35, d: 0.35, h: 5, y: h, color: '#8996a3' });
    }
    buildingIndex += 1;
  }

  addLandmarkGeometry(city);
  return city;
}

export function createCamera(overrides = {}) {
  return {
    yaw: 0.72,
    pitch: 0.58,
    zoom: 1,
    targetX: 0,
    targetZ: 0,
    ...overrides,
  };
}

export function cameraDirection(camera) {
  return [
    Math.sin(camera.yaw) * Math.cos(camera.pitch),
    Math.sin(camera.pitch),
    Math.cos(camera.yaw) * Math.cos(camera.pitch),
  ];
}

export function depthOf(point, camera) {
  const dx = point[0] - camera.targetX;
  const dz = point[2] - camera.targetZ;
  return dx * Math.sin(camera.yaw) * Math.cos(camera.pitch)
    + point[1] * Math.sin(camera.pitch)
    + dz * Math.cos(camera.yaw) * Math.cos(camera.pitch);
}

/** Orthographic projection: x/y are screen coordinates, depth is for painting. */
export function projectPoint(point, camera, width, height) {
  const dx = point[0] - camera.targetX;
  const dz = point[2] - camera.targetZ;
  const scale = Math.min(width / 230, height / 170) * camera.zoom;
  const screenX = dx * Math.cos(camera.yaw) - dz * Math.sin(camera.yaw);
  const screenY = dx * Math.sin(camera.yaw) * Math.sin(camera.pitch)
    - point[1] * Math.cos(camera.pitch)
    + dz * Math.cos(camera.yaw) * Math.sin(camera.pitch);
  return {
    x: width / 2 + screenX * scale,
    y: height / 2 + 24 + screenY * scale,
    depth: depthOf(point, camera),
  };
}

function shadeColor(hex, factor) {
  const value = hex.replace('#', '');
  const number = Number.parseInt(value.length === 3
    ? value.split('').map((character) => character + character).join('')
    : value, 16);
  // Multiplying alone makes dark night palette colors look muddy in daylight.
  // Blend brighter daylight shades slightly toward white as well.
  const boost = factor > 1 ? Math.min(0.45, (factor - 1) * 0.7) : 0;
  const red = clamp(Math.round((((number >> 16) & 255) * factor) * (1 - boost) + 255 * boost), 0, 255);
  const green = clamp(Math.round((((number >> 8) & 255) * factor) * (1 - boost) + 255 * boost), 0, 255);
  const blue = clamp(Math.round(((number & 255) * factor) * (1 - boost) + 255 * boost), 0, 255);
  return `rgb(${red}, ${green}, ${blue})`;
}

function averageDepth(points, camera) {
  return points.reduce((sum, point) => sum + depthOf(point, camera), 0) / points.length;
}

function polygon(points, fill, id, camera, options = {}) {
  return {
    kind: 'polygon',
    points,
    fill,
    stroke: options.stroke || 'rgba(3, 8, 16, .28)',
    lineWidth: options.lineWidth ?? 0.65,
    id,
    depth: averageDepth(points, camera) + (options.bias || 0),
  };
}

function boxFaces(object) {
  const { x, z, w, d, h, y } = object;
  const x0 = x - w / 2;
  const x1 = x + w / 2;
  const z0 = z - d / 2;
  const z1 = z + d / 2;
  const y0 = y;
  const y1 = y + h;
  return [
    {
      index: 0,
      normal: [0, 0, -1],
      origin: [x0, y0, z0],
      u: [w, 0, 0],
      v: [0, h, 0],
      width: w,
      points: [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]],
    },
    {
      index: 1,
      normal: [0, 0, 1],
      origin: [x1, y0, z1],
      u: [-w, 0, 0],
      v: [0, h, 0],
      width: w,
      points: [[x1, y0, z1], [x0, y0, z1], [x0, y1, z1], [x1, y1, z1]],
    },
    {
      index: 2,
      normal: [-1, 0, 0],
      origin: [x0, y0, z1],
      u: [0, 0, -d],
      v: [0, h, 0],
      width: d,
      points: [[x0, y0, z1], [x0, y0, z0], [x0, y1, z0], [x0, y1, z1]],
    },
    {
      index: 3,
      normal: [1, 0, 0],
      origin: [x1, y0, z0],
      u: [0, 0, d],
      v: [0, h, 0],
      width: d,
      points: [[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]],
    },
  ];
}

function facePoint(face, u, v, offset = 0) {
  return [
    face.origin[0] + face.u[0] * u + face.v[0] * v + face.normal[0] * offset,
    face.origin[1] + face.u[1] * u + face.v[1] * v + face.normal[1] * offset,
    face.origin[2] + face.u[2] * u + face.v[2] * v + face.normal[2] * offset,
  ];
}

function windowPolygons(object, face, camera, night) {
  const columns = Math.max(1, Math.min(4, Math.floor(face.width / 3.2)));
  const rows = Math.max(1, Math.min(7, Math.floor(object.h / 3.8)));
  const result = [];
  const seed = hashString(object.id) + (object.seed || 0) * 97;
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const random = (seed + row * 31 + column * 17 + face.index * 13) >>> 0;
      const lit = random % 100 < (night ? 46 : 18);
      const uCenter = (column + 0.5) / columns;
      const vCenter = (row + 0.58) / rows;
      const uRadius = Math.min(0.22 / face.width, 0.18 / columns);
      const vRadius = Math.min(0.42 / object.h, 0.16 / rows);
      const points = [
        facePoint(face, uCenter - uRadius, vCenter - vRadius, 0.035),
        facePoint(face, uCenter + uRadius, vCenter - vRadius, 0.035),
        facePoint(face, uCenter + uRadius, vCenter + vRadius, 0.035),
        facePoint(face, uCenter - uRadius, vCenter + vRadius, 0.035),
      ];
      let fill;
      if (night) fill = lit ? (random % 13 === 0 ? '#b9d9e8' : '#ffd77a') : '#172b3c';
      else fill = lit ? '#a9c4d1' : '#314b60';
      result.push(polygon(points, fill, object.id, camera, { stroke: 'transparent', lineWidth: 0, bias: 0.08 }));
    }
  }
  return result;
}

function boxItems(object, camera, options) {
  const items = [];
  const direction = cameraDirection(camera);
  const night = options.night !== false;
  for (const face of boxFaces(object)) {
    const visibility = face.normal[0] * direction[0] + face.normal[1] * direction[1] + face.normal[2] * direction[2];
    if (visibility <= 0.001) continue;
    const light = clamp(0.76 + face.normal[0] * 0.08 + face.normal[2] * 0.06, 0.62, 0.94);
    const daylight = clamp(light + 0.62, 0.9, 1.38);
    items.push(polygon(face.points, shadeColor(object.color, night ? light : daylight), object.id, camera));
    if (object.windows) items.push(...windowPolygons(object, face, camera, night));
  }
  const { x, z, w, d, h, y } = object;
  const roof = [[x - w / 2, y + h, z - d / 2], [x + w / 2, y + h, z - d / 2], [x + w / 2, y + h, z + d / 2], [x - w / 2, y + h, z + d / 2]];
  const roofColor = object.roofColor
    ? shadeColor(object.roofColor, night ? 1 : 1.35)
    : shadeColor(object.color, night ? 0.72 : 1.08);
  items.push(polygon(roof, roofColor, object.id, camera, { bias: 0.02 }));
  return items;
}

function pyramidItems(object, camera, night) {
  const { x, z, w, d, h, y } = object;
  const base = [
    [x - w / 2, y, z - d / 2],
    [x + w / 2, y, z - d / 2],
    [x + w / 2, y, z + d / 2],
    [x - w / 2, y, z + d / 2],
  ];
  const top = [x, y + h, z];
  return base.map((point, index) => polygon(
    [point, base[(index + 1) % 4], top],
    shadeColor(object.color, (night ? 0.72 : 1.18) + index * 0.07),
    object.id,
    camera,
  ));
}

function cylinderItems(object, camera, night) {
  const { x, z, radius, height, y, segments } = object;
  const direction = cameraDirection(camera);
  const items = [];
  for (let index = 0; index < segments; index += 1) {
    const angleA = (index / segments) * Math.PI * 2;
    const angleB = ((index + 1) / segments) * Math.PI * 2;
    const normal = [Math.cos((angleA + angleB) / 2), 0, Math.sin((angleA + angleB) / 2)];
    if (normal[0] * direction[0] + normal[2] * direction[2] <= 0.001) continue;
    const a = [x + Math.cos(angleA) * radius, y, z + Math.sin(angleA) * radius];
    const b = [x + Math.cos(angleB) * radius, y, z + Math.sin(angleB) * radius];
    const c = [b[0], y + height, b[2]];
    const d = [a[0], y + height, a[2]];
    items.push(polygon([a, b, c, d], shadeColor(object.color, (night ? 0.72 : 1.18) + index / segments * 0.2), object.id, camera));
  }
  const top = [];
  for (let index = 0; index < segments; index += 1) {
    const angle = (index / segments) * Math.PI * 2;
    top.push([x + Math.cos(angle) * radius, y + height, z + Math.sin(angle) * radius]);
  }
  items.push(polygon(top, shadeColor(object.color, night ? 0.9 : 1.3), object.id, camera, { bias: 0.02 }));
  return items;
}

function objectItems(object, camera, options) {
  if (object.type === 'box') return boxItems(object, camera, options);
  if (object.type === 'pyramid') return pyramidItems(object, camera, options.night !== false);
  if (object.type === 'cylinder') return cylinderItems(object, camera, options.night !== false);
  return [];
}

function drawSky(ctx, width, height, night) {
  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  if (night) {
    gradient.addColorStop(0, '#030713');
    gradient.addColorStop(0.58, '#0c1729');
    gradient.addColorStop(1, '#1b2b3a');
  } else {
    gradient.addColorStop(0, '#668aa9');
    gradient.addColorStop(0.6, '#a6b5bd');
    gradient.addColorStop(1, '#d2b88e');
  }
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  if (night) {
    for (let index = 0; index < 72; index += 1) {
      const x = ((index * 73 + 19) % 997) / 997 * width;
      const y = ((index * 37 + 11) % 613) / 613 * height * 0.62;
      const alpha = 0.25 + (index % 5) * 0.12;
      ctx.fillStyle = `rgba(220, 235, 255, ${alpha})`;
      ctx.fillRect(x, y, index % 7 === 0 ? 2 : 1, index % 7 === 0 ? 2 : 1);
    }
    ctx.fillStyle = '#d9e5df';
    ctx.beginPath();
    ctx.arc(width * 0.82, height * 0.16, Math.max(12, width * 0.022), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(3, 7, 19, .32)';
    ctx.beginPath();
    ctx.arc(width * 0.835, height * 0.15, Math.max(11, width * 0.021), 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(255, 231, 173, .8)';
    ctx.beginPath();
    ctx.arc(width * 0.82, height * 0.17, Math.max(18, width * 0.035), 0, Math.PI * 2);
    ctx.fill();
  }
}

const DAYLIGHT_GROUND_COLORS = {
  '#111c28': '#657679',
  '#182633': '#819092',
  '#1a2935': '#788a8d',
  '#0d2b40': '#477f9b',
  '#34434b': '#a3a494',
  '#303b47': '#5d696c',
  '#8b8466': '#ded3a7',
};

function drawGround(ctx, city, camera, width, height, night) {
  const draw = (item) => {
    const points = item.points.map((point) => projectPoint(point, camera, width, height));
    ctx.beginPath();
    points.forEach((point, index) => {
      if (index === 0) ctx.moveTo(point.x, point.y);
      else ctx.lineTo(point.x, point.y);
    });
    ctx.closePath();
    ctx.fillStyle = night ? item.fill : (DAYLIGHT_GROUND_COLORS[item.fill] || item.fill);
    ctx.fill();
  };
  city.ground.forEach(draw);
  city.blocks.forEach(draw);
  city.river.forEach(draw);
  city.roads.forEach(draw);
  city.markings.forEach(draw);
}

function drawItem(ctx, item, camera, width, height, options) {
  if (item.kind === 'polygon') {
    const points = item.points.map((point) => projectPoint(point, camera, width, height));
    ctx.beginPath();
    points.forEach((point, index) => {
      if (index === 0) ctx.moveTo(point.x, point.y);
      else ctx.lineTo(point.x, point.y);
    });
    ctx.closePath();
    ctx.fillStyle = item.fill;
    ctx.fill();
    if (item.lineWidth > 0) {
      ctx.strokeStyle = item.stroke;
      ctx.lineWidth = item.lineWidth;
      ctx.stroke();
    }
    return;
  }
  if (item.kind === 'light') {
    const base = projectPoint(item.base, camera, width, height);
    const top = projectPoint(item.top, camera, width, height);
    ctx.strokeStyle = options.night ? '#53616b' : '#59636a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(base.x, base.y);
    ctx.lineTo(top.x, top.y);
    ctx.stroke();
    if (options.night) {
      const glow = ctx.createRadialGradient(top.x, top.y, 0, top.x, top.y, 12);
      glow.addColorStop(0, 'rgba(255, 221, 145, .8)');
      glow.addColorStop(1, 'rgba(255, 221, 145, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(top.x, top.y, 12, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = options.night ? '#ffe2a0' : '#b5bdc0';
    ctx.beginPath();
    ctx.arc(top.x, top.y, 2.2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (item.kind === 'car') {
    const point = projectPoint(item.position, camera, width, height);
    ctx.fillStyle = item.color;
    ctx.beginPath();
    ctx.arc(point.x, point.y, 3.2, 0, Math.PI * 2);
    ctx.fill();
    if (options.night) {
      ctx.fillStyle = 'rgba(255, 239, 184, .85)';
      ctx.beginPath();
      ctx.arc(point.x + 3, point.y - 1, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function carPosition(car, time) {
  const range = car.axis === 'x' ? 180 : 140;
  const start = car.axis === 'x' ? -90 : -70;
  const raw = ((car.offset + time * car.speed * car.direction) % range + range) % range;
  const position = start + raw;
  return car.axis === 'x' ? [position, 0.65, car.lane] : [car.lane, 0.65, position];
}

function roundedRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawBatSignal(ctx, city, camera, width, height, time) {
  const arkham = city.landmarks.find((item) => item.id === 'arkham');
  if (!arkham) return;
  const source = projectPoint([arkham.x + 10, 34, arkham.z - 4], camera, width, height);
  const target = {
    x: source.x - width * 0.1 + Math.sin(time * 0.35) * 8,
    y: Math.max(42, source.y - height * 0.36),
  };
  const gradient = ctx.createLinearGradient(source.x, source.y, target.x, target.y);
  gradient.addColorStop(0, 'rgba(255, 231, 163, .22)');
  gradient.addColorStop(1, 'rgba(255, 231, 163, 0)');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.moveTo(source.x - 3, source.y);
  ctx.lineTo(target.x - width * 0.075, target.y);
  ctx.lineTo(target.x + width * 0.075, target.y);
  ctx.lineTo(source.x + 3, source.y);
  ctx.closePath();
  ctx.fill();

  ctx.save();
  ctx.translate(target.x, target.y);
  ctx.rotate(Math.sin(time * 0.5) * 0.035);
  const size = Math.max(0.65, width / 1100);
  ctx.scale(size, size);
  ctx.fillStyle = 'rgba(255, 235, 177, .88)';
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-8, -2, -18, -8, -31, -5);
  ctx.bezierCurveTo(-25, 2, -20, 8, -12, 10);
  ctx.bezierCurveTo(-7, 8, -4, 7, 0, 10);
  ctx.bezierCurveTo(4, 7, 7, 8, 12, 10);
  ctx.bezierCurveTo(20, 8, 25, 2, 31, -5);
  ctx.bezierCurveTo(18, -8, 8, -2, 0, 5);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-4, 3);
  ctx.lineTo(-3, -5);
  ctx.lineTo(0, -2);
  ctx.lineTo(3, -5);
  ctx.lineTo(4, 3);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawRain(ctx, width, height, time) {
  ctx.save();
  ctx.strokeStyle = 'rgba(167, 202, 224, .22)';
  ctx.lineWidth = 1;
  for (let index = 0; index < 105; index += 1) {
    const speed = 90 + (index % 7) * 17;
    const x = ((index * 83 + time * 19) % (width + 80)) - 40;
    const y = ((index * 47 + time * speed) % (height + 100)) - 50;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 5, y + 15);
    ctx.stroke();
  }
  ctx.restore();
}

export function landmarkScreenPositions(city, camera, width, height) {
  return city.landmarks.map((landmark) => ({
    ...landmark,
    screen: projectPoint([landmark.x, landmark.markerY, landmark.z], camera, width, height),
  }));
}

export function findLandmarkAt(city, camera, width, height, x, y) {
  let closest = null;
  let closestDistance = 30;
  for (const landmark of landmarkScreenPositions(city, camera, width, height)) {
    const distance = Math.hypot(landmark.screen.x - x, landmark.screen.y - y);
    if (distance < closestDistance) {
      closest = landmark;
      closestDistance = distance;
    }
  }
  return closest;
}

function drawLabels(ctx, city, camera, width, height, activeId) {
  for (const landmark of landmarkScreenPositions(city, camera, width, height)) {
    const { screen } = landmark;
    if (screen.x < -80 || screen.x > width + 80 || screen.y < -40 || screen.y > height + 40) continue;
    const active = landmark.id === activeId;
    // When a location is focused, keep its label clear of the rest of the map.
    if (activeId && !active) {
      ctx.fillStyle = 'rgba(142, 216, 237, .55)';
      ctx.beginPath();
      ctx.arc(screen.x, screen.y, 3, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    ctx.fillStyle = active ? '#ffc93d' : '#8ed8ed';
    ctx.beginPath();
    ctx.arc(screen.x, screen.y, active ? 6 : 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, .75)';
    ctx.lineWidth = 1;
    ctx.stroke();

    const text = landmark.short;
    ctx.font = '700 12px system-ui, sans-serif';
    const textWidth = ctx.measureText(text).width;
    const boxWidth = textWidth + 18;
    const boxHeight = 25;
    const boxX = clamp(screen.x - boxWidth / 2, 5, width - boxWidth - 5);
    const boxY = clamp(screen.y - 37, 5, height - boxHeight - 5);
    roundedRect(ctx, boxX, boxY, boxWidth, boxHeight, 7);
    ctx.fillStyle = active ? 'rgba(70, 52, 13, .94)' : 'rgba(5, 13, 25, .86)';
    ctx.fill();
    ctx.strokeStyle = active ? '#ffc93d' : 'rgba(142, 216, 237, .5)';
    ctx.stroke();
    ctx.fillStyle = active ? '#ffe6a0' : '#e5f4f8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, boxX + boxWidth / 2, boxY + boxHeight / 2 + 0.5);
  }
}

/**
 * Render the model into any CanvasRenderingContext2D-compatible context.
 * Keeping rendering independent from the DOM also makes the scene testable in
 * Node with @napi-rs/canvas.
 */
export function renderCity(ctx, width, height, city, camera, options = {}) {
  if (!ctx || width <= 0 || height <= 0) return;
  const settings = {
    night: true,
    rain: false,
    labels: true,
    activeId: null,
    time: 0,
    ...options,
  };
  ctx.save();
  ctx.clearRect(0, 0, width, height);
  drawSky(ctx, width, height, settings.night);
  drawGround(ctx, city, camera, width, height, settings.night);

  const items = [];
  for (const object of city.objects) items.push(...objectItems(object, camera, settings));
  for (const light of city.streetlights) {
    items.push({
      kind: 'light',
      base: [light.x, 0, light.z],
      top: [light.x, 4.5, light.z],
      depth: depthOf([light.x, 0, light.z], camera),
    });
  }
  for (const car of city.cars) {
    const position = carPosition(car, settings.time);
    items.push({ kind: 'car', position, color: car.color, depth: depthOf(position, camera) });
  }
  items.sort((a, b) => a.depth - b.depth);
  for (const item of items) drawItem(ctx, item, camera, width, height, settings);

  if (settings.night) drawBatSignal(ctx, city, camera, width, height, settings.time);
  if (settings.labels) drawLabels(ctx, city, camera, width, height, settings.activeId);
  if (settings.rain) drawRain(ctx, width, height, settings.time);

  // A subtle vignette keeps the model readable over the sky and rain.
  const vignette = ctx.createRadialGradient(width / 2, height / 2, Math.min(width, height) * 0.25, width / 2, height / 2, Math.max(width, height) * 0.72);
  vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vignette.addColorStop(1, 'rgba(0, 0, 0, .22)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}
