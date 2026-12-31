"""Images d'une vidéo 360° de Brodiro animé. brodiro_03_rigged.blend -P turntable.py -- dossier taille images première dernière   (puis encode.py)"""
import bpy, sys, os, math, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from studio import *
a = sys.argv[sys.argv.index('--')+1:]; out = os.path.abspath(a[0]); sz, N, F0, F1 = (int(x) for x in a[1:5]); os.makedirs(out, exist_ok=True); rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
cam = setup(sz, sz, 32, False, (.42, .66, .95), .85, 55)
# Fond de studio : dégradé radial lié au cadre pour la caméra, lumière bleutée pour le reste ; le sol ne garde que les ombres
nt = S.world.node_tree; bg = next(n for n in nt.nodes if n.type == 'BACKGROUND'); o = next(n for n in nt.nodes if n.type == 'OUTPUT_WORLD'); tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Location'].default_value = (-.5, -.56, 0); g = nt.nodes.new('ShaderNodeTexGradient'); g.gradient_type = 'SPHERICAL'; r = nt.nodes.new('ShaderNodeValToRGB')
r.color_ramp.elements[0].position = .25; r.color_ramp.elements[0].color = (.018, .075, .235, 1); r.color_ramp.elements[1].position = .95; r.color_ramp.elements[1].color = (.16, .47, .86, 1)
b2 = nt.nodes.new('ShaderNodeBackground'); mx = nt.nodes.new('ShaderNodeMixShader'); lp = nt.nodes.new('ShaderNodeLightPath'); L = nt.links.new; L(tc.outputs['Window'], mp.inputs[0]); L(mp.outputs[0], g.inputs[0]); L(g.outputs[1], r.inputs[0]); L(r.outputs[0], b2.inputs[0]); L(lp.outputs['Is Camera Ray'], mx.inputs[0]); L(bg.outputs[0], mx.inputs[1]); L(b2.outputs[0], mx.inputs[2]); L(mx.outputs[0], o.inputs[0])
bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, -.161)); bpy.context.object.is_shadow_catcher = True
bpy.ops.mesh.primitive_cylinder_add(vertices=128, radius=.92, depth=.16, location=(0, 0, -.08)); d = bpy.context.object; d.data.materials.append(mat('disque', '#1b3468', .45)); bpy.ops.mesh.primitive_torus_add(major_radius=.92, minor_radius=.035, major_segments=128, minor_segments=16, location=(0, 0, -.02)); bpy.context.object.data.materials.append(mat('or', '#f2b21c', .28, .7)); bpy.ops.object.shade_smooth()
ad = rig.animation_data_create()
for t in list(ad.nla_tracks): ad.nla_tracks.remove(t)
ad.action = None; tr = ad.nla_tracks.new(); cur = 1
for name, frames in (('idle', N//2), ('run', N//4), ('victory', N-N//2-N//4)):
    act = bpy.data.actions[name]; st = tr.strips.new(name, cur, act); ln = act.frame_range[1]-act.frame_range[0]; st.repeat = max(1, frames/ln); st.frame_end = cur+frames; cur += frames
piv = bpy.data.objects.new('piv', None); S.collection.objects.link(piv); cam.parent = piv; look(cam, (0, -4.15, 1.35), (0, 0, .74))
for l in [x for x in bpy.data.objects if x.type == 'LIGHT']: l.parent = piv
S.cycles.denoiser = 'OPTIX'; S.render.use_persistent_data = True
for f in range(F0, F1+1):
    t0 = time.time(); piv.rotation_euler.z = 2*math.pi*(f-1)/N; S.frame_set(f); S.render.filepath = os.path.join(out, '%05d.png' % f); bpy.ops.render.render(write_still=True)
    if f < F0+3: print('IMAGE', f, round(time.time()-t0, 2), 's', flush=True)
