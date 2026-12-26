"""Sculpts the Mount Sinai scene in Blender and bakes its light. See README.md."""
import bpy,bmesh,math,os,random,json,base64,sys,numpy as np
from mathutils import Vector,noise,Matrix
from mathutils.bvhtree import BVHTree
Q=float(sys.argv[1]) if len(sys.argv)>1 else .25
random.seed(7);np.random.seed(7);R=random.random
def rr(a,b):return a+(b-a)*R()
B=lambda p:Vector((p[0],-p[2],p[1]))      # three -> blender
A=lambda v:(v[0],v[2],-v[1])               # blender -> three
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.device='CPU';sc.cycles.max_bounces=4;sc.cycles.use_denoising=False
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;bg=w.node_tree.nodes['Background'];bg.inputs[0].default_value=(.86,.92,1,1);bg.inputs[1].default_value=.50
sl=bpy.data.lights.new('s','SUN');sl.energy=3.5;sl.angle=.16;sl.color=(1,.9,.78);so=bpy.data.objects.new('s',sl);sc.collection.objects.link(so)
so.rotation_mode='QUATERNION';so.rotation_quaternion=B((-.60,.86,.20)).to_track_quat('Z','Y')
def obj(name,verts,faces,mat=None,smooth=False):
    me=bpy.data.meshes.new(name);me.from_pydata([B(v) for v in verts],[],faces);me.validate();me.update();o=bpy.data.objects.new(name,me);sc.collection.objects.link(o)
    if mat:me.materials.append(mat)
    if smooth:
        for p in me.polygons:p.use_smooth=True
    return o
def plain(name,c):
    m=bpy.data.materials.new(name);m.use_nodes=True;n=m.node_tree;n.nodes.clear();d=n.nodes.new('ShaderNodeBsdfDiffuse');d.inputs[0].default_value=(*c,1);o=n.nodes.new('ShaderNodeOutputMaterial');n.links.new(d.outputs[0],o.inputs[0]);return m
WHITE=plain('white',(.8,.8,.8));CLOUD=plain('cloud',(.88,.88,.89));DARK=plain('dark',(.16,.15,.17))
# ---------- mountain ----------
import cv2
rf=cv2.imread(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../docs/design/32-mountain-reference.png'))[...,:3].astype(np.uint8);S4=lambda pts:np.array([[60+x/2,350+y/2] for x,y in pts],np.int32)
op=cv2.morphologyEx(rf,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(5,5)));op=cv2.medianBlur(op,5)
mk=np.zeros(rf.shape[:2],np.uint8)
hole=[[(660,600),(790,590),(872,630),(872,685),(775,725),(768,750),(690,765),(668,795),(585,820),(560,865),(545,925),(608,940),(612,992),(692,1020),(692,1070),(775,1080),(775,1130),(872,1150),(875,1215),(750,1255),(675,1215),(645,1202),(575,1150),(487,1102),(487,1050),(410,1000),(405,960),(296,912),(296,848),(398,815),(398,772),(500,755),(507,712),(587,690),(587,662),(657,645)],
 [(425,395),(500,430),(615,468),(655,505),(600,528),(555,512),(430,505)],[(680,440),(780,400),(790,290),(1010,290),(1010,440),(890,455),(760,458)],[(520,205),(760,225),(755,275),(650,280),(520,240)]]
for h_ in hole:cv2.fillPoly(mk,[S4(h_)],255)
white=((op.min(axis=2)>186)).astype(np.uint8)*255;mk=cv2.max(mk,cv2.dilate(white,np.ones((17,17),np.uint8)));mk=cv2.dilate(mk,np.ones((3,3),np.uint8))

from scipy import ndimage as ndi
ix=ndi.distance_transform_edt(mk>0,return_distances=False,return_indices=True);op=op[ix[0],ix[1]];sm_=cv2.GaussianBlur(op,(0,0),5);op=np.where(cv2.dilate(mk,np.ones((3,3),np.uint8))[...,None]>0,sm_,op).astype(np.float32)/255

H=4.37;S=32;LV=[0,.28,.62,1.0,1.4,1.8,2.2,2.65,3.15,3.72,H];NL=len(LV)-1;HS=S//2
LV0=[0,.55,1.15,1.8,2.45,3.05,3.7,H]
gul=[2.55,2.02,1.55,1.22,1.02,.90,.78,.60]; rid=[3.22,2.78,2.36,2.02,1.66,1.10,.86,.63]
fr=[.98,.55,.9,.30,.62,.22,.42,.2,.6,.2,.9,.5,.98]
Rj=[[rr(-.16,.16)*(2.1 if l==0 else 1.5 if l<3 else 1) for _ in range(S)] for l in range(len(LV))]
def radius(l,ang,y,j):
    a=(ang+90)%360;a=a if a<=180 else 360-a
    k=min(1.1,max(0,np.interp(a,np.linspace(0,180,13),fr)+Rj[l][j]*(1 if l<NL else .3)))
    g=np.interp(y,LV0,gul);q=np.interp(y,LV0,rid);return g+(q-g)*k
dA=[[0.]*S for _ in LV];dY=[[0.]*S for _ in LV]
def pos(l,j,da=None,dy=None):
    j%=S;da=dA[l][j] if da is None else da;dy=dY[l][j] if dy is None else dy;an=-90+j*360/S+da
    lo=LV[l-1] if l else 0;hi=LV[l+1] if l<NL else H;y=LV[l]+(dy*(hi-LV[l]) if dy>0 else dy*(LV[l]-lo)) if 0<l<NL else LV[l]
    r_=radius(l,an,y,j);a=math.radians(an);return np.array([math.sin(a)*r_,y,math.cos(a)*r_])
pit=math.radians(22);vh=13.44;dist=vh/2/math.tan(math.radians(9));cp_=np.array([0,2.13+math.sin(pit)*dist,math.cos(pit)*dist]);fw_=np.array([0,-math.sin(pit),-math.cos(pit)]);up_=np.array([0,math.cos(pit),-math.sin(pit)]);kk_=672/math.tan(math.radians(9))
def proj(p):q=p-cp_;z=q@fw_;return np.array([378+q[0]/z*kk_,672-(q@up_)/z*kk_])
bc=np.array([(i/8,j/8,1-i/8-j/8) for i in range(9) for j in range(9-i)]);bc=bc*.90+.0333;PI=np.linalg.pinv(bc)
def fit(tri):
    q=np.array([proj(p) for p in tri]);xy=bc@q;xi=np.clip(xy[:,0].round().astype(int),0,755);yi=np.clip(xy[:,1].round().astype(int),0,1343);col=op[yi,xi]
    v=PI@col;res=((bc@v-col)**2).sum(1);area=abs(np.cross(q[1]-q[0],q[2]-q[0]))/2 if 0 else abs((q[1][0]-q[0][0])*(q[2][1]-q[0][1])-(q[1][1]-q[0][1])*(q[2][0]-q[0][0]))/2
    return res.mean()*area,v
def cell(l,j,ov=None):
    g=lambda a,b:ov[1] if ov and ov[0]==(a,b%S) else pos(a,b)
    c=[g(l,j),g(l,j+1),g(l+1,j+1),g(l+1,j)];best=None
    for dg in([(0,1,2),(0,2,3)],[(0,1,3),(1,2,3)]):
        f=[fit([c[i] for i in t]) for t in dg];e=f[0][0]+f[1][0]
        if best is None or e<best[0]:best=(e,dg,[x[1] for x in f])
    return best
for l in range(NL+1):
    for j in range(S):dA[l][j]=rr(-2.4,2.4);dY[l][j]=rr(-.2,.2)
def around(l,j,ov):return sum(cell(a,b,ov)[0] for a in(l-1,l) for b in(j-1,j) if 0<=a<NL and 0<=b<HS)
for rd in range(5):
    tot=0
    for l in range(NL+1):
        for j in range(0,HS+1):
            cur=around(l,j,((l,j),pos(l,j)));sg=1/(1+rd*.6)
            for _ in range(14):
                da=max(-4.6,min(4.6,dA[l][j]+random.gauss(0,3.2)*sg));dy=max(-.42,min(.42,dY[l][j]+random.gauss(0,.28)*sg))
                e=around(l,j,((l,j),pos(l,j,da,dy)))
                if e<cur:cur=e;dA[l][j]=da;dY[l][j]=dy
            tot+=cur
    print('fit',rd,round(tot,1),flush=True)
P=[[tuple(pos(l,j)) for j in range(S)] for l in range(NL+1)]
s0=[0,.09,.18,.29,.42,.52,.62,.71,.79,.88,1.];c0=np.array([(.018,.017,.022),(.030,.022,.022),(.20,.115,.065),(.20,.030,.012),(.90,.22,.03),(1.0,.60,.07),(.45,.72,.09),(.03,.50,.42),(.03,.42,.86),(.010,.055,.70),(.010,.012,.085)])**(1/2.2)
ts=np.linspace(0,1,201);rc_=np.array([np.interp(ts,s0,c0[:,i]) for i in range(3)]).T
def near(c):return float(ts[np.argmin(((rc_-c)**2).sum(1)+ (ts>.93)*.004)])
mv=[];mt=[];mu=[];ml=[];mc=[]
lw=[[rr(-1,1) for _ in range(S)] for _ in LV]
def field(y):return y*8.6 if y<1.5 else 12.9+(y-1.5)*3.6
for l in range(NL):
    for j in range(S):
        fj=j if j<HS else S-1-j
        e,dg,cols=cell(l,fj)
        if j>=HS:   # the far side mirrors the front facets
            sw={0:1,1:0,2:3,3:2};dg=[tuple(sw[i] for i in t)[::-1] for t in dg];cols=[c[::-1] for c in cols]
        cor=[(l,j,0,0),(l,j+1,1,0),(l+1,j+1,1,1),(l+1,j,0,1)]
        for t,c in zip(dg,cols):
            tm=near(np.clip(c.mean(0)[::-1],0,1))
            for q_,i in enumerate(t):
                a,b,u,v=cor[i];p=P[a][b%S];mv.append(p);mc.append(np.clip((c[q_][::-1]-.075)*1.12,.02,1));mt.append(min(1,max(0,tm+.05*(u-.5)+.05*(v-.5))));mu.append(((j+u)/S,(l+v)/NL));ml.append(field(p[1])+lw[a][b%S]*(.55 if 0<a<8 else .25))
M=obj('mountain',mv,[(i,i+1,i+2) for i in range(0,len(mv),3)],DARK)
uvl=M.data.uv_layers.new(name='uv')
for i,l in enumerate(M.data.loops):uvl.data[i].uv=(mu[l.vertex_index][0],.004+.992*mu[l.vertex_index][1])
bv=BVHTree.FromPolygons([B(v) for v in mv],[(i,i+1,i+2) for i in range(0,len(mv),3)])
# ---------- rocks ----------
def rockmat(warm):
    m=bpy.data.materials.new('rock');m.use_nodes=True;n=m.node_tree;N_=n.nodes;N_.clear();lk=n.links.new
    out=N_.new('ShaderNodeOutputMaterial');d=N_.new('ShaderNodeBsdfDiffuse');tc=N_.new('ShaderNodeTexCoord')
    def nz(s,det):x=N_.new('ShaderNodeTexNoise');x.inputs['Scale'].default_value=s;x.inputs['Detail'].default_value=det;x.inputs['Roughness'].default_value=.62;lk(tc.outputs['Object'],x.inputs['Vector']);return x
    a,b,c=nz(2.6,8),nz(11,10),nz(70,4)
    r=N_.new('ShaderNodeValToRGB');e=r.color_ramp.elements
    cs=[(.30,(.205,.19,.19)),(.47,(.27,.25,.245)),(.60,(.325,.295,.28)),(.76,(.43,.38,.34))] if not warm else [(.28,(.44,.385,.33)),(.46,(.55,.475,.40)),(.60,(.63,.54,.45)),(.76,(.74,.64,.52))]
    e[0].position,e[0].color=cs[0][0],(*cs[0][1],1);e[1].position,e[1].color=cs[3][0],(*cs[3][1],1)
    for p,k in cs[1:3]:z=e.new(p);z.color=(*k,1)
    def mth(op,x,y):q=N_.new('ShaderNodeMath');q.operation=op
    ad=N_.new('ShaderNodeMath');ad.operation='MULTIPLY_ADD';ad.inputs[1].default_value=.55;lk(b.outputs[0],ad.inputs[0])
    m1=N_.new('ShaderNodeMath');m1.operation='MULTIPLY_ADD';m1.inputs[1].default_value=.33;m1.inputs[2].default_value=0;lk(a.outputs[0],m1.inputs[0]);lk(m1.outputs[0],ad.inputs[2])
    a2=N_.new('ShaderNodeMath');a2.operation='MULTIPLY_ADD';a2.inputs[1].default_value=.14;lk(c.outputs[0],a2.inputs[0]);lk(ad.outputs[0],a2.inputs[2]);lk(a2.outputs[0],r.inputs[0])
    at=N_.new('ShaderNodeVertexColor');at.layer_name='crack';mx=N_.new('ShaderNodeMix');mx.data_type='RGBA';mx.blend_type='MULTIPLY';mx.inputs[0].default_value=1
    lk(r.outputs[0],mx.inputs[6]);lk(at.outputs[0],mx.inputs[7]);lk(mx.outputs[2],d.inputs[0])
    bp=N_.new('ShaderNodeBump');bp.inputs['Strength'].default_value=.22;bp.inputs['Distance'].default_value=.02;lk(b.outputs[0],bp.inputs['Height']);lk(bp.outputs[0],d.inputs['Normal'])
    lk(d.outputs[0],out.inputs[0]);return m
RK=rockmat(0);RW=rockmat(1)
def rock(name,sx,sy,sz,planes,mat,cracks,sub=84,seed=0,rough=.007,frontflat=False):
    """convex chiselled block (local three-axes) + scalloped edges + cracks; returns hi, lo objects"""
    bm=bmesh.new();bmesh.ops.create_cube(bm,size=1)
    bmesh.ops.subdivide_edges(bm,edges=bm.edges[:],cuts=sub,use_grid_fill=True)
    n=np.array([p[0] for p in planes]);h=np.array([p[1] for p in planes]);n/=np.linalg.norm(n,axis=1)[:,None]
    off=Vector((seed*7.3,seed*3.1,0));cr=[]
    vs=bm.verts
    for v in vs:
        d=np.array([v.co.x*sx,v.co.y*sy,v.co.z*sz]);dl=n@d;k=np.where(dl>1e-6,h/np.maximum(dl,1e-6),1e9)
        kk=np.sort(k)[:3];s=-np.log(np.exp(-(kk-kk[0])*170).sum())/170+kk[0]   # soft min keeps edges slightly worn
        p=Vector(d*s);dn=Vector(n[int(np.argmin(k))]);edge=math.exp(-(kk[1]-kk[0])*16)
        q=p*1.0+off
        sca=max(0,noise.noise(q*7.5)-.12)*edge*.045
        disp=(noise.fractal(q*3.2,1,2,3))*rough+noise.fractal(q*24,1,2,3)*rough*.35-sca
        c=0
        for (cn,cd,cw,ext,amp) in cracks:
            f=p.dot(cn)-cd+noise.noise(q*3.0)*amp+noise.noise(q*9)*.035+noise.noise(q*31)*.008
            m=max(0,min(1,(p.dot(ext[0])-ext[1])*5))
            c=max(c,math.exp(-(f/cw)**2)*m)
        disp-=c*.017
        if frontflat and p.z>sz*.5-.05 and abs(p.x)<sx*.36 and abs(p.y)<sy*.3:disp*=.45
        v.co=p+dn*disp;cr.append((v.co.copy(),c,edge))
    pts=[tuple(v.co) for v in vs];vs.ensure_lookup_table();vs.index_update();fs=[[v.index for v in f.verts] for f in bm.faces];bm.free()
    return pts,fs,[c[1] for c in cr],[c[2] for c in cr]
def boxplanes(sx,sy,sz,chips,amt):
    pl=[((1,0,0),sx/2),((-1,0,0),sx/2),((0,1,0),sy/2),((0,-1,0),sy/2),((0,0,1),sz/2),((0,0,-1),sz/2)]
    e=[]
    for a in(-1,1):
        for b in(-1,1):e+=[(a,b,0),(a,0,b),(0,a,b)]
    for v in e:
        for _ in range(chips):
            q=np.array(v,float)*np.array([rr(.6,1.3),rr(.6,1.3),rr(.6,1.3)])+np.array([rr(-.28,.28) if x==0 else 0 for x in v]);q/=np.linalg.norm(q)
            cor=np.abs(q)@np.array([sx/2,sy/2,sz/2]);sup=cor-abs(q[[i for i in range(3) if v[i]==0][0]])*[sx,sy,sz][[i for i in range(3) if v[i]==0][0]]*rr(.0,.32);pl.append((tuple(q),sup-rr(.25,1)*amt))
    for a in(-1,1):
        for b in(-1,1):
            for c in(-1,1):
                q=np.array([a*rr(.6,1.2),b*rr(.6,1.2),c*rr(.6,1.2)]);q/=np.linalg.norm(q);pl.append((tuple(q),np.abs(q)@np.array([sx/2,sy/2,sz/2])-rr(.7,1.8)*amt))
    return pl
def place(name,data,mat,pos,yaw):
    pts,fs,cr,ed=data;c,s=math.cos(yaw),math.sin(yaw)
    o=obj(name,[(p[0]*c+p[2]*s+pos[0],p[1]+pos[1],-p[0]*s+p[2]*c+pos[2]) for p in pts],fs,mat,True)
    ca=o.data.color_attributes.new('crack','FLOAT_COLOR','POINT')
    for i in range(len(pts)):
        k=1-.62*cr[i];g=k*(1+.5*max(0,ed[i]-.45));ca.data[i].color=(g,g*.99,g*.97,1)
    lo=o.copy();lo.data=o.data.copy();lo.name=name+'_lo';sc.collection.objects.link(lo)
    d=lo.modifiers.new('d','DECIMATE');d.ratio=2600/ (len(fs)*2);bpy.context.view_layer.objects.active=lo;bpy.ops.object.select_all(action='DESELECT');lo.select_set(True);bpy.ops.object.modifier_apply(modifier='d')
    return o,lo
XS=[.82,.27,-.30,-.86,-.34,.20,.76];YS=[.10,.52,.94,1.37,1.80,2.21,2.61]
stones=[];pairs=[]
for i in range(7):
    W=1.06 if i!=3 else 1.28;h=.35;D=.96;x=XS[i];y=YS[i]+h/2-.02
    zs=[]
    for dx in(-.3,0,.3):
        hit=bv.ray_cast(B((x+dx,y,9)),B((0,0,-1)));zs.append(A(hit[0])[2] if hit[0] else 0)
    z=sum(zs)/3;yaw=[.10,.05,.02,-.02,.06,.10,.13][i]
    c=[(Vector((rr(.7,1),rr(-.3,.3),rr(-.5,.5))).normalized(),rr(-.22,.22),.009,(Vector((0,.5,.8)),rr(-.25,.05)),.16)]
    if i%2==1:c.append((Vector((rr(-.4,.4),.1,1)).normalized(),rr(-.1,.2),.008,(Vector((rr(-1,1),.4,0)).normalized(),0),.14))
    data=rock('st',W,h,D,boxplanes(W,h,D,5,.078),RK,c,seed=i+1,frontflat=True)
    pos=(x,y,z+.62-D/2);pairs.append(place('stone%d'%i,data,RK,pos,yaw));stones.append(dict(p=pos,w=W,h=h,d=D,yaw=yaw))
# tablets
tabs=[]
for i in(0,1):
    W,h,D=.455,1.05,.20;pl=boxplanes(W,h,D,2,.016)[:6];pl=[p for p in pl if p[0]!=(0,1,0)]
    cy=h/2-W/2
    for a in np.linspace(0,math.pi,15):
        q=(math.cos(a),math.sin(a),0);pl.append((q,W/2+q[1]*cy))
        for s in(-1,1):q2=np.array([math.cos(a),math.sin(a),s*rr(.8,1.2)]);l=np.linalg.norm(q2);pl.append((tuple(q2/l),(W/2+q[1]*cy+abs(q2[2])*D/2)/l-rr(.006,.024)))
    for a in(-1,1):
        for s in(-1,1):q=np.array([a,rr(-.1,.1),s]);l=np.linalg.norm(q);pl.append((tuple(q/l),(W/2+D/2)/l-rr(.01,.03)))
    c=[(Vector((.55,1,.1)).normalized() if i else Vector((-.45,1,0)).normalized(),-.02 if i else .13,.006,(Vector((1,0,.2)) if i else Vector((-1,.0,.2)),-.12),.10),(Vector((1,.5,0)).normalized(),-.2+.1*i,.005,(Vector((0,-1,.3)),.16),.09)]
    data=rock('tab',W,h,D,pl,RW,c,seed=20+i,rough=.0035,sub=84)
    yw=-.20;x=(-.236 if i==0 else .236);pairs.append(place('tab%d'%i,data,RW,(x*math.cos(yw),H+.03+h/2-(0 if i==0 else .02),-x*math.sin(yw)*1+(-.02)),yw))
pl=[((0,1,0),.03),((0,-1,0),.05)]
for j in range(S//2):
    a=math.radians(-90+j*30+rr(-6,6));pl.append(((math.sin(a),.5,math.cos(a)),.665*.894*rr(.985,1.015)))
pairs.append(place('cap',rock('cap',1.4,.2,1.4,pl,RW,[(Vector((.8,0,.6)).normalized(),.1,.01,(Vector((0,1,0)),-1),.2)],seed=31,sub=70,rough=.004),RW,(0,H+.005,0),0))
# ---------- clouds ----------
cv=[];cf=[];
def puff(p,rx,ry,rz,ang,sub=2):
    bm=bmesh.new();bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=1);b=len(cv);o=Vector((R()*50,R()*50,0))
    for v in bm.verts:
        q=v.co*(1+.30*noise.noise(v.co*1.5+o));x,y,z=q.x*rx,q.z*ry,q.y*rz
        if y<0:y*=.62
        cv.append((p[0]+x*math.cos(ang)+z*math.sin(ang),p[1]+y,p[2]-x*math.sin(ang)+z*math.cos(ang)))
    bm.verts.index_update()
    for f in bm.faces:cf.append([b+v.index for v in f.verts][::-1])
    bm.free()
for sg,a0,a1 in((-1,12,152),(1,30,156)):
    n=15;m_=7;b0=len(cv)
    for i in range(n):
        u=i/(n-1);a=math.radians(a0+(a1-a0)*u)*sg;r_=1.80+.09*math.sin(i*1.3);y=3.30+.16*math.sin(u*3.1)+rr(-.02,.02)+(.06 if sg>0 else 0)
        sz=(.012+.31*math.sin(min(1,u*1.02)*math.pi*.93)**1.25)*(1+.24*math.sin(i*2.35+sg));
        for q in range(m_):
            w_=q/m_*2*math.pi+(i%2)*.45;k=sz*rr(.86,1.16);ru=math.cos(w_)*k*1.05;hu=math.sin(w_)*k*(.92 if math.sin(w_)>0 else .55)
            cv.append((math.sin(a)*(r_+ru),y+hu,math.cos(a)*(r_+ru)))
    for i in range(n-1):
        for q in range(m_):
            A_,B_,C_,D_=b0+i*m_+q,b0+i*m_+(q+1)%m_,b0+(i+1)*m_+(q+1)%m_,b0+(i+1)*m_+q
            for f in([A_,B_,C_],[A_,C_,D_]) if (i+q)%2 else ([A_,B_,D_],[B_,C_,D_]):cf.append(f if sg<0 else f[::-1])
    for a,r,y,s in((62,2.45,3.35,.12),(80,2.4,3.75,.09),(100,2.5,3.2,.1)):
        a=math.radians(a)*sg;puff((math.sin(a)*r,y,math.cos(a)*r),s*1.6,s*.6,s,a,1)
CL=obj('clouds',cv,cf,CLOUD)
# ---------- fence ----------
fv=[];ff=[]
def bar(p,q,t):
    p,q=Vector(p),Vector(q);d=(q-p).normalized();u=d.cross(Vector((0,1,0)) if abs(d.y)<.9 else Vector((1,0,0))).normalized();v=d.cross(u);b=len(fv)
    for c in(p,q):
        for s,m in((-1,-1),(1,-1),(1,1),(-1,1)):fv.append(tuple(c+u*s*t+v*m*t))
    for i in range(4):ff.append([b+i,b+(i+1)%4,b+4+(i+1)%4,b+4+i])
    ff.append([b+4,b+5,b+6,b+7])
fr_=3.52;pp=[]
for j in range(96):
    a=math.radians(j*3.75);g=22<j*3.75<33;x,z=math.sin(a)*fr_,math.cos(a)*fr_;pp.append(None if g else (x,z))
for j in range(96):
    if not pp[j]:continue
    x,z=pp[j];bar((x,0,z),(x,.155,z),.009);k=pp[(j+1)%96]
    if k:
        for y in(.06,.12):bar((x,y,z),(k[0],y,k[1]),.0055)
FE=obj('fence',fv,ff,plain('fw',(.17,.15,.14)))
# ---------- people ----------
def person(kind):
    V=[];F=[];Cc=[]
    def tube(rings,c,n=6):
        b=len(V)
        for (y,rx,rz,ox,oz) in rings:
            for i in range(n):a=i/n*2*math.pi+.3;V.append((ox+math.cos(a)*rx,y,oz+math.sin(a)*rz));Cc.append(c)
        for r in range(len(rings)-1):
            for i in range(n):F.append((b+r*n+i,b+(r+1)*n+i,b+(r+1)*n+(i+1)%n));F.append((b+r*n+i,b+(r+1)*n+(i+1)%n,b+r*n+(i+1)%n))
        t=b+(len(rings)-1)*n
        for i in range(1,n-1):F.append((t,t+i+1,t+i))
    skin=(.42,.27,.19);hair=(.05,.04,.04)
    if kind%2==0:   # trousers-like split robe
        for s in(-1,1):tube([(0,.010,.013,s*.013,.004),(.095,.014,.015,s*.012,0)],2,5)
        tube([(.085,.027,.018,0,0),(.13,.026,.018,0,0),(.158,.029,.016,0,0),(.168,.012,.011,0,0)],1)
    else:
        tube([(0,.031,.026,0,0),(.09,.025,.02,0,0),(.158,.028,.016,0,0),(.168,.012,.011,0,0)],1)
    for s in(-1,1):tube([(.085,.006,.007,s*.034,.004),(.155,.009,.009,s*.029,0)],1,5)
    tube([(.166,.007,.007,0,0),(.176,.0125,.013,0,.001),(.19,.013,.014,0,0),(.199,.007,.008,0,0)],3 if kind<2 else 4)
    return V,F,Cc
kinds=[person(k) for k in range(4)]
ppl=[]
def near_gap(a):return 20<math.degrees(a)%360<35
tries=0
while len(ppl)<1050 and tries<20000:
    tries+=1
    a=R()*2*math.pi;clump=.5+.5*noise.noise(Vector((math.sin(a)*2.2,math.cos(a)*2.2,3)))
    r=3.68+abs(np.random.normal(0,.52+.45*clump))*(1 if R()<.88 else 1.9)
    x,z=math.sin(a)*r,math.cos(a)*r
    if near_gap(a) and r<4.6 or r>6.1:continue
    if any((x-p[0])**2+(z-p[1])**2<.0055 for p in ppl[-900:]):continue
    ppl.append((x,z,a+math.pi+rr(-.6,.6),int(R()*4),rr(.76,.94),int(R()*12)))
hv=[];hf=[]
for x,z,a,k,s,c in ppl:
    V_,F_,_=kinds[k];b=len(hv);ca,sa=math.cos(a),math.sin(a)
    for v in V_:hv.append((x+(v[0]*ca+v[2]*sa)*s,v[1]*s,z+(-v[0]*sa+v[2]*ca)*s))
    for f in F_:hf.append([b+i for i in f])
PE=obj('people',hv,hf,DARK)
GS=16;G_=obj('ground',[(-GS/2,0,GS/2),(GS/2,0,GS/2),(GS/2,0,-GS/2),(-GS/2,0,-GS/2)],[(0,1,2,3)],WHITE)
gu=G_.data.uv_layers.new(name='uv');[setattr(gu.data[i],'uv',u) for i,u in enumerate([(0,0),(1,0),(1,1),(0,1)])]
# ---------- UV atlas for the rock low-polys ----------
los=[p[1] for p in pairs];his=[p[0] for p in pairs]
bpy.ops.object.select_all(action='DESELECT')
for o in los:
    o.select_set(True);[o.data.uv_layers.remove(u) for u in list(o.data.uv_layers)];o.data.uv_layers.new(name='uv')
bpy.context.view_layer.objects.active=los[0];bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(62),island_margin=.003);bpy.ops.object.mode_set(mode='OBJECT')
for o in los:o.hide_render=True
# ---------- bakes ----------
def img(n,w,h):return bpy.data.images.new(n,w,h,float_buffer=True,alpha=True)
def target(mat,im):
    nt=mat.node_tree;n=nt.nodes.new('ShaderNodeTexImage');n.image=im;nt.nodes.active=n;[setattr(x,'select',x==n) for x in nt.nodes]
def bake(o,typ,spp,**k):
    bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o;sc.cycles.samples=max(4,int(spp*Q));bpy.ops.object.bake(type=typ,**k)
def px(im):a=np.empty(im.size[0]*im.size[1]*4,np.float32);im.pixels.foreach_get(a);return a.reshape(im.size[1],im.size[0],4)[::-1]
import cv2
def save(a,name,q=90):
    a=np.clip(a[...,:3],0,1);a=np.where(a<=.0031308,a*12.92,1.055*np.power(a,1/2.4)-.055);cv2.imwrite(name,(a[...,::-1]*255+.5).astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,q])
def dn(a,s):return cv2.bilateralFilter(a[...,:3].astype(np.float32).copy(),7,.12*s,3)
AT=2048 if Q>=.9 else 1024
ia=img('atlas',AT,AT);first=True
for hi,lo in pairs:
    m=plain('t'+lo.name,(1,1,1));lo.data.materials.clear();lo.data.materials.append(m);target(m,ia);lo.hide_render=False;
    for x in los:x.hide_render=x!=lo
    bpy.ops.object.select_all(action='DESELECT');hi.select_set(True);lo.select_set(True);bpy.context.view_layer.objects.active=lo;sc.cycles.samples=max(6,int(110*Q))
    lo.visible_shadow=lo.visible_diffuse=lo.visible_camera=False
    bpy.ops.object.bake(type='COMBINED',use_selected_to_active=True,cage_extrusion=.06,max_ray_distance=.15,use_clear=first,margin=6);first=False
for x in los:x.hide_render=True
ra=dn(px(ia),.35);cov=px(ia)[...,3];hole_=((ra.max(axis=2)<.012)).astype(np.uint8)
ra8=(np.clip(ra,0,1)**(1/2.2)*255).astype(np.uint8);lab,n_=ndi.label(hole_);sz_=ndi.sum(hole_,lab,range(n_+1));sm2=(np.isin(lab,np.where(sz_<900)[0])&(hole_>0)).astype(np.uint8);sm2=cv2.dilate(sm2,np.ones((3,3),np.uint8));ra8=cv2.inpaint(ra8,sm2,4,cv2.INPAINT_TELEA);save((ra8/255.)**2.2,'rocks.jpg',90);print('atlas')
m=plain('mw',(.8,.8,.8));M.data.materials.clear();M.data.materials.append(m)
for st in(0,1):
    for i in range(7):his[i].location=B((0,0,-.40)) if st else (0,0,0)
    im=img('m%d'%st,1536,768);target(m,im);bake(M,'DIFFUSE',160,pass_filter={'DIRECT','INDIRECT'},margin=8);save(dn(px(im),1)/1.35,'light%d.jpg'%st,90)
for i in range(7):his[i].location=(0,0,0)
M.data.materials.clear();M.data.materials.append(DARK);print('mount')
im=img('g',2048,2048);target(WHITE,im);bake(G_,'DIFFUSE',90,pass_filter={'DIRECT','INDIRECT'},margin=2);g=dn(px(im),.6);ref=np.median(np.concatenate([g[:30].reshape(-1,3),g[-30:].reshape(-1,3)]),axis=0);save((g/ref)**1.0*.98,'ground.jpg',90);print('ground')
sun=Vector((-.60,.86,.20)).normalized()
def lit(o,base,amb,key,ao):
    me=o.data;bvh=BVHTree.FromObject(o,bpy.context.evaluated_depsgraph_get()) if ao else None;out=np.zeros((len(me.loops),3))
    for p in me.polygons:
        n=Vector(A(p.normal));c=A(p.center);k=max(0,n.dot(sun))
        occ=0
        if ao:
            for q in range(ao):
                d=Vector((rr(-1,1),rr(-1,1),rr(-1,1)));d=(d.normalized()+n*1.02).normalized()
                if bvh.ray_cast(B(c)+B(n)*.01,B(d),.7)[0]:occ+=1/ao
        sky=Vector(amb)*(.72+.28*n.y)*(1-.55*occ);v=[base[i]*(sky[i]+key[i]*k*(1-.5*occ)) for i in range(3)]
        for l in p.loop_indices:out[l]=v
    return out
cl=lit(CL,(.95,.95,.96),(.50,.56,.68),(.60,.50,.38),28);fl=lit(FE,(.19,.17,.16),(.7,.72,.78),(.5,.45,.4),0);print('verts')
# ---------- export ----------
D={};b64=lambda a:base64.b64encode(a.tobytes()).decode()
def tri(o,col=None,uv=None,flat_avg=False):
    me=o.data;me.calc_loop_triangles();ps=[];cs=[];us=[]
    for t in me.loop_triangles:
        c=None
        if flat_avg:c=np.mean([col[l] for l in t.loops],axis=0)
        for v,l in zip(t.vertices,t.loops):
            ps.append(A(me.vertices[v].co))
            if col is not None:cs.append(c if flat_avg else col[l])
            if uv:us.append(tuple(uv.data[l].uv))
    r={'p':b64(np.array(ps,np.float32))}
    if cs:c=np.clip(np.array(cs),0,1);r['c']=b64((np.power(c,1/2.2)*255+.5).astype(np.uint8))
    if us:r['u']=b64(np.array(us,np.float32))
    return r
D['rocks']=[tri(o,uv=o.data.uv_layers['uv']) for o in los]
D['clouds']=tri(CL,cl,flat_avg=True);D['fence']=tri(FE,fl)
D['mountain']={'p':b64(np.array(mv,np.float32)),'u':b64(np.array([(u,.004+.992*v) for u,v in mu],np.float32)),'t':b64(np.array(mt,np.float32)),'l':b64(np.array(ml,np.float32)),'c':b64((np.array(mc)*255+.5).astype(np.uint8))}
D['stones']=stones;D['H']=H;D['GS']=GS
D['kinds']=[{'p':b64(np.array([v[i] for f in v_f for i in f],np.float32).reshape(-1,3)) if 0 else b64(np.array([V_[i] for f in F_ for i in f],np.float32)),'k':b64(np.array([C_[i] for f in F_ for i in f],np.uint8))} for (V_,F_,C_) in kinds for v_f in [None]]
D['people']=[[round(x,3) if isinstance(x,float) else x for x in p] for p in ppl]
json.dump(D,open('scene.json','w'));print('done')
