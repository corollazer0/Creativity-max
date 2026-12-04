# 실사 렌더: 앱이 보낸 장면(glb)과 설정(params.json)으로 Cycles 경로 추적 렌더 → out.jpg
# 좌표: three.js(Y 위) → Blender(Z 위): (x, y, z) → (x, -z, y). 길이 단위 m.
import bpy, json, math, sys, time
from mathutils import Vector

job = sys.argv[sys.argv.index('--') + 1]
P = json.load(open(job + '/params.json'))
num = lambda v, lo, hi, d: max(lo, min(hi, float(v))) if isinstance(v, (int, float)) else d
B = lambda v: Vector((float(v[0]), -float(v[2]), float(v[1])))

bpy.ops.wm.read_factory_settings(use_empty=True)
try: bpy.ops.import_scene.gltf(filepath=job + "/scene.glb")
except Exception as e: print("IMPORT-FAIL", e, flush=True); sys.exit(2)
for o in list(bpy.data.objects):
    if o.type in ('CAMERA', 'LIGHT'): bpy.data.objects.remove(o)
sc = bpy.context.scene

# 재질 손보기: 천(sheen)은 거칠게, 금속은 그대로, 거울은 아주 매끈하게
for m in bpy.data.materials:
    if not m.use_nodes: continue
    bsdf = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if not bsdf: continue
    if 'Sheen Weight' in bsdf.inputs and bsdf.inputs['Sheen Weight'].default_value > 0: bsdf.inputs['Roughness'].default_value = max(0.7, bsdf.inputs['Roughness'].default_value)

# 카메라: 세로 화각, 수직선이 곧게 보이도록(건축 사진식) 수평으로 보고 위아래는 렌즈 이동으로 맞춘다
cd = bpy.data.cameras.new('cam'); cd.sensor_fit = 'VERTICAL'; cd.angle_y = math.radians(num(P.get('fov'), 30, 100, 70)); cd.clip_start = 0.05
cam = bpy.data.objects.new('cam', cd); sc.collection.objects.link(cam); sc.camera = cam
pos, tgt = B(P['cam']), B(P['tgt'])
flat = Vector((tgt.x - pos.x, tgt.y - pos.y, 0)) if P.get('straight', True) else (tgt - pos)
cam.location = pos; cam.rotation_euler = flat.to_track_quat('-Z', 'Y').to_euler()
if P.get('straight', True):
    dz, dist = tgt.z - pos.z, max(0.5, flat.length)
    cd.shift_y = max(-0.3, min(0.3, (dz / dist) / (2 * math.tan(cd.angle_y / 2))))

# 하늘과 해(물리 하늘 모델) — 해 방향은 앱의 시간·발코니 방향 계산을 그대로 받는다
sun_dir = B(P['sun']).normalized()
elev, rot = math.asin(max(-1, min(1, sun_dir.z))), math.atan2(sun_dir.y, sun_dir.x) - math.pi / 2
w = bpy.data.worlds.new('sky'); sc.world = w; w.use_nodes = True; nt = w.node_tree; nt.nodes.clear()
sky = nt.nodes.new('ShaderNodeTexSky')
for t in ('MULTIPLE_SCATTERING', 'SINGLE_SCATTERING', 'HOSEK_WILKIE'):
    try: sky.sky_type = t; break
    except Exception: pass
try: sky.sun_disc = False; sky.sun_elevation = max(0.05, elev); sky.sun_rotation = rot; sky.altitude = 30
except Exception: pass
bg = nt.nodes.new('ShaderNodeBackground'); bg.inputs['Strength'].default_value = num(P.get('sky'), 0, 5, 0.35)
out = nt.nodes.new('ShaderNodeOutputWorld'); nt.links.new(sky.outputs[0], bg.inputs[0]); nt.links.new(bg.outputs[0], out.inputs[0])
sd = bpy.data.lights.new('sun', 'SUN'); sd.energy = num(P.get('sunPower'), 0, 20, 3.2); sd.angle = math.radians(0.6); sd.color = (1.0, 0.96, 0.9)
so = bpy.data.objects.new('sun', sd); sc.collection.objects.link(so); so.rotation_euler = (-sun_dir).to_track_quat('-Z', 'Y').to_euler()

# 바깥 풍경: 8층 높이(약 22m) 아래 땅과 주변 단지 건물 덩어리 — 창밖이 빈 하늘만 보이지 않게
import random
rnd = random.Random(7)
def solid(name, size, loc, rgb, rough=0.9):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc); o = bpy.context.active_object; o.name = name; o.scale = size
    mt = bpy.data.materials.new(name); mt.use_nodes = True; bs = mt.node_tree.nodes.get('Principled BSDF'); bs.inputs['Base Color'].default_value = (*rgb, 1); bs.inputs['Roughness'].default_value = rough; o.data.materials.append(mt); return o
solid('ground', (900, 900, 1), (5, -4, -23.5), (0.23, 0.25, 0.2))
cx, cy = 5.35, -4.2
for i in range(46):
    a = rnd.uniform(0, 2 * math.pi); r = rnd.uniform(45, 230); x, y = cx + math.cos(a) * r, cy + math.sin(a) * r; h = rnd.uniform(28, 48)
    if abs(math.sin(a)) < 0.25 and r < 70: continue
    g = rnd.uniform(0.62, 0.78); solid('apt%d' % i, (rnd.uniform(12, 18), rnd.uniform(40, 70), h), (x, y, -23 + h / 2), (g, g * 0.97, g * 0.93))
for i in range(60):
    a = rnd.uniform(0, 2 * math.pi); r = rnd.uniform(30, 120); x, y = cx + math.cos(a) * r, cy + math.sin(a) * r; s = rnd.uniform(3, 7)
    solid('tree%d' % i, (s, s, s * 1.3), (x, y, -23 + s * 0.65), (0.12, 0.2, 0.1), 1.0)

# 창 포털: 바깥 창마다 빛이 들어오는 방향을 알려 실내 잡음을 줄인다(빛을 더하지는 않음)
for wi in P.get('windows', []):
    ld = bpy.data.lights.new('portal', 'AREA'); ld.shape = 'RECTANGLE'; ld.size, ld.size_y = float(wi['w']), float(wi['h'])
    try: ld.cycles.is_portal = True
    except Exception: continue
    lo = bpy.data.objects.new('portal', ld); sc.collection.objects.link(lo); lo.location = B(wi['c'])
    n = B(wi['n']); lo.rotation_euler = n.to_track_quat('-Z', 'Y').to_euler()

# 실내 조명(따뜻한 천장등): 낮에는 약하게, 저녁 장면에서는 세게
for lp in P.get('lamps', []):
    ld = bpy.data.lights.new('lamp', 'AREA'); ld.shape = 'DISK'; ld.size = float(lp.get('s', 0.5)); ld.energy = num(lp.get('e'), 0, 300, 25); ld.color = (1.0, 0.86, 0.7)
    lo = bpy.data.objects.new('lamp', ld); sc.collection.objects.link(lo); lo.location = B(lp['c']); lo.rotation_euler = (0, 0, 0)

r = sc.render; r.engine = 'CYCLES'; cy = sc.cycles; cy.device = 'CPU'
cy.samples = int(num(P.get('samples'), 16, 4096, 256)); cy.use_adaptive_sampling = True; cy.adaptive_threshold = 0.015
cy.use_denoising = True
try: cy.denoiser = 'OPENIMAGEDENOISE'
except Exception: pass
cy.max_bounces = 10; cy.diffuse_bounces = 5; cy.glossy_bounces = 4; cy.transmission_bounces = 8; cy.transparent_max_bounces = 8
cy.sample_clamp_indirect = 6.0; cy.caustics_reflective = False; cy.caustics_refractive = False; cy.blur_glossy = 1.0
r.resolution_x = int(num(P.get('w'), 320, 3840, 1600)); r.resolution_y = int(num(P.get('h'), 240, 2400, 1067)); r.resolution_percentage = 100
r.threads_mode = 'FIXED'; r.threads = int(num(P.get('threads'), 1, 8, 3))
vs = sc.view_settings
try: vs.view_transform = 'AgX'
except Exception: pass
for look in ('AgX - Medium High Contrast', 'Medium High Contrast', 'AgX - Base Contrast'):
    try: vs.look = look; break
    except Exception: pass
vs.exposure = num(P.get('exposure'), -5, 5, 0.8)
r.image_settings.file_format = 'JPEG'; r.image_settings.quality = 92; r.filepath = job + '/out.jpg'
t = time.time(); bpy.ops.render.render(write_still=True); print('RENDER-DONE', round(time.time() - t, 1), flush=True)
