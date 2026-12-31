"""Assemble des suites d'images et une piste son en MP4 (H.264) avec le monteur de Blender. encode.py -- montage.json   {out,w,h,fps,crf,audio,clips:[{dir,n,step}]}"""
import bpy, sys, os, json
J = json.load(open(sys.argv[sys.argv.index('--')+1], encoding='utf-8')); S = bpy.context.scene; S.render.resolution_x = J['w']; S.render.resolution_y = J['h']; S.render.resolution_percentage = 100   # avant les pistes : leur cadrage en dépend
ed = S.sequence_editor_create(); cur = 1
for c in J['clips']:
    f = sorted(os.listdir(c['dir'])); st = ed.strips.new_image(c['dir'], os.path.abspath(os.path.join(c['dir'], f[0])), 1, cur, fit_method='FILL')
    for x in f[1:]: st.elements.append(x)
    st.frame_final_duration = len(f); print('SEQUENCE', c['dir'], cur, len(f)); cur += len(f)
if J.get('audio'): ed.strips.new_sound('son', os.path.abspath(J['audio']), 2, 1)
S.frame_start = 1; S.frame_end = cur-1; R = S.render; R.resolution_x = J['w']; R.resolution_y = J['h']; R.resolution_percentage = 100; R.fps = J['fps']; S.view_settings.view_transform = 'Standard'; S.sequencer_colorspace_settings.name = 'sRGB'
R.image_settings.media_type = 'VIDEO'; R.image_settings.file_format = 'FFMPEG'; g = R.ffmpeg; g.format = 'MPEG4'; g.codec = 'H264'; g.constant_rate_factor = J.get('crf', 'HIGH'); g.ffmpeg_preset = 'GOOD'; g.gopsize = J['fps']; g.audio_codec = 'AAC' if J.get('audio') else 'NONE'; g.audio_bitrate = 192
R.filepath = os.path.abspath(J['out']); R.use_file_extension = False; bpy.ops.render.render(animation=True); print('VIDEO', J['out'], os.path.getsize(R.filepath)//1024, 'Ko', round((cur-1)/J['fps'], 1), 's')
