"""Author a cutaway hygienic bottling hall in metres. Blender Z-up; plant coordinates below use Y-up."""
import bpy, math, sys
from pathlib import Path
from mathutils import Vector
out=Path(sys.argv[sys.argv.index('--')+1]); bpy.ops.wm.read_factory_settings(use_empty=True)
parts={}; group='Room'; palettes={}
def mat(key,hexval,metal=0,rough=.45,em=0):
 m=bpy.data.materials.new(key); m.use_nodes=True; p=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'); rgb=[((int(hexval[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4)]+[1];p.inputs['Base Color'].default_value=rgb;p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
 if em:p.inputs['Emission Color'].default_value=rgb;p.inputs['Emission Strength'].default_value=em
 palettes[key]=m
for args in [('Ceramic','dce6e6',.16),('Inox','aebfc5',.58),('Graphite','374b54',.46),('Window','accdd2',.25,.25),('White','f1f5ef',.1),('Light','f8ffff',0,.4,1.7),('Signal','e7ad59',.2),('Petrol','26736f',.22),('Epoxy','a0adac',.065,.63),('Joint','637777',.1),('Walk','638784',.04)]:mat(*args)
def coord(x,y,z):return (x,-z,y)
def part(o,m):o.data.materials.append(palettes[m]);parts.setdefault((group,m),[]).append(o);return o
def box(x,y,z,w,h,d,m,edge=0):
 # Generate a flat chamfer in one mesh operation. This avoids operator-driven bevels on every fastener.
 half=[w*.5,d*.5,h*.5];edge=min(edge,min(half)*.48);corners=[(a,b,c) for a in (-1,1) for b in (-1,1) for c in (-1,1)]
 if not edge:
  vs=[tuple(s[i]*half[i] for i in range(3)) for s in corners];ix={(s,k):i for i,s in enumerate(corners) for k in range(3)}
 else:
  ix={};vs=[]
  for s in corners:
   for k in range(3):
    ix[s,k]=len(vs);vs.append(tuple(s[i]*(half[i]-(edge if i!=k else 0)) for i in range(3)))
 fs=[]
 def face(ids):
  a,b,c=map(lambda i:Vector(vs[i]),ids[:3]);fs.append(ids if (b-a).cross(c-a).dot(a)>0 else ids[::-1])
 for k in range(3):
  for side in (-1,1):
   a,b=(k+1)%3,(k+2)%3;ids=[]
   for u,v in [(-1,-1),(1,-1),(1,1),(-1,1)]:
    s=[0]*3;s[k],s[a],s[b]=side,u,v;ids.append(ix[tuple(s),k])
   face(ids)
 if edge:
  for s in corners:face([ix[s,k] for k in range(3)])
  for k in range(3):
   a,b=(k+1)%3,(k+2)%3
   for u in (-1,1):
    for v in (-1,1):
     s=[0]*3;s[k],s[a],s[b]=-1,u,v;t=s.copy();t[k]=1;face([ix[tuple(s),a],ix[tuple(t),a],ix[tuple(t),b],ix[tuple(s),b]])
 me=bpy.data.meshes.new('Folded panel');me.from_pydata(vs,[],fs);me.update();o=bpy.data.objects.new('Folded panel',me);o.location=coord(x,y,z);bpy.context.collection.objects.link(o);return part(o,m)
def rod(a,b,r,m):
 a,b=Vector(coord(*a)),Vector(coord(*b));delta=b-a;bpy.ops.mesh.primitive_cylinder_add(vertices=10,radius=r,depth=delta.length,location=(a+b)*.5);o=bpy.context.object;o.rotation_euler=delta.to_track_quat('Z','Y').to_euler();return part(o,m)
def sign(text,x,y,z,size,m):
 bpy.ops.object.text_add(location=coord(x,y,z),rotation=(math.pi/2,0,0));o=bpy.context.object;o.data.body=text;o.data.size=size;o.data.space_character=1.12;o.data.resolution_u=2;bpy.ops.object.convert(target='MESH');part(o,m)
# Open front and sides: no posts between the overview camera and the equipment.
box(0,-.11,0,30,.20,22,'Epoxy');
for x in range(-12,15,3):box(x,-.008,0,.014,.003,21.9,'Joint')
for z in range(-9,11,3):box(0,-.008,z,29.9,.003,.014,'Joint')
for z in [-7.25,7.55]:
 box(0,-.004,z,29.8,.005,.8,'Walk');box(0,.001,z-.44,29.8,.004,.036,'White');box(0,.001,z+.44,29.8,.004,.036,'White')
for x in range(-14,15,2):box(x,.006,5.9,.72,.004,.055,'Signal')
# Repeated daylight bays, clerestory, folded posts, utility clamps and flush strip lights.
for j,x in enumerate([-12,-6,0,6,12]):
 box(x,2.36,-10.61,5.98,4.72,.22,'Ceramic',.028);box(x,.27,-10.44,5.94,.48,.10,'Inox');box(x,2.86,-10.44,5.9,.065,.09,'Petrol')
 for k in [-1.98,0,1.98]:
  box(x+k,3.72,-10.45,1.88,1.22,.12,'Graphite');box(x+k,3.73,-10.37,1.80,1.12,.048,'Window');box(x+k,4.18,-10.335,1.79,.045,.018,'White')
 box(x,4.78,-9.66,5.98,.16,2.12,'Inox',.035);box(x,4.88,-9.66,5.88,.06,1.92,'Ceramic');box(x,4.94,-9.63,4.65,.06,.82,'Light');box(x,4.66,-8.65,5.96,.10,.10,'Graphite');box(x,4.59,-8.63,4.86,.04,.12,'Light');
 for xx in (x-2.9,x+2.9):
  box(xx,2.39,-10.36,.105,4.78,.18,'Inox');rod((xx,3.26,-10.34),(xx,4.66,-8.68),.053,'Graphite')
 for y,z in [(1.63,-10.22),(1.91,-10.2)]:
  rod((x-3,y,z),(x+3,y,z),.073,'Inox');
  for dx in [-2.25,1.45]:rod((x+dx-.035,y,z),(x+dx+.035,y,z),.09,'Graphite')
 if j in (0,2,4):
  box(x,2.47,-10.435,4.8,.49,.04,'Graphite');sign(['01   /   INFEED','', '02   /   INSPECTION','','03   /   DISPATCH'][j],x-2.16,2.35,-10.394,.285,'White');box(x-2.29,2.47,-10.39,.052,.32,.02,'Signal')
# Recessed dock and QC windows are integrated into their own rear bays.
box(12,1.51,-10.20,3.0,3.02,.15,'Graphite',.04)
for i in range(14):box(12,.12+i*.20,-10.09,2.78,.178,.06,'Inox',.012)
for x in (10.42,13.58):box(x,1.51,-10.09,.12,3.02,.19,'Graphite');box(x,.41,-9.94,.14,.80,.16,'Signal',.02)
for x in (-2,0,2):box(x,1.68,-10.12,1.91,1.26,.16,'Graphite');box(x,1.69,-10.025,1.79,1.12,.052,'Window');box(x,1.16,-9.98,1.79,.085,.06,'Inox')
# A short end bay gives the room depth without putting a post in the front sightline.
for z in (-9.1,-6.3):
 box(-14.88,2.10,z,.16,4.2,2.77,'Ceramic');box(-14.76,2.66,z,.12,1.53,2.56,'Graphite');box(-14.68,2.67,z,.045,1.40,2.42,'Window');box(-14.69,1.08,z,.12,.065,2.75,'Petrol');box(-14.64,4.15,z,.45,.15,2.75,'Inox')
# Back-of-house services and separate marked pedestrian and handling areas.
for args in [('RackBlue','385564',.40,.43),('SafetyOchre','d79743',.18,.43),('Kerb','a4adac',.12,.64),('ServiceTeal','527770',.10,.67),('DarkGlass','233c47',.44,.27),('DayGlass','d7e7e7',.08,.38,.12),('RoofDeck','d2d9d7',.14,.52)]:mat(*args)
for x in [-12,-6,0,6,12]:
 for dx in [-1.98,0,1.98]:
  for u in [-.43,0,.43]:box(x+dx+u,3.74,-10.326,.405,1.03,.016,'DayGlass')
  for u in [-.66,-.22,.22,.66]:box(x+dx+u,3.75,-10.312,.034,1.12,.043,'Inox')
  box(x+dx,3.74,-10.304,1.76,.031,.05,'Inox')
 for y in [.68,1.93,2.98]:box(x,y,-10.475,5.88,.019,.024,'Joint')
 for dx in [-1.45,1.45]:box(x+dx,1.76,-10.454,.015,2.06,.026,'Joint')
 # Raised housekeeping sill and a carrier rail for overhead service drops.
 box(x,.073,-10.09,5.98,.144,.51,'Kerb',.025)
 box(x,3.17,-9.94,5.98,.108,.23,'Graphite',.01)
 for dx in [-2,-1,0,1,2]:box(x+dx,3.185,-9.80,.038,.096,.22,'Inox',.006)
 for dx in [-2.4,2.4]:rod((x+dx,3.20,-9.92),(x+dx,4.73,-9.92),.018,'Inox')
for x in [-9.2,-4.4,4.65,8.1]:
 box(x,1.0,-9.90,.56,1.62,.27,'Inox',.033);box(x,1.13,-9.74,.43,1.10,.055,'Ceramic',.013)
 box(x+.13,1.22,-9.697,.046,.17,.035,'Graphite');box(x-.08,1.53,-9.696,.14,.04,.013,'Signal')
 rod((x,1.81,-9.93),(x,3.19,-9.93),.029,'Graphite')
for x in [9.95,14.02]:
 rod((x,.04,-8.43),(x,.91,-8.43),.069,'Signal');rod((x,.61,-8.43),(x,.73,-8.43),.071,'Graphite')
for x in [-11.5,-8.6,4.7,7.7,10.7]:
 box(x,.004,-5.33,2.43,.006,.048,'Joint')
 for i in range(9):box(x-1.08+i*.27,.011,-5.33,.117,.006,.091,'Inox')
# Markings are mesh strips, with no repeated decals or per-frame lights.
for x in [-11,-5,-1,3]:
 for z in [3.16,4.16]:box(x,.004,z,.55,.005,.043,'White')
for i in range(7):box(11.25+i*.28,.005,6.19,.14,.006,1.15,'White')
for x in [6.0,10.15]:box(x,.005,3.84,.055,.006,3.10,'Signal')
box(8.075,.004,2.31,4.19,.006,.052,'Signal');box(8.075,.004,5.37,4.19,.006,.052,'Signal')
exec(compile((Path(__file__).with_name('service_skids.py')).read_text(encoding='utf-8-sig'),'service_skids.py','exec'))
# Join static pieces by material offline. Keep modules in their station's local coordinates.
for (g,m),objects in parts.items():
 bpy.ops.object.select_all(action='DESELECT');
 for o in objects:o.select_set(True)
 bpy.context.view_layer.objects.active=objects[0];bpy.ops.object.join();o=bpy.context.object;o.name='CELL__'+g+'__'+m
# Small repeating surface samples. Their real-world UVs survive batching and mesh compression.
import random
rng=random.Random(1541)
for key,tile in [('Epoxy',.88),('Brushed',.20),('Drain',.052),('Window',2.0)]:
 m=palettes[key];bs=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED');base=tuple(bs.inputs['Base Color'].default_value);N=128;pix=[]
 for y in range(N):
  stroke=rng.uniform(-.075,.075)
  for x in range(N):
   u=x/N;v=y/N;noise=rng.random()
   if key=='Drain':
    dx=min(abs(u-.25),abs(u-.75));dy=abs((v-(.25 if u<.5 else .75)+.5)%1-.5);dist=math.hypot(dx,dy);factor=.115 if dist<.125 else (.52 if dist<.152 else (1.17 if dist<.175 else .88+.1*noise))
   elif key=='Epoxy':factor=.86+.053*noise
   elif key=='Brushed':factor=.86+stroke+.11*noise
   else:factor=.72+.20*math.cos(2*math.pi*(v+.14*u))+.05*math.sin(4*math.pi*u)+noise*.025
   pix.extend([max(0,min(1,c*factor)) for c in base[:3]]+[1])
 img=bpy.data.images.new(key+' finish',N,N,alpha=False);img.colorspace_settings.name='Non-Color';img.pixels.foreach_set(pix);img.pack();node=m.node_tree.nodes.new('ShaderNodeTexImage');node.image=img;m.node_tree.links.new(node.outputs['Color'],bs.inputs['Base Color'])
 for o in bpy.context.scene.objects:
  if not o.name.endswith('__'+key):continue
  me=o.data;uv=me.uv_layers.active or me.uv_layers.new(name='UVMap');world=o.matrix_world
  for face in me.polygons:
   normal=world.to_3x3()@face.normal;dim=max(range(3),key=lambda j:abs(normal[j]));a,b={0:(1,2),1:(0,2),2:(0,1)}[dim]
   for j in face.loop_indices:
    co=world@me.vertices[me.loops[j].vertex_index].co;uv.data[j].uv=(co[a]/tile,co[b]/tile)
# Bake local occlusion between process parts offline. This adds no web render pass.
for g in ['wash','filler','gas','vision','secondary','beverage','robot','agv','warehouse']:
 objs=[o for o in bpy.context.scene.objects if o.name.startswith('CELL__'+g+'__')];verts=[];polys=[]
 for o in objs:
  base=len(verts);verts.extend(o.matrix_world@v.co for v in o.data.vertices);polys.extend(tuple(base+i for i in face.vertices) for face in o.data.polygons)
 tree=BVHTree.FromPolygons(verts,polys)
 for o in objs:
  me=o.data;attr=me.color_attributes.new(name='Contact',type='BYTE_COLOR',domain='POINT');me.color_attributes.active_color=attr;me.color_attributes.render_color_index=0
  norm=o.matrix_world.to_3x3().inverted().transposed()
  for v in me.vertices:
   n=(norm@v.normal).normalized();t=n.orthogonal().normalized();b=n.cross(t);pos=o.matrix_world@v.co+n*.0022;occ=0
   for j in range(10):
    z=(j+.5)/10;r=math.sqrt(1-z*z);q=j*2.399963;d=t*(math.cos(q)*r)+b*(math.sin(q)*r)+n*z;hit=tree.ray_cast(pos,d,.42)[3]
    if hit is not None:occ+=(1-hit/.42)
   ao=1-.76*occ/10;attr.data[v.index].color=(ao,ao,ao,1)
# Soft skylight pattern painted into the floor's vertex colors (no realtime shadow pass needed).
room=next(o for o in bpy.context.scene.objects if o.name=='CELL__Room__Epoxy')
# Replace the floor slab with subdivisions on just the top face so illumination can vary smoothly.
v=[];f=[];nx,nz=74,48
for j in range(nz+1):
 for k in range(nx+1):v.append(coord(-15+30*k/nx,-.0095,-11+22*j/nz))
for j in range(nz):
 for k in range(nx):
  n=j*(nx+1)+k;f.append((n,n+nx+1,n+nx+2,n+1))
me=bpy.data.meshes.new('Epoxy floor with baked window light');me.from_pydata(v,[],f);me.update();room.data=me;room.location=(0,0,0);me.materials.append(palettes['Epoxy']);uv=me.uv_layers.new(name='UVMap')
attr=me.color_attributes.new(name='Skylight',type='BYTE_COLOR',domain='POINT');me.color_attributes.active_color=attr
for vi,pt in enumerate(v):
 x,z=pt[0],-pt[1];band=math.exp(-((z+5.3)/1.64)**2);pane=(.5+.5*math.cos((x+.43*z)*math.tau/5.98))**1.9
 edge=min(1,max(0,(11-abs(z))*.54));light=.72+.112*edge+.16*band*pane+.039*math.exp(-((z-2.8)/4)**2)
 attr.data[vi].color=(light*.983,light,light,1)
for loop in me.loops:
 p=v[loop.vertex_index];uv.data[loop.index].uv=(p[0]/.88,-p[1]/.88)
if len(sys.argv)>sys.argv.index('--')+2:
 bpy.ops.wm.save_as_mainfile(filepath=sys.argv[sys.argv.index('--')+2])
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_vertex_color='ACTIVE',export_animations=False,export_cameras=False,export_lights=False)
