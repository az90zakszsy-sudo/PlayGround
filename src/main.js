import * as THREE from 'three';

const canvas=document.querySelector('#world');
const scene=new THREE.Scene();scene.background=new THREE.Color(0xa9d8e8);scene.fog=new THREE.FogExp2(0xa9d8e8,.00225);
const camera=new THREE.PerspectiveCamera(56,innerWidth/innerHeight,.1,1600);
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.04;
const hemi=new THREE.HemisphereLight(0xccecff,0x596a40,1.35);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xffe7c1,3);sun.position.set(-90,130,-70);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-125;sun.shadow.camera.right=125;sun.shadow.camera.top=125;sun.shadow.camera.bottom=-125;sun.shadow.bias=-.0002;sun.shadow.normalBias=.025;scene.add(sun);
const fill=new THREE.DirectionalLight(0xb4dff0,.65);fill.position.set(80,40,90);scene.add(fill);
const sky=new THREE.Mesh(new THREE.SphereGeometry(950,32,20),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{uTime:{value:0},uTop:{value:new THREE.Color(0x4b9fca)},uHorizon:{value:new THREE.Color(0xd1e6df)}},vertexShader:`varying vec3 vDir;void main(){vDir=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`uniform float uTime;uniform vec3 uTop;uniform vec3 uHorizon;varying vec3 vDir;float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}void main(){float h=clamp(vDir.y*.72+.35,0.,1.);vec3 col=mix(uHorizon,uTop,smoothstep(0.,.78,h));float c=noise(vDir.xz*35.+uTime*.001)*.55+noise(vDir.xz*92.)*.3;float cloud=smoothstep(.66,.84,c)*smoothstep(.22,.5,h);col=mix(col,vec3(.94,.97,.92),cloud*.48);gl_FragColor=vec4(col,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }));scene.add(sky);
let seed=73191;function random(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
function terrainHeight(x,z){const r=Math.hypot(x,z),edge=1-smooth(72,99,r);const ridge=11*Math.exp(-(((x+23)/43)**2+((z+13)/47)**2))+17*Math.exp(-(((x-27)/28)**2+((z-20)/35)**2));const folds=2*Math.sin(x*.075+z*.025)*Math.cos(z*.06-x*.018)+1.15*Math.sin(z*.14+x*.08);const inland=4.4+ridge+folds+Math.sin(x*.21)*Math.sin(z*.18);return -2.4+edge*(2.8+Math.max(0,inland-1));}
function groundColor(y,x,z,slope){if(y<.4)return new THREE.Color(.76,.66,.47);if(slope>.55||y>20)return new THREE.Color(.4,.43,.34);if(y<1.3)return new THREE.Color(.78,.69,.51);if(y>13)return new THREE.Color(.35,.43,.3);const v=.035*Math.sin(x*.28+z*.4)*Math.sin(z*.22);return new THREE.Color(.24+v,.4+v,.23+v*.5);}
const segments=190,worldSize=216,half=worldSize/2,positions=[],colors=[],uvs=[],indices=[];
for(let iz=0;iz<=segments;iz++)for(let ix=0;ix<=segments;ix++){const x=-half+worldSize*ix/segments,z=-half+worldSize*iz/segments,y=terrainHeight(x,z);positions.push(x,y,z);uvs.push(ix/segments*8,iz/segments*8);}
for(let iz=0;iz<=segments;iz++)for(let ix=0;ix<=segments;ix++){const i=iz*(segments+1)+ix,x=positions[i*3],y=positions[i*3+1],z=positions[i*3+2],dx=(terrainHeight(x+1,z)-terrainHeight(x-1,z))*.5,dz=(terrainHeight(x,z+1)-terrainHeight(x,z-1))*.5,c=groundColor(y,x,z,Math.hypot(dx,dz));colors.push(c.r,c.g,c.b);if(ix<segments&&iz<segments)indices.push(i,i+segments+1,i+1,i+1,i+segments+1,i+segments+2);}
const terrainGeo=new THREE.BufferGeometry();terrainGeo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));terrainGeo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));terrainGeo.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));terrainGeo.setIndex(indices);terrainGeo.computeVertexNormals();const island=new THREE.Mesh(terrainGeo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.94}));island.receiveShadow=true;scene.add(island);
const waterGeo=new THREE.PlaneGeometry(2200,2200,220,220);
const waterMat=new THREE.ShaderMaterial({uniforms:{uTime:{value:0},uSun:{value:new THREE.Vector3(-.5,.7,-.5)}},vertexShader:`uniform float uTime;varying vec3 vWorld;varying vec3 vNormal;void main(){vec3 p=position;float a=sin(p.x*.048+uTime*.8)*.15+cos(p.y*.052-uTime*.63)*.12+sin((p.x+p.y)*.022+uTime*.35)*.23;p.z+=a;vec4 w=modelMatrix*vec4(p,1.);vWorld=w.xyz;vNormal=normalize(mat3(modelMatrix)*vec3(-.035*cos(p.x*.048+uTime*.8),.035*sin(p.y*.052-uTime*.63),1.));gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:`uniform vec3 uSun;uniform float uTime;varying vec3 vWorld;varying vec3 vNormal;void main(){vec3 n=normalize(vNormal),viewDir=normalize(cameraPosition-vWorld);float fres=pow(1.-max(dot(n,viewDir),0.),3.),sparkle=pow(max(dot(reflect(normalize(uSun),n),viewDir),0.),70.),bands=.5+.5*sin(vWorld.x*.07+vWorld.z*.055+uTime*.8);vec3 col=mix(vec3(.025,.27,.34),vec3(.10,.48,.52),bands*.32+fres*.35);col+=vec3(.78,.82,.68)*sparkle*.48;col=mix(col,vec3(.73,.86,.79),fres*.4);gl_FragColor=vec4(col,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,side:THREE.DoubleSide});const water=new THREE.Mesh(waterGeo,waterMat);water.position.y=-.38;water.frustumCulled=false;scene.add(water);
const mats={bark:new THREE.MeshStandardMaterial({color:0x72513a,roughness:1}),leafA:new THREE.MeshStandardMaterial({color:0x315e3d,roughness:.9}),leafB:new THREE.MeshStandardMaterial({color:0x527746,roughness:.95}),leafC:new THREE.MeshStandardMaterial({color:0x78945a,roughness:1}),palm:new THREE.MeshStandardMaterial({color:0x547d46,roughness:.9,side:THREE.DoubleSide}),rock:new THREE.MeshStandardMaterial({color:0x716f62,roughness:.95}),grass:new THREE.MeshStandardMaterial({color:0x668455,roughness:1}),flower:new THREE.MeshStandardMaterial({color:0xe9c986,roughness:.8})};
const trunkGeo=new THREE.CylinderGeometry(.28,.48,5.2,7),crownGeo=new THREE.IcosahedronGeometry(3.4,1),palmTrunkGeo=new THREE.CylinderGeometry(.12,.32,7,7),leafGeo=new THREE.ConeGeometry(.54,5.8,4,1),rockGeo=new THREE.DodecahedronGeometry(1,1);leafGeo.rotateX(Math.PI/2);
function addTree(x,z,kind='broadleaf',scale=1){const y=terrainHeight(x,z);if(y<.3)return;const group=new THREE.Group();group.position.set(x,y,z);group.scale.setScalar(scale);group.rotation.y=random()*6.28;if(kind==='palm'){const trunk=new THREE.Mesh(palmTrunkGeo,mats.bark);trunk.position.y=3.3;trunk.rotation.z=-.11;trunk.castShadow=true;group.add(trunk);for(let i=0;i<8;i++){const leaf=new THREE.Mesh(leafGeo,i%3===0?mats.leafC:mats.palm);leaf.position.set(0,6.35,0);leaf.rotation.y=i*Math.PI/4;leaf.rotation.x=.22+(i%2)*.12;leaf.castShadow=true;group.add(leaf);}}else{const t=new THREE.Mesh(trunkGeo,mats.bark);t.position.y=2.4;t.castShadow=true;group.add(t);const crown=new THREE.Mesh(crownGeo,[mats.leafA,mats.leafB,mats.leafC][Math.floor(random()*3)]);crown.position.y=6.1;crown.scale.set(.9+random()*.35,.82+random()*.4,.85+random()*.3);crown.castShadow=true;group.add(crown);for(let j=0;j<2;j++){const c=new THREE.Mesh(crownGeo,j?mats.leafA:mats.leafB);c.position.set((random()-.5)*2.3,5.3+random()*1.3,(random()-.5)*2.3);c.scale.set(.65,.65,.7);c.castShadow=true;group.add(c);}}scene.add(group);}

// A pale footpath winds through the island's low green interior.
const pathPoints=[];for(let i=0;i<=100;i++){const t=i/100, x=5+72*t, z=10*Math.sin(t*2.15)-7*Math.sin(t*5.1);pathPoints.push(new THREE.Vector3(x,terrainHeight(x,z)+.09,z));}
const pathCurve=new THREE.CatmullRomCurve3(pathPoints);const pathVertices=[],pathIndices=[];const pathSteps=280;
for(let i=0;i<=pathSteps;i++){const t=i/pathSteps,p=pathCurve.getPoint(t),tan=pathCurve.getTangent(t),side=new THREE.Vector3(-tan.z,0,tan.x).normalize(),w=.9+Math.sin(t*16)*.14;pathVertices.push(p.x-side.x*w,p.y,p.z-side.z*w,p.x+side.x*w,p.y,p.z+side.z*w);if(i<pathSteps){const n=i*2;pathIndices.push(n,n+2,n+1,n+1,n+2,n+3);}}
const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.Float32BufferAttribute(pathVertices,3));pg.setIndex(pathIndices);pg.computeVertexNormals();const path=new THREE.Mesh(pg,new THREE.MeshStandardMaterial({color:0x98896b,roughness:1,side:THREE.DoubleSide}));path.receiveShadow=true;scene.add(path);

// Irregular woodland clusters and open grassy glades.
for(let i=0;i<185;i++){
  const a=random()*Math.PI*2,r=17+random()*66,x=Math.cos(a)*r,z=Math.sin(a)*r,y=terrainHeight(x,z);
  const nearTrail=Math.abs(z-(10*Math.sin((x-5)/72*2.15)-7*Math.sin((x-5)/72*5.1)))<4.3;
  if(y>1.1&&!nearTrail&&!(x<8&&x>-16&&z<10&&z>-14))addTree(x,z,r>67&&random()<.52?'palm':'broadleaf',.72+random()*.74);
}
// Clusters of volcanic stone along the paths and tide line.
for(let i=0;i<84;i++){
  const a=random()*Math.PI*2,r=13+random()*80,x=Math.cos(a)*r,z=Math.sin(a)*r,y=terrainHeight(x,z);if(y<-.1)continue;
  const rock=new THREE.Mesh(rockGeo,mats.rock);const s=.35+random()*1.55;rock.position.set(x,y+s*.35,z);rock.scale.set(s*(.8+random()*.8),s*(.45+random()*.8),s);rock.rotation.set(random()*.35,random()*6,random()*.35);rock.castShadow=true;rock.receiveShadow=true;scene.add(rock);
}
// Thousands of small blades of island grass, instanced for a light footprint.
const bladeGeo=new THREE.ConeGeometry(.11,.8,3);const grassField=new THREE.InstancedMesh(bladeGeo,mats.grass,1450);grassField.receiveShadow=true;
const dummy=new THREE.Object3D();let placed=0;
for(let tries=0;tries<4200&&placed<1450;tries++){
  const x=(random()-.5)*175,z=(random()-.5)*175,y=terrainHeight(x,z),r=Math.hypot(x,z);if(y<1.3||y>14||r<13||random()<.22)continue;
  dummy.position.set(x,y+.33,z);dummy.rotation.set((random()-.5)*.2,random()*6,(random()-.5)*.2);const s=.38+random()*.8;dummy.scale.set(s,s,s);dummy.updateMatrix();grassField.setMatrixAt(placed++,dummy.matrix);
}
grassField.count=placed;scene.add(grassField);
// Wildflower scatter, bright little points among the grasses.
const flowerGeo=new THREE.SphereGeometry(.14,6,5);const flowers=new THREE.InstancedMesh(flowerGeo,mats.flower,230);let fi=0;
for(let i=0;i<1000&&fi<230;i++){const x=(random()-.5)*145,z=(random()-.5)*145,y=terrainHeight(x,z);if(y>1.4&&y<12&&Math.hypot(x,z)>13){dummy.position.set(x,y+.25,z);dummy.scale.setScalar(.7+random()*.7);dummy.rotation.set(0,random()*6,0);dummy.updateMatrix();flowers.setMatrixAt(fi++,dummy.matrix);}}
flowers.count=fi;scene.add(flowers);

// A few small finds offer a moment of company without becoming a mission.
const finds=[];
function addFind(x,z,label,kind){const y=terrainHeight(x,z),g=new THREE.Group();g.position.set(x,y,z);
  if(kind==='shell'){const m=new THREE.Mesh(new THREE.SphereGeometry(.42,12,8),new THREE.MeshStandardMaterial({color:0xe6d6b5,roughness:.55}));m.scale.set(1,.55,.72);g.add(m);}
  else{const log=new THREE.Mesh(new THREE.CylinderGeometry(.17,.22,2.4,8),new THREE.MeshStandardMaterial({color:0x806448,roughness:1}));log.rotation.z=Math.PI/2;log.position.y=.18;g.add(log);}
  g.userData.label=label;scene.add(g);finds.push(g);
}
addFind(22,4,'A sun-bleached shell','shell');addFind(-29,27,'A piece of driftwood','wood');addFind(57,-28,'A quiet place to sit','wood');

// Small birds wheel far above the canopy.
const birds=[];const birdMat=new THREE.MeshBasicMaterial({color:0x344c49,side:THREE.DoubleSide});
for(let i=0;i<6;i++){const g=new THREE.Group();const wingGeo=new THREE.BufferGeometry();wingGeo.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,-.55,.11,0,-.17,.03,-.05,0,0,0,.17,.03,-.05,.55,.11,0],3));wingGeo.setIndex([0,1,2,3,4,5]);wingGeo.computeVertexNormals();g.add(new THREE.Mesh(wingGeo,birdMat));g.position.set((random()-.5)*65,30+random()*18,(random()-.5)*70);scene.add(g);birds.push({g,phase:random()*6,speed:.12+random()*.09});}

// Build a small, readable young island wanderer from articulated pieces.
const boy=new THREE.Group();boy.position.set(0,terrainHeight(0,0),0);scene.add(boy);
const skinMat=new THREE.MeshStandardMaterial({color:0xc98764,roughness:.78});
const shirtMat=new THREE.MeshStandardMaterial({color:0x6c9e9a,roughness:.83});
const shortsMat=new THREE.MeshStandardMaterial({color:0x526352,roughness:.92});
const shoeMat=new THREE.MeshStandardMaterial({color:0xe1d8c5,roughness:.7});
const hairMat=new THREE.MeshStandardMaterial({color:0x483a30,roughness:.95});
const backpackMat=new THREE.MeshStandardMaterial({color:0xc38f58,roughness:.9});
const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.42,.64,5,10),shirtMat);torso.position.y=1.46;torso.castShadow=true;boy.add(torso);
const shorts=new THREE.Mesh(new THREE.CylinderGeometry(.38,.38,.42,10),shortsMat);shorts.position.y=.91;shorts.castShadow=true;boy.add(shorts);
const head=new THREE.Mesh(new THREE.SphereGeometry(.34,14,12),skinMat);head.position.set(0,2.32,-.02);head.scale.set(.88,1.08,.92);head.castShadow=true;boy.add(head);
const hair=new THREE.Mesh(new THREE.SphereGeometry(.35,12,9,0,Math.PI*2,0,Math.PI*.56),hairMat);hair.position.set(0,2.48,.015);hair.scale.set(.95,.95,1);boy.add(hair);
const fringe=new THREE.Mesh(new THREE.SphereGeometry(.21,9,7),hairMat);fringe.position.set(-.12,2.52,-.26);fringe.scale.set(1.2,.36,.45);boy.add(fringe);
const eyeMat=new THREE.MeshBasicMaterial({color:0x332a25});for(const x of [-.12,.12]){const eye=new THREE.Mesh(new THREE.SphereGeometry(.027,6,5),eyeMat);eye.position.set(x,2.34,-.317);boy.add(eye);}
const pack=new THREE.Mesh(new THREE.BoxGeometry(.47,.59,.22),backpackMat);pack.position.set(0,1.55,.42);pack.castShadow=true;boy.add(pack);
const limbGeo=new THREE.CapsuleGeometry(.13,.55,4,8);const legGeo=new THREE.CapsuleGeometry(.15,.51,4,8);
const arms=[];for(const side of [-1,1]){const pivot=new THREE.Group();pivot.position.set(side*.47,1.72,0);const arm=new THREE.Mesh(limbGeo,skinMat);arm.position.y=-.39;arm.castShadow=true;pivot.add(arm);const sleeve=new THREE.Mesh(new THREE.CylinderGeometry(.17,.15,.3,8),shirtMat);sleeve.position.y=-.15;pivot.add(sleeve);boy.add(pivot);arms.push(pivot);}
const legs=[];for(const side of [-1,1]){const pivot=new THREE.Group();pivot.position.set(side*.19,.83,0);const leg=new THREE.Mesh(legGeo,skinMat);leg.position.y=-.36;leg.castShadow=true;pivot.add(leg);const shoe=new THREE.Mesh(new THREE.BoxGeometry(.3,.18,.48),shoeMat);shoe.position.set(0,-.69,-.08);shoe.castShadow=true;pivot.add(shoe);boy.add(pivot);legs.push(pivot);}
const shadowDisc=new THREE.Mesh(new THREE.CircleGeometry(.68,24),new THREE.MeshBasicMaterial({color:0x304435,transparent:true,opacity:.23,depthWrite:false}));shadowDisc.rotation.x=-Math.PI/2;shadowDisc.position.y=.025;boy.add(shadowDisc);

const keys=new Set();let started=false,paused=false,elapsed=0,clockAccumulator=0, yaw=0,cameraPitch=.28,cameraDistance=8.5,verticalVelocity=0,onGround=true,walkPhase=0,runHeld=false;
const targetCamera=new THREE.Vector3(),lookTarget=new THREE.Vector3();
const intro=document.querySelector('#intro-card'),hudRight=document.querySelector('.hud-right'),bottomUi=document.querySelector('.bottom-ui'),locationUi=document.querySelector('.location'),pausePanel=document.querySelector('#center-message');
function begin(){if(started)return;started=true;intro.classList.add('hidden');hudRight.classList.add('visible');bottomUi.classList.add('visible');locationUi.classList.add('visible');document.querySelector('#mobile-controls').classList.toggle('active',innerWidth<760);}
document.querySelector('#begin-button').addEventListener('click',begin);
document.querySelector('#pause-button').addEventListener('click',togglePause);
document.querySelector('#resume-button').addEventListener('click',togglePause);
function togglePause(){if(!started)return;paused=!paused;pausePanel.classList.toggle('visible',paused);}
window.addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();keys.add(e.code);if(e.code==='Enter'&&!started)begin();if(e.code==='Escape')togglePause();if(e.code==='Space'&&started&&!paused&&onGround){verticalVelocity=7.2;onGround=false;}if(e.code==='KeyE'&&started)inspectNearby();});
window.addEventListener('keyup',e=>keys.delete(e.code));
let dragging=false,lastPointer={x:0,y:0};canvas.addEventListener('pointerdown',e=>{if(e.button===0){dragging=true;lastPointer={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);}});
canvas.addEventListener('pointermove',e=>{if(!dragging)return;const dx=e.clientX-lastPointer.x,dy=e.clientY-lastPointer.y;lastPointer={x:e.clientX,y:e.clientY};yaw-=dx*.004;cameraPitch=clamp(cameraPitch+dy*.002,-.03,.7);});
canvas.addEventListener('pointerup',()=>dragging=false);canvas.addEventListener('pointercancel',()=>dragging=false);
canvas.addEventListener('wheel',e=>{cameraDistance=clamp(cameraDistance+e.deltaY*.01,5,14);},{passive:true});
let touchMove={x:0,y:0},touchId=null;const pad=document.querySelector('#touch-pad'),knob=document.querySelector('#touch-knob');
pad.addEventListener('pointerdown',e=>{touchId=e.pointerId;pad.setPointerCapture(touchId);moveTouch(e);});
pad.addEventListener('pointermove',e=>{if(e.pointerId===touchId)moveTouch(e);});function moveTouch(e){const r=pad.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),len=Math.max(1,Math.hypot(dx,dy)),amount=Math.min(1,len/(r.width*.37));touchMove={x:dx/len*amount,y:dy/len*amount};knob.style.left=`${50+touchMove.x*36}%`;knob.style.top=`${50+touchMove.y*36}%`;}
function releaseTouch(){touchId=null;touchMove={x:0,y:0};knob.style.left='50%';knob.style.top='50%';}pad.addEventListener('pointerup',releaseTouch);pad.addEventListener('pointercancel',releaseTouch);
document.querySelector('#jump-button').addEventListener('pointerdown',e=>{e.preventDefault();if(onGround){verticalVelocity=7.2;onGround=false;}});
document.querySelector('#run-button').addEventListener('pointerdown',()=>runHeld=true);['pointerup','pointercancel','pointerleave'].forEach(ev=>document.querySelector('#run-button').addEventListener(ev,()=>runHeld=false));

const toast=document.createElement('div');toast.className='game-toast';toast.innerHTML='<span></span><b></b>';document.querySelector('#game').append(toast);let toastTimer=0;
function showToast(title,detail=''){toast.querySelector('span').textContent=title;toast.querySelector('b').textContent=detail;toast.classList.add('show');toastTimer=2.8;}
function inspectNearby(){let closest=null,d=4;for(const item of finds){const dist=boy.position.distanceTo(item.position);if(dist<d){d=dist;closest=item;}}if(closest)showToast(closest.userData.label,'A small thing, worth noticing.');else showToast('The island is listening','Nothing to hurry toward.');}
document.querySelector('#sound-button').addEventListener('click',toggleSound);
let audioContext=null,ambience=null,soundOn=false;
function toggleSound(){if(!audioContext){audioContext=new (window.AudioContext||window.webkitAudioContext)();const buffer=audioContext.createBuffer(1,audioContext.sampleRate*3,audioContext.sampleRate),data=buffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*.08;const source=audioContext.createBufferSource();source.buffer=buffer;source.loop=true;const filter=audioContext.createBiquadFilter();filter.type='lowpass';filter.frequency.value=430;const gain=audioContext.createGain();gain.gain.value=0;source.connect(filter);filter.connect(gain);gain.connect(audioContext.destination);source.start();ambience={gain,source};}
  soundOn=!soundOn;ambience.gain.gain.setTargetAtTime(soundOn?.18:0,audioContext.currentTime,.45);document.querySelector('#sound-button').classList.toggle('sound-on',soundOn);}

const weatherLabel=document.querySelector('#weather-label'),weatherIcon=document.querySelector('.weather-icon');let weather='CLEAR SKIES',weatherTimer=0,rainOn=false;
const rainCount=750,rainPositions=new Float32Array(rainCount*3),rainGeo=new THREE.BufferGeometry();for(let i=0;i<rainCount;i++){rainPositions[i*3]=(random()-.5)*150;rainPositions[i*3+1]=random()*55;rainPositions[i*3+2]=(random()-.5)*150;}rainGeo.setAttribute('position',new THREE.BufferAttribute(rainPositions,3));const rain=new THREE.Points(rainGeo,new THREE.PointsMaterial({color:0xd5e3e4,size:.12,transparent:true,opacity:.45,depthWrite:false}));rain.visible=false;scene.add(rain);
function setWeather(type){weather=type;weatherLabel.textContent=type;weatherIcon.textContent=type==='CLEAR SKIES'?'☀':type==='SEA MIST'?'☁':'⋰';rainOn=type==='PASSING RAIN';rain.visible=rainOn;const fogColor=type==='SEA MIST'?0xbacbc6:type==='PASSING RAIN'?0x718e9a:0xa9d8e8;scene.fog.color.setHex(fogColor);sky.material.uniforms.uHorizon.value.setHex(type==='CLEAR SKIES'?0xd1e6df:0xa9b9b8);sky.material.uniforms.uTop.value.setHex(type==='PASSING RAIN'?0x526f84:0x76a9be);}

const mapCanvas=document.querySelector('#map'),mapCtx=mapCanvas.getContext('2d');
function drawMap(){const c=mapCtx,w=mapCanvas.width,h=mapCanvas.height;c.clearRect(0,0,w,h);const cx=w/2,cy=h/2,R=67;c.fillStyle='#173d42';c.fillRect(0,0,w,h);c.beginPath();c.arc(cx,cy,R,0,Math.PI*2);c.fillStyle='#82926f';c.fill();c.save();c.beginPath();c.arc(cx,cy,R,0,Math.PI*2);c.clip();for(let k=0;k<5;k++){c.beginPath();c.ellipse(cx+6,cy-4,42-k*7,29-k*5,-.55,0,Math.PI*2);c.strokeStyle='rgba(224,218,174,.18)';c.lineWidth=1;c.stroke();}c.beginPath();for(let i=0;i<100;i++){const t=i/99,x=5+72*t,z=10*Math.sin(t*2.15)-7*Math.sin(t*5.1),px=cx+x*.66,py=cy+z*.66;i===0?c.moveTo(px,py):c.lineTo(px,py);}c.strokeStyle='#c8b78e';c.lineWidth=2;c.stroke();for(let i=0;i<76;i++){const a=i*2.399,r=17+(i*37%6600)/100,x=Math.cos(a)*r,z=Math.sin(a)*r;c.fillStyle='rgba(28,73,48,.58)';c.beginPath();c.arc(cx+x*.66,cy+z*.66,1.4,0,6.28);c.fill();}c.restore();c.strokeStyle='#e0d4ae';c.lineWidth=1.5;c.beginPath();c.arc(cx,cy,R,0,6.28);c.stroke();const px=cx+boy.position.x*.66,py=cy+boy.position.z*.66;c.fillStyle='#ffe9b0';c.shadowColor='#fff1be';c.shadowBlur=9;c.beginPath();c.arc(px,py,3.5,0,6.28);c.fill();c.shadowBlur=0;document.querySelector('#map-coords').textContent=`${Math.abs(boy.position.x).toFixed(0)}° ${boy.position.x<0?'W':'E'} ${Math.abs(boy.position.z).toFixed(0)}° ${boy.position.z<0?'N':'S'}`;}
drawMap();
let locationTimer=0;function updateLocation(){const x=boy.position.x,z=boy.position.z,r=Math.hypot(x,z);let name=r>68?'The Outer Shore':x>16&&z>2?'Fernwood Rise':x<-18&&z>8?'Driftwood Cove':z<-20?'Tideglass Bay':x>5&&x<45&&z<4?'The Old Footpath':'The Heartland';document.querySelector('#location-name').textContent=name;}

function animateBirds(dt){for(const b of birds){b.phase+=dt*b.speed;b.g.position.x+=Math.sin(b.phase)*dt*1.5;b.g.position.z+=Math.cos(b.phase*.7)*dt*1.2;b.g.position.y+=Math.sin(b.phase*2)*dt*.18;b.g.rotation.y=Math.atan2(Math.cos(b.phase*.7),Math.sin(b.phase));}}
let last=performance.now();
function frame(now){requestAnimationFrame(frame);const dt=Math.min((now-last)/1000,.05);last=now;if(!paused){elapsed+=started?dt:dt*.18;clockAccumulator+=dt;}
  const gameMinutes=(582+Math.floor(elapsed*4))%(24*60),hh=String(Math.floor(gameMinutes/60)).padStart(2,'0'),mm=String(gameMinutes%60).padStart(2,'0');document.querySelector('#clock').textContent=`${hh}:${mm}`;
  const phase=(gameMinutes/1440)*Math.PI*2-.5*Math.PI,sunY=Math.sin(phase),sunX=Math.cos(phase);sun.position.set(-sunX*115,Math.max(-20,sunY*145),-sunY*75);sun.intensity=clamp((sunY+.12)*2.3,.12,3.1);hemi.intensity=clamp(.42+sunY*.85,.28,1.45);fill.intensity=clamp(.25+sunY*.34,.15,.65);const top=sunY<-.05?0x182c49:sunY<.35?0xe39b76:0x4b9fca;sky.material.uniforms.uTop.value.lerp(new THREE.Color(top),.018);sky.material.uniforms.uTime.value=elapsed;waterMat.uniforms.uTime.value=elapsed;waterMat.uniforms.uSun.value.set(-sunX,Math.max(.1,sunY),-sunY).normalize();
  if(started&&!paused){const forward=(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-touchMove.y;const side=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0)+touchMove.x;const rawLen=Math.hypot(forward,side),run=keys.has('ShiftLeft')||keys.has('ShiftRight')||runHeld,speed=run?8.4:4.9;let dx=0,dz=0;if(rawLen>.08){const f=forward/rawLen,s=side/rawLen;dx=(Math.sin(yaw)*f+Math.cos(yaw)*s)*speed*dt;dz=(-Math.cos(yaw)*f+Math.sin(yaw)*s)*speed*dt;const nx=boy.position.x+dx,nz=boy.position.z+dz;if(Math.hypot(nx,nz)<96&&terrainHeight(nx,nz)>-.45){boy.position.x=nx;boy.position.z=nz;}boy.rotation.y=Math.atan2(-dx,-dz);walkPhase+=dt*(run?13:8);}
    const ground=terrainHeight(boy.position.x,boy.position.z);if(!onGround){verticalVelocity-=18*dt;boy.position.y+=verticalVelocity*dt;if(boy.position.y<=ground){boy.position.y=ground;verticalVelocity=0;onGround=true;}}else boy.position.y=THREE.MathUtils.damp(boy.position.y,ground,10,dt);
    const moving=rawLen>.08,amp=moving?(run?.82:.52):.04;legs[0].rotation.x=Math.sin(walkPhase)*amp;legs[1].rotation.x=-Math.sin(walkPhase)*amp;arms[0].rotation.x=-Math.sin(walkPhase)*amp*.8;arms[1].rotation.x=Math.sin(walkPhase)*amp*.8;torso.position.y=1.46+(moving&&onGround?Math.abs(Math.sin(walkPhase*2))*.045:Math.sin(elapsed*1.1)*.012);head.rotation.z=moving?Math.sin(walkPhase)*.035:Math.sin(elapsed*.7)*.015;
    if(toastTimer>0){toastTimer-=dt;if(toastTimer<=0)toast.classList.remove('show');}
    locationTimer+=dt;if(locationTimer>2){locationTimer=0;updateLocation();drawMap();}
    weatherTimer+=dt;if(weatherTimer>105){weatherTimer=0;setWeather(weather==='CLEAR SKIES'?'SEA MIST':weather==='SEA MIST'?'PASSING RAIN':'CLEAR SKIES');}
    animateBirds(dt);
    if(rainOn){const p=rainGeo.attributes.position.array;for(let i=0;i<rainCount;i++){p[i*3+1]-=dt*24;if(p[i*3+1]<0){p[i*3+1]=45+random()*12;p[i*3]=boy.position.x+(random()-.5)*90;p[i*3+2]=boy.position.z+(random()-.5)*90;}}rainGeo.attributes.position.needsUpdate=true;rain.position.set(boy.position.x,0,boy.position.z);}
  }
  const cameraHeight=Math.sin(cameraPitch)*cameraDistance+3.1,flat=Math.cos(cameraPitch)*cameraDistance;targetCamera.set(boy.position.x+Math.sin(yaw)*flat,boy.position.y+cameraHeight,boy.position.z+Math.cos(yaw)*flat);camera.position.lerp(targetCamera,1-Math.exp(-5.5*dt));lookTarget.set(boy.position.x,boy.position.y+1.55,boy.position.z);camera.lookAt(lookTarget);document.querySelector('#compass-needle').style.transform=`rotate(${yaw}rad)`;
  if(started&&!paused){let closest=4;for(const item of finds)closest=Math.min(closest,boy.position.distanceTo(item.position));canvas.style.cursor=closest<4?'pointer':'grab';}renderer.render(scene,camera);
}
requestAnimationFrame(frame);
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));document.querySelector('#mobile-controls').classList.toggle('active',started&&innerWidth<760);});
setTimeout(()=>document.querySelector('#loading').classList.add('done'),700);

