"""Rend chaque élément du logo séparément (fond transparent, même cadrage) pour l'animation After Effects. logo.blend -P logo_parts.py -- dossier"""
import bpy, sys, os
from mathutils import Vector
S = bpy.context.scene; out = os.path.abspath(sys.argv[sys.argv.index('--')+1]); os.makedirs(out, exist_ok=True); S.cycles.samples = 64
p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'OPTIX'; p.get_devices()
for d in p.devices: d.use = d.type == 'OPTIX'
S.cycles.device = 'GPU'; S.render.film_transparent = True; S.render.use_persistent_data = True
G = {}
for o in bpy.data.objects:
    if o.type in ('CAMERA', 'LIGHT'): continue
    c = o.matrix_world @ (sum((Vector(b) for b in o.bound_box), Vector())/8); x = c.x
    if o.name.startswith('L_'): k = 'casque'
    elif o.type == 'FONT': k = ('run_' if o.location.z < -.8 else 'mot_') + '%d' % (round((o.location.x+3)*10))
    else: n = int(o.name.split('.')[1]) if '.' in o.name else 0; k = ('etoile_' if n >= 12 else 'barres_')+('g' if x < 0 else 'd')
    G.setdefault(k, []).append(o)
print('GROUPES', {k: len(v) for k, v in G.items()})
for k, l in G.items():
    for o in bpy.data.objects:
        if o.type not in ('CAMERA', 'LIGHT'): o.hide_render = o not in l
    S.render.filepath = os.path.join(out, k+'.png'); bpy.ops.render.render(write_still=True)
