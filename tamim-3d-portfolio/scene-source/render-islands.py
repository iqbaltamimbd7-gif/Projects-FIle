"""Blender 4.x standalone island master. Run: blender -b -P render-islands.py -- web"""
from pathlib import Path
import sys, ast, json, array, random, math
import bpy
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
from math import sin,cos,pi

directory=Path(__file__).resolve().parent
outdir=directory.parent/'assets'
kind=sys.argv[sys.argv.index('--')+1]
original=(directory/'courtyard-original.py').read_text()
library=original[:original.index('# sea')]
exec(library)
# The procedural geometry tools use metres and the same material palette throughout the archipelago.
for node in ast.parse(original).body:
 if isinstance(node,ast.FunctionDef) and node.name in {'window','planter','tree','cypress','chair','boat','island','label','segment','walkway','deck','gable','stall','pavilion','figure','arch','shutter','shophouse','palm'}:
  exec(compile(ast.Module(body=[node],type_ignores=[]),'<geometry>', 'exec'))

def bench(x,y,angle=0):
 for off in [-.13,.0,.13]:
  box(x-off*sin(angle),y+off*cos(angle),.40,1.4,.11,.10,wood,angle)
 for dx in [-.49,.49]:
  box(x+dx*cos(angle),y+dx*sin(angle),.02,.10,.31,.37,dark,angle)
 box(x-.18*sin(angle),y+.18*cos(angle),.62,1.42,.085,.17,'aa7959',angle)
def lamp(x,y,h=2.25):
 cyl(x,y,.015,.13,.17,dark);cyl(x,y,.18,.053,h,dark,9,.78)
 ball(x,y,.22+h,.18,'f9e9bd',(.87,.87,1.17));cyl(x,y,.35+h,.16,.10,dark,9,.25)
def stem(x,y,h,col='8e7651'):
 cyl(x,y,.07,.065,h,col,9,.76)
def gallery_graph(x,y,z,w,h,palette):
 box(x,y,z,w,.08,h,'e8daba');box(x,y-.052,z+.07,w-.14,.035,h-.14,palette[0])
 for i in range(3):
  box(x-w*.26+i*w*.25,y-.078,z+h*.17,w*.155,.025,h*(.25+.16*i),palette[i+1])
def district(kind):
 if kind=='web':
  # Retain the full metropolitan cluster, including roads and internal pedestrian crossings.
  # The connecting bridge and the graphic district are built after this authored cut point.
  source=original[original.index('# island foundation'):original.index('# Penang-inspired')]
  source=source[:source.index('# delicate water streaks')]+source[source.index('# The waterfront district'):]
  exec(source,globals())
 elif kind=='graphics':
  source=original[original.index("island(.05,-20.30"):original.index('# Place the entire Penang')]
  exec(source,globals())
  for x in [-4.6,-3.15]:
   gallery_graph(x,-24.95,.47,1.05,1.18,['a1b69c','bb7483','537c76','deb16b'])
   for off in [-.36,.36]:beam((x+off,-24.75,.03),(x+off,-24.92,1.72),.047,wood)
  bench(1.9,-24.25);bench(4.2,-24.25)
  for x,y,co in [(-3.22,-23.54,'547f88'),(4.04,-23.63,'bd8260')]:figure(x,y,co)
  # Center and enlarge the whole quarter, including arcades, palms and quay.
  for ob in s.objects:
   ob.location=(ob.location-Vector((.05,-20.30,0)))*1.70
   ob.scale*=1.70
 else:
  exec((directory/'neighborhoods.py').read_text(),globals());globals()['make_'+kind]()

specs={
 'web':dict(target=[0,5.7,1.6],span=62.5,bounds=[-26,-6,26,22.4],socket=[-3.7,-5.72,.10],landmark=[-.7,3.65,5.12],size=[2200,1320]),
 'graphics':dict(target=[0,0,1.6],span=39,bounds=[-13.94,-10.455,13.94,10.455],socket=[-6.375,10.10,.10],landmark=[4.199,5.066,9.35],size=[2000,1200]),
 'print':dict(target=[0,0,1.2],span=22,bounds=[-8,-6,8,6],socket=[0,-5.75,.10],landmark=[0,1,4.10],size=[1800,1080]),
 'photo':dict(target=[0,0,1.5],span=22.7,bounds=[-7.9,-6.1,7.9,6.1],socket=[0,-5.85,.10],landmark=[-.45,1.1,5.3],size=[1800,1080]),
 'packaging':dict(target=[0,0,1.2],span=23,bounds=[-8.2,-6.4,8.2,6.4],socket=[0,-6.15,.10],landmark=[.0,1.1,4.55],size=[1800,1080])
}
district(kind)
spec=specs[kind]
# Studio lighting, with a transparent outside edge and all interior shadows rendered.
s.world=b.data.worlds.new('Sky');s.world.use_nodes=True
sky=s.world.node_tree.nodes['Background'];sky.inputs[0].default_value=(.82,.88,1,1);sky.inputs[1].default_value=.62
b.ops.object.light_add(type='AREA', location=(-10,-14,23));light=b.context.object;light.data.energy=4250;light.data.shape='DISK';light.data.size=9;light.data.color=(1,.88,.68);light.rotation_euler=((Vector((0,0,0))-light.location).to_track_quat('-Z','Y')).to_euler()
b.ops.object.light_add(type='SUN',location=(0,0,10));sun=b.context.object;sun.data.energy=2.1;sun.data.angle=.15;sun.data.color=(1,.91,.77);sun.rotation_euler=(.58,-.52,-.12)
target=Vector(spec['target']);camera_dir=Vector((36,-56.925,40.95))
b.ops.object.camera_add(location=tuple(target+camera_dir));c=b.context.object;c.rotation_euler=(-camera_dir).to_track_quat('-Z','Y').to_euler();c.data.type='ORTHO';c.data.ortho_scale=spec['span'];s.camera=c
s.render.engine='CYCLES';s.cycles.samples=12;s.cycles.use_denoising=False;s.render.resolution_x,s.render.resolution_y=spec['size'];s.render.resolution_percentage=100
s.render.threads_mode='FIXED';s.render.threads=4
s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast'
b.context.view_layer.update()
v=world_to_camera_view(s,c,Vector((0,0,0)))
spec.update(originUV=[v.x,1-v.y],cameraVector=list(camera_dir),aspect=5/3,meshFormat='little-endian float32; 9 floats per vertex: xyz, normal xyz, sRGB rgb; triangles',sprite=kind+'.webp',mesh=kind+'.bin')
(outdir/(kind+'.json')).write_text(json.dumps(spec,indent=2))
out=array.array('f')
for ob in s.objects:
 if ob.type!='MESH':continue
 mesh=ob.data;mesh.calc_loop_triangles();matrix=ob.matrix_world
 normal_matrix=matrix.to_3x3().inverted_safe().transposed();color=mesh.materials[0].name
 rgb=[int(color[i:i+2],16)/255 for i in (0,2,4)]
 for tri in mesh.loop_triangles:
  normal=normal_matrix@mesh.polygons[tri.polygon_index].normal;normal.normalize()
  for vid in tri.vertices:out.extend((*(matrix@mesh.vertices[vid].co),*normal,*rgb))
with (outdir/(kind+'.bin')).open('wb') as f:out.tofile(f)
s.render.film_transparent=True;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA'
s.render.filepath=str(outdir/(kind+'-render.png'));b.ops.render.render(write_still=True)
