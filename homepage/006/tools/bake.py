# 저장해 둔 장면에서 빛 한 장을 계산한다. Blender -b <장면.blend> -P bake.py -- <묶음> <크기> <표본> <출력.png> [a]
# a를 붙이면 그림이 오기 전: 같은 장면에서 그림과 빛을 빼서 배치가 어긋나지 않게 한다
import bpy, sys, numpy as np
g, size, n, out, *before = sys.argv[sys.argv.index('--') + 1:]; size, n = int(size), int(n); S = bpy.context.scene
S.render.engine = 'CYCLES'; p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'METAL'; p.get_devices()
for d in p.devices: d.use = d.type == 'METAL'
S.cycles.device = 'GPU'; S.cycles.samples = n; S.cycles.max_bounces = 7; S.cycles.diffuse_bounces = 6; S.cycles.sample_clamp_indirect = 6; S.cycles.use_denoising = True; S.cycles.use_adaptive_sampling = False
if before:
    for x in list(bpy.data.objects):
        if x.name.split('.')[0] in ('art', 'spot', 'fill', 'sun'): bpy.data.objects.remove(x)
    glow = lambda m, e: setattr(bpy.data.materials[m].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'], 'default_value', e)
    for i, e in enumerate((.4, .25, 1.1, .35, 1.0)): glow(f's{i}g', e)
    glow('shade', 1.0)
im = bpy.data.images.new('lm', size, size, float_buffer=True, alpha=True); im.generated_color = (0, 0, 0, 0)
o = bpy.data.objects[g]
for x in bpy.data.objects: x.select_set(False)
o.select_set(True); bpy.context.view_layer.objects.active = o
for sl in o.material_slots:
    t = sl.material.node_tree.nodes; k = t.new('ShaderNodeTexImage'); k.image = im; t.active = k
S.render.bake.margin = 0
bpy.ops.object.bake(type='COMBINED', use_clear=False)
a = np.empty(size * size * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(-1, 4)
# 잡티를 지울 때 조각 가장자리로 검은 바탕이 번진다. 가장자리 한 칸과 다른 물건 속에 묻힌 검은 칸을 안쪽 색으로 덮고, 바깥으로 열두 칸 늘인다
def grow(c, ok, free, n):
    for _ in range(n):
        s = np.zeros_like(c); k = np.zeros(ok.shape, np.float32)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (1, -1), (-1, 1), (-1, -1)):
            q = np.roll(ok, (dy, dx), (0, 1)); s += np.roll(c, (dy, dx), (0, 1)) * q[..., None]; k += q
        new = free & ~ok & (k > 0); c[new] = s[new] / k[new][:, None]; ok = ok | new
    return ok
c = np.maximum(a[:, :3], 0).reshape(size, size, 3).copy(); cov = a[:, 3].reshape(size, size) > .5; core = cov.copy(); print('COVER', cov.mean())
hid = c.max(2) < .0025
for _ in range(1): hid = hid | np.roll(hid, 1, 0) | np.roll(hid, -1, 0) | np.roll(hid, 1, 1) | np.roll(hid, -1, 1); core = core & np.roll(core, 1, 0) & np.roll(core, -1, 0) & np.roll(core, 1, 1) & np.roll(core, -1, 1)
core &= ~hid; ok = grow(c, core, cov, 5) | cov; grow(c, ok, np.ones_like(ok), 12); c = c.reshape(-1, 3)
l = c.max(1, keepdims=True); k = .55; m = np.where(l > k, k + (1 - k) * (1 - np.exp(-(l - k) / (1 - k) * .8)), l); c = c * (m / np.maximum(l, 1e-6))   # 밝은 곳을 부드럽게 누른다
c = np.where(c <= .0031308, c * 12.92, 1.055 * np.power(np.maximum(c, 1e-6), 1 / 2.4) - .055)
b = bpy.data.images.new('o', size, size, alpha=False); b.colorspace_settings.name = 'Non-Color'; a[:, :3] = np.clip(c, 0, 1); a[:, 3] = 1; b.pixels.foreach_set(a.ravel()); b.filepath_raw = out; b.file_format = 'PNG'; b.save(); print('BAKED', g, out)
