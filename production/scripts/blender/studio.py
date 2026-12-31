"""Éclairage et caméra communs aux rendus de présentation (logo, icônes, vidéo 360°)."""
import bpy, math
from mathutils import Vector
S = bpy.context.scene
def look(cam, loc, tgt): cam.location = loc; cam.rotation_euler = (Vector(tgt)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
def sun(n, e, az, el, col, ang=.25):
    L = bpy.data.lights.new(n, 'SUN'); L.energy = e; L.color = col; L.angle = ang; o = bpy.data.objects.new(n, L); S.collection.objects.link(o); az, el = math.radians(az), math.radians(el)
    o.rotation_euler = Vector((math.sin(az)*math.cos(el), -math.cos(az)*math.cos(el), math.sin(el))).to_track_quat('Z', 'Y').to_euler(); return o
def setup(w, h, samples=48, alpha=True, world=(.6, .72, .9), we=.9, lens=60, ortho=0):
    c = bpy.data.cameras.new('cam'); cam = bpy.data.objects.new('cam', c); S.collection.objects.link(cam); S.camera = cam; c.lens = lens
    if ortho: c.type = 'ORTHO'; c.ortho_scale = ortho
    sun('key', 3.4, 35, 52, (1, .95, .86)); sun('fill', 1.0, -60, 25, (.75, .87, 1)); sun('rim', 2.4, 190, 38, (1, .97, .9))
    if not S.world: S.world = bpy.data.worlds.new('w')
    bg = next(n for n in S.world.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (*world, 1); bg.inputs[1].default_value = we
    S.render.engine = 'CYCLES'; p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'OPTIX'; p.get_devices()
    for d in p.devices: d.use = d.type == 'OPTIX'
    S.cycles.device = 'GPU'; S.cycles.samples = samples; S.cycles.use_denoising = True; S.cycles.max_bounces = 5; S.render.film_transparent = alpha; S.render.resolution_x = w; S.render.resolution_y = h; S.render.resolution_percentage = 100; S.view_settings.view_transform = 'Standard'; S.render.use_persistent_data = True
    S.render.image_settings.media_type = 'IMAGE'; S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA' if alpha else 'RGB'; return cam
def mat(name, col, rough=.45, metal=0, emit=0, coat=0):
    m = bpy.data.materials.new(name); b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); c = tuple(int(col[i:i+2], 16)/255 for i in (1, 3, 5)); c = tuple(x/12.92 if x <= .04045 else ((x+.055)/1.055)**2.4 for x in c)
    b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; b.inputs['Coat Weight'].default_value = coat
    if emit: b.inputs['Emission Color'].default_value = (*c, 1); b.inputs['Emission Strength'].default_value = emit
    return m
