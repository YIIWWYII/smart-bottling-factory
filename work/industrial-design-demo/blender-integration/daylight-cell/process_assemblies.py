"""Replacement process hardware in station metres, in the same local space as the OEM motion tracks."""
def spun(g,m,p,axis,profile,k=28):turn(g,m,p,axis,profile,k)
def clamp(g,p,axis,r):
 strap(g,p,axis,r);v=V(p);v.y+=r*1.07;cyl(g,'Cast',v,axis,.014,.042,8)
def stem(g,x,y,z,rad=.11):
 # Butterfly isolation valve, stainless body and a flat quarter-turn lever.
 cyl(g,'Cast',(x,y,z),(1,0,0),rad,.105);cyl(g,'Pipe',(x+.05,y+.045,z),(0,1,0),.019,.12);box(x+.121,y+.169,z,.18,.021,.039,'Petrol',.006)
def nameplate(text,x,y,z,w):
 box(x+w/2,y+.022,z,w,.084,.013,'Liner',.008);sign(text,x+.018,y,z+.009,.044,'Badge')
def emit_assembly(g):
 # Separate moving meshes attach to Motion_filler at export; all fixed pieces batch by finish.
 for (gg,m),(v,f,sm) in tech.items():
  if gg!=g:continue
  me=bpy.data.meshes.new(g+' '+m);me.from_pydata(v,[],f);me.update();o=bpy.data.objects.new(me.name,me);bpy.context.collection.objects.link(o);part(o,m)
  for poly,shade in zip(me.polygons,sm):poly.use_smooth=shade

def wash_hardware():
 g='wash';up=(0,1,0);ax=(1,0,0);az=(0,0,1)
 # Folded recirculation pan, open above and below. Four sloping sheets meet the same drain throat.
 rings=[(-1.23,1.23,-.65,.69,.87),(-1.21,1.21,-.63,.67,.735),(-.75,-.34,.08,.40,.475),(-.655,-.435,.135,.345,.408)];vs=[]
 for l,r,b,f,y in rings:vs.extend([(l,y,b),(r,y,b),(r,y,f),(l,y,f)])
 fs=[(j*4+i,j*4+(i+1)%4,(j+1)*4+(i+1)%4,(j+1)*4+i) for j in range(3) for i in range(4)];geom(g,'Brushed',vs,fs)
 for z in [-.65,.69]:box(0,.874,z,2.52,.026,.06,'Pipe',.008)
 for x in [-1.24,1.24]:box(x,.874,.02,.044,.026,1.37,'Pipe',.008)
 box(-.545,.404,.24,.24,.033,.23,'Cast',.012)
 tube(g,'Pipe',[(-.545,.41,.24),(-.545,.24,.24),(-.44,.22,.32),(.76,.22,.32),(.85,.29,.32),(.85,.43,.32)],.052,16,.10)
 # Removable basket strainer ahead of the recirculation pump. Clamp ears, bail handle, two pipe unions.
 x=.85;z=.32;spun(g,'Brushed',(x,.336,z),up,[(0,.055),(.052,.145),(.17,.16),(.347,.16),(.364,.17)],36)
 spun(g,'Gasket',(x,.697,z),up,[(0,.17),(.012,.17)],32);spun(g,'Pipe',(x,.710,z),up,[(0,.175),(.015,.18),(.033,.15),(.047,.07)],32)
 tube(g,'Cast',[(x-.072,.752,z),(x-.072,.811,z),(x+.072,.811,z),(x+.072,.752,z)],.013,10,.028)
 for sig in [-1,1]:box(x+sig*.175,.68,z,.035,.092,.044,'Cast',.005)
 tube(g,'Pipe',[(.85,.52,.46),(1.18,.52,.46),(1.18,.41,.96),(.955,.41,.96)],.046,16,.079)
 for z in [-.35,.35]:
  cyl(g,'Brushed',(-1.02,1.445,z),ax,.041,2.04,20)
  for x in [-.82,-.41,0,.41,.82]:
   # Side fan jets point inward, staying clear of bottles and their guide rails.
   pp=V((x,1.445,z));d=V((0,-.33,-1 if z>0 else 1)).normalized();spun(g,'Cast',pp,d,[(.029,.036),(.052,.037),(.076,.022),(.099,.014)],12)
  for x in [-.98,.95]:clamp(g,(x,1.445,z),ax,.043)
 tube(g,'Pipe',[(-1.02,1.445,-.35),(-1.17,1.49,-.35),(-1.17,1.77,-.33),(-1.17,1.77,.33),(-1.17,1.49,.35),(-1.02,1.445,.35)],.032,14,.09)
 # Sloping top and folded splash valance; a blue band denotes the water circuit.
 profile=[(-.73,2.48),(-.54,2.69),(.27,2.69),(.71,2.48),(.71,2.315),(.666,2.315),(.666,2.456),(.255,2.642),(-.522,2.642),(-.694,2.456)]
 vs=[(x,y,z) for x in [-1.25,1.25] for z,y in profile];k=len(profile);geom(g,'Enamel',vs,[(i,(i+1)%k,(i+1)%k+k,k+i) for i in range(k)]+[tuple(reversed(range(k))),tuple(range(k,2*k))]);box(0,2.345,.716,2.49,.044,.016,'Petrol')
 nameplate('R01   /   RINSE',-.98,2.393,.724,.44)
 for x in [-1.16,1.16]:
  for y in [2.378,2.465]:cyl(g,'Cast',(x,y,.717),az,.014,.018,8)
 # Twin polishing cartridges in a supported front service cradle, supplied by the recirculation pump.
 box(-.54,.24,.96,1.01,.074,.37,'Brushed',.015)
 for x in [-.84,-.28]:
  box(x,.193,.81,.062,.075,.47,'Cast',.007)
  spun(g,'Brushed',(x,.28,.96),up,[(0,.083),(.038,.111),(.118,.125),(.427,.125),(.445,.15),(.467,.15)],32)
  cyl(g,'Gasket',(x,.747,.96),up,.147,.012,28);spun(g,'Pipe',(x,.76,.96),up,[(0,.154),(.026,.153),(.052,.12),(.071,.054)],32)
  tube(g,'Cast',[(x-.06,.814,.96),(x-.06,.856,.96),(x+.06,.856,.96),(x+.06,.814,.96)],.010,8,.021)
  for dx in [-.135,.135]:box(x+dx,.733,.96,.026,.083,.036,'Cast',.005)
  tube(g,'Pipe',[(x,.40,1.05),(x,.40,1.16),(x,.35,1.20)],.027,12,.038)
  tube(g,'Pipe',[(x,.68,1.05),(x,.68,1.16),(x,.69,1.20)],.027,12,.038)
 for y in [.35,.69]:cyl(g,'Pipe',(-1.02,y,1.20),ax,.036,.91,16);clamp(g,(-.54,y,1.20),ax,.036)
 tube(g,'Pipe',[(.92,.563,.96),(.92,.60,.96),(.92,.62,.70),(-1.13,.62,.70),(-1.13,.35,.70),(-1.18,.35,1.20),(-1.02,.35,1.20)],.032,14,.075)
 tube(g,'Pipe',[(-1.02,.69,1.20),(-1.13,.69,1.20),(-1.18,.74,1.02),(-1.18,1.28,.65),(-1.02,1.445,.35)],.036,14,.084)
 tube(g,'Pipe',[(-.11,.69,1.20),(-.06,.69,1.20),(-.06,.78,1.20)],.018,12);clamp(g,(-.16,.69,1.2),ax,.036)
 # Drying air plenum at the exit, with paired slotted knife bodies above the belt.
 box(.81,1.83,0,.23,.16,.83,'Cast',.035)
 for z in [-.30,.30]:
  spun(g,'Pipe',(.81,1.90,z),up,[(0,.072),(.040,.08),(.067,.056)],20)
  tube(g,'Gasket',[(.81,1.96,z),(.81,2.10,z),(.84,2.21,z-.02),(.94,2.26,-.18),(.98,2.29,-.55)],.038,14,.08)
  for j in range(5):cyl(g,'Liner',(.81,1.973+j*.021,z),up,.042,.007,14)
  box(.81,1.725,z,.19,.061,.061,'Pipe',.009);box(.81,1.692,z,.148,.006,.012,'Liner')
 for z in [-.47,.47]:box(.81,2.11,z,.043,.57,.041,'Brushed',.006)
 for x in [-.90,-.60,-.30,0,.30,.60]:
  # Overhead rinse tent: distinct flexible drops leading to short steel lances aimed at bottle shoulders.
  tube(g,'Cable',[(x,2.22,-.51),(x,2.17,-.43),(x,2.10,-.39),(x,2.03,-.25),(x,1.91,-.20)],.021,12,.053)
  spun(g,'Pipe',(x,1.77,-.20),up,[(0,.014),(.025,.022),(.093,.025),(.106,.034),(.14,.027)],16)
 cyl(g,'Brushed',(-1.05,2.22,-.51),ax,.052,1.80,18)
 tube(g,'Pipe',[(.75,2.22,-.51),(.98,2.22,-.51),(1.09,2.08,-.49),(1.09,1.55,-.40),(1.02,1.445,-.35)],.034,12,.075)
 for x in [-.98,-.18,.66]:clamp(g,(x,2.22,-.51),ax,.052)

 # Service-side pump and guard share the existing skid, without crossing the bottle lane.
 axle=(1,0,0);neg=(-1,0,0);front=(0,0,1);y=.41;z=.96
 box(.71,.29,z,.575,.040,.285,'Cast',.016)
 for x in [.54,.79]:
  box(x,.321,z,.108,.053,.191,'Liner',.01)
  for side in [-1,1]:cyl(g,'Pipe',(x,.35,z+side*.075),up,.015,.010,8)
 spun(g,'Brushed',(.78,y,z),axle,[(0,.084),(.029,.082),(.05,.116),(.116,.126),(.148,.118),(.176,.049)],32)
 cyl(g,'Gasket',(.883,y,z),axle,.123,.008,28)
 cyl(g,'Pipe',(.941,y,z),axle,.057,.040,24)
 for i in range(8):
  a=i*math.tau/8;cyl(g,'Pipe',(.923,y+.104*math.cos(a),z+.104*math.sin(a)),axle,.010,.017,6)
 cyl(g,'Pipe',(.92,.493,z),up,.046,.088,20);clamp(g,(.92,.566,z),up,.035)
 spun(g,'Liner',(.77,y,z),neg,[(0,.058),(.052,.065),(.075,.079),(.267,.079),(.298,.068),(.312,.045)],24)
 for i in range(8):cyl(g,'Cast',(.51+i*.023,y,z),axle,.085,.007,20)
 box(.558,.507,z,.114,.055,.090,'Cast',.01);box(.551,.539,z,.126,.012,.103,'Brushed',.004)
 # Low-voltage conduit exits the dry side of the pump assembly into the frame upright.
 tube(g,'Cable',[(.61,.519,1.00),(.68,.54,1.02),(.70,.64,1.02),(.99,.69,1.02),(1.15,.72,.99),(1.18,.90,.82)],.017,10,.047)
 for x in [.76,1.02]:
  box(x,.67,.963,.045,.037,.11,'Cast',.004)
  cyl(g,'Brushed',(x,.69,1.022),axle,.023,.021,12)
 # Flanged shutoff at the pump discharge; short mounts carry the pipe at the elbows.
 stem(g,.28,.62,.70,.060)
 for x in [.16,.40,-.94,.82]:clamp(g,(x,.62,.70),axle,.035)
 box(-1.14,.48,.742,.076,.28,.088,'Cast',.010)
 for x in [-1.13,1.13]:
  for side in [-1,1]:
   zz=.565+side*.256
   box(x,.043,zz,.17,.079,.165,'Gasket',.021)
   cyl(g,'Brushed',(x,.074,zz),up,.031,.123,18)
   cyl(g,'Pipe',(x,.126,zz),up,.044,.025,6)
   box(x,.184,zz,.229,.045,.193,'Cast',.012)
 # Two leaves retain the OEM glass; hinges connect the outer stile to the fixed upright.
 for side in [-1,1]:
  cx=side*.627;edge=side*1.205;handle=side*.144
  for yy in [1.064,2.289]:box(cx,yy,.744,1.14,.044,.042,'Brushed',.006)
  for yy in [1.27,2.119]:
   box(edge-side*.046,yy,.758,.108,.084,.027,'Cast',.009)
   cyl(g,'Pipe',(edge,yy-.063,.79),up,.025,.126,16)
   cyl(g,'Liner',(edge,yy-.059,.79),up,.028,.012,12)
   for dx in [-.033,.027]:cyl(g,'Pipe',(edge-side*.044+dx,yy,.778),front,.009,.007,8)
  box(handle,1.59,.757,.114,.175,.021,'Cast',.013)
  tube(g,'Liner',[(handle,1.518,.78),(handle,1.523,.82),(handle,1.654,.82),(handle,1.663,.78)],.014,10,.022)
 # Cable tray sits above the clear doors; stainless side tabs tie it into the frame.
 box(.13,2.505,.648,1.94,.038,.123,'Liner',.005)
 for dx in [-.72,.05,.92]:
  box(dx,2.489,.536,.052,.026,.172,'Brushed',.004)
  for zz in [.625,.672]:cyl(g,'Pipe',(dx,2.514,zz),up,.010,.009,8)
 for j in range(3):
  zz=.617+j*.023
  tube(g,'Cable',[(1.16,2.325,zz),(1.116,2.48,zz),(1.047,2.524,zz),(-.73,2.524,zz),(-.91,2.502,zz),(-1.08,2.43,zz)],.008,8,.048)
 # Small fasteners and tray slots are for the native close-up only.
 detail='washDetail'
 for i in range(30):
  xx=-.805+i*.064
  cyl(detail,'Brushed',(xx,2.525,.596),up,.007,.003,6);cyl(detail,'Brushed',(xx,2.525,.694),up,.007,.003,6)
 for x in [-1.13,1.13]:
  for zz in [.31,.82]:
   for sign in [-1,1]:cyl(detail,'Pipe',(x+sign*.073,.206,zz),up,.012,.012,6)


def filling_hardware():
 g='filler';up=(0,1,0);ax=(1,0,0);az=(0,0,1)
 # Lower cabinet is divided into a dry access bay and a separate exposed sanitary inlet bay.
 for cx,w in [(-.85,1.22),(.705,1.40)]:
  box(cx,.565,.928,w,.49,.08,'Gasket',.014);box(cx,.568,.976,w-.036,.456,.026,'Enamel',.018)
  for dx in [-w*.39,w*.39]:cyl(g,'Pipe',(cx+dx,.72,.993),az,.023,.013,12)
  box(cx,.63,.995,.23,.042,.016,'Liner',.008);box(cx,.641,1.008,.159,.018,.020,'Brushed',.004)
 nameplate('F05   /   DOSING',-1.31,.424,.999,.52)
 # Sight gauge on the buffer vessel; upper & lower tapping elbows and two protective uprights.
 for y in [2.78,3.25]:
  tube(g,'Pipe',[(.55,y,.16),(.55,y,.34),(.55,y,.39)],.026,12);cyl(g,'Cast',(.55,y-.025,.395),up,.043,.056,16)
 cyl(g,'Window',(.55,2.79,.395),up,.016,.455,16)
 for x in [.499,.601]:cyl(g,'Brushed',(x,2.77,.395),up,.010,.51,10)
 for j in range(8):box(.594,2.825+j*.052,.405,.024 if j%2==0 else .014,.005,.009,'Liner')
 # Quick-release lid and top return bend, with supports returning the vessel weight to the gantry.
 for y in [2.76,3.29]:cyl(g,'Brushed',(.55,y,-.13),up,.392,.019,40)
 for a in range(0,360,60):
  t=math.radians(a);x=.55+.377*math.cos(t);z=-.13+.377*math.sin(t);box(x,3.29,z,.028,.075,.030,'Cast',.006)
 for x in [.29,.81]:box(x,2.65,-.30,.075,.19,.08,'Cast',.01)
 tube(g,'Pipe',[(.55,3.39,-.13),(.55,3.53,-.13),(.65,3.57,-.13),(.89,3.57,-.13),(1.00,3.48,-.21),(1.00,2.33,-.67),(1.02,2.23,-.67)],.036,16,.075)
 # Product supply passes the inlet butterfly, then rises behind the staging tank. Retain six original metering hoses.
 tube(g,'Pipe',[(-1.46,.27,1.04),(-.93,.27,1.04),(-.36,.27,1.04),(-.23,.39,1.04),(-.23,.43,.89),(-.23,.43,-.60),(-.23,2.85,-.69),(-.12,2.99,-.69),(.55,2.99,-.69),(.55,2.99,-.50)],.046,16,.10);stem(g,-.84,.27,1.04,.070)
 for x in [-1.40,-.93,-.67,-.39]:clamp(g,(x,.27,1.04),ax,.047)
 # Fixed gantry at OEM linear rail centres; head carriage will slide on the polished columns.
 for x in [-1.18,1.18]:
  box(x,2.52,-.25,.102,.37,.13,'Brushed',.009);box(x,2.68,-.25,.195,.045,.206,'Cast',.012)
 box(0,2.645,-.25,2.56,.115,.174,'Brushed',.012);box(0,2.635,-.151,2.42,.045,.014,'Liner')
 for x in [-.78,.78]:
  cyl(g,'Cast',(x,2.405,-.25),up,.085,.265,24);cyl(g,'Enamel',(x,2.45,-.25),up,.088,.20,24)
  for dx in [-.064,.064]:
   for dz in [-.054,.054]:cyl(g,'Pipe',(x+dx,2.405,-.25+dz),up,.009,.279,8)
  cyl(g,'Cast',(x,2.383,-.25),up,.062,.041,16)
 # The following collars and rods are children of the existing stroke, not fixed decorations.
 global group
 group='fillerStroke';q=group
 for x in [-1.18,1.18]:
  box(x,1.932,-.248,.183,.218,.165,'Cast',.015);box(x,1.932,-.143,.18,.128,.147,'Brushed',.008)
  for yy in [1.820,2.036]:cyl(q,'Gasket',(x,yy,-.25),up,.066,.014,16)
 for x in [-.78,.78]:
  box(x,1.939,-.192,.145,.088,.20,'Cast',.008);cyl(q,'Pipe',(x,1.977,-.25),up,.032,.54,20)
 group=g
 # Dynamic hygienic ferrules, shutoff tip seals and individual pneumatic connectors on the six dosing valves.
 group=q
 for idx,x in enumerate([-.98,-.59,-.20,.20,.59,.98]):
  cyl(q,'Brushed',(x,2.147,-.02),up,.077,.026,18);cyl(q,'Gasket',(x,2.142,-.02),up,.067,.008,18)
  cyl(q,'Brass',(x,2.165,.018),az,.020,.066,12)
  cyl(q,'Brushed',(x,1.702,-.02),up,.047,.027,20);cyl(q,'Gasket',(x,1.696,-.02),up,.042,.007,20)
  box(x,1.944,.109,.100,.051,.013,'Liner',.006);sign('%02d'%(idx+1),x-.032,1.927,.118,.038,'Badge')
  tube(q,'Cable',[(x,2.165,.083),(x,2.215,.101),(x+.04,2.244,.118),(x+.102,2.21,.118),(x+.102,2.015,.121),(x+.07,1.978,.109)],.010,8,.027)
 group=g
 # Visible stripe marks the fixed dry gantry rather than individual decorative hazard markings.
 nameplate('06   /   VOLUMETRIC FILL',-.49,2.625,-.148,.81)
