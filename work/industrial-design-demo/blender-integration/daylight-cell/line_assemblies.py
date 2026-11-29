"""Process stations in installation coordinates; original actuators, cameras and product pivots stay addressable."""
Y=(0,1,0);Z=(0,0,1);X=(1,0,0)
def bolt(g,x,y,z,axis=Y,r=.014):
 cyl(g,'Pipe',(x,y,z),axis,r,.012,6)
def cabinet(g,x,y,z,w,h,d):
 box(x,y,z,w,h,d,'Cast',.029)
 box(x,y+.012,z+d/2+.010,w-.038,h-.052,.033,'Enamel',.013)
 box(x+w*.31,y+.035,z+d/2+.041,.029,h*.22,.026,'Liner',.006)
 for side in [-1,1]:box(x-w*.435,y+side*h*.29,z+d/2+.029,.033,.068,.025,'Brushed',.004)
 for j in range(6):box(x-w*.23+j*w*.078,y-h*.33,z+d/2+.028,w*.049,.021,.009,'Gasket',.003)
def skid(g,w,d,z=0):
 for dz in [-d/2,d/2]:box(0,.27,z+dz,w,.12,.094,'Brushed',.010)
 for x in [-w/2+.047,w/2-.047]:
  box(x,.27,z,.093,.12,d,'Brushed',.009)
  for dz in [-d/2,d/2]:
   box(x,.55,z+dz,.073,.63,.075,'Brushed',.010)
   cyl(g,'Liner',(x,0,z+dz),Y,.085,.027);cyl(g,'Pipe',(x,.028,z+dz),Y,.024,.225,10)
   bolt(g,x+.052,.031,z+dz)
def inspection_frame(g,w,label):
 skid(g,w,1.06);cabinet(g,0,.55,-.37,w*.71,.53,.35)
 for x in [-w/2+.05,w/2-.05]:box(x,.78,.13,.101,.23,.97,'Brushed',.011)
 box(0,.733,.39,w-.10,.082,.15,'Brushed',.008)
 for x in [-w*.44,w*.44]:bolt(g,x,.739,.472,Z)
 nameplate(label,-w*.45,.747,.479,.59)
def test_press(g):
 inspection_frame(g,2.27,'G02   /   LEAK TEST')
 for x in [-1.09,1.09]:
  for z in [-.62,.62]:
   box(x,1.62,z,.069,1.43,.075,'Brushed',.009)
   box(x,1.0,z,.126,.048,.15,'Cast',.006)
  box(x,2.32,0,.084,.092,1.32,'Brushed',.008)
 for z in [-.62,.62]:box(0,2.32,z,2.24,.099,.082,'Brushed',.009)
 box(0,2.31,0,2.18,.125,.39,'Brushed',.019)
 box(0,2.245,.215,2.04,.032,.065,'Gasket',.005)
 # Three independent guided pneumatic cylinders above the original moving sealing bells.
 for x in [-.62,0,.62]:
  cyl(g,'Cast',(x,1.88,0),Y,.096,.31);cyl(g,'Pipe',(x,1.855,0),Y,.073,.037)
  for dx in [-.086,.086]:
   cyl(g,'Pipe',(x+dx,1.83,.073),Y,.012,.404,10);bolt(g,x+dx,2.236,.073)
  box(x,2.19,0,.24,.067,.229,'Brushed',.013)
  tube(g,'Cable',[(x+.052,2.09,-.09),(x+.052,2.09,-.31),(x+.052,2.31,-.38),(x+.052,2.42,-.61)],.019,bend=.07,k=10)
  box(x,.947,-.28,.16,.041,.10,'Gasket',.009)
 # Retain the existing controller and feedback manifold; replace its old pump with filtered air rails.
 box(0,2.42,-.63,1.8,.061,.10,'Liner',.008)
 for x in [-.84,-.59,-.34]:
  cyl(g,'Brass',(x,.50,.49),Z,.042,.08);cyl(g,'DarkGlass',(x,.55,.57),Y,.048,.165)
  cyl(g,'Pipe',(x,.69,.57),Y,.053,.041);tube(g,'Pipe',[(x,.58,.43),(x,.58,.21),(x,.74,.18)],.017,k=8)

def optical(g,filled):
 w=1.77;inspection_frame(g,w,'Q06   /   FILLED' if filled else 'Q03   /   EMPTY')
 # Open front; dark rear baffles and angled side fins shield the lenses without hiding the bottle.
 for x in [-.83,.83]:
  for z in [-.57,.54]:box(x,1.548,z,.060,1.34,.073,'Brushed',.008)
  box(x,2.19,0,.075,.082,1.24,'Brushed',.009)
  box(x,1.62,-.37,.044,.79,.36,'Liner',.009)
  for y in [1.26,1.92]:bolt(g,x-.043,y,-.53,Z)
 for z in [-.58,.55]:box(0,2.19,z,1.72,.09,.09,'Brushed',.009)
 box(0,1.64,-.58,1.56,.94,.045,'Liner',.023)
 box(0,2.245,-.16,1.67,.072,.79,'Brushed',.016)
 box(0,1.96,-.52,1.41,.083,.051,'Brushed',.006)
 for x in [-.55,.55]:
  box(x,1.58,-.466,.126,.65,.05,'Graphite',.022)
  box(x,1.58,-.434,.094,.58,.018,'Light',.005)
  tube(g,'Cable',[(x,1.9,-.48),(x,2.15,-.53),(0,2.16,-.53),(0,2.03,-.05)],.013,k=8)
 box(0,1.944,-.045,.27,.094,.24,'Brushed',.012)
 # Pusher mount, receiver and a lined reject chute below the existing moving ram.
 box(.97,1.098,-.52,.37,.077,.208,'Cast',.008)
 for x in [.82,1.11]:bolt(g,x,1.14,-.53)
 box(.99,.87,.57,.38,.061,.39,'Brushed',.014)
 for x in [.81,1.17]:box(x,.923,.57,.038,.078,.39,'Brushed',.007)
 if filled:
  box(0,1.39,-.525,.65,.128,.02,'DarkGlass',.01)
  for x in [-.23,0,.23]:box(x,1.39,-.502,.126,.017,.01,'Light')

def blend_tanks(g):
 # Welded frames, spun dished ends and process pipework, separate from the driven agitator.
 box(0,.12,0,3.65,.16,1.88,'Cast',.028)
 box(0,.211,0,3.60,.04,1.83,'Brushed',.012)
 for index,x in enumerate([-.89,.89]):
  spun('vessel'+str(index),'Brushed',(x,0,0),Y,[(.46,.09),(.48,.27),(.53,.49),(.60,.62),(.72,.71),(.80,.735),(2.22,.735),(2.31,.71),(2.41,.61),(2.49,.47),(2.54,.25),(2.55,.12)],40)
  for y in [.785,2.245]:spun(g,'Pipe',(x,y,0),Y,[(0,.731),(.008,.740),(.02,.740),(.027,.731)],36)
  for dx in [-.48,.48]:
   for z in [-.42,.42]:
    cyl(g,'Brushed',(x+dx,.23,z),Y,.066,.59);cyl(g,'Cast',(x+dx,.23,z),Y,.108,.043);bolt(g,x+dx+.077,.273,z)
  # Offset manway and hinge handle leave the agitator motor's footprint clear.
  cyl(g,'Cast',(x,2.399,.234),Y,.23,.117,24);cyl(g,'Pipe',(x,2.514,.234),Y,.208,.04,28)
  tube(g,'Brushed',[(x-.15,2.546,.25),(x-.08,2.646,.25),(x+.08,2.646,.25),(x+.15,2.546,.25)],.023,k=10)
  for j in range(6):
   a=j*math.tau/6;bolt(g,x+.212*math.cos(a),2.557,.234+.212*math.sin(a))
  for y in [.83,2.03]:
   box(x+.265,y,.694,.18,.051,.048,'Brushed',.007)
   tube(g,'Pipe',[(x+.265,y,.672),(x+.265,y,.77)],.029,k=10)
  cyl(g,'DarkGlass',(x+.265,.86,.763),Y,.023,1.14);cyl(g,'Petrol',(x+.265,.90,.77),Y,.016,.60)
  for j in range(11):box(x+.322,.90+j*.106,.762,.050 if j%5==0 else .029,.008,.014,'Brushed')
  tube(g,'Pipe',[(x,.487,0),(x,.341,0),(x,.341,.65),(x,.341,.88),(0,.341,.88)],.041,k=12,bend=.079)
  tube(g,'Pipe',[(x-.19,2.40,-.48),(x-.19,2.72,-.49),(x-.19,2.72,-.80),(0,2.72,-.80)],.032,k=12)
  box(x-.22,1.74,.70,.27,.123,.045,'Brushed',.012)
 stem(g,-.83,.34,.88,.085);stem(g,.76,.34,.88,.085)
 box(0,.277,.63,.52,.05,.42,'Cast',.008)
 flange(g,0,.341,.76,.103);cyl(g,'Cast',(0,.341,.56),Z,.12,.19,20)
 for j in range(6):cyl(g,'Brushed',(0,.341,.56+j*.03),Z,.122,.011,24)

def packing_cell(g):
 box(0,.076,0,1.0,.14,.82,'Cast',.034)
 spun(g,'Brushed',(0,.145,0),Y,[(0,.403),(.025,.418),(.075,.38),(.29,.32),(.32,.325),(.355,.39)],30)
 cyl(g,'Liner',(0,.474,0),Y,.384,.023,24)
 for i in range(8):
  a=i*math.tau/8;bolt(g,.378*math.cos(a),.495,.378*math.sin(a),Y,.023)
 cabinet(g,-.79,.46,-.49,.54,.82,.48)
 tube(g,'Cable',[(-.63,.30,-.25),(-.63,.14,-.15),(-.37,.14,-.15),(-.28,.19,-.15)],.032,k=10)
 nameplate('P07   /   PACK',-.99,.568,-.228,.39)

def carrier(g):
 box(0,.168,0,1.68,.205,1.03,'Liner',.089)
 box(0,.332,0,1.62,.216,.966,'Enamel',.066)
 box(0,.454,0,1.51,.082,.905,'ServiceTeal',.043)
 box(0,.524,0,1.33,.052,.74,'Cast',.025)
 box(0,.555,0,1.23,.025,.675,'Brushed',.016)
 for x in [-.64,.64]:
  for z in [-.49,.49]:
   box(x,.311,z,.22,.105,.028,'Gasket',.011)
   box(x,.32,z*1.028,.155,.027,.015,'Light',.005)
  for z in [-.314,.314]:bolt(g,x,.56,z,Y,.016)
 for j in range(8):box(-.24+j*.063,.353,.489,.035,.066,.009,'Gasket',.005)
 for x in [-.85,.85]:
  box(x,.196,0,.039,.119,.64,'Gasket',.014)
  box(x,.354,0,.027,.071,.34,'DarkGlass',.013)

def storage(g):
 # Formed uprights, replaceable pallet beams and staggered rear bracing at the established slot centers.
 for x in [-1.75,0,1.75]:
  for z in [-.63,.63]:
   box(x,1.92,z,.105,3.74,.108,'RackBlue',.013)
   box(x,1.92,z+(-.048 if z<0 else .048),.053,3.69,.028,'Cast',.008)
   box(x,.041,z,.24,.059,.213,'Cast',.01)
   for dx in [-.073,.073]:bolt(g,x+dx,.071,z)
   for j in range(22):box(x, .278+j*.152,z+.066,.021,.046,.011,'Liner',.003)
  for y in [.4,1.6,2.79]:
   tube(g,'RackBlue',[(x,y,-.6),(x,y+.83,.6)],.022,k=8)
   box(x,y,.013,.066,.063,1.23,'RackBlue',.008)
 for i,y in enumerate([.38,1.54,2.70]):
  for z in [-.63,.63]:box(0,y,z,3.49,.092,.092,'SafetyOchre',.009)
  for k in range(14):box(-1.58+k*.242,y+.061,0,.129,.040,1.17,'Brushed',.006)
  for x in [-.88,.88]:nameplate(('A' if x<0 else 'B')+'  /  '+str(i+1),x-.17,y-.02,.682,.34)
 for x in [-1.75,1.75]:
  box(x,.23,.73,.193,.39,.142,'SafetyOchre',.026)
  for y in [.19,.31]:box(x,y,.807,.147,.035,.012,'Gasket',.004)

for group in ['gas','vision','secondary','beverage','robot','agv','warehouse']:
 if group=='gas':test_press(group)
 elif group in ['vision','secondary']:optical(group,group=='secondary')
 elif group=='beverage':blend_tanks(group)
 elif group=='robot':packing_cell(group)
 elif group=='agv':carrier(group)
 else:storage(group)
 emit_assembly(group)

for group in ['vessel0','vessel1']:emit_assembly(group)
