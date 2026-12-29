# The mountain as folded facets: every panel owns its gradient, and the contour lines are straight inside a facet and bend on its creases.
import math,random,numpy as np
H=4.37
def make(seed=5):
    G=random.Random(seed);rr=lambda a,b:a+(b-a)*G.random()
    S=36;LV=[0,.36,.85,1.45,2.1,2.8,3.55,H];NL=len(LV)-1
    ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(min(1,max(0,(x-a)/(b-a))))
    prof=lambda y:float(np.interp(y,[0,.36,.85,1.45,2.1,2.8,3.55,H],[2.96,2.38,1.94,1.66,1.38,1.04,.81,.67]))
    amp=lambda y:float(np.interp(y,[0,.36,1.45,2.8,H],[.20,.22,.20,.12,.02]))
    wd=[G.choice([.45,.7,1.,1.5,2.0])*rr(.85,1.15) for _ in range(S)];cum=np.cumsum([0]+wd[:-1])/sum(wd)*360-180;ang=[float(x) for x in cum]
    dist=lambda a,c:abs((a-c+180)%360-180)
    # a few big spurs give the outline its shoulders, each strongest at its own height
    SP=[(-93,.30,1.3,20),(-58,.26,.7,15),(-128,.22,2.0,18),(66,.28,1.0,17),(98,.34,1.7,18),(140,.26,.8,20),(178,.32,1.5,20),(-160,.20,.6,16)]
    spur=lambda a,y:sum(m*math.exp(-(dist(a,c)/w)**2)*math.exp(-((y-h)/1.0)**2) for c,m,h,w in SP)
    sgn_=[1 if j%2 else -1 for j in range(S)];mag=[rr(.25,1.5) for _ in range(S)]
    P=[];F=[];drift=[0.]*S
    dens=lambda y:8.6*y-.80*y*y
    for l,y0 in enumerate(LV):
        row=[];fr=[]
        for j in range(S):
            gap=min(wd[j-1],wd[j])/sum(wd)*360
            if 0<l<NL:drift[j]=max(-.42*gap,min(.42*gap,drift[j]+rr(-.24,.24)*gap))
            a=ang[j]+drift[j]*(1-.7*(l==NL));calm=1-.70*ss(40,16,dist(a,10));sg=sgn_[j]*(1 if G.random()<.80 else -.5)
            y=y0+(rr(-.24,.24)*(.35+.65*calm) if 0<l<NL else 0)
            r=prof(y)*(1-.09*ss(44,12,dist(a,12))*(1-y/H))+(spur(a,y)+sg*amp(y)*mag[j]+(rr(-.07,.07) if l<NL else 0))*calm
            if l==0:r+=rr(-.16,.13)*calm
            t=math.radians(a);row.append((math.sin(t)*r,y if l else -.02,math.cos(t)*r))
            fr.append(dens(y)-sg*(.25+.45*mag[j])*(.6 if l==0 else 1)+rr(-.45,.45))
        P.append(row);F.append(fr)
    hx=lambda s:np.array([int(s[i:i+2],16)/255 for i in(0,2,4)])
    PUR=(hx('120c1e'),hx('45305a'));NAV=(hx('0b0918'),hx('251d42'));AMB=(hx('6e3c14'),hx('eda02c'));GOLD=(hx('c67a12'),hx('ffd23c'));BRZ=(hx('2e1a1a'),hx('9a6030'))
    ROY=(hx('08126a'),hx('0f58ff'));DBL=(hx('0a0c38'),hx('1a35b4'));CYN=(hx('0a5fae'),hx('19cbdc'));TEA=(hx('123244'),hx('1c9aa6'));IND=(hx('140f3c'),hx('3a3296'))
    SHE=(hx('1b1836'),hx('5d6496'));cen=lambda i:ang[i]+wd[i]/sum(wd)*180
    mix=lambda A,B,w:(A[0]*(1-w)+B[0]*w,A[1]*(1-w)+B[1]*w)
    def mat(a,l,j):
        """a: -180..180, 0 is the front, + is the right"""
        q=a if a>=-20 else a+360                     # -20..340, right side then back then left
        if q>=290 or q<-8:                           # left front: night purple with amber folds
            d=q-360 if q>=290 else q
            if l>=5 and d>-46:return GOLD if j%2 else PUR
            for c,l0,l1 in((-64,1,3),(-38,0,1),(-22,3,4)):
                if (l0<=l<=l1) and j==min(range(S),key=lambda i:dist(cen(i),c)):return AMB
            return (PUR,PUR,mix(PUR,NAV,.7),SHE)[(j*3+l)%4]
        if q<13:
            if l==4 and j%2:return BRZ
            if l==6:return BRZ if j%2 else NAV
            return NAV
        if q<28:return TEA if l in(1,2) else (BRZ if l==5 and j%2 else (DBL if l<1 else ROY if l>=4 else NAV))
        if q<100:
            if 28<=q<62 and l==0:return CYN
            if 34<q<54 and l==1 and j%2:return CYN
            if l<=1 and j==min(range(S),key=lambda i:dist(cen(i),80)):return AMB
            if l==6 and j%2:return mix(ROY,TEA,.6)
            return DBL if (j+l)%3==0 else ROY
        # the back: one slow walk from blue through indigo to purple, fold by fold
        w=ss(105,275,q);c=mix(mix(ROY,DBL,.45),IND,min(1,w*2)) if w<.5 else mix(IND,PUR,w*2-1)
        if j%3==0:c=mix(c,mix(DBL,NAV,w),.55)
        if (j,l) in BACKW:c=mix(c,mix(TEA,AMB,ss(160,225,q)),.55)
        return c
    BACKW={(G.randrange(S),G.randrange(5)) for _ in range(16)}
    mv=[];mt=[];mu=[];ml=[];mc=[]
    for l in range(NL):
        for j in range(S):
            k=(j+1)%S;a=(ang[j]+(ang[k] if k else ang[k]+360))/2;a=a-360 if a>180 else a
            a=(cen(j)+180)%360-180;lo,hi=mat(a,l,j);sgn=1 if j%2 else -1
            up=rr(.30,.75)*(1 if G.random()<(.72 if l<2 else .45) else -1);base=rr(.22,.68);side=rr(.22,.52)*sgn
            q=[(l,j,0,0),(l,k,1,0),(l+1,k,1,1),(l+1,j,0,1)]
            b=[base+side*(.5-u)*1.7+up*(.5-v)*1.6 for _,_,u,v in q];col=[lo+(hi-lo)*min(1.08,max(0,x)) for x in b]
            st=rr(.5,1.) if l<3 else rr(.25,.75) if l<5 else rr(.15,.5)
            if l>=3 and -30<a<14:st*=.45
            # split along the convex diagonal, and give each half a slightly different tone so the fold inside a panel shows too
            pts=[np.array(P[x][y]) for x,y,_,_ in q];m1=np.hypot(*((pts[0]+pts[2])/2)[[0,2]]);m2=np.hypot(*((pts[1]+pts[3])/2)[[0,2]])
            tr=[(0,1,2),(0,2,3)] if m1>m2 else [(0,1,3),(1,2,3)]
            for n,t in enumerate(tr):
                g=(1+rr(-.30,.22)) if n else 1.
                for i in t:
                    x,y,u,v=q[i];mv.append(P[x][y]);mc.append(np.clip(col[i]*g,.02,1));mt.append(st);ml.append(F[x][y]);mu.append(((j+u)/S,(l+v)/NL))
    base=sorted((math.degrees(math.atan2(p[0],p[2])),math.hypot(p[0],p[2])) for p in P[0])
    return mv,mt,mu,ml,mc,base
def fence(base):
    A=np.array([b[0] for b in base]);R=np.array([b[1] for b in base]);out=[]
    for d in range(360):
        w=(d-A+180)%360-180;g=np.exp(-(w/17.)**2);s=(g*R).sum()/g.sum();near=np.interp(np.arange(d-9,d+10),np.concatenate([A-360,A,A+360]),np.tile(R,3)).max()
        out.append((s*.62+2.98*.38,near))
    r=np.array([o[0] for o in out])+.40+.05*np.sin(np.radians(np.arange(360)*3+50));n=np.array([o[1] for o in out])+.16
    r=np.maximum(r,n);r=np.maximum(r,3.52*np.exp(-((np.arange(360)-19)/16.)**2));k=np.exp(-(np.arange(-20,21)/8.)**2);k/=k.sum();return np.convolve(np.concatenate([r[-20:],r,r[:20]]),k,'valid')
