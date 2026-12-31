"""blender -b rigged.blend -P anim_sheet.py -- out.png clip1:vue,clip2:vue [colonnes] [taille]"""
import bpy, sys, os, math, numpy as np
from mathutils import Vector
a = sys.argv[sys.argv.index('--')+1:]; out = os.path.abspath(a[0]); L = [x.split(':') for x in a[1].split(',')]; cols = int(a[2]) if len(a) > 2 else 8; size = int(a[3]) if len(a) > 3 else 220
S = bpy.context.scene; rig = bpy.data.objects['BrodiroRig']
V = {'side': (90, 6), 'back': (180, 16), 'front': (0, 8), 'q': (40, 10), 'qb': (145, 18), 'g': (180, 28)}
c = bpy.data.cameras.new('c'); cam = bpy.data.objects.new('c', c); S.collection.objects.link(cam); S.camera = cam; c.type = 'ORTHO'; c.ortho_scale = 2.35
l = bpy.data.lights.new('s', 'SUN'); l.energy = 3; l.angle = .3; lo = bpy.data.objects.new('s', l); S.collection.objects.link(lo)
if not S.world: S.world = bpy.data.worlds.new('w')
bg = next(n for n in S.world.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (.6, .7, .85, 1); bg.inputs[1].default_value = .9
me = bpy.data.meshes.new('f'); me.from_pydata([(-9, -9, 0), (9, -9, 0), (9, 9, 0), (-9, 9, 0)], [], [(0, 1, 2, 3)]); S.collection.objects.link(bpy.data.objects.new('f', me))
S.render.engine = 'CYCLES'; p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'OPTIX'; p.get_devices()
for d in p.devices: d.use = d.type == 'OPTIX'
S.cycles.device = 'GPU'; S.cycles.samples = 6; S.cycles.use_denoising = True; S.cycles.max_bounces = 2; S.render.use_persistent_data = True; S.render.resolution_x = S.render.resolution_y = size; S.view_settings.view_transform = 'Standard'; S.render.image_settings.media_type = 'IMAGE'; S.render.image_settings.file_format = 'PNG'
W = np.ones((len(L)*size, cols*size, 4), np.float32); tmp = out+'.t.png'
for r, (n, v) in enumerate(L):
    act = bpy.data.actions[n]; rig.animation_data.action = act; rig.animation_data.action_slot = act.slots[0]; f0, f1 = act.frame_range; az, el = map(math.radians, V[v]); tz = .85
    pos = Vector((math.sin(az)*math.cos(el)*8, -math.cos(az)*math.cos(el)*8, tz+math.sin(el)*8)); cam.location = pos; cam.rotation_euler = (Vector((0, 0, tz))-pos).to_track_quat('-Z', 'Y').to_euler()
    aa = az+.7; lo.rotation_euler = Vector((math.sin(aa)*.6, -math.cos(aa)*.6, .8)).to_track_quat('Z', 'Y').to_euler()
    for i in range(cols):
        f = f0+(f1-f0)*i/cols; S.frame_set(int(f), subframe=f-int(f)); S.render.filepath = tmp; bpy.ops.render.render(write_still=True); im = bpy.data.images.load(tmp, check_existing=False); px = np.empty(size*size*4, np.float32); im.pixels.foreach_get(px); bpy.data.images.remove(im); y = (len(L)-1-r)*size; W[y:y+size, i*size:(i+1)*size] = px.reshape(size, size, 4)
im = bpy.data.images.new('s', cols*size, len(L)*size); im.pixels.foreach_set(W.ravel()); im.filepath_raw = out; im.file_format = 'PNG'; im.save(); os.remove(tmp); print('SHEET', out)
