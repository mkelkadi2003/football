"""Builds the 3D player, bakes every exercise and exports public/models/player.glb.

blender --background --factory-startup --python blender/build_player.py -- [preview folder]
"""
import math, sys
from pathlib import Path
import bpy
import numpy as np
from mathutils import Matrix, Quaternion, Vector

HERE = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path.insert(0, str(HERE))
import motions as M

ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = HERE.parent / 'public' / 'models' / 'player.glb'
HIDDEN = 0.001


def B(a): return Vector((float(a[0]), -float(a[1]), float(a[2])))     # player space to Blender


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.render.fps = M.FPS; bpy.context.preferences.filepaths.save_version = 0


def material(name, rgb, rough=.75):
    m = bpy.data.materials.new(name); m.use_nodes = True
    lin = [c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4 for c in rgb]
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*lin, 1); b.inputs['Roughness'].default_value = rough
    m.diffuse_color = (*lin, 1)
    return m


# --- Geometry --------------------------------------------------------------------------------

def tube(a, b, ra, rb, flat=1.0, front=(0, 1, 0), rings=10, seg=20):
    """Capsule from a to b in player space. `flat` scales the depth along `front`."""
    a, b = np.array(a, float), np.array(b, float); ax = b - a; n = np.linalg.norm(ax)
    ax = ax / n if n > 1e-6 else np.array([0, 0, 1.0])
    f = np.array(front, float); f = f - ax * f.dot(ax); f /= np.linalg.norm(f); s = np.cross(ax, f)
    prof = [(a - ax * ra * math.cos(t), ra * math.sin(t)) for t in np.linspace(0, math.pi / 2, rings)]
    prof += [(b + ax * rb * math.sin(t), rb * math.cos(t)) for t in np.linspace(0, math.pi / 2, rings)]
    vs = [c + (s * math.cos(q) + f * math.sin(q) * flat) * max(r, 1e-4) for c, r in prof for q in np.linspace(0, 2 * math.pi, seg, endpoint=False)]
    fs = [(i * seg + k, i * seg + (k + 1) % seg, (i + 1) * seg + (k + 1) % seg, (i + 1) * seg + k) for i in range(len(prof) - 1) for k in range(seg)]
    fs += [tuple(range(seg)), tuple(range((len(prof) - 1) * seg, len(prof) * seg))[::-1]]
    return vs, fs


def blob(c, rx, ry, rz):
    vs, fs = tube((0, 0, -1e-3), (0, 0, 1e-3), 1, 1)
    return [np.array(c, float) + p * (rx, ry, rz) for p in vs], fs


def mesh_object(name, shapes, mat, voxel=None, faces=None, smooth=6):
    vs, fs = [], []
    for sv, sf in shapes:
        o = len(vs); vs += [B(p) for p in sv]; fs += [tuple(i + o for i in f) for f in sf]
    me = bpy.data.meshes.new(name); me.from_pydata(vs, [], fs); me.materials.append(mat)
    ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob; ob.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(); bpy.ops.object.mode_set(mode='OBJECT')
    if voxel:
        m = ob.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = voxel
        m = ob.modifiers.new('s', 'SMOOTH'); m.factor = .5; m.iterations = smooth
        for k in [x.name for x in ob.modifiers]: bpy.ops.object.modifier_apply(modifier=k)
    if faces and len(ob.data.polygons) * 2 > faces:
        m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = faces / (len(ob.data.polygons) * 2); bpy.ops.object.modifier_apply(modifier='d')
    ob.data.polygons.foreach_set('use_smooth', [True] * len(ob.data.polygons)); ob.select_set(False)
    return ob


def rest_pose():
    p = M.Pose()
    for s, m in (('L', 1), ('R', -1)):
        p.foot[s] = M.v(m * .105, 0, M.ANKLE); p.toe[s] = [0, 0]; p.arm[s] = (0, 42, 6)
    return p


def build_body(j):
    skin = material('Skin', (.78, .55, .40)); shirt = material('Shirt', (.62, .95, .30)); trim = material('Trim', (.07, .13, .15))
    shorts = material('Shorts', (.09, .16, .20)); sock = material('Socks', (.62, .95, .30)); boot = material('Boots', (.95, .97, .98), .45)
    hair = material('Hair', (.10, .07, .06), .9); white = material('EyeWhite', (.97, .97, .97), .4); dark = material('EyeDark', (.05, .04, .04), .3)
    at = lambda a, b, t: j[a] + (j[b] - j[a]) * t
    parts = []
    def add(name, shapes, mat, bones, voxel=.011, faces=3000, smooth=6):
        ob = mesh_object(name, shapes, mat, voxel, faces, smooth); parts.append((ob, bones)); return ob

    hd = j['head']; c = hd + (0, .012, .115)
    add('Head', [blob(c + (0, -.004, .018), .083, .100, .108), blob(c + (0, .020, -.052), .064, .070, .062), blob(c + (0, .038, -.088), .034, .034, .024),
                 blob(c + (0, .100, -.018), .0125, .018, .017), blob(c + (0, .090, .002), .010, .014, .028),
                 blob(c + (.084, -.004, -.008), .012, .020, .028), blob(c + (-.084, -.004, -.008), .012, .020, .028),
                 tube(j['neck'] - (0, .005, .06), hd + (0, 0, .05), .054, .050)], skin, ['head', 'neck'], .0065, 5000, 4)
    add('Hair', [blob(c + (0, -.030, .064), .088, .096, .080), blob(c + (0, -.056, .008), .080, .060, .080), blob(c + (0, .038, .118), .062, .046, .026)], hair, ['head'], .008, 1800)
    for m in (1, -1):
        e = c + (m * .032, .084, .012)
        add('EyeW', [blob(e, .0150, .010, .0110)], white, ['head'], None, None)
        add('EyeD', [blob(e + (0, .0062, 0), .0078, .0055, .0088)], dark, ['head'], None, None)
        add('Brow', [tube(e + (m * -.014, .007, .021), e + (m * .003, .005, .026), .0032, .0034), tube(e + (m * .003, .005, .026), e + (m * .018, -.002, .021), .0034, .0024)], hair, ['head'], None, None)
    add('Mouth', [tube(c + (x0, .0862 - 17 * x0 * x0, -.062 + 16 * x0 * x0), c + (x1, .0862 - 17 * x1 * x1, -.062 + 16 * x1 * x1), .0029, .0029) for x0, x1 in ((-.023, -.012), (-.012, 0), (0, .012), (.012, .023))], dark, ['head'], None, None)

    sh = [tube(j['hips'] + (0, 0, .055), j['chest'], .147, .134, .73), tube(j['chest'], j['chest'] + (0, .004, .13), .137, .150, .72),
          tube(j['shL'] * (.62, 1, 1) + (0, 0, -.01), j['shR'] * (.62, 1, 1) + (0, 0, -.01), .080, .080, .95), tube(j['neck'] - (0, .003, .06), j['neck'] + (0, .002, .012), .085, .064)]
    for s in 'LR': sh += [tube(j['sh' + s] + (0, 0, -.004), at('sh' + s, 'el' + s, .46), .064, .061)]
    add('Shirt', sh, shirt, ['hips', 'spine', 'chest', 'neck', 'upper_arm.L', 'upper_arm.R'], .011, 6000)
    for ob, bones in parts:
        if bones[0] == 'head':
            o = B(hd); ob.data.vertices.foreach_set('co', np.array([o + (v.co - o) * (1 + .13 * min(1, max(0, (v.co.z - o.z + .03) / .06))) for v in ob.data.vertices]).ravel())
    add('Collar', [tube(j['neck'] - (0, .003, .03), j['neck'] + (0, .002, .018), .066, .0615)], trim, ['chest', 'neck'], .008, 900)
    add('Shorts', [tube(j['hips'] + (-.034, -.004, -.03), j['hips'] + (.034, -.004, -.03), .112, .112, .92)]
        + [tube(j['hip' + s] + (0, 0, -.05), at('hip' + s, 'knee' + s, .58), .088, .092) for s in 'LR'], shorts, ['hips', 'thigh.L', 'thigh.R'], .011, 4500)
    for s, m in (('L', 1), ('R', -1)):
        el, wr = j['el' + s], j['wr' + s]; d = M.unit(wr - el); fwd = np.array([0, 1.0, 0])
        add('Cuff', [tube(at('sh' + s, 'el' + s, .50), at('sh' + s, 'el' + s, .515), .0625, .0625)], trim, ['upper_arm.' + s], .008, 500, 2)
        add('Arm', [tube(at('sh' + s, 'el' + s, .3), el, .050, .040), tube(el, wr, .041, .027), tube(at('el' + s, 'wr' + s, .22), at('el' + s, 'wr' + s, .4), .043, .040),
                    tube(wr, wr + d * .055, .030, .036, 1.0, fwd), tube(wr + d * .055, wr + d * .125, .034, .024, 1.0, fwd),
                    tube(wr + d * .025 + fwd * .022, wr + d * .070 + fwd * .052, .015, .012)], skin, ['upper_arm.' + s, 'forearm.' + s, 'hand.' + s], .008, 2600, 4)
        hp, kn, an, to = j['hip' + s], j['knee' + s], j['ankle' + s], j['toe' + s]
        add('Leg', [tube(at('hip' + s, 'knee' + s, .35), kn, .080, .055), tube(kn + (0, .006, .01), kn + (0, .006, -.03), .055, .050), tube(kn, at('knee' + s, 'ankle' + s, .5), .052, .048)],
            skin, ['thigh.' + s, 'shin.' + s], .009, 2200)
        add('Sock', [tube(at('knee' + s, 'ankle' + s, .20) + (0, -.004, 0), at('knee' + s, 'ankle' + s, .42) + (0, -.010, 0), .055, .059), tube(at('knee' + s, 'ankle' + s, .42) + (0, -.010, 0), an, .059, .040)],
            sock, ['shin.' + s, 'foot.' + s], .009, 1800)
        flo = lambda y, z, x=0: np.array([an[0] + x, an[1] + y, z])
        add('Boot', [tube(flo(-.045, .045), flo(.055, .046), .040, .042), tube(flo(.05, .044), flo(.165, .036, m * .004), .043, .033), tube(an - (0, .010, 0), flo(.02, .06), .045, .044)],
            boot, ['foot.' + s], .008, 2200)
        add('Sole', [tube(flo(-.05, .020), flo(.17, .018, m * .004), .037, .036, .42, (0, 0, 1))], trim, ['foot.' + s], .007, 1200, 3)
    return parts


def build_props():
    white = material('BallWhite', (.96, .96, .96), .4); black = material('BallBlack', (.06, .07, .08), .4); orange = material('Cone', (1, .45, .10))
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=5, radius=M.BALL); ball = bpy.context.object; ball.name = 'Ball'; ball.select_set(False)
    g = (1 + 5 ** .5) / 2; dirs = [Vector(p).normalized() for a in (-1, 1) for b in (-g, g) for p in ((0, a, b), (a, b, 0), (b, 0, a))]
    ball.data.materials.append(white); ball.data.materials.append(black)
    for f in ball.data.polygons:
        f.use_smooth = True; f.material_index = int(max(f.center.normalized().dot(d) for d in dirs) > math.cos(math.radians(19)))
    out = [(ball, ['ball'])]
    for i in range(M.CONES):
        bpy.ops.mesh.primitive_cone_add(vertices=20, radius1=.085, radius2=.022, depth=.21, location=(0, 0, .115)); c = bpy.context.object
        bpy.ops.object.transform_apply(location=True); c.data.materials.append(orange); c.data.polygons.foreach_set('use_smooth', [len(f.vertices) == 4 for f in c.data.polygons])
        bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, .008), scale=(.21, .21, .016)); q = bpy.context.object
        bpy.ops.object.transform_apply(location=True, scale=True); q.data.materials.append(orange); c.select_set(False); q.select_set(False)
        out += [(c, [f'cone{i}']), (q, [f'cone{i}'])]
    return out


# --- Skeleton --------------------------------------------------------------------------------

PARENT = {'hips': None, 'spine': 'hips', 'chest': 'spine', 'neck': 'chest', 'head': 'neck', 'ball': None}
for s_ in 'LR':
    PARENT.update({f'upper_arm.{s_}': 'chest', f'forearm.{s_}': f'upper_arm.{s_}', f'hand.{s_}': f'forearm.{s_}',
                   f'thigh.{s_}': 'hips', f'shin.{s_}': f'thigh.{s_}', f'foot.{s_}': f'shin.{s_}'})
PARENT.update({f'cone{i}': None for i in range(M.CONES)})


def bone_frames(j):
    """Head, tail and Z direction for every body bone, in player space."""
    f = {}
    fw = lambda K: j[K] @ np.array([0, 1.0, 0])
    f['hips'] = (j['hips'], j['spine'], fw('R')); f['spine'] = (j['spine'], j['chest'], fw('S')); f['chest'] = (j['chest'], j['neck'], fw('C'))
    f['neck'] = (j['neck'], j['head'], fw('C')); f['head'] = (j['head'], j['top'], fw('H'))
    for s in 'LR':
        # Both limb bones share the hinge axis, so roll stays stable however far the joint bends.
        for (n1, a), (n2, b), c, z in ((('upper_arm', 'sh'), ('forearm', 'el'), 'wr', -j['edir' + s]), (('thigh', 'hip'), ('shin', 'knee'), 'ankle', j['kdir' + s])):
            pa, pb, pc = j[a + s], j[b + s], j[c + s]; hinge = np.cross(pb - pa, z)
            f[f'{n1}.{s}'] = (pa, pb, M.unit(np.cross(hinge, pb - pa))); f[f'{n2}.{s}'] = (pb, pc, M.unit(np.cross(hinge, pc - pb)))
        f[f'hand.{s}'] = (j['wr' + s], j['wr' + s] + M.unit(j['wr' + s] - j['el' + s]) * .1, f[f'forearm.{s}'][2])
        f[f'foot.{s}'] = (j['ankle' + s], j['toe' + s], j['fup' + s])
    return f


def matrix(head, tail, z):
    y = (B(tail) - B(head)).normalized(); z = B(z); z = (z - y * z.dot(y)).normalized(); x = y.cross(z)
    m = Matrix((x, y, z)).transposed().to_4x4(); m.translation = B(head); return m


def build_armature(j):
    arm = bpy.data.armatures.new('Player'); ob = bpy.data.objects.new('Player', arm); bpy.context.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob; bpy.ops.object.mode_set(mode='EDIT')
    fr = bone_frames(j)
    for n, par in PARENT.items():
        e = arm.edit_bones.new(n)
        if n in fr:
            h, t, z = fr[n]; e.head, e.tail = B(h), B(t); e.align_roll(B(z))
        else: e.head, e.tail = (0, 0, 0), (0, .1, 0)
        if par: e.parent = arm.edit_bones[par]
    bpy.ops.object.mode_set(mode='OBJECT')
    for b in ob.pose.bones: b.rotation_mode = 'QUATERNION'
    return ob


def bind(parts, ob):
    segs = {b.name: (np.array(b.head_local), np.array(b.tail_local)) for b in ob.data.bones}
    for me, names in parts:
        n = len(me.data.vertices); co = np.empty(n * 3); me.data.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
        d = []
        for b in names:
            a, t = segs[b]; ax = t - a; u = np.clip((co - a) @ ax / ax.dot(ax), 0, 1); d.append(np.linalg.norm(co - (a + u[:, None] * ax), axis=1))
        w = 1 / (np.array(d) + .004) ** 5; w /= w.sum(0); w[w < .03] = 0; w /= w.sum(0)
        for b, row in zip(names, w):
            g = me.vertex_groups.new(name=b)
            for i in np.nonzero(row)[0]: g.add([int(i)], float(row[i]), 'REPLACE')
    for me, _ in parts: me.select_set(True)
    bpy.context.view_layer.objects.active = parts[0][0]; bpy.ops.object.join(); body = bpy.context.object; body.name = 'PlayerBody'
    body.parent = ob; m = body.modifiers.new('Armature', 'ARMATURE'); m.object = ob; body.select_set(False)
    return body


def bake(ob):
    rest = {b.name: b.matrix_local.copy() for b in ob.data.bones}
    local = {n: (rest[p].inverted() @ rest[n] if p else rest[n]).inverted() for n, p in PARENT.items()}
    ob.animation_data_create()
    for clip in M.CLIPS:
        poses = M.frames(clip); data = {n: [] for n in PARENT}
        for p in poses:
            world = {n: matrix(*f) for n, f in bone_frames(M.solve(p)).items()}
            size = p.ball_scale if p.ball is not None else 0
            rx = Quaternion((1, 0, 0), p.spin[0]) @ Quaternion((0, 1, 0), p.spin[1])
            at = p.ball if p.ball is not None else M.v(0, 0, 0)
            world['ball'] = Matrix.LocRotScale(B(at), rx, Vector((max(size, HIDDEN),) * 3))
            for i, c in enumerate(p.cones):
                world[f'cone{i}'] = Matrix.LocRotScale(B((c[0], c[1], 0)) if c is not None else None, None, Vector((max(c[2] if c is not None else 0, HIDDEN),) * 3))
            for n, par in PARENT.items():
                l, q, s = (local[n] @ (world[par].inverted() @ world[n] if par else world[n])).decompose()
                if data[n] and data[n][-1][1].dot(q) < 0: q.negate()
                data[n].append((l, q, s))
        act = bpy.data.actions.new(clip); ob.animation_data.action = act
        t = np.arange(len(poses), dtype=float)
        for n, rows in data.items():
            loose = PARENT[n] is None
            for path, k, size in (('location', 0, 3), ('rotation_quaternion', 1, 4), ('scale', 2, 3)):
                if (path == 'scale' and n in ('hips',)) or (path != 'rotation_quaternion' and not loose): continue
                vals = np.array([list(r[k]) for r in rows])
                for i in range(size):
                    fc = act.fcurves.new(f'pose.bones["{n}"].{path}', index=i, action_group=n); fc.keyframe_points.add(len(t))
                    fc.keyframe_points.foreach_set('co', np.column_stack([t, vals[:, i]]).ravel()); fc.keyframe_points.foreach_set('interpolation', [1] * len(t)); fc.update()
        track = ob.animation_data.nla_tracks.new(); track.name = clip; strip = track.strips.new(clip, 0, act); strip.name = clip
        track.mute = True; ob.animation_data.action = None


def preview(ob, folder):
    """Contact sheets: one row per clip, eight moments each."""
    folder = Path(folder); folder.mkdir(parents=True, exist_ok=True); sc = bpy.context.scene
    cam = bpy.data.objects.new('Cam', bpy.data.cameras.new('Cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'ORTHO'; cam.data.ortho_scale = 2.35
    d = Vector((.75, -1, .32)).normalized(); cam.location = Vector((0, -.15, .92)) + d * 8; cam.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    sc.render.engine = 'BLENDER_WORKBENCH'; sc.display.shading.light = 'STUDIO'; sc.display.shading.color_type = 'MATERIAL'; sc.display.shading.show_cavity = True
    sc.render.resolution_x = sc.render.resolution_y = 190; sc.render.image_settings.file_format = 'PNG'; sc.render.film_transparent = False
    bpy.ops.mesh.primitive_plane_add(size=5); tmp = folder / '_f.png'; names = list(M.CLIPS); per = 8
    for page in range(0, len(names), per):
        rows = []
        for n in names[page:page + per]:
            tr = ob.animation_data.nla_tracks[n]; tr.mute = False; end = tr.strips[0].frame_end; cells = []
            for k in range(8):
                sc.frame_set(round(end * k / 8)); sc.render.filepath = str(tmp); bpy.ops.render.render(write_still=True)
                im = bpy.data.images.load(str(tmp)); a = np.empty(190 * 190 * 4, 'f'); im.pixels.foreach_get(a); cells.append(a.reshape(190, 190, 4)); bpy.data.images.remove(im)
            tr.mute = True; rows.append(np.hstack(cells))
        sheet = np.vstack(rows[::-1]); im = bpy.data.images.new('s', sheet.shape[1], sheet.shape[0]); im.pixels.foreach_set(sheet.ravel()); im.filepath_raw = str(folder / f'sheet{page // per}.png'); im.file_format = 'PNG'; im.save()
        print(folder / f'sheet{page // per}.png', names[page:page + per])
    tmp.unlink()


reset()
joints = M.solve(rest_pose())
parts = build_body(joints) + build_props()
armature = build_armature(joints)
body = bind(parts, armature)
bake(armature)
OUT.parent.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=str(HERE / 'player.blend'), compress=True)
bpy.ops.export_scene.gltf(filepath=str(OUT), export_format='GLB', export_yup=True, export_animations=True, export_animation_mode='NLA_TRACKS',
                          export_force_sampling=True, export_optimize_animation_size=True, export_skins=True, export_texcoords=False, export_all_influences=False)
print('GLB', OUT.stat().st_size, 'bytes,', len(body.data.polygons), 'faces')
if ARGS: preview(armature, ARGS[0])
