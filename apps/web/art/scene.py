"""Renders the pictures of the StakeHabit home page. 

blender -b --factory-startup -P scene.py -- NAME OUT.png [percent] [samples]
cwebp -q 90 OUT.png -o ../src/images/NAME.webp
"""
import bpy, bmesh, math, random, sys
from mathutils import Vector, Matrix
argv = sys.argv[sys.argv.index('--')+1:]
NAME, OUT = argv[0], argv[1]
SCALE = int(argv[2]) if len(argv) > 2 else 50
SAMPLES = int(argv[3]) if len(argv) > 3 else 48
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
def lin(h):
    c=[int(h[i:i+2],16)/255 for i in (1,3,5)]
    return tuple(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c)+(1,)
def mat(name, color, rough=.4, metal=0, trans=0, coat=0, ior=1.45):
    m=bpy.data.materials.new(name); m.use_nodes=True
    b=m.node_tree.nodes['Principled BSDF'].inputs
    b['Base Color'].default_value=lin(color); b['Roughness'].default_value=rough; b['Metallic'].default_value=metal
    b['Transmission Weight'].default_value=trans; b['Coat Weight'].default_value=coat; b['IOR'].default_value=ior
    return m
GREEN=mat('green','#12803a',.32,coat=.35); INK=mat('ink','#141c2e',.32,coat=.35)
GOLD=mat('gold','#ffcf63',.27,1); PAPER=mat('paper','#fbf6ea',.8); WHITE=mat('white','#f7f8f8',.35,coat=.3)
STEEL=mat('steel','#c9ced6',.2,1); GLASS=mat('glass','#ffffff',.0,trans=1,ior=1.3); WATER=mat('water','#7fd0ff',0,trans=1,ior=1.33)
# The large standing coin needs more contrast than the small ones.
DARK_GOLD=mat('dark gold','#a8641a',.35,1)
def obj(name, me, m, loc=(0,0,0), rot=(0,0,0), smooth=True):
    o=bpy.data.objects.new(name,me); S.collection.objects.link(o); o.location=loc; o.rotation_euler=rot
    if m: me.materials.append(m)
    if smooth:
        for p in me.polygons: p.use_smooth=True
    return o
def bevel(o,w,seg=4):
    b=o.modifiers.new('b','BEVEL'); b.width=w; b.segments=seg; b.limit_method='ANGLE'; b.angle_limit=.6; b.harden_normals=False
    return o
def box(size, m, loc=(0,0,0), rot=(0,0,0), r=.03):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.scale(bm,vec=size,verts=bm.verts)
    me=bpy.data.meshes.new('box'); bm.to_mesh(me); return bevel(obj('box',me,m,loc,rot),r)
def cyl(rad,h,m,loc=(0,0,0),rot=(0,0,0),r=.02,seg=96):
    bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=True,segments=seg,radius1=rad,radius2=rad,depth=h)
    me=bpy.data.meshes.new('cyl'); bm.to_mesh(me); return bevel(obj('cyl',me,m,loc,rot),r)
def sphere(rad,m,loc=(0,0,0),scale=(1,1,1)):
    bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=96,v_segments=48,radius=rad)
    me=bpy.data.meshes.new('s'); bm.to_mesh(me); o=obj('s',me,m,loc); o.scale=scale; return o
def lathe(profile,m,loc=(0,0,0),seg=128):
    bm=bmesh.new(); n=len(profile); rings=[]
    for i in range(seg):
        a=2*math.pi*i/seg; rings.append([bm.verts.new((r*math.cos(a),r*math.sin(a),z)) for r,z in profile])
    for i in range(seg):
        A,B=rings[i],rings[(i+1)%seg]
        for j in range(n-1): bm.faces.new((A[j],B[j],B[j+1],A[j+1]))
    bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5); bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    me=bpy.data.meshes.new('lathe'); bm.to_mesh(me); return obj('lathe',me,m,loc)
def tube(points,rad,m,loc=(0,0,0),rot=(0,0,0),closed=False):
    c=bpy.data.curves.new('t','CURVE'); c.dimensions='3D'; c.bevel_depth=rad; c.bevel_resolution=8; c.use_fill_caps=True
    s=c.splines.new('NURBS'); s.points.add(len(points)-1); s.use_endpoint_u=True; s.order_u=4; s.use_cyclic_u=closed; s.resolution_u=16
    for p,q in zip(s.points,points): p.co=(*q,1)
    o=bpy.data.objects.new('t',c); S.collection.objects.link(o); o.location=loc; o.rotation_euler=rot; c.materials.append(m); return o
# --- the logo, as two solid hooks, for the faces of the coins
def hook(flip):
    pts=[(58,10),(22.5,10)]+[(22.5-11*math.sin(math.pi*i/20),21-11*math.cos(math.pi*i/20)) for i in range(1,20)]+[(22.5,32),(32,32)]
    if flip: pts=[(64-x,64-y) for x,y in pts]
    L,R=[],[]
    for i,p in enumerate(pts):
        a=pts[max(i-1,0)]; b=pts[min(i+1,len(pts)-1)]; d=Vector((b[0]-a[0],b[1]-a[1])).normalized(); n=(-d.y*6.5,d.x*6.5)
        L.append((p[0]+n[0],p[1]+n[1])); R.append((p[0]-n[0],p[1]-n[1]))
    return L,R
CR,CH=.30,.062
def coin_mesh():
    bm=bmesh.new(); seg=64
    prof=[(0,CH/2-.012),(CR-.045,CH/2-.012),(CR-.035,CH/2),(CR-.008,CH/2),(CR,CH/2-.008),(CR,-CH/2+.008),(CR-.008,-CH/2),(CR-.035,-CH/2),(CR-.045,-CH/2+.012),(0,-CH/2+.012)]
    rings=[[bm.verts.new((r*math.cos(2*math.pi*i/seg),r*math.sin(2*math.pi*i/seg),z)) for r,z in prof] for i in range(seg)]
    for i in range(seg):
        A,B=rings[i],rings[(i+1)%seg]
        for j in range(len(prof)-1): bm.faces.new((A[j],B[j],B[j+1],A[j+1]))
    k=.0056
    for side in (1,-1):
        for f in (False,True):
            L,R=hook(f); z0,z1=side*(CH/2-.014),side*(CH/2)
            v=lambda p,z:bm.verts.new(((p[0]-32)*k*side,(32-p[1])*k,z))
            l0=[v(p,z0) for p in L]; r0=[v(p,z0) for p in R]; l1=[v(p,z1) for p in L]; r1=[v(p,z1) for p in R]
            for i in range(len(L)-1):
                bm.faces.new((l1[i],l1[i+1],r1[i+1],r1[i])); bm.faces.new((l0[i],l0[i+1],l1[i+1],l1[i])); bm.faces.new((r0[i],r0[i+1],r1[i+1],r1[i]))
            for i in (0,-1): bm.faces.new((l0[i],l1[i],r1[i],r0[i]))
    bm.faces.ensure_lookup_table()
    for f in bm.faces[seg*(len(prof)-1):]: f.material_index=1
    bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-6); bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    me=bpy.data.meshes.new('coin'); bm.to_mesh(me); me.materials.append(GOLD); me.materials.append(DARK_GOLD if NAME.startswith('rivals') else GOLD)
    for p in me.polygons: p.use_smooth=False
    return me
COIN=coin_mesh()
def coin(loc,rot=(0,0,0)):
    o=bpy.data.objects.new('coin',COIN); S.collection.objects.link(o); o.location=loc; o.rotation_euler=rot; return o
def stack(n,loc,rnd):
    for i in range(n): coin((loc[0]+rnd.uniform(-.018,.018),loc[1]+rnd.uniform(-.018,.018),loc[2]+CH/2+i*CH),(0,0,rnd.uniform(0,6.28)))
def book(w,d,h,m,loc,rz=0,open_side=1):
    """A closed book lying flat, spine towards the camera."""
    M=Matrix.Translation(loc)@Matrix.Rotation(rz,4,'Z')
    parts=[box((w,d,.05),m,(0,0,.025),r=.02),box((w,d,.05),m,(0,0,h-.025),r=.02),box((w,.05,h),m,(0,-d/2+.02,h/2),r=.024),box((w-.1,d-.1,h-.09),PAPER,(0,0,h/2),r=.004)]
    parts.append(box((.05,.012,h*.62),GOLD if m!=WHITE else GREEN,(-w*.36,-d/2-.004,h/2),r=.002)); parts.append(box((.05,.012,h*.62),GOLD if m!=WHITE else GREEN,(w*.36,-d/2-.004,h/2),r=.002))
    for p in parts: p.matrix_world=M@p.matrix_basis
def kettlebell(m,loc,s=1):
    e=bpy.data.objects.new('e',None); S.collection.objects.link(e); e.location=loc; e.scale=(s,)*3
    b=lathe([(0,0),(.36,0),(.4,.02),(.52,.14),(.6,.32),(.62,.5),(.57,.7),(.46,.86),(.3,.97),(.12,1.02),(0,1.03)],m); b.parent=e
    sub=b.modifiers.new('s','SUBSURF'); sub.render_levels=2; sub.levels=2
    h=tube([(-.30,0,.78),(-.38,0,1.02),(-.42,0,1.3),(-.24,0,1.52),(0,0,1.54),(.24,0,1.52),(.42,0,1.3),(.38,0,1.02),(.30,0,.78)],.085,m); h.parent=e
    return e
def dumbbell(m,loc,rz=0,s=1):
    e=bpy.data.objects.new('e',None); S.collection.objects.link(e); e.location=loc; e.rotation_euler=(0,0,rz); e.scale=(s,)*3
    for x in (-1,1):
        for dx,rad,w in ((.62,.44,.2),(.84,.36,.18)):
            c=cyl(rad,w,m,(x*dx,0,.44),(0,math.pi/2,0),r=.05); c.parent=e
        c=cyl(.1,.14,STEEL,(x*1.0,0,.44),(0,math.pi/2,0)); c.parent=e
    c=cyl(.095,1.3,STEEL,(0,0,.44),(0,math.pi/2,0)); c.parent=e
def pawn(m,loc,s=1):
    p=lathe([(0,0),(.5,0),(.54,.03),(.54,.14),(.5,.2),(.42,.24),(.38,.32),(.27,.55),(.2,.85),(.18,1.05),(.2,1.1),(.33,1.14),(.35,1.18),(.33,1.22),(.2,1.26),(0,1.26)],m,loc); p.scale=(s,)*3
    q=p.modifiers.new('b','BEVEL'); q.width=.02; q.segments=3
    h=sphere(.35,m,(loc[0],loc[1],loc[2]+1.52*s)); h.scale=(s,)*3
def dish(m,loc,r=1.05):
    return lathe([(0,0),(r*.8,0),(r*.96,.06),(r,.2),(r*.985,.23),(r*.95,.2),(r*.9,.09),(r*.78,.05),(0,.05)],m,loc)
def jar(loc,r=.95,h=2.0,t=.05):
    o=lathe([(0,0),(r-.1,0),(r-.02,.04),(r,.14),(r,h-.35),(r-.05,h-.2),(r-.2,h-.08),(r-.2,h+.1),(r-.17,h+.13),(r-.2,h+.15),(r-.25,h+.12),(r-.25,h-.1),(r-.1,h-.24),(r-t,h-.37),(r-t,.17),(r-t-.03,.09),(r-.14,.07),(0,.07)],GLASS,loc); return o
def drop(n,center,inner,h,seed,frames=170):
    """Lets coins fall into a vessel, so that they lie the way real ones would."""
    rnd=random.Random(seed); bpy.ops.rigidbody.world_add(); S.rigidbody_world.point_cache.frame_end=frames; S.rigidbody_world.substeps_per_frame=20; S.rigidbody_world.solver_iterations=30
    def rb(o,kind,shape):
        bpy.context.view_layer.objects.active=o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.rigidbody.object_add(type=kind); o.rigid_body.collision_shape=shape
        o.rigid_body.use_margin=True; o.rigid_body.collision_margin=.001; o.rigid_body.friction=.4; o.rigid_body.restitution=.05
    # thick invisible walls: thin glass lets fast coins through
    walls=[]
    for i in range(24):
        a=2*math.pi*i/24; w=box((.5,inner*.32,h*6),None,(center[0]+(inner+.25)*math.cos(a),center[1]+(inner+.25)*math.sin(a),center[2]+h*3),(0,0,a),r=.001); w.hide_render=True; rb(w,'PASSIVE','BOX'); walls.append(w)
    f=box((4,4,.5),None,(center[0],center[1],center[2]-.25),r=.001); f.hide_render=True; rb(f,'PASSIVE','BOX')
    cs=[]
    for i in range(n):
        rr=rnd.uniform(0,max(inner-CR-.05,.01)); a=rnd.uniform(0,6.28)
        c=coin((center[0]+rr*math.cos(a),center[1]+rr*math.sin(a),center[2]+.3+i*.1),(rnd.uniform(-.5,.5),rnd.uniform(-.5,.5),rnd.uniform(0,6))); rb(c,'ACTIVE','CONVEX_HULL'); cs.append(c)
    for fr in range(1,frames+1): S.frame_set(fr)
    dg=bpy.context.evaluated_depsgraph_get(); ms=[c.evaluated_get(dg).matrix_world.copy() for c in cs]
    bpy.ops.rigidbody.world_remove()
    for c,m in zip(cs,ms): c.matrix_world=m
    print('TOP',max(m.translation.z for m in ms))
def studio(color,cam,target,lens=50,res=(1920,1080),shift=(0,0),key=1,fstop=None,size=1,world=.55):
    bg=mat('bg',color,.85)
    prof=[(-14,0)]+[(6+3*math.sin(a),3-3*math.cos(a)) for a in [math.pi/2*i/24 for i in range(25)]]+[(9,18)]
    bm=bmesh.new(); A=[bm.verts.new((-40,y,z)) for y,z in prof]; B=[bm.verts.new((40,y,z)) for y,z in prof]
    for i in range(len(prof)-1): bm.faces.new((A[i],B[i],B[i+1],A[i+1]))
    me=bpy.data.meshes.new('bg'); bm.to_mesh(me); obj('bg',me,bg)
    c=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',c); S.collection.objects.link(o); o.location=cam
    o.rotation_euler=(Vector(target)-Vector(cam)).to_track_quat('-Z','Y').to_euler(); c.lens=lens; c.shift_x,c.shift_y=shift; S.camera=o
    if fstop: c.dof.use_dof=True; c.dof.focus_distance=(Vector(target)-Vector(cam)).length; c.dof.aperture_fstop=fstop
    def area(loc,to,sz,p,col=(1,1,1)):
        l=bpy.data.lights.new('l','AREA'); l.shape='RECTANGLE'; l.size,l.size_y=sz; l.energy=p; l.color=col
        q=bpy.data.objects.new('l',l); S.collection.objects.link(q); q.location=loc; q.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); q.visible_camera=False
    area((-6,-5,8),target,(3,3),980*key,(1,.99,.97)); area((7,-4,5),target,(2,6),260*key,(.92,.96,1)); area((0,3,9),target,(8,2),320*key)
    w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(1,1,1,1); w.node_tree.nodes['Background'].inputs[1].default_value=world
    S.render.resolution_x,S.render.resolution_y=res
YELLOW='#ffd048'; MINT='#bdeccb'; SKY='#bfe3f7'; NIGHT='#141c2e'
rnd=random.Random(4)
def side(m,x,flip):
    book(1.9,1.35,.3,m,(x,0,0),.05*flip); book(1.72,1.25,.24,WHITE,(x+.03*flip,0,.3),-.07*flip); book(1.6,1.2,.28,m,(x-.02*flip,0,.54),.1*flip)
    kettlebell(m,(x,0,.82),.98)
def hero():
    jar((0,-.1,0),1.0,2.25); drop(95,(0,-.1,.075),.9,2,3)
    side(GREEN,-2.0,1); side(INK,2.0,-1)
    coin((-1.0,-1.6,CH/2),(0,0,.5)); coin((1.15,-1.75,CH/2),(0,0,2)); coin((1.42,-1.5,CH+.03),(.13,-.12,1.1)); coin((-.55,-1.95,CH/2),(0,0,1))
if NAME=='hero': hero(); studio(YELLOW,(0,-16.6,3.7),(0,0,1.35),50,(2400,1240),(-.2165,.03),key=.68)
elif NAME=='hero-tall': hero(); studio(YELLOW,(0,-18.3,4),(0,0,1.35),50,(1200,2200),(0,.31),key=.68)
elif NAME=='pages':
    book(2.2,1.6,.34,GREEN,(0,0,0),.12); book(2.0,1.5,.26,WHITE,(.06,0,.34),-.1); book(2.1,1.5,.4,INK,(-.04,0,.6),.2); book(1.8,1.35,.24,GREEN,(.05,0,1.0),-.16); book(1.7,1.3,.3,WHITE,(0,0,1.24),.06)
    studio(MINT,(0,-6.6,2.9),(0,0,.72),50,(1400,1400),key=.68)
elif NAME=='pushups':
    dumbbell(INK,(-.1,.35,0),.35,1.25); dumbbell(GREEN,(.15,-.85,0),-.28,1.25)
    studio(YELLOW,(0,-7,3.9),(0,-.2,.42),50,(1400,1400),key=.72)
elif NAME=='water':
    def glass(x,y,lv):
        lathe([(0,0),(.52,0),(.56,.04),(.68,1.7),(.665,1.72),(.65,1.7),(.535,.14),(.5,.1),(0,.1)],GLASS,(x,y,0))
        if lv: lathe([(0,.101),(.5,.101),(.533,.141),(.533+.115*(lv-.14)/1.56,lv),(0,lv)],WATER,(x,y,0))
    glass(-.95,.3,1.3); glass(.55,.45,.8); glass(-.1,-.95,1.45)
    studio(SKY,(0,-6.9,2.8),(-.18,0,.8),50,(1400,1400),key=.8,world=.9)
elif NAME=='minutes':
    e=bpy.data.objects.new('e',None); S.collection.objects.link(e)
    f=[cyl(1.15,.5,GREEN,(0,0,0),(math.pi/2,0,0),r=.1,seg=160),cyl(1.0,.02,WHITE,(0,-.255,0),(math.pi/2,0,0),r=.004,seg=160)]
    for i in range(12):
        a=i*math.pi/6; f.append(box((.05 if i%3 else .08,.02,.12 if i%3 else .2),INK,(.84*math.sin(a),-.27,.84*math.cos(a)),(0,a,0),r=.005))
    for a,l,w in ((math.radians(-60),.5,.09),(math.radians(48),.72,.06)): f.append(box((w,.025,l),INK,(l/2*.9*math.sin(a),-.29,l/2*.9*math.cos(a)),(0,a,0),r=.01))
    f.append(cyl(.08,.05,GOLD,(0,-.305,0),(math.pi/2,0,0)))
    for x in (-1,1):
        f.append(sphere(.42,GOLD,(x*.72,0,1.16),(1,1,.72))); f[-1].rotation_euler=(0,x*.55,0); f.append(cyl(.06,.5,INK,(x*.72,0,-1.2),(0,-x*.45,0)))
    f.append(tube([(-.5,0,1.3),(-.45,0,1.75),(0,0,1.86),(.45,0,1.75),(.5,0,1.3)],.05,INK))
    for q in f: q.parent=e
    e.location=(0,0,1.42); e.rotation_euler=(0,0,.3)
    studio(NIGHT,(0,-8.6,2.7),(0,0,1.5),50,(1400,1400),(0,.07),key=1.2)
elif NAME.startswith('end-'):
    a,b={'end-win':(20,0),'end-lose':(0,20),'end-tie':(10,10),'end-alone':(10,None)}[NAME]
    def pile(n,x):
        if n==20:
            for i,(dx,dy) in enumerate(((-.36,.18),(.34,.22),(0,-.36))): stack((7,8,5)[i],(x+dx,dy,.05),rnd)
        elif n: stack(6,(x-.3,.12,.05),rnd); stack(4,(x+.32,-.14,.05),rnd)
    X=1.22 if b is not None else 0
    dish(GREEN,(-X,0,0)); pile(a,-X)
    if b is not None: dish(INK,(X,0,0)); pile(b,X)
    studio(MINT,(0,-8.6,4.6),(0,0,.2),64,(1400,900),key=.68)
elif NAME=='vault':
    r=1.35
    o=box((2.7,2.7,2.7),GLASS,(0,0,1.45),r=.05); 
    i=box((2.5,2.5,2.5),None,(0,0,1.45),r=.03); i.hide_render=True; m=o.modifiers.new('x','BOOLEAN'); m.object=i; m.operation='DIFFERENCE'; o.modifiers.move(1,0)
    box((3.0,3.0,.1),INK,(0,0,.05),r=.03); box((3.0,3.0,.16),INK,(0,0,2.88),r=.05)
    drop(150,(0,0,.2),1.12,2,9)
    studio(NIGHT,(-3.2,-8.4,3.6),(0,0,1.4),50,(1600,1400),key=1.7,world=.8)
elif NAME.startswith('rivals'):
    pawn(GREEN,(-1.55,0,0),1.25); pawn(INK,(1.55,0,0),1.25)
    coin((0,-.1,.62),(math.pi/2,0,.38)).scale=(2.05,)*3
    if NAME=='rivals-tall': studio(YELLOW,(0,-15,3),(0,0,1.15),50,(1200,2200),(0,.31),key=.68)
    elif NAME=='rivals-square': studio(YELLOW,(0,-12.5,3.4),(0,0,1.15),50,(1400,1400),key=.68)
    else: studio(YELLOW,(0,-12.5,2.7),(0,0,1.15),50,(2400,1100),(-.2125,.0),key=.68)
P=S.render; P.engine='CYCLES'; S.cycles.samples=SAMPLES; S.cycles.use_denoising=True; S.cycles.max_bounces=14; S.cycles.transmission_bounces=12; S.cycles.caustics_refractive=True
pr=bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type='METAL'; pr.get_devices()
for d in pr.devices: d.use=True
S.cycles.device='GPU'; S.view_settings.view_transform='Standard'
P.resolution_percentage=SCALE; P.filepath=OUT; P.image_settings.file_format='PNG'; bpy.ops.render.render(write_still=True)
