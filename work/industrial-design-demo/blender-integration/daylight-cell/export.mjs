// node export.mjs <public/models directory> <Blender modules.glb> [uncompressed hall review.glb] [--hall-only]
import {NodeIO,PropertyType} from '@gltf-transform/core';
import {ALL_EXTENSIONS,EXTMeshoptCompression} from '@gltf-transform/extensions';
import {copyToDocument,weld,simplifyPrimitive,dedup,prune,unpartition} from '@gltf-transform/functions';
import {MeshoptEncoder,MeshoptSimplifier} from 'meshoptimizer';
import {mkdir} from 'node:fs/promises';import path from 'node:path';
await Promise.all([MeshoptEncoder.ready,MeshoptSimplifier.ready]);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder});
const args=process.argv.slice(2),[models,kitPath,detailPath]=args.filter(arg=>arg!=='--hall-only'),kit=await io.read(kitPath),dest=path.join(models,'factory-daylight');await mkdir(dest,{recursive:true});
const roomParts=/^(Shipping door|Shutter ribs|Loading shutter|Dock identifier|Control room rear|Control room side|Control room header|Control room ID|Anchor bolt|Column |Back insulated|Back wall|Clerestory|Window |West wall|LED diffuser|LED linear housing|Luminaire suspension|Overhead service trunk|Compressed air main|Sanitary supply main|Utility hanger|Pipe stanchion|Equipment utility drop|Reinforced floor slab|Sealed epoxy floor|Floor expansion joint|Floor zone label|Walkway boundary|Zone marking|AGV lane dash|Pedestrian route|Side pedestrian route|Wall impact skirting|Cabinet handle|Cabinet indicator|Cabinet service door|Electrical label|Electrical service cabinet|Control desk|Operator display|Operator monitor)/i;
const variants=args.includes('--hall-only')?['hall']:['hall','wash','gas','vision','beverage','filler','secondary','robot','agv','warehouse'];
for(const [code,native] of [...variants.map(code=>[code,false]),...(detailPath?[['hall',true]]:[])]){
 const doc=await io.read(path.join(models,'factory-realistic',code+'.glb')),root=doc.getRoot(),scene=root.listScenes()[0];
 if(code==='hall')for(const n of scene.listChildren())if(roomParts.test(n.getName()))n.dispose();
 // Retire the generic enclosure pieces replaced by the new open process skids.
 for(const n of root.listNodes()){const host=n.getParentNode();if(!['Asset_wash','Asset_filler'].includes(host?.getName()))continue;if(/^(Crown fascia|Rinse fascia|Rinser chassis|Rinser top|Filler fascia|Rinser access door|Filler access door|Vent louvre (wash|filler)|(?:Rinser|Filler) (handle|hinge))/.test(n.getName())&&!n.listChildren().length)n.setMesh(null);}
 for(const n of root.listNodes())if(n.getParentNode()?.getName()==='Asset_wash'&&/^(Centrifugal pump volute|TEFC motor|Pump outlet|Pump soleplate|Safety door pull)(?:\.\d+)?$/.test(n.getName()))n.setMesh(null);
 const replaced={
  gas:/^(Analyzer cabinet|Centrifugal pump volute|Cooling fin|Crown fascia|Dial rating|Door vertical edge|Gauge dial|Gauge needle|Guard extrusion|Guard header|Leak tester |Lower cross-member|Pneumatic actuator|Pneumatic loop|Polycarbonate safety door|Pressure gauge bezel|Pump outlet|Pump soleplate|Safety door pull|Safety hinge|Stainless square tube|TEFC motor|Test fascia|Vent louvre)/,
  vision:/^(Folded optical hood|Optical base |Optical glass|Optical label|Lower cross-member|Stainless square tube|Vent louvre)/,
  secondary:/^(Folded optical hood|Optical base |Optical glass|Optical label|Lower cross-member|Stainless square tube|Vent louvre)/,
  beverage:/^(Butterfly valve|Centrifugal pump volute|CIP supply|Cooling fin|Dished sanitary vessel|Inspection manway|Manway retaining arm|Pump outlet|Pump soleplate|Sanitary skid|Sight tube|Tank discharge|Tank foot|Tank interconnect|Tank leg|TEFC motor|Valve handle|Vessel badge|Vessel weld band)/,
  robot:/^(Foundation stud|Robot controller|Robot mounting plate|Robot pedestal)/,
  agv:/^(AGV name|AMR chassis|AMR service shell|Lift top module|Shock absorbing bumper|Status strip)/,
  warehouse:/^(Deck sheet|Diagonal rack brace|Rack channel|Rack load beam|Rack perforation|Shelf ID|Upright base)/,
 };
 for(const n of root.listNodes()){
  const host=n.getParentNode()?.getName(),matcher=replaced[host?.replace(/^Asset_/,'')];
  const replacedCargo=!native&&['Asset_agv','Asset_warehouse'].includes(host)&&/^(Barcode|Carton seam|Packing tape|Shipping carton|Traceability label)/.test(n.getName());
  if((matcher?.test(n.getName())||replacedCargo)&&n.getMesh()&&!n.listChildren().length)n.dispose();
 }
 const station=group=>group==='fillerStroke'?'filler':group==='washDetail'?'wash':group.startsWith('vessel')?'beverage':group;
 const parts=kit.getRoot().listScenes()[0].listChildren().filter(n=>{const group=n.getName().split('__')[1];return (native||!['washDetail','Roof'].includes(group))&&(code==='hall'||station(group)===code);});
 const map=copyToDocument(doc,kit,parts);
 for(const n of parts){
  const group=n.getName().split('__')[1],room=['Room','Roof'].includes(group),target=room?scene:root.listNodes().find(x=>x.getName()===(group==='fillerStroke'?'Motion_filler':'Asset_'+station(group))),obj=map.get(n);
  if(!target)throw new Error('Missing install point '+group+' in '+code);
  if(!room)obj.setExtras({webDevice:station(group)});
  if(group.startsWith('vessel'))obj.setName('Dished sanitary vessel daylight '+group.at(-1));
  target.addChild(obj);
 }
 // Neutral stainless finishes: dark belts and optical masks retain their contrast.
 const colors={steel:[.36,.42,.44,.58,.38],frame:[.09,.12,.13,.52,.43],shell:[.74,.79,.78,.22,.35],polished:[.72,.79,.8,.82,.24],glass:[.32,.51,.52,.1,.18]};
 for(const mat of root.listMaterials()){const p=colors[mat.getName().split('.')[1]];if(p)mat.setBaseColorFactor([...p.slice(0,3),mat.getBaseColorFactor()[3]]).setMetallicFactor(p[3]).setRoughnessFactor(p[4]);}
 const detailed=new Set(native?root.listNodes().filter(n=>n.getName().startsWith('CELL__wash')).map(n=>n.getMesh()):[]);
 const precision=new Set(root.listNodes().filter(n=>/^CELL__(?!(Room|Roof)__)/.test(n.getName())).map(n=>n.getMesh()));
 const floor=root.listNodes().find(n=>n.getName()==='CELL__Room__Epoxy')?.getMesh();
 await doc.transform(weld());for(const mesh of root.listMeshes())if(!detailed.has(mesh)&&mesh!==floor)for(const prim of mesh.listPrimitives())if(prim.getMode()===4&&prim.getIndices()?.getCount()>240)simplifyPrimitive(prim,{simplifier:MeshoptSimplifier,ratio:code==='hall'?.26:.6,error:precision.has(mesh)?(code==='hall'?.001:.00042):code==='hall'?.012:.003,lockBorder:false});
 await doc.transform(prune({propertyTypes:[PropertyType.ACCESSOR,PropertyType.MESH,PropertyType.MATERIAL,PropertyType.TEXTURE],keepExtras:true}),dedup({propertyTypes:[PropertyType.ACCESSOR,PropertyType.MESH]}),unpartition());if(!native)doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.QUANTIZE});await io.write(native?detailPath:path.join(dest,code+'.glb'),doc);console.log(native?'Blender review':code,'ready');
}
