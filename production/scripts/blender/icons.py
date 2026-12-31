"""Icônes 3D des bonus et de la monnaie, fond transparent. kit_items.blend -P icons.py -- dossier taille"""
import bpy, sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from studio import *; from mathutils import Vector
a = sys.argv[sys.argv.index('--')+1:]; out = os.path.abspath(a[0]); sz = int(a[1]); os.makedirs(out, exist_ok=True); names = ['coin', 'pw_magnet', 'pw_helmet', 'pw_double', 'pw_jetpack', 'pw_boots', 'pw_score', 'pw_shield', 'pw_crate']
for o in bpy.data.objects: o.hide_render = True
cam = setup(sz, sz, 64, True, (.8, .86, 1), 1.15, ortho=1)
for n in names:
    o = bpy.data.objects.get(n)
    if not o: print('absent', n); continue
    o.hide_render = False; o.location = (0, 0, 0); o.rotation_euler = (0, 0, 0); bpy.context.view_layer.update(); b = [o.matrix_world @ Vector(c) for c in o.bound_box]; c = sum(b, Vector())/8; r = max((p-c).length for p in b); az = math.radians(-24 if n != 'coin' else -14); el = math.radians(16 if n != 'pw_helmet' else 24); d = Vector((math.sin(az)*math.cos(el), -math.cos(az)*math.cos(el), math.sin(el))); look(cam, c+d*10, c); cam.data.ortho_scale = r*(1.72 if n not in ('pw_helmet',) else 1.6); S.render.filepath = os.path.join(out, n+'.png'); bpy.ops.render.render(write_still=True); o.hide_render = True
print('ICONES', out)
