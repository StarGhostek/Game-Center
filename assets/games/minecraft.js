(function () {
  const GAMES = (window.GAMES = window.GAMES || []);

  const TEXB = "assets/minecraft/textures/blocks/";
  const TEXI = "assets/minecraft/textures/items/";
  const W = 48, D = 48, H = 24;

  /* ---------------- Block & item definitions (textures from supplied pack) ---------------- */
  const BLOCK_DEFS = {
    grass:      { name: "Blok trawy", icon: "grass_side", faces: { top: "grass_top", bottom: "dirt", side: "grass_side" }, hard: 0.65, tool: "shovel", drop: "dirt" },
    dirt:       { name: "Ziemia", icon: "dirt", faces: { all: "dirt" }, hard: 0.5, tool: "shovel", drop: "dirt" },
    stone:      { name: "Kamień", icon: "stone", faces: { all: "stone" }, hard: 2.4, tool: "pickaxe", drop: "cobblestone" },
    cobblestone:{ name: "Bruk", icon: "cobblestone", faces: { all: "cobblestone" }, hard: 2.4, tool: "pickaxe", drop: "cobblestone" },
    mossy_cobblestone: { name: "Porosnięty bruk", icon: "cobblestone_mossy", faces: { all: "cobblestone_mossy" }, hard: 2.4, tool: "pickaxe", drop: "mossy_cobblestone" },
    bedrock:    { name: "Skała macierzysta", icon: "bedrock", faces: { all: "bedrock" }, hard: Infinity, drop: null },
    sand:       { name: "Piasek", icon: "sand", faces: { all: "sand" }, hard: 0.5, tool: "shovel", drop: "sand", falls: true },
    gravel:     { name: "Żwir", icon: "gravel", faces: { all: "gravel" }, hard: 0.6, tool: "shovel", drop: "gravel", falls: true },
    oak_log:    { name: "Pień dębu", icon: "log_oak", faces: { top: "log_oak_top", bottom: "log_oak_top", side: "log_oak" }, hard: 0.9, tool: "axe", drop: "oak_log" },
    oak_leaves: { name: "Liście dębu", icon: "leaves_oak", faces: { all: "leaves_oak" }, hard: 0.18, transparent: true, drop: null },
    oak_planks: { name: "Deski dębowe", icon: "planks_oak", faces: { all: "planks_oak" }, hard: 0.9, tool: "axe", drop: "oak_planks" },
    glass:      { name: "Szkło", icon: "glass", faces: { all: "glass" }, hard: 0.3, transparent: true, drop: null },
    brick:      { name: "Cegły", icon: "brick", faces: { all: "brick" }, hard: 2.4, tool: "pickaxe", drop: "brick" },
    stone_bricks:{ name: "Kamienne cegły", icon: "stonebrick", faces: { all: "stonebrick" }, hard: 2.4, tool: "pickaxe", drop: "stone_bricks" },
    mossy_stone_bricks: { name: "Porosnięte kamienne cegły", icon: "stonebrick_mossy", faces: { all: "stonebrick_mossy" }, hard: 2.4, tool: "pickaxe", drop: "mossy_stone_bricks" },
    sandstone:  { name: "Piaskowiec", icon: "sandstone_normal", faces: { top: "sandstone_top", bottom: "sandstone_bottom", side: "sandstone_normal" }, hard: 1.4, tool: "pickaxe", drop: "sandstone" },
    snow:       { name: "Śnieg", icon: "snow", faces: { all: "snow" }, hard: 0.35, tool: "shovel", drop: "snow" },
    ice:        { name: "Lód", icon: "ice", faces: { all: "ice" }, hard: 0.5, tool: "pickaxe", drop: "ice" },
    soul_sand:  { name: "Piasek dusz", icon: "soul_sand", faces: { all: "soul_sand" }, hard: 0.6, tool: "shovel", drop: "soul_sand" },
    clay:       { name: "Glina", icon: "clay", faces: { all: "clay" }, hard: 0.7, tool: "shovel", drop: "clay" },
    tnt:        { name: "TNT", icon: "tnt_side", faces: { top: "tnt_top", bottom: "tnt_bottom", side: "tnt_side" }, hard: 0.01, drop: "tnt" },
    crafting_table: { name: "Stół rzemieślniczy", icon: "crafting_table_side", faces: { top: "crafting_table_top", bottom: "planks_oak", side: "crafting_table_side", front: "crafting_table_front" }, hard: 0.9, tool: "axe", drop: "crafting_table" },
    furnace:    { name: "Piec", icon: "furnace_front_off", faces: { top: "furnace_top", bottom: "furnace_side", side: "furnace_side", front: "furnace_front_off" }, hard: 2.4, tool: "pickaxe", drop: "furnace" },
    bookshelf:  { name: "Regał na książki", icon: "bookshelf", faces: { top: "planks_oak", bottom: "planks_oak", side: "bookshelf" }, hard: 0.9, tool: "axe", drop: "bookshelf" },
    glowstone:  { name: "Świecący kamień", icon: "glowstone", faces: { all: "glowstone" }, hard: 0.5, emissive: true, drop: "glowstone" },
    obsidian:   { name: "Obsydian", icon: "obsidian", faces: { all: "obsidian" }, hard: 8, tool: "pickaxe", minTier: 3, drop: "obsidian" },
    pumpkin:    { name: "Dynia", icon: "pumpkin_side", faces: { top: "pumpkin_top", bottom: "pumpkin_top", side: "pumpkin_side" }, hard: 0.8, tool: "axe", drop: "pumpkin" },
    melon:      { name: "Arbuz", icon: "melon_side", faces: { top: "melon_top", bottom: "melon_top", side: "melon_side" }, hard: 0.8, tool: "axe", drop: null },
    hay:        { name: "Belka siana", icon: "hay_block_side", faces: { top: "hay_block_top", bottom: "hay_block_top", side: "hay_block_side" }, hard: 0.6, drop: "hay" },
    coal_ore:   { name: "Ruda węgla", icon: "coal_ore", faces: { all: "coal_ore" }, hard: 2.6, tool: "pickaxe", minTier: 1, drop: "coal" },
    iron_ore:   { name: "Ruda żelaza", icon: "iron_ore", faces: { all: "iron_ore" }, hard: 2.8, tool: "pickaxe", minTier: 2, drop: "iron_ore" },
    gold_ore:   { name: "Ruda złota", icon: "gold_ore", faces: { all: "gold_ore" }, hard: 2.8, tool: "pickaxe", minTier: 2, drop: "gold_ore" },
    diamond_ore:{ name: "Ruda diamentu", icon: "diamond_ore", faces: { all: "diamond_ore" }, hard: 3.2, tool: "pickaxe", minTier: 3, drop: "diamond" },
    redstone_ore:{ name: "Ruda redstone", icon: "redstone_ore", faces: { all: "redstone_ore" }, hard: 2.8, tool: "pickaxe", minTier: 2, drop: "redstone" },
    lapis_ore:  { name: "Ruda lapisu", icon: "lapis_ore", faces: { all: "lapis_ore" }, hard: 2.8, tool: "pickaxe", minTier: 2, drop: "lapis" },
    emerald_ore:{ name: "Ruda szmaragdu", icon: "emerald_ore", faces: { all: "emerald_ore" }, hard: 3.2, tool: "pickaxe", minTier: 3, drop: "emerald" },
    diamond_block: { name: "Blok diamentu", icon: "diamond_block", faces: { all: "diamond_block" }, hard: 3, tool: "pickaxe", minTier: 3, drop: "diamond_block" },
    gold_block: { name: "Blok złota", icon: "gold_block", faces: { all: "gold_block" }, hard: 3, tool: "pickaxe", minTier: 3, drop: "gold_block" },
    iron_block: { name: "Blok żelaza", icon: "iron_block", faces: { all: "iron_block" }, hard: 3, tool: "pickaxe", minTier: 2, drop: "iron_block" },
    emerald_block: { name: "Blok szmaragdu", icon: "emerald_block", faces: { all: "emerald_block" }, hard: 3, tool: "pickaxe", minTier: 3, drop: "emerald_block" },
    redstone_block: { name: "Blok redstone", icon: "redstone_block", faces: { all: "redstone_block" }, hard: 2.4, tool: "pickaxe", drop: "redstone_block" },
    lapis_block: { name: "Blok lapisu", icon: "lapis_block", faces: { all: "lapis_block" }, hard: 2.4, tool: "pickaxe", drop: "lapis_block" },
    coal_block: { name: "Blok węgla", icon: "coal_block", faces: { all: "coal_block" }, hard: 2.4, tool: "pickaxe", drop: "coal_block" },
    netherrack: { name: "Netherrack", icon: "netherrack", faces: { all: "netherrack" }, hard: 0.4, tool: "pickaxe", drop: "netherrack" },
    terracotta: { name: "Terakota", icon: "terracotta", faces: { all: "terracotta" }, hard: 1.4, tool: "pickaxe", drop: "terracotta" },
    sponge: { name: "Gąbka", icon: "sponge", faces: { all: "sponge" }, hard: 0.6, drop: "sponge" },
    carved_pumpkin: { name: "Wydrążona dynia", icon: "pumpkin_carved", faces: { top: "pumpkin_top", bottom: "pumpkin_top", side: "pumpkin_side", front: "pumpkin_carved" }, hard: 0.8, tool: "axe", drop: "carved_pumpkin" },
    jack_o_lantern: { name: "Lampka z dyni", icon: "jack_o_lantern", faces: { top: "pumpkin_top", bottom: "pumpkin_top", side: "pumpkin_side", front: "jack_o_lantern" }, hard: 0.8, tool: "axe", drop: "jack_o_lantern", emissive: true },
    wool_red: { name: "Czerwona wełna", icon: "wool_red", faces: { all: "wool_red" }, hard: 0.4, tool: "sword", drop: "wool_red" },
    wool_pink: { name: "Różowa wełna", icon: "wool_pink", faces: { all: "wool_pink" }, hard: 0.4, tool: "sword", drop: "wool_pink" },
    wool_green: { name: "Zielona wełna", icon: "wool_green", faces: { all: "wool_green" }, hard: 0.4, tool: "sword", drop: "wool_green" },
    wool_lime: { name: "Limonkowa wełna", icon: "wool_lime", faces: { all: "wool_lime" }, hard: 0.4, tool: "sword", drop: "wool_lime" },
    wool_yellow: { name: "Żółta wełna", icon: "wool_yellow", faces: { all: "wool_yellow" }, hard: 0.4, tool: "sword", drop: "wool_yellow" },
    wool_blue: { name: "Niebieska wełna", icon: "wool_blue", faces: { all: "wool_blue" }, hard: 0.4, tool: "sword", drop: "wool_blue" },
    wool_purple: { name: "Fioletowa wełna", icon: "wool_purple", faces: { all: "wool_purple" }, hard: 0.4, tool: "sword", drop: "wool_purple" },
    wool_magenta: { name: "Magenta wełna", icon: "wool_magenta", faces: { all: "wool_magenta" }, hard: 0.4, tool: "sword", drop: "wool_magenta" },
    wool_cyan: { name: "Cyjanowa wełna", icon: "wool_cyan", faces: { all: "wool_cyan" }, hard: 0.4, tool: "sword", drop: "wool_cyan" },
    wool_orange: { name: "Pomarańczowa wełna", icon: "wool_orange", faces: { all: "wool_orange" }, hard: 0.4, tool: "sword", drop: "wool_orange" },
  };
  const BLOCK_ORDER = Object.keys(BLOCK_DEFS);
  const B = {}; BLOCK_ORDER.forEach((id, i) => { B[id] = i + 1; });
  const BNAME = [null].concat(BLOCK_ORDER);

  const ITEM_DEFS = {};
  BLOCK_ORDER.forEach((id) => {
    const d = BLOCK_DEFS[id];
    ITEM_DEFS[id] = { id, name: d.name, kind: "block", block: id, icon: TEXB + d.icon + ".png", max: 64 };
  });
  function addItem(id, name, icon, opts) {
    ITEM_DEFS[id] = Object.assign({ id, name, kind: "item", icon, max: 64 }, opts || {});
  }
  const TOOL_TIERS = {
    wood:    { speed: 2,   dur: 60,   tier: 1, label: "Drewniany" },
    stone:   { speed: 3.5, dur: 132,  tier: 2, label: "Kamienny" },
    iron:    { speed: 5,   dur: 251,  tier: 3, label: "Żelazny" },
    gold:    { speed: 6,   dur: 33,   tier: 1, label: "Złoty" },
    diamond: { speed: 6,   dur: 1562, tier: 4, label: "Diamentowy" },
  };
  function toolInfo(id) {
    if (!id) return null;
    const m = String(id).match(/^(wood|stone|iron|gold|diamond)_(pickaxe|axe|shovel|sword)$/);
    if (!m) return null;
    const t = TOOL_TIERS[m[1]];
    return { mat: m[1], type: m[2], speed: t.speed, dur: t.dur, tier: t.tier };
  }
  const TOOL_NAMES = { pickaxe: "kilof", axe: "siekiera", shovel: "łopata", sword: "miecz" };
  Object.keys(TOOL_TIERS).forEach((mat) => {
    Object.keys(TOOL_NAMES).forEach((type) => {
      const id = mat + "_" + type;
      addItem(id, TOOL_TIERS[mat].label + " " + TOOL_NAMES[type], TEXI + id + ".png", { max: 1, toolType: type });
    });
  });
  addItem("stick", "Patyk", TEXI + "stick.png");
  addItem("coal", "Węgiel", TEXI + "coal.png");
  addItem("charcoal", "Węgiel drzewny", TEXI + "charcoal.png");
  addItem("iron_ingot", "Sztabka żelaza", TEXI + "iron_ingot.png");
  addItem("gold_ingot", "Sztabka złota", TEXI + "gold_ingot.png");
  addItem("diamond", "Diament", TEXI + "diamond.png");
  addItem("emerald", "Szmaragd", TEXI + "emerald.png");
  addItem("redstone", "Redstone", TEXI + "redstone.png");
  addItem("lapis", "Lapis lazuli", TEXI + "lapis.png");
  addItem("flint", "Krzemień", TEXI + "flint.png");
  addItem("gunpowder", "Proch", TEXI + "gunpowder.png");
  addItem("feather", "Pióro", TEXI + "feather.png");
  addItem("bone", "Kość", TEXI + "bone.png");
  addItem("string", "Nić", TEXI + "string.png");
  addItem("wheat", "Pszenica", TEXI + "wheat.png");
  addItem("seeds_wheat", "Nasiona pszenicy", TEXI + "seeds_wheat.png");
  addItem("egg", "Jajko", TEXI + "egg.png");
  addItem("arrow", "Strzała", TEXI + "arrow.png");
  addItem("bow", "Łuk", TEXI + "bow_standby.png");
  addItem("flint_and_steel", "Krzesiwo", TEXI + "flint_and_steel.png", { max: 1 });
  addItem("shears", "Nożyce", TEXI + "shears.png", { max: 1 });
  addItem("fishing_rod", "Wędka", TEXI + "fishing_rod_uncast.png", { max: 1 });
  addItem("bucket_water", "Wiadro wody", TEXI + "bucket_water.png");
  addItem("bucket_milk", "Wiadro mleka", TEXI + "bucket_milk.png");
  addItem("bucket_lava", "Wiadro lawy", TEXI + "bucket_lava.png");
  const FOODS = {
    apple: { hunger: 4, heal: 0 }, golden_apple: { hunger: 4, heal: 4 },
    bread: { hunger: 5, heal: 0 }, beef_cooked: { hunger: 8, heal: 0 },
    porkchop_cooked: { hunger: 8, heal: 0 }, chicken_cooked: { hunger: 6, heal: 0 },
    carrot: { hunger: 3, heal: 0 }, potato_baked: { hunger: 5, heal: 0 },
    cookie: { hunger: 2, heal: 0 }, melon: { hunger: 2, heal: 0 },
  };
  addItem("apple", "Jabłko", TEXI + "apple.png", { food: FOODS.apple });
  addItem("golden_apple", "Złote jabłko", TEXI + "apple_golden.png", { food: FOODS.golden_apple });
  addItem("bread", "Chleb", TEXI + "bread.png", { food: FOODS.bread });
  addItem("beef_cooked", "Pieczona wołowina", TEXI + "beef_cooked.png", { food: FOODS.beef_cooked });
  addItem("porkchop_cooked", "Pieczony schab", TEXI + "porkchop_cooked.png", { food: FOODS.porkchop_cooked });
  addItem("chicken_cooked", "Pieczony kurczak", TEXI + "chicken_cooked.png", { food: FOODS.chicken_cooked });
  addItem("carrot", "Marchewka", TEXI + "carrot.png", { food: FOODS.carrot });
  addItem("potato_baked", "Pieczony ziemniak", TEXI + "potato_baked.png", { food: FOODS.potato_baked });
  addItem("cookie", "Ciastko", TEXI + "cookie.png", { food: FOODS.cookie });
  // melon item overwrites melon block icon entry used as food; block keeps its own via kind block below
  ITEM_DEFS.melon = { id: "melon", name: "Arbuz (blok)", kind: "block", block: "melon", icon: TEXB + "melon_side.png", max: 64, food: FOODS.melon };

  const CATEGORIES = [
    { id: "structures", name: "Struktury", icon: "oak_planks" },
    { id: "tools", name: "Narzędzia i broń", icon: "iron_pickaxe" },
    { id: "food", name: "Jedzenie", icon: "bread" },
    { id: "mechanisms", name: "Mechanizmy", icon: "tnt" },
    { id: "misc", name: "Różne", icon: "stick" },
  ];
  const PALETTE = {
    structures: ["grass","dirt","stone","cobblestone","mossy_cobblestone","bedrock","sand","gravel","oak_log","oak_leaves","oak_planks","glass","brick","stone_bricks","mossy_stone_bricks","sandstone","snow","ice","soul_sand","clay","crafting_table","furnace","bookshelf","glowstone","obsidian","pumpkin","melon","hay","diamond_block","gold_block","iron_block","emerald_block","coal_block","netherrack","terracotta","sponge","wool_red","wool_pink","wool_green","wool_lime","wool_yellow","wool_blue","wool_purple","wool_magenta","wool_cyan","wool_orange"],
    tools: ["wood_pickaxe","stone_pickaxe","iron_pickaxe","diamond_pickaxe","gold_pickaxe","wood_axe","stone_axe","iron_axe","diamond_axe","wood_shovel","stone_shovel","iron_shovel","diamond_shovel","wood_sword","stone_sword","iron_sword","diamond_sword","gold_sword","bow","arrow","flint_and_steel","shears","fishing_rod"],
    food: ["apple","golden_apple","bread","beef_cooked","porkchop_cooked","chicken_cooked","carrot","potato_baked","cookie","melon"],
    mechanisms: ["tnt","redstone_block","lapis_block","glowstone","obsidian","iron_block","jack_o_lantern","carved_pumpkin"],
    misc: ["stick","coal","charcoal","iron_ingot","gold_ingot","diamond","emerald","redstone","lapis","flint","gunpowder","feather","bone","string","wheat","seeds_wheat","egg","bucket_water","bucket_milk","bucket_lava","coal_ore","iron_ore","gold_ore","diamond_ore","redstone_ore","lapis_ore","emerald_ore"],
  };

  const RECIPES = [];
  function addRecipe(out, count, pattern, cat, needsTable) {
    const ins = {};
    pattern.flat().forEach((id) => { if (id) ins[id] = (ins[id] || 0) + 1; });
    RECIPES.push({ out, count, pattern, ins, cat, needsTable: !!needsTable });
  }
  addRecipe("oak_planks", 4, [["oak_log"]], "structures");
  addRecipe("crafting_table", 1, [["oak_planks", "oak_planks"], ["oak_planks", "oak_planks"]], "structures");
  addRecipe("furnace", 1, [["cobblestone", "cobblestone", "cobblestone"], ["cobblestone", null, "cobblestone"], ["cobblestone", "cobblestone", "cobblestone"]], "structures", true);
  addRecipe("stone_bricks", 4, [["stone", "stone"], ["stone", "stone"]], "structures", true);
  addRecipe("glass", 4, [["sand", "sand"], ["sand", "sand"]], "structures");
  addRecipe("stick", 4, [["oak_planks"], ["oak_planks"]], "tools");
  addRecipe("tnt", 1, [["gunpowder", "sand", "gunpowder"], ["sand", "gunpowder", "sand"], ["gunpowder", "sand", "gunpowder"]], "mechanisms", true);
  addRecipe("terracotta", 1, [["clay", "clay"], ["clay", "clay"]], "structures", true);
  addRecipe("shears", 1, [[null, "iron_ingot"], ["iron_ingot", null]], "tools");
  addRecipe("carved_pumpkin", 1, [["pumpkin", "shears"]], "structures", true);
  addRecipe("jack_o_lantern", 1, [["carved_pumpkin", "glowstone"]], "mechanisms", true);
  addRecipe("redstone_block", 1, [["redstone", "redstone", "redstone"], ["redstone", "redstone", "redstone"], ["redstone", "redstone", "redstone"]], "mechanisms", true);
  addRecipe("golden_apple", 1, [["gold_ingot", "gold_ingot", "gold_ingot"], ["gold_ingot", "apple", "gold_ingot"], ["gold_ingot", "gold_ingot", "gold_ingot"]], "food", true);
  [["iron_block", "iron_ingot"], ["gold_block", "gold_ingot"], ["diamond_block", "diamond"], ["emerald_block", "emerald"], ["lapis_block", "lapis"], ["coal_block", "coal"]].forEach(([out, mat]) => {
    addRecipe(out, 1, [[mat, mat, mat], [mat, mat, mat], [mat, mat, mat]], "structures", true);
  });
  Object.keys(TOOL_TIERS).forEach((mat) => {
    const m = mat === "wood" ? "oak_planks" : mat;
    addRecipe(mat + "_pickaxe", 1, [[m, m, m], [null, "stick", null], [null, "stick", null]], "tools", true);
    addRecipe(mat + "_sword", 1, [[m], [m], ["stick"]], "tools");
    addRecipe(mat + "_axe", 1, [[m, m], [m, "stick"], [null, "stick"]], "tools", true);
    addRecipe(mat + "_shovel", 1, [[m], ["stick"], ["stick"]], "tools");
  });
  const SMELT = [
    { inp: "sand", out: "glass", count: 1 },
    { inp: "cobblestone", out: "stone", count: 1 },
    { inp: "iron_ore", out: "iron_ingot", count: 1 },
    { inp: "gold_ore", out: "gold_ingot", count: 1 },
    { inp: "oak_log", out: "charcoal", count: 1 },
    { inp: "clay", out: "brick", count: 1 },
  ];

  /* ---------------- Math helpers ---------------- */
  function matPerspective(fovy, aspect, near, far) {
    const f = 1 / Math.tan((fovy * Math.PI) / 360), nf = 1 / (near - far);
    const o = new Float32Array(16);
    o[0] = f / aspect; o[5] = f; o[10] = (far + near) * nf; o[11] = -1; o[14] = 2 * far * near * nf;
    return o;
  }
  function matMultiply(a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
      let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
      o[c * 4 + r] = s;
    }
    return o;
  }
  function matLookAt(eye, center, up) {
    let zx = eye[0] - center[0], zy = eye[1] - center[1], zz = eye[2] - center[2];
    let l = Math.hypot(zx, zy, zz) || 1; zx /= l; zy /= l; zz /= l;
    let xx = up[1] * zz - up[2] * zy, xy = up[2] * zx - up[0] * zz, xz = up[0] * zy - up[1] * zx;
    l = Math.hypot(xx, xy, xz) || 1; xx /= l; xy /= l; xz /= l;
    const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    const o = new Float32Array(16);
    o[0] = xx; o[1] = yx; o[2] = zx; o[4] = xy; o[5] = yy; o[6] = zy; o[8] = xz; o[9] = yz; o[10] = zz;
    o[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
    o[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
    o[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);
    o[15] = 1;
    return o;
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hash2(x, y, seed) {
    let h = Math.imul(x + 1, 374761393) ^ Math.imul(y + 1, 668265263) ^ Math.imul(seed + 1, 974634211);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function smoothNoise(x, y, seed) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash2(xi, yi, seed), b = hash2(xi + 1, yi, seed), c = hash2(xi, yi + 1, seed), d = hash2(xi + 1, yi + 1, seed);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }

  const SPLASHES = [
    "What DOES the fox say?", "Also try Terraria!", "100% pure!", "Punch trees, get wood!",
    "Now with more blocks!", "Creepers gonna creep!", "Home made!", "Made with WebGL!",
    "Everybody do the flop!", "Also try the other games here!", "Punch blocks, get blocks!",
  ];

  function mount(stage) {
    const panel = document.createElement("div");
    panel.className = "panel legacy-panel";
    panel.innerHTML = `
      <h2 class="game-title">Minecraft: Legacy Edition</h2>
      <div class="legacy-screen">
        <canvas class="legacy-canvas" aria-label="Świat Minecraft Legacy"></canvas>
        <div class="legacy-weather legacy-hidden"></div>
        <div class="legacy-splashscreen"><img src="assets/minecraft/textures/gui/mojang_logo.png" alt="Mojang"></div>

        <div class="legacy-hud legacy-hidden">
          <div class="legacy-hud-text">WASD ruch · Spacja skok · E ekwipunek</div>
          <div class="legacy-target-name"></div>
          <div class="legacy-crosshair"></div>
          <div class="legacy-breakbar legacy-hidden"><div></div></div>
          <div class="legacy-item-name"></div>
          <div class="legacy-held-item legacy-hidden"><img alt=""></div>
          <div class="legacy-vitals">
            <div class="legacy-hearts" aria-label="Zdrowie"></div>
            <div class="legacy-hunger" aria-label="Głód"></div>
          </div>
          <div class="legacy-xp-wrap">
            <div class="legacy-xp-level">0</div>
            <div class="legacy-xp-bar"><div class="legacy-xp-fill"></div></div>
          </div>
          <div class="legacy-hotbar"><div class="legacy-offhand" title="Druga ręka">🛡️</div></div>
        </div>

        <div class="legacy-touch" aria-label="Sterowanie dotykowe">
          <div class="cluster">
            <button type="button" data-touch="KeyA">A</button>
            <button type="button" data-touch="KeyW">W</button>
            <button type="button" data-touch="KeyD">D</button>
            <button type="button" data-touch="KeyS">S</button>
          </div>
          <div class="cluster">
            <button type="button" data-taction="jump">⤒</button>
            <button type="button" data-taction="mine">⛏</button>
            <button type="button" data-taction="place">🧱</button>
            <button type="button" data-taction="inv">🎒</button>
          </div>
        </div>

        <div class="legacy-overlay legacy-main-screen">
          <div class="legacy-pano" aria-hidden="true">
            <div class="legacy-pano-track">
              <div class="legacy-pano-copy"></div>
              <div class="legacy-pano-copy"></div>
            </div>
          </div>
          <div class="legacy-logo-wrap">
            <img class="legacy-logo" src="assets/minecraft/textures/gui/title/logo.png" alt="Minecraft">
            <div class="legacy-splash"></div>
          </div>
          <div class="legacy-edition">PLAYSTATION®4 EDITION</div>
          <button type="button" class="legacy-btn" data-action="play">Play Game</button>
          <button type="button" class="legacy-btn" data-action="mini">Mini Games</button>
          <button type="button" class="legacy-btn" data-action="leaderboards">Leaderboards</button>
          <button type="button" class="legacy-btn" data-action="help">Help &amp; Options</button>
          <button type="button" class="legacy-btn" data-action="store">Minecraft Store</button>
          <button type="button" class="legacy-btn" data-action="launch">Launch New Minecraft</button>
          <p class="legacy-menu-msg"></p>
          <div class="legacy-select-hint">✕ Select</div>
          <div class="legacy-menu-foot"><span>Minecraft: PlayStation®4 Edition</span><span>© Mojang AB</span></div>
        </div>

        <div class="legacy-overlay dark legacy-hidden legacy-setup-screen">
          <div class="legacy-panel-box">
            <h3>Create New World</h3>
            <label>Nazwa świata<input class="legacy-world-name" type="text" value="Mój świat"></label>
            <label>Ziarno świata (puste = losowe)<input class="legacy-world-seed" type="text" placeholder="np. 12345"></label>
            <div class="legacy-option-row"><span>Tryb gry</span><button type="button" class="legacy-btn small" data-action="toggle-mode">Przetrwanie</button></div>
            <div class="legacy-option-row"><span>Trudność</span><button type="button" class="legacy-btn small" data-action="toggle-diff">Normalny</button></div>
            <button type="button" class="legacy-btn" data-action="continue-world" style="width:100%">Kontynuuj ostatni świat</button>
            <button type="button" class="legacy-btn" data-action="create-world" style="width:100%">Utwórz świat i graj</button>
            <button type="button" class="legacy-btn" data-action="back-main" style="width:100%">Wstecz</button>
            <p class="legacy-menu-msg"></p>
          </div>
        </div>

        <div class="legacy-overlay dark legacy-hidden legacy-help-screen">
          <div class="legacy-panel-box">
            <h3>Help &amp; Options</h3>
            <ul class="legacy-help-list">
              <li><b>WASD</b> — ruch, <b>Spacja</b> — skok, <b>Shift</b> — sprint</li>
              <li><b>Mysz (kliknij, aby złapać kursor)</b> — rozglądanie; strzałki też obracają kamerę</li>
              <li><b>Lewy przycisk</b> — kop blok (przytrzymaj), <b>prawy</b> — postaw / użyj</li>
              <li><b>E</b> — ekwipunek i craftowanie, <b>F</b> lub podwójna Spacja — latanie (tryb kreatywny)</li>
              <li><b>1–9 / kółko myszy</b> — wybór slotu, <b>Q</b> — wyrzuć przedmiot, <b>R</b> — nowy świat (w grze tymczasowo)</li>
              <li>Legacy: craftowanie jest uproszczone — wybierasz przepis z zakładek, a siatka pokazuje składniki (czerwone = brakuje).</li>
            </ul>
            <label>Czułość myszy: <span class="legacy-sens-val">1.0</span><input class="legacy-sens" type="range" min="0.4" max="2.2" step="0.1" value="1"></label>
            <label>FOV: <span class="legacy-fov-val">75</span><input class="legacy-fov" type="range" min="60" max="110" step="1" value="75"></label>
            <button type="button" class="legacy-btn" data-action="help-back" style="width:100%">Wstecz</button>
          </div>
        </div>

        <div class="legacy-overlay dark legacy-hidden legacy-leader-screen">
          <div class="legacy-panel-box">
            <h3>Leaderboards (lokalne)</h3>
            <div class="legacy-leader-body"></div>
            <button type="button" class="legacy-btn" data-action="back-main" style="width:100%">Wstecz</button>
          </div>
        </div>

        <div class="legacy-overlay dark legacy-hidden legacy-mini-screen">
          <div class="legacy-panel-box">
            <h3>Mini Games</h3>
            <button type="button" class="legacy-btn" data-action="mini-info" data-mini="Battle" style="width:100%">Battle</button>
            <button type="button" class="legacy-btn" data-action="mini-info" data-mini="Tumble" style="width:100%">Tumble</button>
            <button type="button" class="legacy-btn" data-action="mini-info" data-mini="Glide" style="width:100%">Glide</button>
            <p class="legacy-menu-msg"></p>
            <button type="button" class="legacy-btn" data-action="exit-gamecenter" style="width:100%">← Menu Game Center</button>
            <button type="button" class="legacy-btn" data-action="back-main" style="width:100%">Wstecz</button>
          </div>
        </div>

        <div class="legacy-overlay dark legacy-hidden legacy-pause-screen">
          <h2 class="legacy-menu-title">Gra wstrzymana</h2>
          <button type="button" class="legacy-btn" data-action="resume">Wróć do gry</button>
          <button type="button" class="legacy-btn" data-action="pause-help">Pomoc i opcje</button>
          <button type="button" class="legacy-btn" data-action="pause-quit">Zapisz i wyjdź do tytułu</button>
          <button type="button" class="legacy-btn" data-action="exit-gamecenter">Menu Game Center</button>
        </div>

        <div class="legacy-overlay dark legacy-hidden legacy-death-screen">
          <h2 class="legacy-menu-title">Nie żyjesz!</h2>
          <p class="legacy-menu-note">Możesz odrodzić się w miejscu początkowym. Ekwipunek zostaje zachowany (uproszczenie wersji przeglądarkowej).</p>
          <button type="button" class="legacy-btn" data-action="respawn">Odrodź się</button>
          <button type="button" class="legacy-btn" data-action="pause-quit">Wyjdź do tytułu</button>
        </div>

        <div class="legacy-inventory legacy-hidden">
          <div class="legacy-inv-panel">
            <div class="legacy-inv-tabs">
              <button type="button" class="legacy-inv-tab" data-action="inv-tab" data-cat="structures"><img src="assets/minecraft/textures/blocks/planks_oak.png" alt="">Struktury</button>
              <button type="button" class="legacy-inv-tab" data-action="inv-tab" data-cat="tools"><img src="assets/minecraft/textures/items/iron_pickaxe.png" alt="">Narzędzia i broń</button>
              <button type="button" class="legacy-inv-tab" data-action="inv-tab" data-cat="food"><img src="assets/minecraft/textures/items/bread.png" alt="">Jedzenie</button>
              <button type="button" class="legacy-inv-tab" data-action="inv-tab" data-cat="mechanisms"><img src="assets/minecraft/textures/blocks/tnt_side.png" alt="">Mechanizmy</button>
              <button type="button" class="legacy-inv-tab" data-action="inv-tab" data-cat="misc"><img src="assets/minecraft/textures/items/stick.png" alt="">Różne</button>
            </div>
            <div class="legacy-inv-title">Craftowanie</div>
            <div class="legacy-palette" aria-label="Pozycje"></div>
            <div class="legacy-inv-bottom">
              <div class="legacy-craft-box">
                <h4 class="legacy-craft-title">Wybierz przepis</h4>
                <div class="legacy-craft-row">
                  <div class="legacy-grid legacy-craft-grid"></div>
                  <div class="legacy-arrow">➔</div>
                  <div class="legacy-output-slot" title="Gotowy przedmiot"></div>
                </div>
                <button type="button" class="legacy-craft-btn" data-action="craft">Wykonaj</button>
                <p class="legacy-craft-status"></p>
              </div>
              <div class="legacy-player-box">
                <h4>Ekwipunek</h4>
                <div class="legacy-player-grid legacy-main-grid"></div>
                <div class="legacy-hotbar-label">Pasek szybkiego wyboru (sloty 1–9)</div>
                <div class="legacy-player-grid legacy-hot-grid"></div>
              </div>
            </div>
            <div class="legacy-inv-close-row"><button type="button" class="legacy-btn small" data-action="inv-close">Zamknij (E)</button></div>
            <div class="legacy-cursor-item legacy-hidden"><img alt=""><span class="count"></span></div>
          </div>
        </div>

        <div class="legacy-loading legacy-hidden"><div>Generowanie świata…</div><div style="font-weight:400;font-size:13px">Budowanie terenu z tekstur 1.8/1.9</div></div>
      </div>
      <p class="legacy-helpbar">Legacy: menu główne → <b>Play Game</b>. W grze kliknij ekran, aby złapać mysz. <b>E</b> ekwipunek/craftowanie · <b>LKM</b> kop · <b>PPM</b> postaw · <b>Esc</b> pauza.</p>
    `;
    stage.appendChild(panel);

    const screenEl = panel.querySelector(".legacy-screen");
    const canvas = panel.querySelector(".legacy-canvas");
    const hudEl = panel.querySelector(".legacy-hud");
    const heartsEl = panel.querySelector(".legacy-hearts");
    const hungerEl = panel.querySelector(".legacy-hunger");
    const xpLevelEl = panel.querySelector(".legacy-xp-level");
    const xpFillEl = panel.querySelector(".legacy-xp-fill");
    const hotbarEl = panel.querySelector(".legacy-hotbar");
    const heldEl = panel.querySelector(".legacy-held-item");
    const heldImg = heldEl.querySelector("img");
    const itemNameEl = panel.querySelector(".legacy-item-name");
    const targetNameEl = panel.querySelector(".legacy-target-name");
    const breakbarEl = panel.querySelector(".legacy-breakbar");
    const breakFillEl = breakbarEl.querySelector("div");
    const overlays = {
      menu: panel.querySelector(".legacy-main-screen"),
      setup: panel.querySelector(".legacy-setup-screen"),
      help: panel.querySelector(".legacy-help-screen"),
      leader: panel.querySelector(".legacy-leader-screen"),
      mini: panel.querySelector(".legacy-mini-screen"),
      pause: panel.querySelector(".legacy-pause-screen"),
      death: panel.querySelector(".legacy-death-screen"),
    };
    const invEl = panel.querySelector(".legacy-inventory");
    const loadingEl = panel.querySelector(".legacy-loading");
    const menuMsgEl = panel.querySelector(".legacy-main-screen .legacy-menu-msg");
    const setupMsgEl = panel.querySelector(".legacy-setup-screen .legacy-menu-msg");
    const miniMsgEl = panel.querySelector(".legacy-mini-screen .legacy-menu-msg");
    const modeBtn = panel.querySelector('[data-action="toggle-mode"]');
    const diffBtn = panel.querySelector('[data-action="toggle-diff"]');
    const continueBtn = panel.querySelector('[data-action="continue-world"]');

    panel.querySelector(".legacy-splash").textContent = SPLASHES[Math.floor(Math.random() * SPLASHES.length)];

    // splash scrolls through originals every 4s while in menu (small touch)
    const splashEl = panel.querySelector(".legacy-splash");
    const splashTimer = setInterval(() => {
      if (state === "menu") splashEl.textContent = SPLASHES[Math.floor(Math.random() * SPLASHES.length)];
    }, 4000);

    /* ---------------- state ---------------- */
    let state = "menu"; // menu|setup|help|leader|mini|playing|inventory|pause|dead
    let helpReturn = "menu";
    let worldReady = false;
    let mode = "survival"; // survival|creative
    let difficulty = "normal";
    let setupMode = "survival";
    let setupDiff = "normal";
    let sensitivity = 1;
    let fovDeg = 75;

    const world = new Uint8Array(W * D * H);
    const wIdx = (x, y, z) => x + W * (z + D * y);
    const inW = (x, y, z) => x >= 0 && x < W && y >= 0 && y < D && z >= 0 && z < H;
    function getB(x, y, z) { return inW(x, y, z) ? world[wIdx(x, y, z)] : 0; }
    function setB(x, y, z, id) { if (inW(x, y, z)) world[wIdx(x, y, z)] = id; }
    function findTop(x, z) { for (let y = H - 1; y >= 0; y--) if (getB(x, y, z)) return y; return -1; }
    function isOpaqueId(id) { const d = BNAME[id] && BLOCK_DEFS[BNAME[id]]; return !!d && !d.transparent; }

    const pos = { x: W / 2 + 0.5, y: 14, z: D / 2 + 0.5 };
    const vel = { x: 0, y: 0, z: 0 };
    let yaw = 0.6, pitch = -0.12;
    let onGround = false, highestY = pos.y, flying = false;
    let health = 20, hunger = 20, xp = 0;
    let hungerAcc = 0, regenAcc = 0, starveAcc = 0;
    let inv = new Array(36).fill(null);
    let hotbarSel = 0;
    let invMode = "craft"; // craft|furnace
    let currentCat = "structures";
    let selectedRecipe = null;
    let selectedSmelt = null;
    let cursorStack = null;
    let stats = loadStats();
    let meshDirty = true;
    let currentTarget = null;
    let breakKey = null, breakProgress = 0, mouseLeft = false, mouseRight = false, placeTimer = 0;
    let lastSpaceAt = 0, itemNameTimer = null, lastSwing = 0;
    let locked = false;
    let dragLook = null;
    const keys = {};

    function loadStats() {
      const def = { distance: 0, mined: {}, placed: 0, crafted: 0, deaths: 0 };
      try {
        const raw = localStorage.getItem("gameCenterLegacyMCStats");
        if (raw) return Object.assign(def, JSON.parse(raw));
      } catch (e) { /* ignore */ }
      return def;
    }
    function saveStats() {
      try { localStorage.setItem("gameCenterLegacyMCStats", JSON.stringify(stats)); } catch (e) { /* ignore */ }
    }

    /* ---------------- inventory helpers ---------------- */
    function maxStack(id) { const d = ITEM_DEFS[id]; return d ? d.max : 64; }
    function makeStack(id, count) {
      const s = { id, count: Math.min(count, maxStack(id)) };
      const ti = toolInfo(id);
      if (ti) s.dur = ti.dur;
      return s;
    }
    function slotOrder() {
      const o = [];
      for (let i = 27; i < 36; i++) o.push(i);
      for (let i = 0; i < 27; i++) o.push(i);
      return o;
    }
    function addItem(id, count) {
      if (!ITEM_DEFS[id]) return;
      let remain = count || 1;
      const ti = toolInfo(id);
      if (!ti && maxStack(id) > 1) {
        for (const i of slotOrder()) {
          const s = inv[i];
          if (s && s.id === id && s.count < maxStack(id)) {
            const add = Math.min(remain, maxStack(id) - s.count);
            s.count += add; remain -= add;
            if (remain <= 0) return;
          }
          if (!s) break;
        }
      }
      for (const i of slotOrder()) {
        if (remain <= 0) return;
        if (!inv[i]) {
          const n = ti ? 1 : Math.min(remain, maxStack(id));
          inv[i] = makeStack(id, n);
          remain -= n;
        }
      }
    }
    function countItem(id) { return inv.reduce((a, s) => a + (s && s.id === id ? s.count : 0), 0); }
    function consumeItem(id, n) {
      let rem = n;
      for (const i of slotOrder()) {
        if (rem <= 0) break;
        const s = inv[i];
        if (s && s.id === id) {
          const take = Math.min(rem, s.count);
          s.count -= take; rem -= take;
          if (s.count <= 0) inv[i] = null;
        }
      }
      return rem === 0;
    }
    function selectedIndex() { return 27 + hotbarSel; }
    function selectedStack() { return inv[selectedIndex()]; }
    function damageSelectedTool() {
      if (mode === "creative") return;
      const i = selectedIndex(), s = inv[i];
      if (!s || !toolInfo(s.id)) return;
      if (typeof s.dur !== "number") s.dur = toolInfo(s.id).dur;
      s.dur--;
      if (s.dur <= 0) {
        inv[i] = null;
        showItemName(ITEM_DEFS[s.id].name + " się zniszczyło!");
      }
      updateHUD();
    }
    function iconPath(id) { const d = ITEM_DEFS[id]; return d ? d.icon : TEXB + "dirt.png"; }
    function itemName(id) { const d = ITEM_DEFS[id]; return d ? d.name : id; }

    /* ---------------- WebGL setup ---------------- */
    let gl = null, gl32 = false, idxExt = null, texProgram = null, colorProgram = null;
    let atlasCanvas = null, atlasRows = 1, tileIndex = new Map(), atlasReady = false, atlasLoaded = false;
    let posBuf = null, uvBuf = null, shadeBuf = null, idxBuf = null, idxCount = 0, indexType = null;
    let lineBuf = null;
    let cloudProgram = null, cloudTex = null, cloudPosBuf = null, cloudUvBuf = null;
    let atlasTex = null;

    function compile(kind, src) {
      const sh = gl.createShader(kind);
      gl.shaderSource(sh, src); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        console.error(gl.getShaderInfoLog(sh));
        return null;
      }
      return sh;
    }
    function makeProgram(vs, fs) {
      const p = gl.createProgram();
      const a = compile(gl.VERTEX_SHADER, vs), b = compile(gl.FRAGMENT_SHADER, fs);
      if (!a || !b) return null;
      gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(p)); return null; }
      return p;
    }
    function initGL() {
      gl = canvas.getContext("webgl2", { antialias: false }) || canvas.getContext("webgl", { antialias: false }) || canvas.getContext("experimental-webgl");
      if (!gl) { menuMsgEl.textContent = "Twoja przeglądarka nie obsługuje WebGL."; return false; }
      gl32 = typeof WebGL2RenderingContext !== "undefined" && gl instanceof WebGL2RenderingContext;
      if (!gl32) idxExt = gl.getExtension("OES_element_index_uint");
      indexType = (gl32 || idxExt) ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT;
      texProgram = makeProgram(
        "attribute vec3 aPos; attribute vec2 aUv; attribute float aShade; uniform mat4 uMVP; varying vec2 vUv; varying float vShade; varying float vDist; void main(){ vec4 p=uMVP*vec4(aPos,1.0); gl_Position=p; vUv=aUv; vShade=aShade; vDist=max(p.w,0.0); }",
        "precision mediump float; uniform sampler2D uTex; varying vec2 vUv; varying float vShade; varying float vDist; void main(){ vec4 c=texture2D(uTex,vUv); if(c.a<0.08) discard; vec3 col=c.rgb*vShade; float f=smoothstep(26.0,54.0,vDist); col=mix(col, vec3(0.47,0.65,1.0), f*0.72); gl_FragColor=vec4(col,1.0); }"
      );
      colorProgram = makeProgram(
        "attribute vec3 aPos; uniform mat4 uMVP; void main(){ gl_Position=uMVP*vec4(aPos,1.0); }",
        "precision mediump float; uniform vec4 uColor; void main(){ gl_FragColor=uColor; }"
      );
      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.frontFace(gl.CCW);
      gl.disable(gl.BLEND);
      lineBuf = gl.createBuffer();
      cloudProgram = makeProgram(
        "attribute vec3 aPos; attribute vec2 aUv; uniform mat4 uMVP; varying vec2 vUv; varying float vDist; void main(){ vec4 p=uMVP*vec4(aPos,1.0); gl_Position=p; vUv=aUv; vDist=max(p.w,0.0); }",
        "precision mediump float; uniform sampler2D uTex; varying vec2 vUv; varying float vDist; void main(){ vec4 c=texture2D(uTex,vUv); float fade=1.0-smoothstep(55.0,115.0,vDist); gl_FragColor=vec4(1.0,1.0,1.0,c.a*0.85*fade); }"
      );
      cloudPosBuf = gl.createBuffer(); cloudUvBuf = gl.createBuffer();
      loadImage("assets/minecraft/textures/gui/clouds.png").then((img) => {
        if (!img || !cloudProgram) return;
        cloudTex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, cloudTex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      });
      return !!(texProgram && colorProgram);
    }

    function loadImage(src) {
      return new Promise((res) => {
        const img = new Image();
        img.onload = () => res(img);
        img.onerror = () => res(null);
        img.src = src;
      });
    }
    async function loadAtlas() {
      const files = new Set();
      BLOCK_ORDER.forEach((id) => {
        const f = BLOCK_DEFS[id].faces;
        Object.values(f).forEach((v) => files.add(v));
        files.add(BLOCK_DEFS[id].icon);
      });
      const list = Array.from(files);
      const cols = 16, rows = Math.ceil(list.length / cols);
      atlasRows = rows;
      atlasCanvas = document.createElement("canvas");
      atlasCanvas.width = cols * 16; atlasCanvas.height = rows * 16;
      const actx = atlasCanvas.getContext("2d");
      actx.imageSmoothingEnabled = false;
      actx.clearRect(0, 0, atlasCanvas.width, atlasCanvas.height);
      for (let i = 0; i < list.length; i++) {
        tileIndex.set(list[i], i);
        const img = await loadImage(TEXB + list[i] + ".png");
        const cx = (i % cols) * 16, cy = Math.floor(i / cols) * 16;
        if (img && img.width) actx.drawImage(img, cx, cy, 16, 16);
        else { actx.fillStyle = "#f0f"; actx.fillRect(cx, cy, 16, 16); }
      }
      atlasLoaded = true;
      if (gl) {
        const tex = gl.createTexture();
        atlasTex = tex;
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlasCanvas);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        texProgram && gl.useProgram(texProgram);
        if (texProgram) gl.uniform1i(gl.getUniformLocation(texProgram, "uTex"), 0);
      }
      atlasReady = true;
      menuMsgEl.textContent = "";
      if (worldReady) meshDirty = true;
    }

    const FACES = [
      { key: "top",    corners: [[0,1,1],[1,1,1],[1,1,0],[0,1,0]], uv: [[0,1],[1,1],[1,0],[0,0]], shade: 1.0,  off: [0,1,0] },
      { key: "bottom", corners: [[0,0,0],[1,0,0],[1,0,1],[0,0,1]], uv: [[0,0],[1,0],[1,1],[0,1]], shade: 0.5,  off: [0,-1,0] },
      { key: "south",  corners: [[0,0,1],[1,0,1],[1,1,1],[0,1,1]], uv: [[0,0],[1,0],[1,1],[0,1]], shade: 0.82, off: [0,0,1] },
      { key: "north",  corners: [[1,0,0],[0,0,0],[0,1,0],[1,1,0]], uv: [[0,0],[1,0],[1,1],[0,1]], shade: 0.68, off: [0,0,-1] },
      { key: "east",   corners: [[1,0,1],[1,0,0],[1,1,0],[1,1,1]], uv: [[0,0],[1,0],[1,1],[0,1]], shade: 0.62, off: [1,0,0] },
      { key: "west",   corners: [[0,0,0],[0,0,1],[0,1,1],[0,1,0]], uv: [[0,0],[1,0],[1,1],[0,1]], shade: 0.62, off: [-1,0,0] },
    ];
    function tileFor(def, faceKey) {
      const f = def.faces;
      if (faceKey === "top") return f.top || f.side || f.all;
      if (faceKey === "bottom") return f.bottom || f.side || f.all;
      if (faceKey === "south") return f.front || f.side || f.all;
      return f.side || f.all;
    }
    function buildMesh() {
      if (!gl || !atlasReady) return;
      const positions = [], uvs = [], shades = [], indices = [];
      const cols = 16;
      for (let y = 0; y < H; y++) for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
        const id = getB(x, y, z);
        if (!id) continue;
        const def = BLOCK_DEFS[BNAME[id]];
        for (const face of FACES) {
          const nx = x + face.off[0], ny = y + face.off[1], nz = z + face.off[2];
          const nid = getB(nx, ny, nz);
          if (nid) {
            const ndef = BLOCK_DEFS[BNAME[nid]];
            if (isOpaqueId(nid)) continue;
            if (ndef && ndef.transparent && nid === id) continue;
          }
          if (face.key === "bottom" && y === 0) continue;
          const file = tileFor(def, face.key);
          const ti = tileIndex.get(file) || 0;
          const col = ti % cols, row = Math.floor(ti / cols);
          const eps = 0.02;
          const u0 = (col + eps) / cols, u1 = (col + 1 - eps) / cols;
          const vTop = 1 - (row + eps) / atlasRows, vBot = 1 - (row + 1 - eps) / atlasRows;
          const base = positions.length / 3;
          const shade = def.emissive ? 1 : face.shade;
          face.corners.forEach((c, i) => {
            positions.push(x + c[0], y + c[1], z + c[2]);
            uvs.push(face.uv[i][0] ? u1 : u0, face.uv[i][1] ? vTop : vBot);
            shades.push(shade);
          });
          indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
        }
      }
      if (posBuf) gl.deleteBuffer(posBuf);
      if (uvBuf) gl.deleteBuffer(uvBuf);
      if (shadeBuf) gl.deleteBuffer(shadeBuf);
      if (idxBuf) gl.deleteBuffer(idxBuf);
      posBuf = gl.createBuffer(); uvBuf = gl.createBuffer(); shadeBuf = gl.createBuffer(); idxBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, posBuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(positions), gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uvs), gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, shadeBuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(shades), gl.STATIC_DRAW);
      const indexArr = (gl32 || idxExt) ? new Uint32Array(indices) : new Uint16Array(indices.map((v) => v & 0xffff));
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indexArr, gl.STATIC_DRAW);
      idxCount = indices.length;
      meshDirty = false;
    }

    /* ---------------- world generation ---------------- */
    function genWorld(seed) {
      world.fill(0);
      const rng = mulberry32(seed);
      for (let x = 0; x < W; x++) for (let z = 0; z < D; z++) {
        const n = smoothNoise(x * 0.07, z * 0.07, seed) * 0.65 + smoothNoise(x * 0.22, z * 0.22, seed + 7) * 0.35;
        let h = Math.floor(4 + n * 9 + (rng() - 0.5) * 1.2);
        h = Math.max(3, Math.min(13, h));
        const beach = h <= 5;
        for (let y = 0; y < h; y++) {
          let id;
          if (y === 0) id = B.bedrock;
          else if (y === h - 1) id = beach ? (rng() < 0.25 ? B.gravel : B.sand) : B.grass;
          else if (y >= h - 3) id = beach ? B.sand : B.dirt;
          else {
            id = B.stone;
            const depth = h - 1 - y;
            const r = rng();
            if (depth > 6 && r < 0.0012) id = B.diamond_ore;
            else if (depth > 5 && r < 0.002) id = B.emerald_ore;
            else if (depth > 7 && r < 0.0045) id = B.netherrack;
            else if (depth > 4 && r < 0.005) id = B.redstone_ore;
            else if (depth > 3 && r < 0.004) id = B.lapis_ore;
            else if (depth > 2 && r < 0.008) id = B.iron_ore;
            else if (depth > 2 && r < 0.010) id = B.gold_ore;
            else if (r < 0.022) id = B.coal_ore;
          }
          setB(x, y, z, id);
        }
        if (beach && rng() < 0.05) setB(x, h - 1, z, B.clay);
      }
      // oak trees
      for (let i = 0; i < 30; i++) {
        const x = 2 + Math.floor(rng() * (W - 4));
        const z = 2 + Math.floor(rng() * (D - 4));
        if (Math.abs(x - W / 2) < 3 && Math.abs(z - D / 2) < 3) continue;
        const top = findTop(x, z);
        if (top < 0 || BNAME[getB(x, top, z)] !== "grass") continue;
        const trunk = 4 + Math.floor(rng() * 2);
        const topY = top + trunk;
        if (topY + 2 >= H) continue;
        for (let k = 1; k <= trunk; k++) setB(x, top + k, z, B.oak_log);
        for (let dy = trunk - 2; dy <= trunk + 1; dy++) {
          const yy = top + dy;
          const rad = dy <= trunk - 1 ? 2 : 1;
          for (let dx = -rad; dx <= rad; dx++) for (let dz = -rad; dz <= rad; dz++) {
            if (dx === 0 && dz === 0 && dy <= trunk) continue;
            if (rad === 2 && Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
            if (dy === trunk + 1 && Math.abs(dx) + Math.abs(dz) > 1) continue;
            if (!getB(x + dx, yy, z + dz)) setB(x + dx, yy, z + dz, B.oak_leaves);
          }
        }
      }
      return seed;
    }
    function findSpawn() {
      for (let r = 0; r < 20; r++) {
        for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) {
          const x = Math.floor(W / 2) + dx, z = Math.floor(D / 2) + dz;
          if (!inW(x, 0, z)) continue;
          const top = findTop(x, z);
          if (top >= 0) {
            const t = BNAME[getB(x, top, z)];
            if (t === "grass" || t === "sand" || t === "dirt") return { x: x + 0.5, y: top + 1.02, z: z + 0.5 };
          }
        }
      }
      return { x: W / 2 + 0.5, y: 14, z: D / 2 + 0.5 };
    }
    function settleColumn(x, z) {
      let moved = true;
      while (moved) {
        moved = false;
        for (let y = 1; y < H; y++) {
          const id = getB(x, y, z);
          if (!id) continue;
          const def = BLOCK_DEFS[BNAME[id]];
          if (def && def.falls && !getB(x, y - 1, z)) {
            setB(x, y - 1, z, id); setB(x, y, z, 0); moved = true;
          }
        }
      }
    }

    /* ---------------- player / physics ---------------- */
    function collidesAt(p) {
      const r = 0.3, h = 1.8, e = 0.001;
      const x0 = Math.floor(p.x - r), x1 = Math.floor(p.x + r - e);
      const y0 = Math.floor(p.y), y1 = Math.floor(p.y + h - e);
      const z0 = Math.floor(p.z - r), z1 = Math.floor(p.z + r - e);
      for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
        if (getB(x, y, z)) return true;
      }
      return false;
    }
    function tryMove(axis, amt) {
      if (!amt) return;
      const old = pos[axis];
      pos[axis] = old + amt;
      if (!collidesAt(pos)) return;
      let lo = old, hi = pos[axis];
      for (let i = 0; i < 14; i++) {
        const mid = (lo + hi) / 2;
        const test = { x: pos.x, y: pos.y, z: pos.z };
        test[axis] = mid;
        if (collidesAt(test)) hi = mid; else lo = mid;
      }
      pos[axis] = lo;
      if (axis === "y") { if (amt < 0) onGround = true; vel.y = 0; }
    }
    function eyePos() { return [pos.x, pos.y + 1.62, pos.z]; }
    function lookDir() {
      const cp = Math.cos(pitch);
      return [-Math.sin(yaw) * cp, Math.sin(pitch), -Math.cos(yaw) * cp];
    }
    function raycast(origin, dir, maxDist) {
      let x = Math.floor(origin[0]), y = Math.floor(origin[1]), z = Math.floor(origin[2]);
      const stepX = dir[0] > 0 ? 1 : -1, stepY = dir[1] > 0 ? 1 : -1, stepZ = dir[2] > 0 ? 1 : -1;
      const tdx = Math.abs(1 / (dir[0] || 1e-10)), tdy = Math.abs(1 / (dir[1] || 1e-10)), tdz = Math.abs(1 / (dir[2] || 1e-10));
      let tmx = ((dir[0] > 0 ? x + 1 - origin[0] : origin[0] - x) || 0) * tdx;
      let tmy = ((dir[1] > 0 ? y + 1 - origin[1] : origin[1] - y) || 0) * tdy;
      let tmz = ((dir[2] > 0 ? z + 1 - origin[2] : origin[2] - z) || 0) * tdz;
      let nx = 0, ny = 0, nz = 0, t = 0;
      for (let i = 0; i < 160; i++) {
        if (tmx < tmy && tmx < tmz) { x += stepX; t = tmx; tmx += tdx; nx = -stepX; ny = 0; nz = 0; }
        else if (tmy < tmz) { y += stepY; t = tmy; tmy += tdy; nx = 0; ny = -stepY; nz = 0; }
        else { z += stepZ; t = tmz; tmz += tdz; nx = 0; ny = 0; nz = -stepZ; }
        if (t > maxDist) break;
        const id = getB(x, y, z);
        if (id) return { x, y, z, nx, ny, nz, dist: t, id };
      }
      return null;
    }
    function updateTarget() {
      currentTarget = (state === "playing" || state === "inventory") ? raycast(eyePos(), lookDir(), 6) : null;
      if (currentTarget && state === "playing") {
        const def = BLOCK_DEFS[BNAME[currentTarget.id]];
        targetNameEl.textContent = def.name + (BNAME[currentTarget.id] === "crafting_table" ? " · E — craftowanie" : BNAME[currentTarget.id] === "furnace" ? " · E — piec" : "");
      } else targetNameEl.textContent = "";
    }
    function updatePlayer(dt) {
      if (state !== "playing") return;
      // arrow keys look around (Legacy D-pad style)
      if (keys.ArrowLeft) yaw += 1.9 * dt * sensitivity;
      if (keys.ArrowRight) yaw -= 1.9 * dt * sensitivity;
      if (keys.ArrowUp) pitch += 1.35 * dt * sensitivity;
      if (keys.ArrowDown) pitch -= 1.35 * dt * sensitivity;
      pitch = Math.max(-1.55, Math.min(1.55, pitch));
      const fwd = [-Math.sin(yaw), 0, -Math.cos(yaw)];
      const right = [-fwd[2], 0, fwd[0]];
      let ix = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
      let iz = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0);
      const sprint = !flying && (keys.ShiftLeft || keys.ShiftRight) && iz > 0;
      const oldX = pos.x, oldZ = pos.z;
      if (flying) {
        const dir = lookDir();
        let wx = dir[0] * iz + right[0] * ix;
        let wy = dir[1] * iz + ((keys.Space ? 1 : 0) - ((keys.KeyC || keys.ShiftLeft || keys.ShiftRight) ? 1 : 0));
        let wz = dir[2] * iz + right[2] * ix;
        const l = Math.hypot(wx, wy, wz) || 1;
        const sp = 10.5;
        vel.x = (wx / l) * sp; vel.y = (wy / l) * sp; vel.z = (wz / l) * sp;
        tryMove("x", vel.x * dt); tryMove("z", vel.z * dt); tryMove("y", vel.y * dt);
        highestY = pos.y;
      } else {
        let wx = fwd[0] * iz + right[0] * ix;
        let wz = fwd[2] * iz + right[2] * ix;
        const l = Math.hypot(wx, wz);
        const sp = sprint ? 6.4 : 4.3;
        if (l > 0) { wx = (wx / l) * sp; wz = (wz / l) * sp; } else { wx = 0; wz = 0; }
        vel.x = wx; vel.z = wz;
        if (onGround && keys.Space) {
          vel.y = 8.8; onGround = false; highestY = pos.y;
        } else {
          vel.y = Math.max(-55, vel.y - 32 * dt);
        }
        const fellFrom = highestY;
        tryMove("z", vel.z * dt); tryMove("x", vel.x * dt);
        const wasAir = !onGround;
        tryMove("y", vel.y * dt);
        if (!onGround && vel.y < 0) highestY = Math.max(highestY, pos.y);
        if (onGround && wasAir) {
          const fall = fellFrom - pos.y;
          if (fall > 3.6 && mode !== "creative") damagePlayer(Math.floor((fall - 3.2) * 1.4), "upadek");
          highestY = pos.y;
        }
        if (onGround) highestY = pos.y;
      }
      pos.x = Math.max(0.31, Math.min(W - 0.31, pos.x));
      pos.z = Math.max(0.31, Math.min(D - 0.31, pos.z));
      const moved = Math.hypot(pos.x - oldX, pos.z - oldZ);
      stats.distance += moved;
      if (mode === "survival" && moved > 0) {
        hungerAcc += dt * (sprint ? 0.16 : 0.045) * (difficulty === "hard" ? 1.5 : difficulty === "easy" ? 0.6 : 1);
        if (hungerAcc >= 1) { hungerAcc = 0; hunger = Math.max(0, hunger - 1); }
      }
      if (pos.y < -8 && mode !== "creative") { damagePlayer(4, "pustka"); pos.y = findSpawn().y; }
      updateHUD();
    }
    function damagePlayer(amount, why) {
      if (mode === "creative") return;
      const mult = difficulty === "easy" ? 0.5 : difficulty === "hard" ? 1.4 : 1;
      health = Math.max(0, health - Math.max(1, Math.round(amount * mult)));
      updateHUD();
      if (health <= 0) die(why);
    }
    function die() {
      stats.deaths++;
      saveStats();
      state = "dead";
      mouseLeft = mouseRight = false;
      if (document.pointerLockElement === canvas) document.exitPointerLock();
      showOverlay("death");
      refreshHUDVisibility();
    }

    /* ---------------- breaking / placing / using ---------------- */
    function requiredTier(def) { return def.minTier || 1; }
    function breakInfo(typeId) {
      const def = BLOCK_DEFS[BNAME[typeId]];
      const sel = selectedStack();
      const ti = sel ? toolInfo(sel.id) : null;
      let time = def.hard;
      let dropOk = true;
      if (def.tool === "pickaxe") {
        if (!ti || ti.type !== "pickaxe" || ti.tier < requiredTier(def)) { time *= 5; dropOk = false; }
        else time /= ti.speed;
      } else if (def.tool && ti && ti.type === def.tool) time /= ti.speed;
      else if (def.tool && ti) time *= 1.5;
      if (mode === "creative") time = 0.01;
      return { def, time, dropOk, ti };
    }
    function swingHeld() {
      const now = performance.now();
      if (now - lastSwing < 120) return;
      lastSwing = now;
      heldEl.classList.remove("swing");
      void heldEl.offsetWidth;
      heldEl.classList.add("swing");
    }
    function finishBreak(target) {
      const typeId = target.id;
      const def = BLOCK_DEFS[BNAME[typeId]];
      const info = breakInfo(typeId);
      setB(target.x, target.y, target.z, 0);
      settleColumn(target.x, target.z);
      meshDirty = true;
      stats.mined[BNAME[typeId]] = (stats.mined[BNAME[typeId]] || 0) + 1;
      saveStats();
      swingHeld();
      if (mode === "survival") damageSelectedTool();
      if (BNAME[typeId] === "gravel" && Math.random() < 0.4) addItem("flint", 1);
      else if (def.drop && info.dropOk) addItem(def.drop, 1);
      else if (!def.drop && BNAME[typeId] === "oak_leaves" && Math.random() < 0.07) addItem("apple", 1);
      else if (!def.drop && BNAME[typeId] === "melon") addItem("melon", 3);
      if (!info.dropOk && def.tool === "pickaxe") showItemName("Potrzebujesz lepszego kilofa, aby wydobyć: " + def.name);
      const oreXp = { coal_ore: 1, iron_ore: 2, gold_ore: 3, diamond_ore: 7, redstone_ore: 2, lapis_ore: 2, emerald_ore: 5 };
      if (oreXp[BNAME[typeId]]) xp += oreXp[BNAME[typeId]];
      updateHUD();
    }
    function blockIntersectsPlayer(x, y, z) {
      const r = 0.3;
      return x + 1 > pos.x - r && x < pos.x + r && z + 1 > pos.z - r && z < pos.z + r &&
             y + 1 > pos.y && y < pos.y + 1.8;
    }
    function placeAt(x, y, z) {
      if (!inW(x, y, z) || getB(x, y, z)) return false;
      const sel = selectedStack();
      if (!sel) { showItemName("Pusta ręka — wybierz blok na pasku (1–9)"); return false; }
      const idef = ITEM_DEFS[sel.id];
      if (!idef || idef.kind !== "block") { showItemName(itemName(sel.id) + " nie jest blokiem"); return false; }
      if (blockIntersectsPlayer(x, y, z)) return false;
      setB(x, y, z, B[idef.block]);
      if (mode === "survival") {
        sel.count--;
        if (sel.count <= 0) inv[selectedIndex()] = null;
      }
      stats.placed++;
      meshDirty = true;
      swingHeld();
      updateHUD();
      return true;
    }
    function useOrPlace() {
      updateTarget();
      const t = currentTarget;
      const sel = selectedStack();
      if (t && (BNAME[t.id] === "crafting_table" || BNAME[t.id] === "furnace")) {
        openInventory(BNAME[t.id] === "furnace" ? "furnace" : "craft");
        return;
      }
      if (sel && ITEM_DEFS[sel.id] && ITEM_DEFS[sel.id].food) {
        const food = ITEM_DEFS[sel.id].food;
        if (mode === "creative") { showItemName(itemName(sel.id) + " (tryb kreatywny)"); return; }
        if (hunger >= 20 && health >= 20) { showItemName("Jesteś najedzony"); return; }
        hunger = Math.min(20, hunger + food.hunger);
        health = Math.min(20, health + food.heal * 2);
        sel.count--; if (sel.count <= 0) inv[selectedIndex()] = null;
        swingHeld(); updateHUD();
        showItemName("Zjedzono: " + itemName(sel.id));
        return;
      }
      if (sel && (sel.id === "bow" || sel.id === "flint_and_steel" || sel.id === "fishing_rod")) {
        showItemName(itemName(sel.id) + " — brak celu w tej wersji");
        return;
      }
      if (t) placeAt(t.x + t.nx, t.y + t.ny, t.z + t.nz);
    }
    function updateActions(dt) {
      updateTarget();
      const t = currentTarget;
      if (mouseLeft && t) {
        const k = t.x + "," + t.y + "," + t.z;
        if (k !== breakKey) { breakKey = k; breakProgress = 0; }
        const info = breakInfo(t.id);
        if (isFinite(info.time)) {
          breakProgress += dt / Math.max(0.01, info.time);
          if (Math.random() < dt * 6) swingHeld();
          if (breakProgress >= 1) {
            finishBreak(t);
            breakKey = null; breakProgress = 0;
          }
        }
      } else { breakKey = null; breakProgress = 0; }
      breakbarEl.classList.toggle("legacy-hidden", !(mouseLeft && t && isFinite(breakInfo(t.id).time)));
      breakFillEl.style.width = Math.min(100, breakProgress * 100) + "%";
      if (mouseRight) {
        placeTimer -= dt;
        if (placeTimer <= 0) { useOrPlace(); placeTimer = 0.18; }
      }
    }

    /* ---------------- HUD / hotbar ---------------- */
    const hotbarSlots = [];
    for (let i = 0; i < 9; i++) {
      const d = document.createElement("div");
      d.className = "legacy-slot";
      d.innerHTML = '<img alt=""><span class="count"></span><div class="dur legacy-hidden"><div></div></div>';
      hotbarEl.appendChild(d);
      hotbarSlots.push(d);
    }
    function stackIconHTML(stack) {
      if (!stack) return "";
      let html = '<img src="' + iconPath(stack.id) + '" alt="' + itemName(stack.id) + '">';
      if (stack.count > 1) html += '<span class="count">' + stack.count + "</span>";
      const ti = toolInfo(stack.id);
      if (ti && typeof stack.dur === "number") {
        const pct = Math.max(0, Math.min(100, (stack.dur / ti.dur) * 100));
        html += '<div class="dur"><div style="width:' + pct + '%"></div></div>';
      }
      return html;
    }
    function updateHUD() {
      let h = "";
      for (let i = 0; i < 10; i++) {
        if (health >= (i + 1) * 2) h += '<span class="mc-heart full"></span>';
        else if (health === i * 2 + 1) h += '<span class="mc-heart half"></span>';
        else h += '<span class="mc-heart empty"></span>';
      }
      heartsEl.innerHTML = h;
      let hu = "";
      for (let i = 0; i < 10; i++) {
        if (hunger >= (i + 1) * 2) hu += '<span class="mc-food"></span>';
        else if (hunger === i * 2 + 1) hu += '<span class="mc-food half"></span>';
        else hu += '<span class="mc-food empty"></span>';
      }
      hungerEl.innerHTML = hu;
      const lvl = Math.floor(xp / 12);
      xpLevelEl.textContent = lvl > 0 ? String(lvl) : "";
      xpFillEl.style.width = ((xp % 12) / 12 * 100) + "%";
      hotbarSlots.forEach((el, i) => {
        const s = inv[27 + i];
        el.classList.toggle("selected", i === hotbarSel);
        el.innerHTML = stackIconHTML(s);
      });
      const sel = selectedStack();
      if (sel) {
        heldImg.src = iconPath(sel.id);
        heldImg.alt = itemName(sel.id);
        heldEl.classList.remove("legacy-hidden");
      } else heldEl.classList.add("legacy-hidden");
    }
    function showItemName(text) {
      itemNameEl.textContent = text;
      itemNameEl.classList.add("show");
      if (itemNameTimer) clearTimeout(itemNameTimer);
      itemNameTimer = setTimeout(() => itemNameEl.classList.remove("show"), 1300);
    }
    function selectHotbar(i, announce) {
      hotbarSel = ((i % 9) + 9) % 9;
      updateHUD();
      if (announce !== false) {
        const s = selectedStack();
        showItemName(s ? itemName(s.id) : "Pusta ręka");
      }
    }
    function refreshHUDVisibility() {
      const show = worldReady && ["playing", "inventory", "pause", "dead"].includes(state);
      hudEl.classList.toggle("legacy-hidden", !show);
    }
    function showOverlay(name) {
      Object.keys(overlays).forEach((k) => overlays[k].classList.toggle("legacy-hidden", k !== name));
      invEl.classList.toggle("legacy-hidden", name !== "inventory");
      refreshHUDVisibility();
    }

    /* ---------------- screen flow ---------------- */
    function tryLock() {
      if (document.pointerLockElement === canvas) return;
      try {
        const p = canvas.requestPointerLock && canvas.requestPointerLock();
        if (p && p.catch) p.catch(() => { /* fallback: drag look */ });
      } catch (e) { /* fallback drag look */ }
    }
    function startPlaying() {
      state = "playing";
      showOverlay("none");
      updateHUD();
      tryLock();
      canvas.focus({ preventScroll: true });
    }
    function openPause() {
      if (!worldReady) return;
      state = "pause";
      mouseLeft = mouseRight = false;
      showOverlay("pause");
    }
    function quitToTitle() {
      state = "menu";
      mouseLeft = mouseRight = false;
      if (document.pointerLockElement === canvas) document.exitPointerLock();
      showOverlay("menu");
    }
    function openSetup() {
      state = "setup";
      continueBtn.classList.toggle("legacy-hidden", !worldReady);
      modeBtn.textContent = setupMode === "creative" ? "Kreatywny" : "Przetrwanie";
      diffBtn.textContent = setupDiff === "easy" ? "Łatwy" : setupDiff === "hard" ? "Trudny" : "Normalny";
      showOverlay("setup");
    }
    function openHelp(from) {
      helpReturn = from || "menu";
      state = "help";
      showOverlay("help");
    }
    function renderLeaderboards() {
      const body = panel.querySelector(".legacy-leader-body");
      const minedTotal = Object.values(stats.mined).reduce((a, b) => a + b, 0);
      const rows = [
        ["Dystans (m)", Math.round(stats.distance)],
        ["Wykopane bloki — razem", minedTotal],
        ["Ziemia", stats.mined.dirt || 0],
        ["Bruk", stats.mined.cobblestone || 0],
        ["Kamień", stats.mined.stone || 0],
        ["Piasek", stats.mined.sand || 0],
        ["Postawione bloki", stats.placed],
        ["Wytworzone przedmioty", stats.crafted],
        ["Śmierci", stats.deaths],
      ];
      body.innerHTML = '<table class="legacy-stats">' + rows.map(([a, b]) => "<tr><td>" + a + "</td><td>" + b + "</td></tr>").join("") + "</table><p style='font-size:12px;color:#ccc'>Wyniki zapisują się tylko lokalnie w tej przeglądarce.</p>";
    }
    async function initWorldFromSetup() {
      const seedText = panel.querySelector(".legacy-world-seed").value.trim();
      let seed;
      if (!seedText) seed = (Math.random() * 2000000000) | 0;
      else if (/^\d+$/.test(seedText)) seed = Number(seedText) >>> 0;
      else { seed = 0; for (const ch of seedText) seed = (Math.imul(seed, 31) + ch.charCodeAt(0)) | 0; seed = Math.abs(seed); }
      loadingEl.classList.remove("legacy-hidden");
      setupMsgEl.textContent = "Generowanie świata…";
      try {
        await atlasPromise;
        if (!gl) throw new Error("WebGL niedostępne");
        mode = setupMode;
        difficulty = setupDiff;
        genWorld(seed);
        inv = new Array(36).fill(null);
        inv[27] = makeStack("wood_pickaxe", 1);
        inv[28] = makeStack("bread", 3);
        inv[29] = makeStack("apple", 2);
        if (mode === "creative") { flying = true; } else flying = false;
        health = 20; hunger = 20; xp = 0;
        const sp = findSpawn();
        pos.x = sp.x; pos.y = sp.y; pos.z = sp.z;
        vel.x = vel.y = vel.z = 0;
        yaw = 0.6; pitch = -0.12; highestY = pos.y;
        hotbarSel = 0;
        worldReady = true;
        meshDirty = true;
        buildMesh();
        loadingEl.classList.add("legacy-hidden");
        startPlaying();
        showItemName(panel.querySelector(".legacy-world-name").value.trim() || "Nowy świat");
      } catch (err) {
        loadingEl.classList.add("legacy-hidden");
        setupMsgEl.textContent = "Nie udało się uruchomić WebGL w tej przeglądarce.";
        console.error(err);
      }
    }

    /* ---------------- inventory UI ---------------- */
    const paletteEl = panel.querySelector(".legacy-palette");
    const craftGridEl = panel.querySelector(".legacy-craft-grid");
    const craftOutputEl = panel.querySelector(".legacy-output-slot");
    const craftTitleEl = panel.querySelector(".legacy-craft-title");
    const craftBtn = panel.querySelector('[data-action="craft"]');
    const craftStatusEl = panel.querySelector(".legacy-craft-status");
    const invTitleEl = panel.querySelector(".legacy-inv-title");
    const mainGridEl = panel.querySelector(".legacy-main-grid");
    const hotGridEl = panel.querySelector(".legacy-hot-grid");
    const cursorItemEl = panel.querySelector(".legacy-cursor-item");

    function openInventory(forceMode) {
      if (!worldReady) return;
      state = "inventory";
      mouseLeft = mouseRight = false;
      if (forceMode === "furnace") {
        invMode = "furnace";
        if (!selectedSmelt) selectedSmelt = SMELT[0];
      } else {
        invMode = forceMode === "craft" ? "craft" : invMode === "furnace" ? "furnace" : "craft";
        if (invMode === "craft" && !selectedRecipe) selectedRecipe = RECIPES.find((r) => r.out === "oak_planks") || RECIPES[0];
      }
      if (document.pointerLockElement === canvas) document.exitPointerLock();
      showOverlay("inventory");
      renderInventory();
    }
    function returnCursor() {
      if (!cursorStack) return;
      const empty = inv.findIndex((s) => !s);
      if (empty >= 0) inv[empty] = cursorStack;
      else { const c = cursorStack; cursorStack = null; addItem(c.id, c.count); return; }
      cursorStack = null;
    }
    function closeInventory(withLock) {
      returnCursor();
      invMode = "craft";
      state = "playing";
      showOverlay("none");
      updateHUD();
      if (withLock) tryLock();
      canvas.focus({ preventScroll: true });
    }
    function recipeForOutput(id) { return RECIPES.find((r) => r.out === id) || null; }
    function canAfford(ins) {
      return Object.entries(ins).every(([id, n]) => countItem(id) >= n);
    }
    function renderInventory() {
      invTitleEl.textContent = invMode === "furnace"
        ? "Piec — przetapianie"
        : mode === "creative" ? "Tryb kreatywny — kliknij, aby dodać przedmiot" : "Craftowanie (uproszczone, jak Legacy)";
      panel.querySelectorAll(".legacy-inv-tab").forEach((b) => {
        b.classList.toggle("active", b.dataset.cat === currentCat && invMode !== "furnace");
      });

      const paletteIds = invMode === "furnace" ? SMELT.map((r) => r.inp) : (PALETTE[currentCat] || []);
      paletteEl.innerHTML = "";
      paletteIds.forEach((id) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "legacy-pal-slot";
        btn.dataset.item = id;
        const isSel = invMode === "furnace" ? (selectedSmelt && selectedSmelt.inp === id) : (selectedRecipe && selectedRecipe.out === id);
        if (isSel) btn.classList.add("selected-recipe");
        btn.title = itemName(id);
        btn.innerHTML = '<img src="' + iconPath(id) + '" alt="' + itemName(id) + '">';
        paletteEl.appendChild(btn);
      });

      // crafting panel
      let outId = null, outCount = 1, pattern = null, ins = null, canCraft = false, status = "";
      if (invMode === "furnace") {
        if (!selectedSmelt) selectedSmelt = SMELT[0];
        outId = selectedSmelt.out; outCount = selectedSmelt.count;
        pattern = [[selectedSmelt.inp]];
        ins = { [selectedSmelt.inp]: 1 };
        canCraft = mode === "creative" || countItem(selectedSmelt.inp) >= 1;
        craftTitleEl.textContent = itemName(selectedSmelt.inp) + " ➔ " + itemName(selectedSmelt.out);
        status = mode === "creative" ? "Tryb kreatywny: przetapianie za darmo." : (canCraft ? "Kliknij „Przetop”, aby wykonać." : "Brakuje: " + itemName(selectedSmelt.inp));
      } else {
        const r = selectedRecipe;
        if (r) {
          outId = r.out; outCount = r.count; pattern = r.pattern; ins = r.ins;
          canCraft = mode === "creative" || canAfford(ins);
          craftTitleEl.textContent = itemName(r.out);
          const parts = Object.entries(ins).map(([id, n]) => itemName(id) + " ×" + n + (countItem(id) >= n ? "" : " (brak)"));
          status = parts.join(", ");
        } else {
          craftTitleEl.textContent = "Wybierz pozycję z listy";
          pattern = [[null]]; ins = {};
          status = mode === "creative" ? "Kliknij przedmiot powyżej, aby dodać go do ekwipunku." : "Ten przedmiot nie ma przepisu — zdobądź go przez kopanie.";
        }
      }
      const cols = Math.max(1, ...pattern.map((row) => row.length));
      craftGridEl.style.gridTemplateColumns = "repeat(" + cols + ", 36px)";
      craftGridEl.innerHTML = "";
      pattern.forEach((row) => row.forEach((id) => {
        const d = document.createElement("div");
        d.className = "legacy-grid-slot";
        if (id) {
          d.innerHTML = '<img src="' + iconPath(id) + '" alt="' + itemName(id) + '">';
          if (mode !== "creative" && ins && countItem(id) < ins[id]) d.classList.add("missing");
        }
        craftGridEl.appendChild(d);
      }));
      craftOutputEl.innerHTML = outId ? ('<img src="' + iconPath(outId) + '" alt="' + itemName(outId) + '">' + (outCount > 1 ? '<span class="count">' + outCount + "</span>" : "")) : "";
      craftBtn.disabled = !outId || !canCraft;
      craftBtn.textContent = invMode === "furnace" ? "Przetop" : "Wykonaj" + (outCount > 1 ? " ×" + outCount : "");
      craftStatusEl.textContent = status;

      // player inventory (27) + hotbar (9)
      [mainGridEl, hotGridEl].forEach((grid) => { grid.innerHTML = ""; });
      for (let i = 0; i < 36; i++) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "legacy-grid-slot";
        btn.dataset.slot = String(i);
        btn.title = inv[i] ? itemName(inv[i].id) : "";
        btn.innerHTML = stackIconHTML(inv[i]);
        (i < 27 ? mainGridEl : hotGridEl).appendChild(btn);
      }
      // cursor item
      if (cursorStack) {
        cursorItemEl.classList.remove("legacy-hidden");
        cursorItemEl.innerHTML = '<img src="' + iconPath(cursorStack.id) + '" alt="">' + (cursorStack.count > 1 ? '<span class="count">' + cursorStack.count + "</span>" : "");
      } else cursorItemEl.classList.add("legacy-hidden");
    }
    function doCraft() {
      if (invMode === "furnace") {
        if (!selectedSmelt) return;
        if (mode !== "creative" && !consumeItem(selectedSmelt.inp, 1)) return;
        addItem(selectedSmelt.out, selectedSmelt.count);
      } else if (selectedRecipe) {
        if (mode !== "creative" && !consumeItemEntries(selectedRecipe.ins)) return;
        addItem(selectedRecipe.out, selectedRecipe.count);
      } else if (mode === "creative" && currentPaletteItem) {
        addItem(currentPaletteItem, 64);
      } else return;
      stats.crafted++;
      saveStats();
      renderInventory();
      updateHUD();
    }
    function consumeItemEntries(ins) {
      if (!canAfford(ins)) return false;
      Object.entries(ins).forEach(([id, n]) => consumeItem(id, n));
      return true;
    }
    let currentPaletteItem = null;
    function onPaletteClick(id, shift) {
      currentPaletteItem = id;
      if (invMode === "furnace") {
        selectedSmelt = SMELT.find((r) => r.inp === id) || selectedSmelt;
      } else if (mode === "creative") {
        addItem(id, shift ? 64 : 1);
      } else {
        const r = recipeForOutput(id);
        if (r) { selectedRecipe = r; currentCat = r.cat; }
        else craftStatusEl.textContent = itemName(id) + " nie ma przepisu — zdobądź go przez kopanie albo włącz tryb kreatywny.";
      }
      renderInventory();
      updateHUD();
    }
    function onPlayerSlotClick(index, halve) {
      const slot = inv[index];
      if (halve) {
        if (!cursorStack && slot) {
          const one = { id: slot.id, count: 1 };
          if (typeof slot.dur === "number") one.dur = slot.dur;
          cursorStack = one;
          slot.count--;
          if (slot.count <= 0) inv[index] = null;
        } else if (cursorStack) {
          if (!slot) { inv[index] = { id: cursorStack.id, count: 1, dur: cursorStack.dur }; cursorStack.count--; if (cursorStack.count <= 0) cursorStack = null; }
          else if (slot.id === cursorStack.id && slot.count < maxStack(slot.id)) { slot.count++; cursorStack.count--; if (cursorStack.count <= 0) cursorStack = null; }
        }
        renderInventory(); updateHUD(); return;
      }
      if (!cursorStack) {
        if (slot) { cursorStack = slot; inv[index] = null; }
      } else if (!slot) {
        inv[index] = cursorStack; cursorStack = null;
      } else if (slot.id === cursorStack.id && maxStack(slot.id) > 1 && !toolInfo(slot.id)) {
        const move = Math.min(cursorStack.count, maxStack(slot.id) - slot.count);
        slot.count += move; cursorStack.count -= move;
        if (cursorStack.count <= 0) cursorStack = null;
      } else {
        inv[index] = cursorStack; cursorStack = slot;
      }
      renderInventory(); updateHUD();
      // clicking a hotbar slot also selects it in game
      if (index >= 27) hotbarSel = index - 27;
    }

    /* ---------------- rendering ---------------- */
    function directionFromYawPitch() { return lookDir(); }
    function render() {
      if (!gl) return;
      const w = canvas.width || 2, h = canvas.height || 2;
      gl.viewport(0, 0, w, h);
      gl.clearColor(0.47, 0.65, 1.0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      if (!worldReady || !atlasReady) return;
      if (meshDirty) buildMesh();
      const eye = eyePos();
      const dir = directionFromYawPitch();
      const center = [eye[0] + dir[0], eye[1] + dir[1], eye[2] + dir[2]];
      const view = matLookAt(eye, center, [0, 1, 0]);
      const proj = matPerspective(fovDeg, w / h, 0.08, 140);
      const mvp = matMultiply(proj, view);

      gl.useProgram(texProgram);
      gl.uniformMatrix4fv(gl.getUniformLocation(texProgram, "uMVP"), false, mvp);
      if (atlasTex) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, atlasTex); }
      const aPos = gl.getAttribLocation(texProgram, "aPos");
      const aUv = gl.getAttribLocation(texProgram, "aUv");
      const aShade = gl.getAttribLocation(texProgram, "aShade");
      gl.enableVertexAttribArray(aPos); gl.enableVertexAttribArray(aUv); gl.enableVertexAttribArray(aShade);
      gl.bindBuffer(gl.ARRAY_BUFFER, posBuf); gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf); gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, shadeBuf); gl.vertexAttribPointer(aShade, 1, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
      if (idxCount > 0) gl.drawElements(gl.TRIANGLES, idxCount, indexType, 0);
      gl.disableVertexAttribArray(aPos); gl.disableVertexAttribArray(aUv); gl.disableVertexAttribArray(aShade);
      // LCE cloud layer (Drive clouds.png) drifting above the world
      if (cloudProgram && cloudTex) {
        const tNow = performance.now() / 1000;
        const cy = H + 8, half = 120, cx = eye[0], cz = eye[2];
        const cp = new Float32Array([
          cx - half, cy, cz - half,  cx + half, cy, cz - half,  cx + half, cy, cz + half,
          cx - half, cy, cz - half,  cx + half, cy, cz + half,  cx - half, cy, cz + half,
        ]);
        const drift = tNow * 0.35;
        const cuv = new Float32Array([
          (cx - half + drift) / 16, (cz - half) / 16, (cx + half + drift) / 16, (cz - half) / 16, (cx + half + drift) / 16, (cz + half) / 16,
          (cx - half + drift) / 16, (cz - half) / 16, (cx + half + drift) / 16, (cz + half) / 16, (cx - half + drift) / 16, (cz + half) / 16,
        ]);
        gl.useProgram(cloudProgram);
        gl.uniformMatrix4fv(gl.getUniformLocation(cloudProgram, "uMVP"), false, mvp);
        gl.uniform1i(gl.getUniformLocation(cloudProgram, "uTex"), 0);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, cloudTex);
        const caPos = gl.getAttribLocation(cloudProgram, "aPos");
        const caUv2 = gl.getAttribLocation(cloudProgram, "aUv");
        gl.enableVertexAttribArray(caPos); gl.enableVertexAttribArray(caUv2);
        gl.bindBuffer(gl.ARRAY_BUFFER, cloudPosBuf);
        gl.bufferData(gl.ARRAY_BUFFER, cp, gl.DYNAMIC_DRAW);
        gl.vertexAttribPointer(caPos, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, cloudUvBuf);
        gl.bufferData(gl.ARRAY_BUFFER, cuv, gl.DYNAMIC_DRAW);
        gl.vertexAttribPointer(caUv2, 2, gl.FLOAT, false, 0, 0);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.depthMask(false);
        gl.disable(gl.CULL_FACE);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
        gl.depthMask(true);
        gl.enable(gl.CULL_FACE);
        gl.disable(gl.BLEND);
        gl.disableVertexAttribArray(caPos); gl.disableVertexAttribArray(caUv2);
      }

      // target highlight
      if (currentTarget && (state === "playing" || state === "inventory")) {
        const t = currentTarget, e = 0.002;
        const x0 = t.x - e, x1 = t.x + 1 + e, y0 = t.y - e, y1 = t.y + 1 + e, z0 = t.z - e, z1 = t.z + 1 + e;
        const c = [
          [x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],
          [x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],
        ];
        const edges = [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
        const verts = [];
        edges.forEach(([a, b]) => { verts.push(...c[a], ...c[b]); });
        gl.useProgram(colorProgram);
        gl.uniformMatrix4fv(gl.getUniformLocation(colorProgram, "uMVP"), false, mvp);
        gl.uniform4f(gl.getUniformLocation(colorProgram, "uColor"), 0, 0, 0, 1);
        const lp = gl.getAttribLocation(colorProgram, "aPos");
        gl.enableVertexAttribArray(lp);
        gl.bindBuffer(gl.ARRAY_BUFFER, lineBuf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.DYNAMIC_DRAW);
        gl.vertexAttribPointer(lp, 3, gl.FLOAT, false, 0, 0);
        gl.drawArrays(gl.LINES, 0, verts.length / 3);
        gl.disableVertexAttribArray(lp);
      }
    }

    /* ---------------- input ---------------- */
    function onKeyDown(e) {
      const code = e.code;
      const k = (e.key || "").toLowerCase();
      if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Tab"].includes(code)) e.preventDefault();
      keys[code] = true;
      if (state === "playing") {
        if (code === "KeyE" || code === "KeyC") { openInventory(); return; }
        if (code === "KeyF") { toggleFly(); return; }
        if (code === "Space") {
          const now = performance.now();
          if (now - lastSpaceAt < 300) toggleFly();
          lastSpaceAt = now;
        }
        if (code === "KeyQ") { dropSelected(); return; }
        if (code.startsWith("Digit")) {
          const n = Number(code.slice(5));
          if (n >= 1 && n <= 9) selectHotbar(n - 1);
        }
      } else if (state === "inventory") {
        if (code === "KeyE" || code === "Escape") closeInventory(true);
      }
    }
    function onKeyUp(e) { keys[e.code] = false; }
    function toggleFly() {
      if (mode !== "creative") { showItemName("Latanie działa tylko w trybie kreatywnym (klawisz F)"); return; }
      flying = !flying;
      vel.y = 0;
      showItemName(flying ? "Latanie: włączone (Spacja = góra, Shift/C = dół)" : "Latanie: wyłączone");
    }
    function dropSelected() {
      const i = selectedIndex(), s = inv[i];
      if (!s) return;
      s.count--;
      if (s.count <= 0) inv[i] = null;
      updateHUD();
      showItemName("Wyrzucono: " + itemName(s.id));
    }
    function onMouseMove(e) {
      if (state !== "playing") return;
      if (locked) {
        yaw -= e.movementX * 0.0022 * sensitivity;
        pitch -= e.movementY * 0.0022 * sensitivity;
        pitch = Math.max(-1.55, Math.min(1.55, pitch));
      } else if (dragLook) {
        yaw -= (e.clientX - dragLook.x) * 0.005 * sensitivity;
        pitch -= (e.clientY - dragLook.y) * 0.005 * sensitivity;
        pitch = Math.max(-1.55, Math.min(1.55, pitch));
        dragLook.x = e.clientX; dragLook.y = e.clientY;
        dragLook.moved = true;
      }
    }
    function canvasPosFromEvent(e) {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height };
    }
    function pickAtClient(e) {
      // fallback (no pointer lock): use screen center ray still (crosshair) for tap actions,
      // but if user tapped a block area, approximate by casting from center after turning is complex.
      // Simpler: desktop fallback uses crosshair ray (currentTarget). Touch taps use crosshair too.
      void e;
      updateTarget();
      return currentTarget;
    }
    function onCanvasPointerDown(e) {
      if (state !== "playing") return;
      canvas.focus({ preventScroll: true });
      if (locked) return; // handled by mousedown below
      dragLook = { x: e.clientX, y: e.clientY, button: e.button, moved: false, time: performance.now() };
    }
    function onCanvasPointerMove(e) {
      if (dragLook && state === "playing" && !locked) {
        const dx = e.clientX - dragLook.x, dy = e.clientY - dragLook.y;
        if (Math.abs(dx) + Math.abs(dy) > 2) dragLook.moved = true;
        yaw -= dx * 0.005 * sensitivity;
        pitch -= dy * 0.005 * sensitivity;
        pitch = Math.max(-1.55, Math.min(1.55, pitch));
        dragLook.x = e.clientX; dragLook.y = e.clientY;
      }
    }
    function onCanvasPointerUp(e) {
      if (locked) return;
      const wasDrag = dragLook;
      dragLook = null;
      if (!wasDrag || state !== "playing") return;
      if (!wasDrag.moved) {
        // tap/click without lock: act on crosshair target (also try lock for mouse users)
        if (e.pointerType === "mouse") tryLock();
        updateTarget();
        if (wasDrag.button === 2) useOrPlace();
        else if (currentTarget) {
          // instant break for fallback click
          const t = currentTarget;
          finishBreak(t);
        }
      }
    }
    function onMouseDown(e) {
      if (state !== "playing" || !locked) return;
      if (e.button === 0) { mouseLeft = true; breakKey = null; breakProgress = 0; }
      else if (e.button === 2) { mouseRight = true; placeTimer = 0; useOrPlace(); placeTimer = 0.18; }
    }
    function onMouseUp(e) {
      if (e.button === 0) { mouseLeft = false; breakKey = null; breakProgress = 0; }
      if (e.button === 2) mouseRight = false;
    }
    function onWheel(e) {
      if (state !== "playing") return;
      e.preventDefault();
      selectHotbar(hotbarSel + (e.deltaY > 0 ? 1 : -1));
    }
    function onPointerLockChange() {
      locked = document.pointerLockElement === canvas;
      if (!locked) {
        mouseLeft = mouseRight = false;
        dragLook = null;
        if (state === "playing") openPause();
      } else if (state === "pause") {
        state = "playing";
        showOverlay("none");
      }
    }
    function onPanelClick(e) {
      const pal = e.target.closest(".legacy-pal-slot");
      if (pal && state === "inventory") { onPaletteClick(pal.dataset.item, e.shiftKey); return; }
      const slotBtn = e.target.closest(".legacy-grid-slot[data-slot]");
      if (slotBtn && state === "inventory") { onPlayerSlotClick(Number(slotBtn.dataset.slot), false); return; }
      const btn = e.target.closest("[data-action]");
      if (!btn) return;
      const a = btn.dataset.action;
      if (a === "play") { if (atlasLoaded) openSetup(); else menuMsgEl.textContent = "Tekstury jeszcze się ładują…"; }
      else if (a === "mini") { state = "mini"; showOverlay("mini"); }
      else if (a === "leaderboards") { renderLeaderboards(); state = "leader"; showOverlay("leader"); }
      else if (a === "help") openHelp("menu");
      else if (a === "store") menuMsgEl.textContent = "Minecraft Store nie jest dostępny w wersji przeglądarkowej.";
      else if (a === "launch") { menuMsgEl.textContent = "To jest nasza przeglądarkowa Legacy Edition — wróć grą w menu Game Center."; }
      else if (a === "back-main") { state = "menu"; showOverlay("menu"); }
      else if (a === "toggle-mode") {
        setupMode = setupMode === "creative" ? "survival" : "creative";
        modeBtn.textContent = setupMode === "creative" ? "Kreatywny" : "Przetrwanie";
      } else if (a === "toggle-diff") {
        setupDiff = setupDiff === "easy" ? "normal" : setupDiff === "normal" ? "hard" : "easy";
        diffBtn.textContent = setupDiff === "easy" ? "Łatwy" : setupDiff === "hard" ? "Trudny" : "Normalny";
      } else if (a === "create-world") { initWorldFromSetup(); }
      else if (a === "continue-world") { if (worldReady) startPlaying(); }
      else if (a === "help-back") {
        if (helpReturn === "pause" && worldReady) { state = "pause"; showOverlay("pause"); }
        else { state = "menu"; showOverlay("menu"); }
      }
      else if (a === "pause-help") openHelp("pause");
      else if (a === "resume") startPlaying();
      else if (a === "pause-quit") quitToTitle();
      else if (a === "respawn") {
        const sp = findSpawn();
        pos.x = sp.x; pos.y = sp.y; pos.z = sp.z; vel.x = vel.y = vel.z = 0;
        health = 20; hunger = 20; flying = mode === "creative";
        startPlaying();
      }
      else if (a === "exit-gamecenter") {
        const back = document.getElementById("backBtn");
        if (back) back.click();
      }
      else if (a === "mini-info") {
        const m = btn.dataset.mini;
        miniMsgEl.textContent = m === "Battle" ? "Battle: ostatni żywy wygrywa — w tej wersji tylko podgląd zasad." :
          m === "Tumble" ? "Tumble: niszcz bloki pod przeciwnikami — w tej wersji tylko podgląd zasad." :
          "Glide: przelatuj przez pierścienie elytrą — w tej wersji tylko podgląd zasad.";
      }
      else if (a === "inv-tab") {
        if (invMode === "furnace") { invMode = "craft"; }
        currentCat = btn.dataset.cat;
        if (!selectedRecipe || selectedRecipe.cat !== currentCat) {
          selectedRecipe = RECIPES.find((r) => r.out === (PALETTE[currentCat] || [])[0]) || RECIPES.find((r) => r.cat === currentCat) || null;
        }
        renderInventory();
      }
      else if (a === "craft") doCraft();
      else if (a === "inv-close") closeInventory(true);
    }
    function onPanelContextMenu(e) {
      e.preventDefault();
      if (state !== "inventory") return;
      const slotBtn = e.target.closest(".legacy-grid-slot[data-slot]");
      if (slotBtn) onPlayerSlotClick(Number(slotBtn.dataset.slot), true);
    }
    function onPanelMouseMove(e) {
      if (state !== "inventory" || !cursorStack) return;
      const r = screenEl.getBoundingClientRect();
      cursorItemEl.style.left = (e.clientX - r.left) + "px";
      cursorItemEl.style.top = (e.clientY - r.top) + "px";
    }
    function onPanelInput(e) {
      if (e.target.classList.contains("legacy-sens")) {
        sensitivity = Number(e.target.value);
        panel.querySelector(".legacy-sens-val").textContent = sensitivity.toFixed(1);
      } else if (e.target.classList.contains("legacy-fov")) {
        fovDeg = Number(e.target.value);
        panel.querySelector(".legacy-fov-val").textContent = String(fovDeg);
      }
    }
    function onTouchButton(e) {
      const b = e.target.closest("[data-touch],[data-taction]");
      if (!b || state !== "playing") return;
      e.preventDefault();
      if (b.dataset.touch) {
        const code = b.dataset.touch;
        const toggle = (v) => { keys[code] = v; };
        const down = (ev) => { ev.preventDefault(); toggle(true); };
        const up = (ev) => { ev.preventDefault(); toggle(false); };
        b.onpointerdown = down; b.onpointerup = up; b.onpointerleave = up; b.onpointercancel = up;
        return;
      }
      const act = b.dataset.taction;
      if (act === "jump") { keys.Space = true; setTimeout(() => { keys.Space = false; }, 180); }
      else if (act === "mine") {
        updateTarget();
        if (currentTarget) finishBreak(currentTarget);
      } else if (act === "place") useOrPlace();
      else if (act === "inv") openInventory();
    }
    function resize() {
      const w = screenEl.clientWidth || 640, h = screenEl.clientHeight || 360;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      const nw = Math.max(2, Math.round(w * dpr)), nh = Math.max(2, Math.round(h * dpr));
      if (canvas.width !== nw || canvas.height !== nh) { canvas.width = nw; canvas.height = nh; }
    }
    const resizeObs = ("ResizeObserver" in window) ? new ResizeObserver(() => resize()) : null;

    /* ---------------- wire up ---------------- */
    panel.querySelector(".legacy-splash").textContent = SPLASHES[Math.floor(Math.random() * SPLASHES.length)];
    const glOK = initGL();
    const atlasPromise = glOK ? loadAtlas() : Promise.resolve();
    if (!glOK) menuMsgEl.textContent = "Brak WebGL — gra nie wystartuje w tej przeglądarce.";
    // hotbar slots are built above (9 divs); offhand is first child, slots appended after it
    updateHUD();
    renderLeaderboards();
    resize();
    if (resizeObs) resizeObs.observe(screenEl);
    window.addEventListener("resize", resize);

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("keyup", onKeyUp);
    document.addEventListener("mousemove", onMouseMove);
    document.addEventListener("mouseup", onMouseUp);
    document.addEventListener("pointerlockchange", onPointerLockChange);
    canvas.addEventListener("mousedown", onMouseDown);
    canvas.addEventListener("pointerdown", onCanvasPointerDown);
    canvas.addEventListener("pointermove", onCanvasPointerMove);
    canvas.addEventListener("pointerup", onCanvasPointerUp);
    canvas.addEventListener("pointercancel", () => { dragLook = null; });
    canvas.addEventListener("wheel", onWheel, { passive: false });
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());
    panel.addEventListener("click", onPanelClick);
    panel.addEventListener("contextmenu", onPanelContextMenu);
    panel.addEventListener("mousemove", onPanelMouseMove);
    panel.addEventListener("input", onPanelInput);
    panel.addEventListener("pointerdown", onTouchButton, true);

    let last = performance.now();
    let raf = null;
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000 || 0);
      last = now;
      if (state === "playing") {
        updatePlayer(dt);
        updateActions(dt);
      } else {
        updateTarget();
      }
      // survival regen / starvation
      if (state === "playing" && mode === "survival") {
        if (hunger >= 18 && health < 20) {
          regenAcc += dt;
          if (regenAcc >= 3) { regenAcc = 0; health = Math.min(20, health + 1); hunger = Math.max(0, hunger - 0.5); updateHUD(); }
        } else regenAcc = 0;
        if (hunger <= 0) {
          starveAcc += dt;
          if (starveAcc >= 5) { starveAcc = 0; health = Math.max(1, health - 1); updateHUD(); }
        }
      }
      render();
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    showOverlay("menu");

    /* Mojang boot splash + weather (Drive rain/snow sprites) */
    const lceSplashEl = panel.querySelector(".legacy-splashscreen");
    const lceWeatherEl = panel.querySelector(".legacy-weather");
    let lceSplashTO = null, lceSplashTO2 = null, lceWeatherTO = null, lceSplashDone = false;
    function hideLceSplash() {
      if (lceSplashDone || !lceSplashEl) return; lceSplashDone = true;
      lceSplashEl.classList.add("hide");
      lceSplashTO2 = setTimeout(() => lceSplashEl.remove(), 650);
    }
    if (lceSplashEl) {
      lceSplashTO = setTimeout(hideLceSplash, 1600);
      lceSplashEl.addEventListener("click", hideLceSplash);
    }
    function scheduleLceWeather(delayMs) {
      lceWeatherTO = setTimeout(() => {
        if (state === "playing" && lceWeatherEl) {
          const snow = Math.random() < 0.4;
          lceWeatherEl.className = "legacy-weather " + (snow ? "snow" : "rain");
          lceWeatherTO = setTimeout(() => {
            lceWeatherEl.classList.add("legacy-hidden");
            scheduleLceWeather(45000 + Math.random() * 60000);
          }, 25000 + Math.random() * 20000);
        } else {
          scheduleLceWeather(15000);
        }
      }, delayMs);
    }
    scheduleLceWeather(20000 + Math.random() * 30000);

    panel._cleanup = () => {
      cancelAnimationFrame(raf);
      clearInterval(splashTimer);
      if (lceSplashTO) clearTimeout(lceSplashTO);
      if (lceSplashTO2) clearTimeout(lceSplashTO2);
      if (lceWeatherTO) clearTimeout(lceWeatherTO);
      if (itemNameTimer) clearTimeout(itemNameTimer);
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("keyup", onKeyUp);
      document.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("mouseup", onMouseUp);
      document.removeEventListener("pointerlockchange", onPointerLockChange);
      window.removeEventListener("resize", resize);
      if (resizeObs) resizeObs.disconnect();
      canvas.removeEventListener("mousedown", onMouseDown);
      canvas.removeEventListener("pointerdown", onCanvasPointerDown);
      canvas.removeEventListener("pointermove", onCanvasPointerMove);
      canvas.removeEventListener("pointerup", onCanvasPointerUp);
      canvas.removeEventListener("wheel", onWheel);
      panel.removeEventListener("click", onPanelClick);
      panel.removeEventListener("contextmenu", onPanelContextMenu);
      panel.removeEventListener("mousemove", onPanelMouseMove);
      panel.removeEventListener("input", onPanelInput);
      panel.removeEventListener("pointerdown", onTouchButton, true);
      if (document.pointerLockElement === canvas) document.exitPointerLock();
      saveStats();
    };
  }

  GAMES.push({
    id: "minecraft",
    title: "Minecraft",
    desc: "Legacy Edition: buduj w pierwszej osobie",
    icon: "⛏️",
    mount,
  });
})();
