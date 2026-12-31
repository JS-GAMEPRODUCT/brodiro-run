"""Planche multi-angles : blender -b file.blend -P shots.py -- out.png [size] [set] [samples]"""
import bpy, sys, os, math, numpy as np
from mathutils import Vector
a = sys.argv[sys.argv.index('--')+1:]; out = os.path.abspath(a[0]); size = int(a[1]) if len(a) > 1 else 480; which = a[2] if len(a) > 2 else 'all'; samples = int(a[3]) if len(a) > 3 else 24
S = bpy.context.scene
VIEWS = {'front': (0, 8, .80, 3.4, .80), 'back': (180, 10, .80, 3.4, .80), 'left': (90, 5, .80, 3.4, .80), 'right': (-90, 5, .80, 3.4, .80), 'q_front': (35, 12, .80, 3.4, .80), 'q_back': (150, 16, .80, 3.4, .80),
         'face': (22, 6, 1.18, 1.75, 1.18), 'pack': (165, 14, .80, 1.8, .82), 'facef': (0, 2, 1.18, 1.75, 1.18), 'game': (180, 24, .8, 5.2, .95), 'top': (180, 60, .8, 3.4, .8), 'under': (30, -25, .6, 3.0, .6)}
SETS = {'all': ['front', 'q_front', 'left', 'face', 'back', 'q_back', 'right', 'pack'], 'face': ['facef', 'face'], 'back': ['back', 'q_back', 'pack', 'game'], 'quick': ['q_front', 'q_back', 'face', 'back']}
views = SETS.get(which) or which.split(',')
def look(cam, loc, tgt): cam.location = loc; cam.rotation_euler = (Vector(tgt)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
c = bpy.data.cameras.new('shot'); cam = bpy.data.objects.new('shot', c); S.collection.objects.link(cam); S.camera = cam; c.lens = 60; c.sensor_width = 36
def sun(n, e, az, el, col, ang=.2):
    L = bpy.data.lights.new(n, 'SUN'); L.energy = e; L.color = col; L.angle = ang; o = bpy.data.objects.new(n, L); S.collection.objects.link(o)
    d = Vector((math.sin(math.radians(az))*math.cos(math.radians(el)), -math.cos(math.radians(az))*math.cos(math.radians(el)), math.sin(math.radians(el)))); o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); return o
key = sun('key', 3.2, 40, 50, (1, .95, .86)); fill = sun('fill', .9, -60, 25, (.75, .87, 1)); rim = sun('rim', 2.0, 190, 35, (1, .97, .9))
if not S.world: S.world = bpy.data.worlds.new('w')
bg = next((n for n in S.world.node_tree.nodes if n.type == 'BACKGROUND'), None); bg.inputs[0].default_value = (.55, .68, .85, 1); bg.inputs[1].default_value = .75
me = bpy.data.meshes.new('floor'); me.from_pydata([(-9, -9, 0), (9, -9, 0), (9, 9, 0), (-9, 9, 0)], [], [(0, 1, 2, 3)]); fl = bpy.data.objects.new('floor', me); S.collection.objects.link(fl)
m = bpy.data.materials.new('floor'); next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Base Color'].default_value = (.36, .44, .50, 1); me.materials.append(m)
S.render.engine = 'CYCLES'; p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'OPTIX'; p.get_devices()
for d in p.devices: d.use = d.type == 'OPTIX'
S.cycles.device = 'GPU'; S.cycles.samples = samples; S.cycles.use_denoising = True; S.cycles.max_bounces = 4
S.render.resolution_x = S.render.resolution_y = size; S.render.resolution_percentage = 100; S.view_settings.view_transform = 'Standard'; S.render.image_settings.media_type = 'IMAGE'; S.render.image_settings.file_format = 'PNG'; S.render.use_persistent_data = True
ims = []; tmp = out+'.tmp.png'
for v in views:
    az, el, tz, dist, _ = VIEWS[v]; az, el = math.radians(az), math.radians(el)
    pos = Vector((math.sin(az)*math.cos(el)*dist, -math.cos(az)*math.cos(el)*dist, tz+math.sin(el)*dist)); look(cam, pos, (0, 0, tz))
    for o, da in ((key, 40), (fill, -60), (rim, 190)):
        e = {'key': 50, 'fill': 25, 'rim': 35}[o.name]; aa = az+math.radians(da); d = Vector((math.sin(aa)*math.cos(math.radians(e)), -math.cos(aa)*math.cos(math.radians(e)), math.sin(math.radians(e)))); o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    S.render.filepath = tmp; bpy.ops.render.render(write_still=True); im = bpy.data.images.load(tmp, check_existing=False); px = np.empty(size*size*4, np.float32); im.pixels.foreach_get(px); ims.append(px.reshape(size, size, 4)); bpy.data.images.remove(im)
cols = min(4, len(ims)); rows = math.ceil(len(ims)/cols); W = np.ones((rows*size, cols*size, 4), np.float32)
for i, x in enumerate(ims): r = rows-1-i//cols; W[r*size:(r+1)*size, (i % cols)*size:(i % cols+1)*size] = x
im = bpy.data.images.new('sheet', cols*size, rows*size); im.pixels.foreach_set(W.ravel()); im.filepath_raw = out; im.file_format = 'PNG'; im.save(); os.remove(tmp); print('SHEET', out)
