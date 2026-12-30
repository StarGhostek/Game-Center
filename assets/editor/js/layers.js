/* Independent raster layers with groups, compositing, merge, ordering and serialization. */
import { clamp, cloneCanvas, createCanvas, loadImage, uid } from './utils.js';

export function makeLayerNode({ name = 'Warstwa', width = 1, height = 1, canvas = null, type = 'layer' } = {}) {
  return {
    id: uid('layer'),
    type,
    name,
    visible: true,
    opacity: 1,
    locked: false,
    blend: 'source-over',
    expanded: true,
    canvas: canvas || createCanvas(width, height),
    children: [],
  };
}

export class LayerManager {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.nodes = [makeLayerNode({ name: 'Tło', width, height })];
    this.activeId = this.nodes[0].id;
    this.onChange = null;
  }

  emit() { if (this.onChange) this.onChange(); }

  find(id, nodes = this.nodes, parent = null) {
    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i];
      if (node.id === id) return { node, list: nodes, index: i, parent };
      if (node.type === 'group') {
        const found = this.find(id, node.children, node);
        if (found) return found;
      }
    }
    return null;
  }

  get(id) { return this.find(id)?.node || null; }

  get active() { return this.get(this.activeId) || this.nodes[0]; }

  /** Active raster layer; if a group is selected, its first raster descendant, else first raster layer. */
  getDrawable() {
    const node = this.active;
    if (!node) return null;
    if (node.type === 'layer') return node;
    const withinGroup = this.flattenTree(node.children).map((e) => e.node).find((n) => n.type === 'layer');
    return withinGroup || this.allLayers()[0] || null;
  }

  /** Flat top-to-bottom list. */
  flattenTree(nodes = this.nodes, depth = 0) {
    const out = [];
    for (const node of nodes) {
      out.push({ node, depth });
      if (node.type === 'group' && node.expanded) {
        out.push(...this.flattenTree(node.children, depth + 1));
      }
    }
    return out;
  }

  allLayers(nodes = this.nodes) {
    const out = [];
    for (const node of nodes) {
      if (node.type === 'layer') out.push(node);
      else out.push(...this.allLayers(node.children));
    }
    return out;
  }

  addLayer(name = null, { aboveId = null, index = null, canvas = null } = {}) {
    const layer = makeLayerNode({ name: name || `Warstwa ${this.allLayers().length + 1}`, width: this.width, height: this.height, canvas });
    let insertion = this.nodes;
    let at = 0;
    if (aboveId) {
      const found = this.find(aboveId);
      if (found) {
        if (found.node.type === 'group') { insertion = found.node.children; at = 0; }
        else { insertion = found.list; at = found.index; }
      }
    } else if (index !== null) {
      insertion = this.nodes;
      at = clamp(index, 0, this.nodes.length);
    }
    insertion.splice(at, 0, layer);
    this.activeId = layer.id;
    this.emit();
    return layer;
  }

  addGroup(name = null, { aboveId = null } = {}) {
    const group = makeLayerNode({ name: name || `Grupa ${this.nodes.filter((n) => n.type === 'group').length + 1}`, type: 'group' });
    const found = aboveId ? this.find(aboveId) : null;
    if (found) {
      if (found.node.type === 'group') {
        found.node.children.unshift(group);
        found.node.expanded = true;
      } else {
        found.list.splice(found.index, 0, group);
      }
    } else {
      this.nodes.unshift(group);
    }
    this.activeId = group.id;
    this.emit();
    return group;
  }

  remove(id) {
    const found = this.find(id);
    if (!found || this.nodes.length <= 1 && !found.parent) return false;
    found.list.splice(found.index, 1);
    if (this.activeId === id) this.activeId = found.list[Math.min(found.index, found.list.length - 1)]?.id
      || this.parentId(found.parent) || this.flattenTree()[0]?.node.id;
    if (!this.get(this.activeId)) this.activeId = this.flattenTree()[0]?.node.id || null;
    this.emit();
    return true;
  }

  parentId(parent) {
    if (!parent) return null;
    const found = this.find(parent.id);
    return found?.node.id || null;
  }

  duplicate(id) {
    const found = this.find(id);
    if (!found) return null;
    const copy = this.cloneNode(found.node, true);
    copy.name = `${found.node.name} (kopia)`;
    found.list.splice(found.index, 0, copy);
    this.activeId = copy.id;
    this.emit();
    return copy;
  }

  cloneNode(node, newIds = false) {
    const out = {
      id: newIds ? uid(node.type === 'group' ? 'group' : 'layer') : node.id,
      type: node.type,
      name: node.name,
      visible: node.visible,
      opacity: node.opacity,
      locked: node.locked,
      blend: node.blend,
      expanded: node.expanded ?? true,
      canvas: node.canvas ? cloneCanvas(node.canvas) : null,
      children: node.children.map((child) => this.cloneNode(child, newIds)),
    };
    return out;
  }

  setActive(id) {
    if (this.get(id)) { this.activeId = id; this.emit(); }
  }

  setVisible(id, value) {
    const n = this.get(id);
    if (n) { n.visible = value; this.emit(); }
  }

  setLocked(id, value) {
    const n = this.get(id);
    if (n) { n.locked = value; this.emit(); }
  }

  setOpacity(id, value) {
    const n = this.get(id);
    if (n) { n.opacity = clamp(value, 0, 1); this.emit(); }
  }

  setBlend(id, value) {
    const n = this.get(id);
    if (n) { n.blend = value; this.emit(); }
  }

  setName(id, name) {
    const n = this.get(id);
    if (n) { n.name = String(name).trim() || n.name; this.emit(); }
  }

  setExpanded(id, value) {
    const n = this.get(id);
    if (n) { n.expanded = value; this.emit(); }
  }

  /** Move node above/below target (within root or a group). */
  reorder(id, targetId, position = 'above') {
    if (id === targetId) return false;
    const src = this.find(id);
    const dst = this.find(targetId);
    if (!src || !dst) return false;
    if (this.isDescendant(src.node, dst.node)) return false;
    const [node] = src.list.splice(src.index, 1);
    const newFound = this.find(targetId);
    if (!newFound) { src.list.splice(src.index, 0, node); return false; }
    let list = newFound.list;
    let at = newFound.index;
    // Dropping "into" a group places it at the top of that group's children.
    if (dst.node.type === 'group' && position === 'into') {
      list = dst.node.children;
      at = 0;
      dst.node.expanded = true;
    } else {
      at = position === 'below' ? at + 1 : at;
    }
    list.splice(at, 0, node);
    this.emit();
    return true;
  }

  isDescendant(ancestor, possibleChild) {
    if (!ancestor || ancestor.type !== 'group') return false;
    return Boolean(this.find(possibleChild.id, ancestor.children));
  }

  move(id, direction) {
    const found = this.find(id);
    if (!found) return false;
    const targetIndex = found.index + direction; // -1 up, +1 down
    if (targetIndex < 0 || targetIndex >= found.list.length) return false;
    const target = found.list[targetIndex];
    return this.reorder(id, target.id, direction < 0 ? 'above' : 'below');
  }

  /** Render visible nodes into ctx. Returns composited canvas. */
  composite(ctx, width = this.width, height = this.height, filterFn = null, previewOffset = null) {
    ctx.clearRect(0, 0, width, height);
    for (let i = this.nodes.length - 1; i >= 0; i--) {
      this.drawNode(ctx, this.nodes[i], width, height, 1, filterFn, previewOffset);
    }
    return ctx.canvas;
  }

  drawNode(ctx, node, width, height, parentAlpha, filterFn = null, previewOffset = null) {
    if (!node.visible || node.opacity <= 0) return;
    const alpha = parentAlpha * node.opacity;
    if (node.type === 'group') {
      const tmp = createCanvas(width, height);
      const tctx = tmp.getContext('2d');
      for (let i = node.children.length - 1; i >= 0; i--) {
        this.drawNode(tctx, node.children[i], width, height, 1, filterFn, previewOffset);
      }
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.drawImage(tmp, 0, 0);
      ctx.restore();
    } else if (node.canvas) {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.globalCompositeOperation = node.blend || 'source-over';
      if (previewOffset && previewOffset.id === node.id) ctx.translate(previewOffset.dx, previewOffset.dy);
      if (filterFn && filterFn.matches(node)) {
        const temp = createCanvas(width, height);
        temp.getContext('2d').drawImage(node.canvas, 0, 0);
        filterFn.apply(temp);
        ctx.drawImage(temp, 0, 0);
      } else {
        ctx.drawImage(node.canvas, 0, 0);
      }
      ctx.restore();
    }
  }

  /** Merge a layer into the nearest raster layer below it. */
  mergeDown(id) {
    const found = this.find(id);
    if (!found) return false;
    const node = found.node;
    let below = null;
    for (let i = found.index + 1; i < found.list.length; i++) {
      if (found.list[i].type === 'layer') { below = found.list[i]; break; }
      if (found.list[i].type === 'group') {
        const layers = this.allLayers(found.list[i].children);
        if (layers.length) { below = this.flattenGroup(found.list[i]); break; }
      }
    }
    if (!below) return false;
    const ctx = below.canvas.getContext('2d');
    ctx.save();
    ctx.globalAlpha = node.opacity;
    ctx.globalCompositeOperation = node.blend || 'source-over';
    ctx.drawImage(node.canvas, 0, 0);
    ctx.restore();
    found.list.splice(found.index, 1);
    this.activeId = below.id;
    this.emit();
    return true;
  }

  flattenGroup(group) {
    const flat = createCanvas(this.width, this.height);
    const fctx = flat.getContext('2d');
    for (let i = group.children.length - 1; i >= 0; i--) {
      this.drawNode(fctx, group.children[i], this.width, this.height, 1);
    }
    group.type = 'layer';
    group.children = [];
    group.canvas = flat;
    group.opacity = 1;
    return group;
  }

  mergeVisible() {
    const flat = createCanvas(this.width, this.height);
    this.composite(flat.getContext('2d'));
    this.nodes = [makeLayerNode({ name: 'Scalone', width: this.width, height: this.height, canvas: flat })];
    this.activeId = this.nodes[0].id;
    this.emit();
    return this.nodes[0];
  }

  resize(width, height, offsetX = 0, offsetY = 0, { scale = false } = {}) {
    this.width = width;
    this.height = height;
    for (const node of this.allLayers()) {
      const next = createCanvas(width, height);
      const ctx = next.getContext('2d');
      if (scale) ctx.drawImage(node.canvas, offsetX, offsetY, width, height);
      else ctx.drawImage(node.canvas, offsetX, offsetY);
      node.canvas = next;
    }
    this.emit();
  }

  /** Snapshot / restore for history (copies all canvases). */
  capture() {
    return {
      width: this.width,
      height: this.height,
      activeId: this.activeId,
      nodes: this.nodes.map((n) => this.cloneNode(n)),
    };
  }

  restore(snapshot) {
    this.width = snapshot.width;
    this.height = snapshot.height;
    this.activeId = snapshot.activeId;
    this.nodes = snapshot.nodes.map((n) => this.cloneNode(n));
    if (!this.get(this.activeId)) this.activeId = this.flattenTree()[0]?.node.id || null;
    this.emit();
  }

  async serialize() {
    return {
      width: this.width,
      height: this.height,
      activeId: this.activeId,
      nodes: await Promise.all(this.nodes.map((n) => this.serializeNode(n))),
    };
  }

  async serializeNode(node) {
    return {
      id: node.id,
      type: node.type,
      name: node.name,
      visible: node.visible,
      opacity: node.opacity,
      locked: node.locked,
      blend: node.blend,
      expanded: node.expanded ?? true,
      image: node.canvas ? node.canvas.toDataURL('image/png') : null,
      children: await Promise.all((node.children || []).map((c) => this.serializeNode(c))),
    };
  }

  async deserialize(data) {
    this.width = data.width;
    this.height = data.height;
    this.nodes = await Promise.all((data.nodes || []).map((n) => this.deserializeNode(n)));
    if (!this.nodes.length) this.nodes = [makeLayerNode({ name: 'Tło', width: this.width, height: this.height })];
    this.activeId = this.get(data.activeId) ? data.activeId : this.flattenTree()[0].node.id;
    this.emit();
  }

  async deserializeNode(data) {
    let canvas = null;
    if (data.image) {
      const img = await loadImage(data.image);
      canvas = createCanvas(this.width, this.height);
      canvas.getContext('2d').drawImage(img, 0, 0);
    } else if (data.type === 'layer') {
      canvas = createCanvas(this.width, this.height);
    }
    return {
      id: data.id || uid('layer'),
      type: data.type === 'group' ? 'group' : 'layer',
      name: data.name || (data.type === 'group' ? 'Grupa' : 'Warstwa'),
      visible: data.visible !== false,
      opacity: typeof data.opacity === 'number' ? clamp(data.opacity, 0, 1) : 1,
      locked: Boolean(data.locked),
      blend: data.blend || 'source-over',
      expanded: data.expanded !== false,
      canvas,
      children: await Promise.all((data.children || []).map((c) => this.deserializeNode(c))),
    };
  }
}
