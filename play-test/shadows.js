// real shadows, cheaper and without a flicker. Loaded after looks.js, which asks A.SHADOWS.due(scene,camera) before every picture.
// The sun's shadow picture stays put in steps of about 4 m instead of sliding along with you: edges of shadows no longer crawl when you walk, and it is drawn anew only
// when something near you that throws a shadow has moved, when you enter the next step, or twice a second to be safe. Parts smaller than half a metre from the middle throw none.
(function(A){'use strict';
const S=A.SHADOWS={small:.5,reach:110,calm:0,drawn:0,asked:0,off:0};let list=[],age=1e9,kids=-1,home=null,n=0;
function look(scene){list=[];age=0;kids=scene.children.length;home=scene;scene.traverse(o=>{if(!o.isMesh||!o.castShadow)return;if(!o.isInstancedMesh){const g=o.geometry;if(!g.boundingSphere)g.computeBoundingSphere();const e=o.matrixWorld.elements,k=Math.hypot(e[0],e[1],e[2])||1;if(g.boundingSphere.radius*k<S.small){o.castShadow=false;o.userData.noSh=1;S.off++;return}}list.push({o,m:null,v:-1})})}
// did anything near that throws a shadow move since the last picture?
function moved(cam){let y=false;const e=cam.matrixWorld.elements;for(const q of list){const o=q.o;if(o.isInstancedMesh){const v=o.instanceMatrix.version;if(v!==q.v){if(q.v>=0)y=true;q.v=v}continue}
 const w=o.matrixWorld.elements,m=q.m||(q.m=new Float32Array(6));if(Math.abs(w[12]-e[12])>S.reach||Math.abs(w[14]-e[14])>S.reach)continue;
 if(Math.abs(w[12]-m[0])>.002||Math.abs(w[13]-m[1])>.002||Math.abs(w[14]-m[2])>.002||Math.abs(w[0]-m[3])>.0005||Math.abs(w[2]-m[4])>.0005||Math.abs(w[5]-m[5])>.0005){y=true;m[0]=w[12];m[1]=w[13];m[2]=w[14];m[3]=w[0];m[4]=w[2];m[5]=w[5]}}return y}
const r=new THREE.Vector3(),u=new THREE.Vector3(),d=new THREE.Vector3(),p=new THREE.Vector3(),UP=new THREE.Vector3(0,1,0);let sun=null,cell='';
function snap(){if(!sun||!sun.shadow)return'';const o=sun.shadow.camera,px=(o.right-o.left)/sun.shadow.mapSize.x,st=px*Math.max(1,Math.round(4/px));d.subVectors(sun.position,sun.target.position);const L=d.length();if(!(L>0))return'';
 p.copy(d).divideScalar(L);r.crossVectors(UP,p).normalize();u.crossVectors(p,r);const t=sun.target.position,a=Math.round(t.dot(r)/st),b=Math.round(t.dot(u)/st),e=Math.round(t.dot(p)/4);
 t.set(0,0,0).addScaledVector(r,a*st).addScaledVector(u,b*st).addScaledVector(p,e*4);sun.position.copy(t).add(d);sun.target.updateMatrixWorld();sun.updateMatrixWorld();return[a,b,e,px.toFixed(4),(p.x*500)|0,(p.y*500)|0].join()}
S.due=(scene,cam)=>{if(scene!==home||++age>90||scene.children.length!==kids){look(scene);sun=null;scene.traverse(o=>{if(o.isDirectionalLight&&o.castShadow)sun=o});n=0}
 S.asked++;const k=snap(),m=moved(cam);if(m)S.calm=0;else S.calm++;const y=m||S.calm<2||k!==cell||n++%30===0||!k;cell=k;if(y)S.drawn++;return y};
})(window.AH);
