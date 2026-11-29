"""Sanitary process skids. Coordinates are metres, Y-up like the installed line.
Build tubes and turned parts directly into material batches, not thousands of Blender objects.
"""
from mathutils.bvhtree import BVHTree
from mathutils import Vector
import math
V=Vector
tech={}
for style,color,metal,rough in [('Brushed','abb3b1',.85,.34),('Pipe','d1d4ce',.94,.19),('Cast','697776',.67,.46),('Liner','303d41',.40,.46),('Gasket','283037',.02,.72),('Enamel','d8d9cb',.27,.33),('Cable','354f68',.13,.45),('Brass','b09c6f',.74,.3),('Badge','f0eee1',.15,.47)]:mat(style,color,metal,rough)
def geom(g,m,vs,faces,smooth=False):
 v,f,h=tech.setdefault((g,m),([],[],[]));i=len(v);v.extend(tuple(coord(*p)) for p in vs);f.extend(tuple(i+j for j in face) for face in faces);h.extend([smooth]*len(faces))
def turn(g,m,at,axis,rings,k=20,smooth=True):
 a=V(axis).normalized();u=a.orthogonal().normalized();v=a.cross(u);vs=[];fs=[]
 for h,r in rings:
  for j in range(k):
   q=j*2*math.pi/k;vs.append(V(at)+a*h+r*(math.cos(q)*u+math.sin(q)*v))
 for row in range(len(rings)-1):
  for j in range(k):
   t=row*k+j;w=row*k+(j+1)%k;fs.append((t,w,w+k,t+k))
 fs.extend([tuple(reversed(range(k))),tuple(range(len(vs)-k,len(vs)))]);geom(g,m,vs,fs,smooth)
def tube(g,m,points,r,k=12,bend=.065):
 pts=list(map(V,points));path=[pts[0]]
 for i in range(1,len(pts)-1):
  p=pts[i];a=pts[i-1]-p;b=pts[i+1]-p;d=min(bend,a.length*.42,b.length*.42);aa=p+a.normalized()*d;bb=p+b.normalized()*d
  for j in range(6):
   t=j/5;path.append((1-t)**2*aa+2*(1-t)*t*p+t*t*bb)
 path.append(pts[-1]);vs=[];fs=[];u=None
 for i,p in enumerate(path):
  axis=(path[min(len(path)-1,i+1)]-path[max(0,i-1)]).normalized();u=(axis.orthogonal() if u is None else u-axis*u.dot(axis)).normalized();v=axis.cross(u)
  for j in range(k):vs.append(p+r*(u*math.cos(j*2*math.pi/k)+v*math.sin(j*2*math.pi/k)))
  if i:
   for j in range(k):
    a=(i-1)*k+j;b=(i-1)*k+(j+1)%k;fs.append((a,b,b+k,a+k))
 geom(g,m,vs,fs,True)
def cyl(g,m,p,axis,r,h,k=16):turn(g,m,p,axis,[(0,r*.96),(.08*h,r),(.92*h,r),(h,r*.96)],k)
def flange(g,x,y,z,r):
 turn(g,'Brushed',(x,y,z),(0,0,1),[(0,r*.78),(.015,r),(.045,r),(.051,r*.94)],28);cyl(g,'Gasket',(x,y,z+.052),(0,0,1),r*.83,.009);turn(g,'Pipe',(x,y,z+.06),(0,0,1),[(0,r*.78),(.018,r*.79),(.035,r*.72),(.048,r*.44)],24)
 for j in range(8):
  a=j*math.pi/4;turn(g,'Liner',(x+r*.90*math.cos(a),y+r*.90*math.sin(a),z+.045),(0,0,1),[(0,.013),(.013,.013),(.016,.010)],6,False)
def strap(g,p,axis,r):cyl(g,'Gasket',p,axis,r*1.16,.038);cyl(g,'Brushed',V(p)+V(axis)*.009,axis,r*1.25,.021)
exec(compile(Path(__file__).with_name('process_assemblies.py').read_text(encoding='utf8'),'process_assemblies.py','exec'))
for g,width,front,top in [('wash',2.55,.75,2.48),('filler',3.07,.87,2.74)]:
 group=g;H=width/2;axis=(1,0,0);axz=(0,0,1);up=(0,1,0)
 # Welded skid, recessed rear service wall, low drip tray and two folded uprights.
 box(0,.22,front+.08,width+.08,.13,.57,'Liner',.022);box(0,.286,front+.09,width-.035,.024,.49,'Brushed',.009);
 if g!='wash':box(0,.55,front-.015,width-.055,.56,.047,'Liner',.015)
 for x in [-H+.065,H-.065]:
  box(x,.56,front+.29,.075,.66,.087,'Brushed',.010);box(x,.22,front+.27,.16,.14,.14,'Cast',.014)
 if g=='wash':wash_hardware()
 else:filling_hardware()
 # Inspection canopy: open service rail instead of the former solid rectangular lid.
 for z in [-front+.07,front-.035]:box(0,top,z,width+.02,.105,.115,'Brushed',.016)
 for x in [-H+.06,H-.06]:box(x,top,0,.112,.103,front*2,'Brushed',.015)
 box(0,top-.095,front-.029,width-.07,.045,.075,'Liner',.007)
 box(-.06,top-.153,front-.06,width*.83,.022,.052,'Badge',.005)
 # Front channel grate sits flush with the floor and does not obstruct the product lane.
 if 'Drain' not in palettes:mat('Drain','939da0',.66,.36)
 box(0,.018,front+.70,width+.03,.018,.22,'Cast',.005);box(0,.031,front+.70,width-.025,.009,.181,'Drain')
 # Analog pressure gauge: turned bezel, contrasting scale ticks, centre boss and needle.
 x,y,z=(-.06,.88,1.27) if g=='wash' else (-.94,2.43,-.60);
 if g=='filler':tube(g,'Pipe',[(x,2.23,-.68),(x,2.26,-.66),(x,y-.09,z-.06)],.019,12)
 cyl(g,'Brass',(x,y-.101,z-.06),up,.024,.069);cyl(g,'Liner',(x,y,z-.08),axz,.107,.068,32);cyl(g,'Pipe',(x,y,z-.016),axz,.104,.023,32);cyl(g,'Badge',(x,y,z+.010),axz,.090,.006,32)
 for j in range(15):
  a=math.radians(218-j*17);dx,dy=math.cos(a),math.sin(a);r=.066 if j%2==0 else .075;tube(g,'Liner',[(x+dx*r,y+dy*r,z+.018),(x+dx*.083,y+dy*.083,z+.018)],.0022,5)
 tube(g,'Liner',[(x-.012,y-.020,z+.024),(x+.037,y+.052,z+.024)],.004,6);cyl(g,'Cast',(x,y,z+.022),axz,.010,.007,10)
 if g=='filler':nameplate('F05    /    FILL',H-.60,top-.021,front+.034,.50)
 emit_assembly(g)
 if g=='wash':emit_assembly('washDetail')
 if g=='filler':
  group='fillerStroke';emit_assembly(group);group=g
# Station replacements keep the installed equipment's local origin and moving interfaces.
exec(compile(Path(__file__).with_name('line_assemblies.py').read_text(encoding='utf8'),'line_assemblies.py','exec'))
# Overhead daylight raft visible from the aisle only, it retracts for the production overview.
group='Roof'
for x in [-12,-9,-6,-3,0,3,6,9,12]:
 for z in [-6.65,-3.6,-.55]:
  box(x,4.8,z,2.975,.096,3.02,'Cast');box(x,4.737,z,2.78,.045,2.80,'Ceramic');box(x,4.700,z,1.60,.034,2.48,'Light',.020)
  for dx in [-1.18,1.18]:box(x+dx,4.699,z,.29,.03,2.44,'Brushed');
for z in [-8.18,-5.13,-2.08,.98]:box(0,4.57,z,27,.22,.16,'Brushed',.018);box(0,4.445,z,27,.045,.24,'Liner')
for x in [-13.55,-4.52,4.52,13.55]:box(x,2.23,-8.22,.18,4.46,.20,'Brushed',.02)
