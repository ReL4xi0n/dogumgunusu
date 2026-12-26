// Görüntünün tamamı. ciz(D, sn) yalnızca D'ye bakar; hikâye film.js'te.
// 1. geçiş: sahne, karakter ızgarası kadar küçük üç dokuya çizilir (c0 renk+mürekkep, c1 tür+yön+kayma+boy, c2 ışıma).
// 2. geçiş: her hücreye karakter konur, fotoğraf ve çerçevesi eklenir. En üste küçük Dünya gelir.

const HAVUZ = ' .·\'`,:;-~=+°^"!ıi|/\\()1lrtcvxszjnuoaeöüçşğ*<>?7JLYTVXCUOQ03456289AKHNRDSZEGPFbdpqkhwmMW#%&@$'
const DENIZ = '·-~='
const NG = 24 // mürekkep basamağı; her basamakta üç ayrı harf
const NM = 96 // fotoğrafları yazan cümlelerin toplam harf sayısı en çok bu kadar
const YAZI = 'Plex,Menlo,Consolas,monospace'
const ND = 16 // yoldaki durak sayısı en çok bu kadar
const ACIKLIK = .105, KALP = .17, EKSEN = [.0995, .995] // sarmalın açıklığı, sonundaki kalbin boyu ve hafif eğik ekseni; birimi ekran boyu
// Okul haritalarındaki yükselti basamakları: derin deniz, sığ deniz | 0, 200, 500, 1000, 1500, 2000, 3000+ metre
const RAMPA = [[0, '#0d2a4d'], [.098, '#1f5287'], [.182, '#3a7fb5'], [.238, '#6baad3'], [.304, '#7fc0dd'], [.345, '#93cde2'], [.365, '#4f9d55'], [.462, '#a3cb7f'], [.526, '#efe08a'], [.60, '#e9b355'], [.66, '#cc8b4c'], [.71, '#8d5b35'], [.80, '#f5f4f2'], [1, '#ffffff']]
const ZEMIN_RENK = 'vec3(.020,.050,.094)'

const ORTAK = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
#define PI 3.14159265
#define ADA_EN 2.1
#define ADA_BOY 1.
#define L vec3(.3,.55,.15)
uniform float uT,uTik,uYuk,uDolgu,uPasta,uDon,uKarart,uMumIsik;
uniform mat4 uK;uniform vec2 uHucre,uN,uMer,uDuz;uniform vec3 uAc;uniform float uKay;uniform vec4 uKol,uSarmal,uKalp,uDurak[${ND}],uTaban;
uniform sampler2D uRampa;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float bulut(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
vec4 pik(vec2 p,float z){return vec4(p/(uN*uHucre)*2.-1.,z,1);}
#define kose() (vec2(gl_VertexID&1,(gl_VertexID>>1)&1)*2.-1.)
vec3 rampa(float u){return texture(uRampa,vec2(u,.5)).rgb;}
float katRenk(float i){return .375+.42*i/18.;}
vec2 tepe(float i,float a){
  float u=i/18.;
  float dis=.86*(1.+.10*sin(2.*a+.6)+.06*sin(3.*a+2.1)+.035*sin(5.*a+.9)+.02*sin(7.*a+4.));
  float ic=.085*(1.+.25*sin(2.*a+1.7));
  float r=mix(dis,ic,pow(u,.92))+.035*sin(3.*a+u*5.)*sin(PI*u);
  return vec2(.11,.09)*u+r*vec2(cos(a),sin(a)*1.22);
}
float otur(float x){x=clamp(x,0.,1.)-1.;return 1.+2.4*x*x*x+1.4*x*x;} // sonunda hafifçe taşıp oturur
vec2 kat(float i,float a){
  float r=i<6.5?.95:i<12.5?.70:.46;
  vec2 p=mix(tepe(i,a),r*vec2(cos(a),sin(a)),otur(uPasta*1.7-i/18.*.7));
  float c=cos(uDon),s=sin(uDon);return mat2(c,s,-s,c)*p;
}
// Yol: açılmış yörünge. Her yıl bir halka; durakların çevresinde yol genişler, halka büyür. Birimi ekran boyu. (JS'teki yolda() ile aynı formül)
vec4 yolX(float t){ // x, taban, genlik, halka
  float x=uTaban.x*t,b=0.,g=uTaban.y;
  for(int k=0;k<${ND};k++){float u=clamp((t-uDurak[k].x)/uAc.z,-1.,1.),c=.5+.5*cos(PI*u);x+=uDurak[k].y*uAc.z*.5*(u+sin(PI*u)/PI+1.);b+=uDurak[k].z*c;g+=uDurak[k].w*c;}
  float v=clamp((t-uDuz.x)/.25,-1.,1.);x+=uDuz.y*.125*(v+sin(PI*v)/PI+1.); // halkalara dokunmadan uzayan düz yol
  return vec4(x,b,g,uTaban.z*pow(g/uTaban.y,1.35));
}
vec2 yolda(float t){vec4 k=yolX(t);return 2.38*vec2(k.x-uAc.x-k.w*sin(2.*PI*t),k.y+k.z*cos(2.*PI*t));} // 2.38: harita birimi / ekran boyu
// Ay ile Dünya (yan: 1 Ay, -1 Dünya) ortak merkezin iki yanında döner, döndükçe yaklaşır ve hızlanır; sonra iki yana açılır, birer yarım kalp çizip tepesinde tokuşur. xy: yeri, z: öne gelmesi (JS'teki govde() ile aynı formül)
vec3 govde(float t,float yan){
  vec2 p=yolda(t);if(t>=uKol.y)return vec3(p,0);
  float x=yolX(t).x,u=clamp((x-uSarmal.x)/(uSarmal.y-uSarmal.x),0.,1.);
  if(x>uSarmal.y){float w=(x-uSarmal.y)/(uSarmal.z-uSarmal.y),a=PI*(1.-w)-.375*sin(2.*PI*w),s=sin(a);const vec2 E=vec2(${EKSEN});
    return vec3(2.38*(uKalp.xy-vec2(uAc.x,0)+${KALP / 22}*(16.*s*s*s*yan*vec2(E.y,-E.x)+(17.+13.*cos(a)-5.*cos(2.*a)-2.*cos(3.*a)-cos(4.*a))*E)),0);}
  vec2 T=normalize(yolda(t+.002)-yolda(t-.002));float f=2.*PI*uSarmal.w*(1.-sqrt(1.-u)),k=pow(1.-u,.45)*(yan>0.?1.:-smoothstep(0.,.25,u));
  return vec3(p+2.38*(${ACIKLIK}*k*(vec2(T.y,-T.x)*cos(f)-.25*T*sin(f))+uKalp.zw*u*u*u),k*sin(f));
}
float dalga(float s){return 1.3*(1.-exp(-1.9*s));} // birleşmeden s saniye sonra dalganın yarıçapı, ekran boyu
float acik(float t){float p=clamp((1.-uAc.y)*1.9-(1.-t/19.)*.9,0.,1.);return 1.-p*p*(3.-2.*p);} // yol sondan başa sarılır
`
const CIKIS = `layout(location=0) out vec4 c0;layout(location=1) out vec4 c1;layout(location=2) out vec4 c2;
`
const TAM = 'void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}'

const DUNYA = `
uniform sampler2D uDunya,uAda;uniform vec4 uAdaYer;uniform vec2 uBak,uYon;uniform vec3 uGunes;uniform float uAnadolu,uDalga;
float ada(vec2 l,float lod){ // kapaktaki takımada, dünya haritasına binen ayrıntılı yama: .36 kıyı, üstü yükselti, altı kıyıya uzaklık
  vec2 a=vec2(mod(l.x-uAdaYer.x+PI,2.*PI)-PI,l.y-uAdaYer.y)*uAdaYer.z*vec2(cos(uAdaYer.y)/ADA_EN,1./ADA_BOY);
  return max(abs(a.x),abs(a.y))<.5?max(0.,textureLod(uAda,.5+a*vec2(1,-1),lod+log2(400.*uAdaYer.z/163.)).r-uAdaYer.w):0.;
}
float yer(vec2 l,float lod){
  float a=ada(l,lod),k=(.36-a)*1.25;
  return max(textureLod(uDunya,vec2(l.x/(2.*PI)+.5,.5-l.y/PI),lod).r,a>.36?.366+.5*pow((a-.36)*2.,1.2):.352-.115*(1.-exp(-k/.03))-.13*(1.-exp(-k/.13)));
}
vec3 dunya(vec2 q,float lod,out float kara,out float isik,out vec2 ll){
  float z=sqrt(max(0.,1.-dot(q,q))),cs=cos(uBak.y),sn=sin(uBak.y);
  vec3 g=vec3(q.x,q.y*cs+z*sn,z*cs-q.y*sn);
  ll=vec2(uBak.x+atan(g.x,g.z),asin(clamp(g.y,-1.,1.)));
  float u=yer(ll,lod),e=.0062*exp2(lod);
  kara=smoothstep(.345,.365,u);
  float kab=-dot(uYon,vec2(yer(ll+vec2(e,0),lod)-yer(ll-vec2(e,0),lod),yer(ll+vec2(0,e),lod)-yer(ll-vec2(0,e),lod))); // ışık kuzeybatıdan, haritalardaki gibi
  float a=ada(ll,lod); // kapaktaki adalarda gölge yarım, sığ su koyu
  vec3 r=rampa(u)*(a>.36?.92+clamp(kab*2.8,-.34,.10):1.+clamp(kab*mix(1.5,5.,kara),-.45,.6));r=mix(r,vec3(.16,.42,.58),(1.-kara)*smoothstep(.02,.30,a));
  isik=smoothstep(-.3,.6,dot(vec3(q,z),uGunes));
  vec2 d=ll-vec2(.614,.681);d.x=(mod(d.x+PI,2.*PI)-PI)*.777; // 35° D 39° K
  vec2 g1=d/vec2(.120,.052),g2=d/vec2(.20,.11);float an=exp(-dot(g1,g1))*kara*uAnadolu;
  r*=1.-uAnadolu*.76*(1.-exp(-dot(g2,g2)));
  r=mix(r,vec3(1.,.80,.45),an*.62);isik=max(isik,min(1.,an*1.4));
  float m=length(d);
  for(int k=0;k<3;k++){float t=uDalga*1.5-float(k)*.25;if(t>0.&&t<1.)r+=vec3(.97,.94,.85)*exp(-pow(abs(m-t*.42)/.0055,2.))*(1.-t)*min(1.,t*7.)*.9;}
  return r;
}`

const PARCA = {
  // ---- 1. geçiş ----
  zemin: [TAM, CIKIS + `
uniform vec4 uKam;uniform vec3 uPatla;uniform float uOdak,uAg,uPlak;
void main(){
  vec2 q=(gl_FragCoord.xy*uHucre-uMer)/uOdak;
  vec3 r=vec3(.16,.36,.52),e=vec3(0);float m=0.;
  float yz=uKam.y*q.y-uKam.x,yy=uKam.x*q.y+uKam.y; // ışının haritaya değdiği yer
  if(yz<-.02){
    float t=(uKam.w+uKam.x*uKam.z)/-yz;vec2 w=vec2(q.x*t,yy*t-uKam.y*uKam.z);
    float c=cos(uDon),n=sin(uDon);vec2 d=mat2(c,-n,n,c)*w+vec2(uAc.x*2.38,0),z=d-2.38*uPatla.xy;
    float s=uPatla.z,ka=0.,l=length(z)/2.38;if(s>-3.&&s<0.)ka=sin(2.*atan(z.y,z.x)+24.*l+35.6*sqrt(-s))*exp(-2.6*l)*smoothstep(0.,.12,l)*pow(1.+s/3.,2.);else if(s<3.4){float x=l-dalga(s);ka=sin(x*26.)*exp(-14.*x*x-.9*s);}
    d+=z/(l*2.38+1e-4)*ka*.15; // kütleçekim dalgası: birbirine dolanan iki cisim haritanın çizgilerini titretir, birleşince dalga açılır
    vec2 a=abs(fract(d/.55+.5)-.5)*.55,b=.5*fwidth(d);
    bool x=a.x<b.x,y=a.y<b.y;float sol=uAg*exp(-w.y*w.y*.045);
    if(x||y){float g=(x&&y?.12:.055)*sol*(1.+5.*abs(ka));if(g>m){m=g;r=vec3(.17,.32,.44)*(1.+1.6*abs(ka));}}
    float R=length(w);
    if(uPlak>0.){ // tabak ve pastanın gölgesi
      float ic=smoothstep(1.17,1.14,R)*uPlak;
      if(ic>.01){float g=smoothstep(.93,1.16,R)*.5+.16;vec3 k=vec3(.62,.74,.86)*g*(1.-uKarart*.85);k+=vec3(1.,.55,.22)*uMumIsik*.10;r=mix(r,k,ic);m=mix(m,.18+g*.5,ic);if(abs(R-1.13)<.03)m=max(m,.62*uPlak);}
    }
  }
  c0=vec4(r,m);c1=vec4(0,0,uPlak>0.&&m>.17&&r.b<.88?.5:0.,0.);c2=vec4(e,1);
}`],
  kure: [`uniform vec4 uKure;void main(){gl_Position=pik(uKure.xy+kose()*uKure.z*1.35,.99);}`, CIKIS + DUNYA + `
uniform vec4 uKure;
void main(){
  vec2 h=floor(gl_FragCoord.xy),q=(gl_FragCoord.xy*uHucre-uKure.xy)/uKure.z;float d=length(q);
  if(h1(h+3.)>uKure.w*1.02)discard;
  if(d>1.){float g=exp(-(d-1.)*11.)*smoothstep(-.6,.5,dot(q/d,uGunes.xy));if(g<.05)discard;c0=vec4(.36,.66,.95,g*.30);c1=vec4(0,0,.5,0);c2=vec4(vec3(.05,.13,.22)*g,1);return;}
  float kara,isik;vec2 ll;float lod=log2(163.*uHucre.x/uKure.z),z=sqrt(1.-d*d);
  vec3 r=dunya(q,lod,kara,isik,ll);
  r=r*(.10+.98*isik)+vec3(.20,.45,.75)*pow(1.-z,2.5)*.55*(.2+isik);
  float a=ada(ll,lod),k=(.36-a)*1.25,yak=a>0.&&kara<.5?exp(-k*7.):0.,dlg=sin(k*90.+uT*1.5); // adaların çevresinde kıyıya koşan dalgalar
  r*=1.+yak*(.15+.75*max(0.,dlg)*dlg);
  float l=dot(r,L),acik=yer(ll,lod+2.),aciK=yer(ll,lod+3.6);
  bool su=kara<.5;
  c0=vec4(r,su?clamp(l*1.1,.04,.55):clamp(.16+l*.95,.12,.98));
  c1=vec4(su?.5:0.,.5+.5*dlg,su?min(1.,yak*2.):.5,su&&aciK<.23&&z>.45?1.:su&&acik<.27&&z>.3?.5:0.);
  c2=vec4(r*r*isik*kara*.10+vec3(1.,.7,.35)*max(0.,l-.72)*uAnadolu*.6,1);
}`],
  kat: [`uniform int uTur;out vec3 vN,vW;out float vI,vA;
void main(){
  float i=float(gl_InstanceID),a=float(gl_VertexID/2)/96.*2.*PI;bool ust=(gl_VertexID&1)==1;
  vec2 p=kat(i,a),t=kat(i,a+.01)-kat(i,a-.01);float z=(i+1.)*uYuk;vec3 w;
  if(uTur==0){w=vec3(p,ust?z:z-uYuk);vN=vec3(t.y,-t.x,0)*30.;}else{w=vec3(ust?p:vec2(0),z);vN=vec3(0,0,1);}
  vI=i;vW=w;vA=a;gl_Position=uK*vec4(w,1);
}`, CIKIS + `
in vec3 vN,vW;in float vI,vA;uniform int uTur;uniform vec4 uKam;
float par(vec3 n,vec3 v,vec3 g){float s=dot(n,normalize(v+g));return s>.985?1.:s>.94?.5:0.;}
void main(){
  float i=floor(vI+.5),ust=i<6.5?7.:i<12.5?13.:19.,ps=smoothstep(.62,.95,uPasta);
  vec3 r=rampa(katRenk(i));r*=1.+.09*(mod(i,2.)*2.-1.)*uPasta;
  float n=i<6.5?11.:i<12.5?8.:5.,ak=.75+1.75*abs(sin(vA*n+ust)); // krema, haritadaki kar rengi, kenardan fisto fisto sarkar
  float kr=ps*(uTur==1?step(ust-1.5,i):step(ust*uYuk-ak*uYuk,vW.z));
  r=mix(r,vec3(1.,.925,.865),kr);
  vec3 g=normalize(vec3(-.50,-.72,.62)),V=normalize(vec3(0.,-uKam.y*uKam.z,uKam.w+uKam.x*uKam.z)-vW);
  float yan=uTur==0?1.:0.,alt=(ust-ak)*uYuk,ic=i<6.5?.70:i<12.5?.46:-9.;
  vec3 N=normalize(normalize(vN)+vec3(0,0,kr*yan*((vW.z-alt)/(ak*uYuk)-.3)*1.2));float l=max(0.,dot(N,g));
  float t=1.-ps*(yan>.5?.40*(1.-kr)*exp(-max(0.,alt-vW.z)/.045):ic<0.?0.:.42*exp(-max(0.,length(vW.xy)-ic)/.07));
  vec3 sh=mix(vec3(1),mix(vec3(.84,.58,.52),vec3(1),smoothstep(0.,.6,l)),ps);
  vec3 k=r*sh*mix(.30,(.42+.08*ps+(.74-.08*ps)*l)*t,uDolgu)*(1.-uKarart);
  k+=r*vec3(1.,.52,.20)*uMumIsik*t*exp(-(19.*uYuk-vW.z)*.80)*(uTur==1?1.05:.62);
  k+=kr*yan*(par(N,V,g)*.40*(1.-uKarart)*vec3(1.,.97,.92)+par(N,V,normalize(vec3(0,-.35,1)))*.55*uMumIsik*vec3(1.,.78,.45));
  k=mix(min(k,1.),k/max(1.,max(k.r,max(k.g,k.b))),0.5);
  c0=vec4(k,mix(.14,clamp(.10+dot(k,L)*.95,.22,.98),uDolgu));
  c1=vec4(0,0,.5+.5*ps,uDolgu>.5&&uTur==1&&i<18.?.5:0.);c2=vec4(k*kr*.05,1);
}`],
  egri: [`uniform float uSerit;out float vD,vI,vS,vG;out vec2 vYon;
vec2 yer(float i,float s){float m=acik(i+s),t=uTaban.w+i+s;vec2 h=kat(min(i,18.),PI*.5+s*2.*PI);return m>0.?mix(h,t>uKol.x&&t<uKol.y?govde(t,-1.).xy:yolda(t),m):h;}
void main(){
  float i=float(gl_InstanceID),s=float(gl_VertexID/2)/384.,k=float(gl_VertexID&1)*2.-1.,z=(i+1.)*uYuk;
  vec4 p=uK*vec4(yer(i,s),z,1),a=uK*vec4(yer(i,s-.003),z,1),b=uK*vec4(yer(i,s+.003),z,1);
  vec2 px=uN*uHucre*.5,d=normalize((b.xy/b.w-a.xy/a.w)*px+1e-6),n=vec2(-d.y,d.x);
  float g=.46*(abs(n.x)*uHucre.x+abs(n.y)*uHucre.y); // çizginin değdiği her hücre işaretlenir
  g+=uSerit*uHucre.x*acik(i+s);vG=g;vD=k*g;vYon=d;vI=i;vS=s;p.xy+=n*k*g/px*p.w;p.z-=.004*p.w;gl_Position=p;
}`, CIKIS + `
in float vD,vI,vS,vG;in vec2 vYon;uniform float uEgri,uEgriGor,uSay,uSerit,uIleri;
void main(){
  float i=floor(vI+.5),kal,g=uEgriGor;vec3 r,e=vec3(0);
  float bas=uEgri-(uTaban.w+i+vS);bool ileri=bas<0.;
  if(ileri&&(uSerit<.3||uIleri<=0.||bas<-uIleri||fract(vS*11.)>.52))discard; // önündeki yol kesik: yapım aşamasında
  bool kenar=i==6.||i==12.||i==18.;if(!kenar&&uPasta>.35+.03*i)discard; // pastada yalnız kat kenarları kalır
  kal=mod(i+1.,5.)<.5?1.:.55; // her beşinci eğri kalın: haritadaki ana eğri
  r=uTaban.w>9.?vec3(1.05,.98,.84):rampa(katRenk(i))*(kal>.9?1.35:1.08);
  if(kenar){float y=smoothstep(.6,1.,uPasta);r=mix(r,vec3(1.,.95,.90),y);r=r*(1.-uKarart*.9)+y*r*vec3(1.,.52,.20)*uMumIsik*exp(-(18.-i)*uYuk*.80);r=mix(r,mix(min(r,1.),r/max(1.,r.r),0.5),y);}
  if(!ileri)e=vec3(1.,.9,.7)*(exp(-bas*26.)*.7*(1.-uDolgu)+.55*exp(-(i-uSay)*(i-uSay)*.45));r+=e;
  float ac=uSerit*acik(i+vS);
  if(ac>.3){ // yol: harflerden bir şerit, önü parlak arkası sönük (yörüngenin uzak yarısı)
    float t=uTaban.w+i+vS,o=vD/vG,on=.62+.38*cos(2.*PI*t-.6),x;if(t>uKol.y-.5&&uSarmal.w>0.)on=max(on,.73);x=(1.-o*o)*on*g;if(ileri)x*=.30*smoothstep(-uIleri,0.,bas);if(t>uKol.y&&uSarmal.w>0.&&o<-.30)r=vec3(.40,.82,1.);r=r/1.08*(.35+.95*x);
    c0=vec4(r,clamp(.10+.95*x,.05,.98));c1=vec4(0,0,.75,0);c2=vec4(r*x*.22+e*g,1);return;
  }
  vec2 d=normalize(vYon);float y=d.y<0.||(d.y==0.&&d.x<0.)?-1.:1.;d*=y;
  c0=vec4(r*g,kal);c1=vec4(1,atan(d.y,d.x)/PI,.5+.5*y*vD/uHucre.y,uDolgu);c2=vec4(e*g,1);
}`],
  rakam: [`uniform vec4 uRakam[24];uniform vec2 uRakamEk[24],uAtlas;out vec2 vU;out vec3 vE;
void main(){ // x, y (ekran boyu), rakam, yükselme | boy, renk; uAtlas: resimde yan yana kaç kutu var, kutunun eni/boyu
  vec4 r=uRakam[gl_InstanceID];vec2 e=uRakamEk[gl_InstanceID],k=kose()*.5;vU=vec2((r.z+k.x+.5)/uAtlas.x,.5-k.y);vE=vec3(r.w,e.y,e.x);
  gl_Position=uK*vec4(2.38*(r.xy-vec2(uAc.x,0)+k*vec2(uAtlas.y,1.)*e.x),0,1);
}`, CIKIS + `
in vec2 vU;in vec3 vE;uniform sampler2D uRakamlar;
uniform vec4 uTon;
float yer(vec2 u){return textureLod(uRakamlar,u,1.).r-vE.x;}
void main(){
  float u=yer(vU);vec2 e=vec2(5.,3.1)/vec2(textureSize(uRakamlar,0));gl_FragDepth=u<.36?.9995:gl_FragCoord.z; // dalga, yandaki rakamın karasını örtmesin
  float kab=yer(vU-vec2(e.x,0))-yer(vU+vec2(e.x,0))+yer(vU-vec2(0,e.y))-yer(vU+vec2(0,e.y));
  if(u<.36){float k=(.36-u)*1.25/1.6,w=sin(k*230.+uT*1.5);if(u<.03||k>.12||w<.2)discard;float g=exp(-k*16.)*w;c0=vec4(vec3(.30,.60,.84)*g,.10+.16*g);c1=vec4(0);c2=vec4(0,0,0,1);return;}
  float h=(u-.36)/.5;vec3 r=uTon.rgb*rampa(clamp(vE.y-.03+h*uTon.a,.37,.98))*(1.+clamp(-kab*2.6,-.34,.34));
  c0=vec4(r,clamp(.34+dot(r,L)*.72,.12,.98));c1=vec4(0,0,1,0);c2=vec4(r*r*.08,1);
}`],
  kol: [`uniform float uSerit;out float vO,vS,vOn;
vec3 yer(float s){ // Ay'ın kendi yolu: soldan, Dünya'nın yolunun altından kendi dalgasıyla yatay gelir, sonra sarmala kapılır (JS'teki kolda() ile aynı formül). z: öne gelme
  s=clamp(s,0.,1.);float d=uKol.w*max(1.-s/.35,0.);vec3 y=govde(mix(uKol.x,uKol.y,max(s-.35,0.)/.65),1.);
  y.xy+=2.38*vec2(-d,.065*sin(5.6*d)-.06*d);return y;
}
void main(){
  float s=float(gl_VertexID/2)/240.,k=float(gl_VertexID&1)*2.-1.;
  vec3 y=yer(s);vec4 p=uK*vec4(y.xy,0,1),a=uK*vec4(yer(s-.003).xy,0,1),b=uK*vec4(yer(s+.003).xy,0,1);
  vec2 px=uN*uHucre*.5,d=normalize((b.xy/b.w-a.xy/a.w)*px+1e-6),n=vec2(-d.y,d.x);
  float g=.46*(abs(n.x)*uHucre.x+abs(n.y)*uHucre.y)+uSerit*uHucre.x*.9;vO=k;vS=s;vOn=1.+.45*y.z;p.xy+=n*k*g/px*p.w;p.z+=(y.z>0.?-.008:.004)*p.w;gl_Position=p;
}`, CIKIS + `
in float vO,vS,vOn;uniform float uEgriGor;uniform vec2 uKolUc;
void main(){
  if(vS<uKolUc.x||vS>uKolUc.y)discard;float gir=uKolUc.x>0.?smoothstep(0.,.16,vS-uKolUc.x):1.,x=(1.-vO*vO)*uEgriGor*gir;vec3 r=vec3(.40,.82,1.)/1.08*(.35+.95*x)*vOn;
  c0=vec4(r,clamp(.10+.95*x,.05,.98)*gir);c1=vec4(0,0,.75,0);c2=vec4(r*x*.22+vec3(.5,.8,1.)*exp((vS-uKolUc.y)*60.)*.5,1);
}`],
  patla: [`uniform vec3 uPatla;out vec2 vP;
void main(){vP=kose()*1.6;gl_Position=uK*vec4(2.38*(uPatla.xy-vec2(uAc.x,0)+vP),0,1);gl_Position.z=.99*gl_Position.w;}`, CIKIS + `
in vec2 vP;uniform vec3 uPatla;
float kenar(vec2 p){ // kalbin kenarına uzaklık, içi eksi; ucu (0,0), çentiği (0,1)
  p.x=abs(p.x);if(p.x+p.y>1.)return length(p-vec2(.25,.75))-.3536;
  vec2 a=p-vec2(0,1),b=p-.5*max(p.x+p.y,0.);return sqrt(min(dot(a,a),dot(b,b)))*sign(p.x-p.y);
}
void main(){ // tokuşma (s: saniye): bir an donar, beyaz çakar; kalbin içi ışır, kalp biçiminde bir dalga açılır, altın tozu saçılır. Yolun ve rakamın arkasında durur
  const vec2 E=vec2(${EKSEN});const float K=${KALP};
  float s=uPatla.z,u=max(s-.09,0.),r=length(vP),x=dot(vP,vec2(E.y,-E.x)),y=dot(vP,E),bitis=1.-smoothstep(2.4,3.4,s);
  float cek=1.5*exp(-5.*u)*exp(-r*r/(.0030+.030*u)),uz=.16+.75*(1.-exp(-7.*u)),en=.006+.030*abs(y);
  float dem=exp(-4.*u)*exp(-x*x/(en*en))*smoothstep(uz,0.,abs(y));
  vec2 q=vec2(x,y+K+.042);const vec2 O=vec2(0,.6*K); // kalbin ucuna göre
  float b=1.+8.*(1.-exp(-1.15*u)),n=h1(floor(gl_FragCoord.xy)+uTik),d=kenar(((q-O)/b+O)/K)*K*b,w=.008+.030*u;
  float hal=bitis*min(1.,s*9.)*exp(-1.25*u)*exp(-d*d/(w*w))*(.7+.5*n),ic=bitis*exp(-1.1*u)*smoothstep(.004,-.035,kenar(q/K)*K)*(.40+.22*n);
  float toz=0.;for(int i=0;i<44;i++){float f=float(i),o=h1(vec2(f,3.)),h=.20+1.05*h1(vec2(f,7.)),e=6.2832*h1(vec2(f,11.));vec2 v=vec2(cos(e),sin(e))*h;
    vec2 p0=v*(1.-exp(-2.2*u))-vec2(0,.06*u*u),p1=v*(1.-exp(-2.2*max(u-.03,0.)))-vec2(0,.06*u*u),pa=vP-p1,ba=p0-p1;float l=length(pa-ba*clamp(dot(pa,ba)/(dot(ba,ba)+1e-6),0.,1.));
    toz=max(toz,smoothstep(.012,.004,l)*(1.-smoothstep(.7+1.5*o,1.3+1.9*o,u))*(.55+.45*sin(uT*(5.+6.*o)+f)));}
  toz*=step(.001,u);float v=max(max(cek,dem),max(max(hal,ic),toz));if(v<.035)discard;
  vec3 iki=mix(vec3(1.,.92,.78),vec3(.42,.82,1.),smoothstep(-.10,.10,x/b)); // sol yarısı Dünya'nın izinden, sağ yarısı Ay'ınkinden
  vec3 t=iki*hal+vec3(1.,.70,.50)*ic+vec3(1.,.96,.90)*(cek*1.6+dem*1.2)+vec3(1.,.90,.70)*toz*1.2;
  c0=vec4(t/max(1.,max(t.r,max(t.g,t.b))/1.15)+.02,clamp(v,.05,.98));c1=vec4(0,0,toz>ic+cek+dem?.2:.5,0);c2=vec4(iki*hal*.30+vec3(1.,.62,.42)*ic*.35+vec3(1.,.93,.86)*(cek*1.4+dem*.5)+vec3(1.,.75,.42)*toz*.7,1);
}`],
  mum: [`uniform float uMum;out vec2 vU;out float vI;
void main(){
  float i=float(gl_InstanceID),a=(i+.5)/19.*2.*PI-PI*.5+uDon;vec2 k=kose()*.5+.5;
  vec4 p=uK*vec4(.37*cos(a),.37*sin(a),19.*uYuk+k.y*.30*uMum,1);p.x+=(k.x-.5)*.040*uK[0][0];gl_Position=p;vU=k;vI=i;
}`, CIKIS + `
in vec2 vU;in float vI;
void main(){
  vec3 k=mod(vI+.5,3.)<1.?vec3(1.,.66,.52):mod(vI+.5,3.)<2.?vec3(.98,.93,.84):vec3(.56,.80,.95);
  k=k*(1.-uKarart)*.95+k*vec3(1.,.62,.32)*uMumIsik*(.22+.75*exp((vU.y-1.)*2.7)+.45*exp((vU.y-1.)*10.));
  c0=vec4(k,clamp(dot(k,L)*1.05,.3,.95));c1=vec4(0,0,.5,0);c2=vec4(0,0,0,1);
}`],
  duman: [`uniform vec4 uKalkis[19];uniform float uDuman[19];out vec2 vU;out float vI,vT;
void main(){vI=float(gl_InstanceID);vT=uDuman[gl_InstanceID];vU=kose()*vec2(4.,6.)+vec2(0,7.);gl_Position=vT>0.?pik(uKalkis[gl_InstanceID].xy+vU*uHucre,0.):vec4(2);}`, CIKIS + `
in vec2 vU;in float vI,vT;
void main(){
  float s=vU.y,yas=vT-s/4.,p=1.-yas*.5,f=.9*s-3.*vT+1.7*vI;
  if(yas<0.||p<0.||abs(vU.x-.217*s*sin(f))>.5)discard;
  float e=.217*sin(f)+.195*s*cos(f);
  c0=vec4(vec3(.62,.64,.72)*(.25+.75*p),.35+.45*p);c1=vec4(1,atan(1.75,e)/PI,.5,0);c2=vec4(0,0,0,1);
}`],
  // ---- 2. geçiş ----
  son: [TAM, `
uniform sampler2D uC0,uC1,uC2,uHarf;uniform float uDpr,uGok,uKayPx;
out vec4 o;
float harf(float g,float v,vec2 f,float s){
  float y=uHucre.y*((s>3.?0.:s>1.5?12.:18.)+v*s);
  return texelFetch(uHarf,ivec2((g+f.x)*uHucre.x*s,y+(1.-f.y)*uHucre.y*s),0).a;
}
float cesit(vec2 h){float r=h1(h+.5);return floor(h1(h+(h1(h*1.3+uTik*7.)<.07?uTik:0.))*2.999);} // kıpırtı harfi değiştirir, parlaklığı değil
bool cizgiVar(ivec2 a,int n){for(int y=0;y<n;y++)for(int x=0;x<n;x++)if(texelFetch(uC1,min(a+ivec2(x,y),ivec2(uN)-1),0).r>.75)return true;return false;}
vec3 sahne(vec2 p){
  float s=1.;vec2 f,ci;ivec2 h;
  for(float k=4.;k>=1.;k*=.5){
    s=k;vec2 hc=uHucre*s;ci=floor(p/hc);f=fract(p/hc);h=min(ivec2(ci*s+floor(s*.5)),ivec2(uN)-1);
    if(s<1.5||(texelFetch(uC1,h,0).a*2.+.1>=log2(s)&&!cizgiVar(ivec2(ci*s),int(s))))break;
  }
  vec4 a=texelFetch(uC0,h,0),b=texelFetch(uC1,h,0);vec2 hh=vec2(h);
  if(b.r>.75){
    float an=floor(b.g*8.+.5)/8.*PI,w=a.a*uHucre.x*.21,kay=-(b.b-.5)*2.*uHucre.y;kay=floor(kay/(uHucre.y/4.)+.5)*uHucre.y/4.;
    float m=smoothstep(w+.8,w-.8,abs(dot((f-.5)*uHucre,vec2(-sin(an),cos(an)))-kay));
    return mix(${ZEMIN_RENK}+a.rgb*.45*b.a,a.rgb*1.12,m);
  }
  float g=floor(clamp(a.a,0.,.999)*${NG}.);
  if(b.r>.25){float d=sin(hh.x/s*.55+uT*.9+sin(hh.y/s*.8+uT*.35)*1.7)+sin(hh.y/s*1.35-uT*.6);d=mix(d,b.g*3.6-1.9,b.b);g=${NG}.+clamp(floor(d*1.1+1.6+a.a*1.5),0.,3.);}
  float m=harf(g,cesit(hh+vec2(uKay,0)),f,s);
  return mix(${ZEMIN_RENK}+a.rgb*(b.r>.25?.38:b.b<.25?0.:mix(.46,0.72,max(0.,b.b*2.-1.))*smoothstep(.10,.34,a.a)),a.rgb*(b.r>.25?(s>3.?.86:1.15):1.3)+.02,m);
}
vec3 yildiz(vec2 p){ // gök kaymaz: yıldızlar kendi ızgarasında durur
  vec2 h=floor(p/uHucre);float s=h1(h);if(s<.984)return vec3(0);
  float g=fract(s*517.),d=length(p-(h+.5)*uHucre)/uDpr;
  return vec3(.80,.88,1.)*uGok*(.30+.95*g*g)*(.75+.25*sin(uT*(1.+g*2.)+s*900.))*smoothstep(.62+g*.75,.1+g*.4,d);
}
void main(){
  vec2 p=gl_FragCoord.xy+vec2(uKayPx,0),t=p/(uN*uHucre);vec3 k=sahne(p);
  if(texelFetch(uC0,ivec2(p/uHucre),0).a<.03)k+=yildiz(gl_FragCoord.xy);
  k+=textureLod(uC2,t,1.).rgb*.30+textureLod(uC2,t,2.5).rgb*.55+textureLod(uC2,t,4.).rgb*.70;
  vec2 v=t-.5;k*=1.-dot(v,v)*.55;
  o=vec4(k,1);
}`],
  // Kişinin üstü hep gerçek fotoğraftır; ondan uzaklaştıkça fotoğraf harflere bozulur, sonra hiç kalmaz. uEsik sınırı ileri geri alır.
  foto: [`uniform vec4 uKare;uniform float uPay;out vec2 vQ;void main(){vec2 k=kose()*.5+.5;vQ=mix(vec2(-uPay),uKare.zw+uPay,k);gl_Position=pik(uKare.xy+vQ,0.);}`, `
uniform sampler2D uFoto,uKal,uSil,uHarf;uniform vec4 uKare;uniform vec2 uFpx,uMetinYer;uniform float uTohum,uEsik,uPay,uOrtu,uMetin[${NM}];in vec2 vQ;out vec4 o;
float harf(float g,float v,vec2 f,float s){
  float y=uHucre.y*((s>3.?0.:s>1.5?12.:18.)+v*s);
  return texelFetch(uHarf,ivec2((g+f.x)*uHucre.x*s,y+(1.-f.y)*uHucre.y*s),0).a;
}
float cesit(vec2 h){float r=h1(h+.5);return floor(h1(h+(h1(h*1.3+uTik*7.)<.07?uTik:0.))*2.999);} // kıpırtı harfi değiştirir, parlaklığı değil
vec3 ort(vec2 uv,float s){return textureLod(uFoto,uv,log2(max(1.,uHucre.y*.8*s*uFpx.y/uKare.w))).rgb;}
float ortu(vec2 q){return uOrtu*(1.-smoothstep(.25,.75,textureLod(uSil,q/uKare.zw,0.).a));} // parmakla silinene dek fotoğrafı harfler örter
float bozuk(vec2 q){ // 0 kişinin üstü, 1 fotoğrafın kenarı, sonrası dışarısı
  vec2 dis=max(max(-q,q-uKare.zw),0.);float n=(bulut(q/(uHucre.y*5.5)+uTohum)-.5)*.62,d=textureLod(uKal,clamp(q/uKare.zw,.004,.996),0.).r*1.25+length(dis)/(.30*uKare.w)+n;
  return mix(d,max(d,uEsik+.40+n*.6),ortu(q));
}
void main(){
  float s=4.,d;vec2 c,f,q;
  for(;;s*=.5){vec2 hc=uHucre*s;c=floor(vQ/hc);f=fract(vQ/hc);q=(c+.5)*hc;d=bozuk(q)+(h1(c*s+uTohum)-.5)*.10-uEsik;if(s<1.5||d>(s>3.?.60:.42))break;}
  float gercek=smoothstep(.02,-.02,d)*step(0.,min(min(vQ.x,vQ.y),min(uKare.z-vQ.x,uKare.w-vQ.y)));
  vec3 T=textureLod(uFoto,clamp(vQ/uKare.zw,0.,1.),log2(max(1.,uFpx.y/uKare.w))).rgb;
  if(gercek>=1.){o=vec4(T,1);return;}
  vec3 r=ort(clamp(q/uKare.zw,.02,.98),mix(s,14.,ortu(q)));float l=dot(r,L),gor=1.-smoothstep(.36,.80,d+(h1(c*s+uTohum+7.)-.5)*.34);
  if(gor<=0.){ // fotoğraf da bir ada: çevresinde kıyı dalgaları
    c=floor(vQ/uHucre);f=fract(vQ/uHucre);d=bozuk((c+.5)*uHucre)-uEsik;float w=sin(d*26.-uT*1.3),g=exp(-max(0.,d-.60)*4.2)*smoothstep(.1,.9,w);
    if(d<.55||g<.10)discard;float m=harf(${NG}.+floor(g*2.9),0.,f,1.);if(m<=0.)discard;o=vec4(vec3(.30,.60,.84)*g,g)*m*.75*smoothstep(-.3,.5,uEsik);return;
  }
  float i=uMetinYer.x+mod(c.x+uTohum+floor(uKare.w/(uHucre.y*s)-c.y)*5.,uMetinYer.y),g=${NG + 4}.+i,ko=uMetin[int(i)];
  if(h1(c*3.1+uTik)<.12*(d-.35))g=floor(h1(c*3.1+uTik+.7)*${NG - 1}.)+1.;
  float m=harf(g,0.,f,s);vec3 R=r*r;
  vec3 zem=max(R*.40,(R-ko)/(1.-ko)),yaz=(R-(1.-ko)*zem)/max(ko,.02);   // yazı ve zemin birlikte fotoğrafın rengini verir
  float ze=1.-smoothstep(.26,.56,d);
  vec3 k=mix(sqrt(zem)*ze,sqrt(max(yaz,0.))*mix(.70,1.,l)+.04,m);float a=mix(ze,1.,m)*gor;
  o=mix(vec4(k*gor,a),vec4(T,1),gercek);
}`],
  nokta: [`uniform vec4 uNokta[24];uniform vec3 uNoktaRenk[24];out vec2 vU;out vec3 vR;
void main(){vec4 n=uNokta[gl_InstanceID];vU=kose();vR=uNoktaRenk[gl_InstanceID]*n.w;gl_Position=n.w>0.?pik(n.xy+vU*n.z*7.,0.):vec4(2);}`, `
in vec2 vU;in vec3 vR;out vec4 o;
void main(){float d=length(vU)*7.;o=vec4((vR+.35*max(vR.r,max(vR.g,vR.b)))*smoothstep(1.25,.75,d)+vR*(exp(-d*1.1)*.75+exp(-d*.45)*.16)*smoothstep(7.,4.,d),0);}`],
  cizgi: [`uniform vec4 uCizgi[24];uniform float uBurc,uDpr;out float vY;
void main(){ // yıldız haritalarındaki gibi, çizgi yıldıza değmeden durur
  vec4 c=uCizgi[gl_InstanceID];vec2 d=c.zw-c.xy,n=normalize(d),k=kose();float l=length(d),a=min(l*.3,6.*uDpr);vY=k.y*1.6;
  gl_Position=pik(c.xy+n*mix(a,l-a,(k.x*.5+.5)*clamp(uBurc-float(gl_InstanceID),0.,1.))+vec2(-n.y,n.x)*vY*uDpr,0.);
}`, `
in float vY;out vec4 o;uniform float uGor;void main(){o=vec4(vec3(.42,.58,.66)*uGor*smoothstep(1.4,.2,abs(vY)),0);}`],
  alev: [`uniform vec4 uAlevYer[19];uniform float uAlev[19];uniform float uAlevBoy;out vec2 vU;out float vI,vG;
void main(){vI=float(gl_InstanceID);vG=uAlev[gl_InstanceID];vU=kose()*vec2(1.7,1.6)+vec2(0,.35);gl_Position=vG>0.?pik(uAlevYer[gl_InstanceID].xy+vU*uAlevBoy,0.):vec4(2);}`, `
in vec2 vU;in float vI,vG;out vec4 o;
void main(){
  float g=vG*(.93+.07*sin(uT*13.+vI*2.7)),y=vU.y/g+.04,s=clamp(y,0.,1.);
  float x=vU.x+(.075*sin(uT*5.3+vI*2.3+y*3.2)+.040*sin(uT*11.7+vI*5.1+y*5.))*s*s*1.5;
  float en=.235*sqrt(g)*pow(max(0.,1.-s),.62)*(.38+1.05*sqrt(s))*step(0.,y)*step(y,1.),b=smoothstep(en,en*.45,abs(x))*step(.001,en);
  float ic=smoothstep(en*.62,0.,abs(x))*smoothstep(.95,.25,y)*smoothstep(.02,.2,y);
  vec3 k=mix(vec3(1.,.42,.08),vec3(1.,.74,.26),smoothstep(1.,.35,y))*b+vec3(.55,.62,.62)*ic+vec3(.10,.22,.75)*b*smoothstep(.22,.0,y);
  float d=length(vec2(vU.x,vU.y-.42*g));k+=vec3(1.,.50,.16)*(exp(-d*4.2)*.42+exp(-d*2.1)*.16)*g*smoothstep(1.65,1.,d);
  o=vec4(k,0);
}`],
  kucuk: [`uniform vec4 uKure;uniform float uAy;out vec2 vQ;void main(){vQ=kose()*mix(1.9,4.5,uAy);gl_Position=pik(uKure.xy+vQ*uKure.z,0.);}`, DUNYA + `
in vec2 vQ;out vec4 o;uniform vec4 uKure;uniform float uAy;
void main(){
  float d=length(vQ),kara,isik,px=1./uKure.z;vec2 ll,q=vQ/max(1.,d*1.001);
  if(uAy>0.){ // Ay: ikinci yolun başındaki ışık
    float ic=1.-smoothstep(1.-px,1.+px,d),hale=exp(-max(0.,d-1.)*1.25)*(1.-smoothstep(2.2,4.5,d));isik=smoothstep(-.6,.6,dot(vec3(q,sqrt(max(0.,1.-dot(q,q)))),uGunes));
    o=vec4(vec3(.80,.90,1.)*(.62+.55*bulut(q*2.4+4.))*(.35+.80*isik)*ic+vec3(.32,.68,1.)*hale*(1.-ic)*.85,max(ic,hale*.35*(1.-ic)));return;
  }
  vec3 r=dunya(q,max(0.,log2(163./uKure.z)),kara,isik,ll);
  float z=sqrt(max(0.,1.-d*d)),b=sin(ll.x*5.+sin(ll.y*7.)*1.4)*sin(ll.y*9.+ll.x*2.);
  r=mix(r*1.12,vec3(1),smoothstep(.45,.9,b)*.45);
  r=r*(.09+1.05*isik)+vec3(.25,.55,.95)*pow(1.-z,2.)*.55*(.15+isik);
  float ic=smoothstep(1.+px,1.-px,d),hale=exp(-max(0.,d-1.)*5.2)*smoothstep(1.9,1.3,d)*(.18+.5*isik);
  o=vec4(r*ic+vec3(.30,.60,1.)*hale*(1.-ic)*.75,max(ic,hale*.25*(1.-ic)))*uKure.w;
}`],
}

export const yaziHazir = () => document.fonts.load(`500 32px Plex`, HAVUZ + DENIZ)

export function kur(tuval, dunyaResmi, rakamResmi, adaResmi) {
  const gl = tuval.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' })
  if (!gl) return null

  const P = {}, ATA = { [gl.FLOAT]: 'uniform1fv', [gl.FLOAT_VEC2]: 'uniform2fv', [gl.FLOAT_VEC3]: 'uniform3fv', [gl.FLOAT_VEC4]: 'uniform4fv', [gl.INT]: 'uniform1iv', [gl.SAMPLER_2D]: 'uniform1iv' }
  const derle = ad => { // her parça ilk kullanıldığında derlenir: kapak ötekileri beklemesin
    const p = gl.createProgram()
    PARCA[ad].forEach((kaynak, i) => {
      const s = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER)
      gl.shaderSource(s, ORTAK + kaynak); gl.compileShader(s); gl.attachShader(p, s)
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(ad + (i ? ' parça ' : ' köşe ') + gl.getShaderInfoLog(s))
    })
    gl.linkProgram(p)
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(ad + ' ' + gl.getProgramInfoLog(p))
    const u = {}
    for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const b = gl.getActiveUniform(p, i); u[b.name.replace('[0]', '')] = [gl.getUniformLocation(p, b.name), ATA[b.type]] }
    return { p, u }
  }
  // Her parça, adını bildiği değeri G'den kendisi alır.
  const kullan = (ad, G) => {
    const { p, u } = P[ad] ??= derle(ad); gl.useProgram(p)
    for (const k in u) { const [yer, ata] = u[k], d = G[k]; if (d === undefined) throw new Error(`${ad}: ${k} yok`); ata ? gl[ata](yer, typeof d === 'number' ? [d] : d) : gl.uniformMatrix4fv(yer, false, d) }
    return u
  }
  const doku = (kaynak, mip) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, kaynak)
    if (mip) gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    if (mip !== 'sar') gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    return t
  }
  gl.activeTexture(gl.TEXTURE0)
  const rk2 = document.createElement('canvas'), silinen = rk2.getContext('2d'); rk2.width = rk2.height = 64 // parmakla silinen yerler
  gl.bindVertexArray(gl.createVertexArray()) // köşeler gl_VertexID'den gelir, tampon yok
  const rk = document.createElement('canvas'), rg = rk.getContext('2d'); rk.width = 256; rk.height = 1
  const gr = rg.createLinearGradient(0, 0, 256, 0); RAMPA.forEach(r => gr.addColorStop(...r)); rg.fillStyle = gr; rg.fillRect(0, 0, 256, 1)
  const tRampa = doku(rk), tDunya = doku(dunyaResmi, 'sar'), tRakam = doku(rakamResmi, true), tAda = doku(adaResmi, true), tBos = doku(rk2), tSil = doku(rk2), fotolar = {}
  let tKutlu, kutluOran

  // Karakterlerin gerçek mürekkep oranı ölçülür, eşit aralıklı basamaklara dizilir.
  const olc = document.createElement('canvas'), og = olc.getContext('2d', { willReadFrequently: true }); olc.width = 60; olc.height = 105
  const yaz = (g, h, x, y, en, boy) => { g.font = `500 ${en / .6}px ${YAZI}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(h, x + en / 2, y + boy * .53) }
  const murekkep = h => {
    og.clearRect(0, 0, 60, 105); yaz(og, h, 0, 0, 60, 105)
    let s = 0; const v = og.getImageData(0, 0, 60, 105).data; for (let i = 3; i < v.length; i += 4) s += v[i]
    return s / 255 / 6300
  }
  const olculer = [...new Set(HAVUZ)].map(h => [h, murekkep(h)]), METIN = [], metinYer = {}, metinOran = new Float32Array(NM)
  const enCok = Math.max(...olculer.map(o => o[1])), HARF = []
  for (let i = 0; i < NG; i++) {
    const uc = olculer.map(o => [...o, Math.abs(o[1] - enCok * i / (NG - 1))]).sort((a, b) => a[2] - b[2]).slice(0, i ? 3 : 1)
    HARF.push([0, 1, 2].map(k => uc[k % uc.length][0]))
  }

  let en, boy, dpr, U, CW, CH, N, mer, kay = 0, dokular = [], tHarf, fbo, derin, K, pasta = [], burc, S = 0, sonD
  function boyutla() {
    const k = { width: tuval.clientWidth, height: tuval.clientHeight }; dpr = Math.min(2, devicePixelRatio || 1) // sahne 90° dönük olabilir, kendi ölçüsü gerekir
    if (!k.width || (tuval.width === Math.round(k.width * dpr) && tuval.height === Math.round(k.height * dpr) && dokular.length)) return
    en = tuval.width = Math.round(k.width * dpr); boy = tuval.height = Math.round(k.height * dpr)
    U = Math.min(en * .62, boy); CW = Math.max(3, Math.round(U / 98)); CH = Math.round(CW * 1.75)
    N = [Math.ceil(en / CW / 4) * 4 + 4, Math.ceil(boy / CH / 4) * 4]; mer = [en / 2, boy / 2]
    for (const t of [...dokular, tHarf]) gl.deleteTexture(t)
    gl.deleteFramebuffer(fbo); gl.deleteRenderbuffer(derin)

    const h = document.createElement('canvas'); h.width = (NG + 4 + METIN.length) * CW * 4; h.height = CH * 21; const g = h.getContext('2d')
    for (const [s, y] of [[4, 0], [2, 12], [1, 18]]) for (let v = 0; v < 3; v++) for (let i = 0; i < NG + 4 + METIN.length; i++) yaz(g, i < NG ? HARF[i][v] : DENIZ[i - NG] ?? METIN[i - NG - 4], i * CW * s, (y + v * s) * CH, CW * s, CH * s)
    tHarf = doku(h)

    fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
    dokular = [0, 1, 2].map(i => {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t)
      gl.texStorage2D(gl.TEXTURE_2D, i < 2 ? 1 : 1 + Math.floor(Math.log2(Math.max(...N))), gl.RGBA8, ...N)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, i < 2 ? gl.NEAREST : gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, i < 2 ? gl.NEAREST : gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0); return t
    })
    derin = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, derin); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, ...N)
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, derin)
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1, gl.COLOR_ATTACHMENT2])
  }

  // Kamera haritanın çevresinde yatar: eğim 90° tepeden, 0° yandan. İzdüşümün ortası ekranda mer noktasıdır.
  function kamera({ egim, uzak, hedef }) {
    const a = egim * Math.PI / 180, s = Math.sin(a), c = Math.cos(a), gx = N[0] * CW, gy = N[1] * CH, f = 2 * U, n = .5, u = 16
    const ey = -c * uzak, ez = hedef + s * uzak
    const V = [1, 0, 0, 0, 0, s, -c, 0, 0, c, s, 0, 0, -(s * ey + c * ez), c * ey - s * ez, 1]
    const R = [2 * f / gx, 0, 0, 0, 0, 2 * f / gy, 0, 0, 1 - 2 * (mer[0] + kay) / gx, 1 - 2 * mer[1] / gy, (u + n) / (n - u), -1, 0, 0, 2 * u * n / (n - u), 0]
    const M = new Float32Array(16)
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) M[i * 4 + j] += R[k * 4 + j] * V[i * 4 + k]
    return { M, kam: [s, c, uzak, hedef], f }
  }
  const izdusum = (x, y, z) => { const c = [0, 1, 3].map(j => K[j] * x + K[4 + j] * y + K[8 + j] * z + K[12 + j]); return [(c[0] / c[2] + 1) / 2 * N[0] * CW - kay, (c[1] / c[2] + 1) / 2 * N[1] * CH] }
  const silineniYukle = () => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tSil); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, rk2) }
  // Yol (gölgelendiricideki yolX ve yolda ile aynı formül), birimi ekran boyu
  const kar = (a, b, x) => a + (b - a) * x, gecis = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u) }
  const yolX = (t, yol) => { const { taban: [w0, g0, h0], durak, yarim, duz: [d0, dw] } = yol, v = Math.min(1, Math.max(-1, (t - d0) / .25)); let x = w0 * t, b = 0, g = g0, k = 0; for (const [a, w, y, h] of durak) { const u = Math.min(1, Math.max(-1, (t - a) / yarim)), c = .5 + .5 * Math.cos(Math.PI * u); x += w * yarim * .5 * (u + Math.sin(Math.PI * u) / Math.PI + 1); b += y * c; g += h * c; k += w * c } x += dw * .125 * (v + Math.sin(Math.PI * v) / Math.PI + 1); k += dw * (.5 + .5 * Math.cos(Math.PI * v)); return [x, b, g, h0 * (g / g0) ** 1.35, Math.min(1, Math.max(k, (g - g0) / .13))] }
  const yolda = (t, yol) => { const [x, b, g, h] = yolX(t, yol); return [x - h * Math.sin(2 * Math.PI * t), b + g * Math.cos(2 * Math.PI * t)] }
  const yon = (t, yol) => { const a = yolda(t - .002, yol), b = yolda(t + .002, yol), n = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / n, (b[1] - a[1]) / n] }
  const kalpUcu = yol => { const [x, y] = yolda(yol.kol[1], yol); return [x - KALP * EKSEN[0], y - KALP * EKSEN[1]] }
  const govde = (t, yol, yan) => { // yan: 1 Ay, -1 Dünya; [yeri, öne gelmesi]
    const { kol: [t0, t1], sarmal: [uc, tur] } = yol, [px, py] = yolda(t, yol), x = yolX(t, yol)[0], x0 = yolX(t0, yol)[0], xu = yolX(uc, yol)[0], [kx, ky] = kalpUcu(yol), { sin, cos, PI } = Math
    if (t >= t1) return [px, py, 0]
    if (x > xu) {
      const w = (x - xu) / (yolX(t1, yol)[0] - xu), a = PI * (1 - w) - .375 * sin(2 * PI * w), k = KALP / 22, i = 16 * sin(a) ** 3 * yan * k, j = (17 + 13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a)) * k
      return [kx + i * EKSEN[1] + j * EKSEN[0], ky - i * EKSEN[0] + j * EKSEN[1], 0]
    }
    const u = Math.min(1, Math.max(0, (x - x0) / (xu - x0))), [X, Y] = yon(t, yol), [ux, uy] = yolda(uc, yol)
    const f = 2 * PI * tur * (1 - Math.sqrt(1 - u)), k = (1 - u) ** .45 * (yan > 0 ? 1 : -gecis(0, .25, u)), c = ACIKLIK * k * cos(f), d = -.25 * ACIKLIK * k * sin(f)
    return [px + Y * c + X * d + (kx - ux) * u ** 3, py - X * c + Y * d + (ky - uy) * u ** 3, k * sin(f)]
  }
  const kolda = (s, yol) => { // Ay'ın yeri ve öne gelmesi
    const { kol: [t0, t1, , boy] } = yol, d = boy * Math.max(1 - s / .35, 0), [x, y, on] = govde(kar(t0, t1, Math.max(s - .35, 0) / .65), yol, 1)
    return [x - d, y + .065 * Math.sin(5.6 * d) - .06 * d, on]
  }
  const D2R = Math.PI / 180, sakin = matchMedia('(prefers-reduced-motion: reduce)').matches
  const burcYeri = ([x, y]) => [en * .745 + x * U * .32, boy * sonD.gokY + y * U * .32] // takımyıldız göğün sağında durur
  let dunyaYeri = [0, 0], kalkis = []

  function ciz(D, sn) {
    boyutla(); if (!fbo) return
    mer = [en * D.mx, boy * D.my]; sonD = D; S = Math.round(D.gez * U)
    const gez = S / U; kay = ((S % (CW * 4)) + CW * 4) % (CW * 4) // harfler kayarken yola yapışık kalsın
    const kam = kamera(D); K = kam.M
    const ustZ = 19 * D.yuk, nokta = new Float32Array(96), renk = new Float32Array(72)
    const koy = (i, [x, y], r, p, ...c) => { nokta.set([x, y, r, p], i * 4); renk.set(c, i * 3) }
    const mumYeri = i => { const a = (i + .5) / 19 * 2 * Math.PI - Math.PI / 2 + D.don; return [.37 * Math.cos(a), .37 * Math.sin(a), ustZ + .30 * D.mum] }
    pasta = [...D.alev].map((_, i) => izdusum(...mumYeri(i)))
    if (!(D.yildiz > 0 && kalkis.length)) kalkis = pasta // yıldızlar uçarken kamera değişir, kalkış yeri değişmez
    // büyük Dünya'da Anadolu'nun ekrandaki yeri: yolcu oraya iner
    const kure = [mer[0] + D.kx * U, mer[1] + D.ky * U, D.kr * U, D.kgor]
    if (D.kivilcim > 0 && D.kivilcim < 1.25) {
      const l = 35.2 * D2R - D.boylam * D2R, e = 39 * D2R, b = D.enlem * D2R
      const h = [kure[0] + Math.cos(e) * Math.sin(l) * kure[2], kure[1] + (Math.sin(e) * Math.cos(b) - Math.cos(e) * Math.cos(l) * Math.sin(b)) * kure[2]]
      for (let k = 0; k < 14; k++) { const t = Math.min(1, Math.max(0, D.kivilcim - k * .016)), q = 1 - (1 - t) ** 1.7; koy(k, [kar(en * .96, h[0], q) + Math.sin(t * Math.PI) * U * .10, kar(boy * 1.03, h[1], t ** 1.6)], U * .0125 * (1 - k * .055), (1 - k / 14) ** 1.6 * (1 - gecis(1, 1.25, D.kivilcim)), 1, .90, .66) }
    }
    if (D.yildiz > 0) burc.yildiz.forEach((yildiz, i) => { // sönen mumlar göğe çıkar, takımyıldız olur
      const t = Math.min(1, Math.max(0, D.yildiz * 1.9 - .35 - (i * 7 % 19) / 38)), q = t * t * (3 - 2 * t), b = Math.sin(Math.PI * t), [hx, hy] = burcYeri(yildiz)
      const a = i * 2.4 + 2.6 * t, r = U * (.04 + .05 * (i * 5 % 19) / 19) * b, y0 = kalkis[i][1] + Math.min(9, 1 + 4 * D.duman[i]) * CH
      if (t > 0) koy(5 + i, [kar(kalkis[i][0], hx, q) + r * Math.cos(a), kar(y0, hy, q) + r * .6 * Math.sin(a) + U * .06 * b], U * (.0034 + .0042 * yildiz[2]) * (1 + .5 * b), D.gokGor * Math.min(1, t * 9) * (.80 + .20 * Math.sin(sn * (1 + i * .37 % 1) + i * 2)), 1, .90, .70)
    })
    const { kol: [t0, t1], sarmal: [uc, tur, temas] } = D.yol, patla = D.patla || (D.kolUc - .35 - .65 * (temas - t0) / (t1 - t0)) * 5.8 // tokuşmadan bu yana geçen saniye; öncesinde kalan, eksi
    const [ay, dunya] = [1, -1].map(yan => govde(Math.min(D.tur, temas), D.yol, yan)), orta = [(ay[0] + dunya[0]) / 2, (ay[1] + dunya[1]) / 2], ucu = kalpUcu(D.yol), ucta = yolda(uc, D.yol)
    if (D.patla > 0 && D.patla < .6) koy(0, [mer[0] + (orta[0] - gez) * U, mer[1] + orta[1] * U], U * (.020 + .05 * D.patla), (1 - D.patla / .6) ** 3, 1, .95, .86) // tokuşma anının çakması
    const G = {
      uK: K, uHucre: [CW, CH], uN: N, uT: sn % 1000, uTik: sakin ? 0 : Math.floor(sn * 9) % 997, uDpr: dpr, uMer: [mer[0] + kay, mer[1]], uAc: [gez, D.acik, D.yol.yarim], uKol: D.yol.kol, uSarmal: [...[t0, uc, t1].map(t => yolX(t, D.yol)[0]), tur], uKalp: [...ucu, ucu[0] - ucta[0], ucu[1] - ucta[1]], uPatla: [...orta, patla], uSerit: D.serit, uIleri: D.ileri, uKay: (S - kay) / CW, uKayPx: kay, uTaban: [...D.yol.taban, D.ilk], uDuz: D.yol.duz, uDurak: Array.from({ length: ND }, (_, k) => D.yol.durak[k] ?? [-9, 0, 0, 0]).flat(), uOdak: kam.f, uKam: kam.kam,
      uYuk: D.yuk, uDolgu: D.dolgu, uPasta: D.pasta, uDon: D.don, uPlak: D.plak, uKarart: D.karart, uMumIsik: D.alev.reduce((a, b) => a + b, 0) / 19 * (.92 + .08 * Math.sin(sn * 11)),
      uAg: D.ag, uGok: D.gok, uEgri: D.egri, uEgriGor: D.egriGor, uMum: D.mum, uAlev: D.alev, uAlevBoy: U * .092, uAlevYer: pasta.flatMap(p => [p[0], p[1], 0, 0]), uDuman: D.duman, uKalkis: kalkis.flatMap(p => [p[0], p[1], 0, 0]),
      uKure: kure, uBak: [D.boylam * D2R, D.enlem * D2R], uGunes: D.gunes, uYon: D.yon, uAdaYer: [D.adaBoylam * D2R, D.adaEnlem * D2R, 4.4, D.adaIn], uAnadolu: D.anadolu, uDalga: D.dalga, uNokta: nokta, uNoktaRenk: renk,
      uSay: D.say, uMetin: metinOran, uTur: 0,
      uC0: 0, uC1: 1, uC2: 2, uHarf: 3, uRampa: 4, uDunya: 5, uFoto: 6, uKal: 7, uRakamlar: 8, uAda: 9, uSil: 10,
    }
    const bagla = (birim, t) => { gl.activeTexture(gl.TEXTURE0 + birim); gl.bindTexture(gl.TEXTURE_2D, t) }
    ;[null, null, null, tHarf, tRampa, tDunya, tRampa, tRampa, tRakam, tAda, tBos].forEach((t, i) => bagla(i, t))

    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, ...N); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.clear(gl.DEPTH_BUFFER_BIT)
    gl.depthMask(false)
    kullan('zemin', G); gl.disable(gl.DEPTH_TEST); gl.drawArrays(gl.TRIANGLES, 0, 3)
    const SERIT = gl.TRIANGLE_STRIP
    if (D.kgor > 0) { kullan('kure', G); gl.drawArrays(SERIT, 0, 4) }
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true)
    if (D.dolgu > 0) for (G.uTur of [0, 1]) { kullan('kat', G); gl.drawArraysInstanced(SERIT, 0, 194, 19) }
    const kabart = (t, uAtlas, r, uTon) => { bagla(8, t); kullan('rakam', { ...G, uTon, uAtlas, uRakam: r.flatMap(r => r.slice(0, 4)), uRakamEk: r.flatMap(r => r.slice(4)) }); gl.drawArraysInstanced(SERIT, 0, 4, r.length) }
    if (D.rakamlar.length) kabart(tRakam, [10, .8], D.rakamlar, [1, 1, 1, .17])
    if (D.kutlu > 0) { // "İyi ki doğdun": pastanın kreması ve çikolatası renginde, ekranın solunda, Dünya'ya ve takımyıldıza değmez
      const w = Math.min(1.28, en / U * .67 - .19, .95 * kutluOran)
      kabart(tKutlu, [1, kutluOran], [[.10 + w / 2 - mer[0] / U + gez, (boy / 2 - mer[1]) / U, 0, .5 - .5 * D.kutlu, w / kutluOran, .74]], [1, .94, .87, .20])
    }
    if (D.kolUc > D.kolBas) { kullan('kol', { ...G, uKolUc: [D.kolBas, D.kolUc] }); gl.drawArraysInstanced(SERIT, 0, 482, 1) }
    if (D.patla > 0 && D.patla < 3.4) { kullan('patla', G); gl.drawArrays(SERIT, 0, 4) }
    if (D.egri > 0) { kullan('egri', G); gl.drawArraysInstanced(SERIT, 0, 770, D.acik > 0 ? 20 : 19) }
    if (D.mum > 0) { kullan('mum', G); gl.drawArraysInstanced(SERIT, 0, 4, 19) }
    { kullan('duman', G); gl.drawArraysInstanced(SERIT, 0, 4, 19) }

    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, en, boy); gl.disable(gl.DEPTH_TEST)
    dokular.forEach((t, i) => bagla(i, t)); gl.generateMipmap(gl.TEXTURE_2D)
    kullan('son', G); gl.drawArrays(gl.TRIANGLES, 0, 3)
    G.uN = [en / CW, boy / CH] // buradan sonrası ızgaraya değil ekrana çizilir
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    for (const [ad, x, y, h, esik] of D.fotolar) { // ortası (ekran boyu, ekranın ortasından), boyu, gerçek kalan sınır
      const F = fotolar[ad], b = h * U, e = b * F.oran, px = Math.round(mer[0] + x * U - e / 2), py = Math.round(mer[1] + y * U - b / 2)
      if (px > en + U * .13 || px + e < -U * .13) continue
      bagla(6, F.t); bagla(7, F.kal); bagla(10, ad === D.silinen ? tSil : tBos); kullan('foto', { ...G, uKare: [px, py, e, b], uPay: U * .13, uFpx: F.px, uTohum: F.no, uEsik: esik, uOrtu: ad === D.silinen ? D.sis : 0, uMetinYer: metinYer[ad] ?? metinYer[''] }); gl.drawArrays(SERIT, 0, 4)
    }
    gl.blendFunc(gl.ONE, gl.ONE)
    if (D.burc > 0) {
      const n = burc.cizgi.length - 1, yer = burc.cizgi.map(i => burcYeri(burc.yildiz[i]))
      kullan('cizgi', { ...G, uBurc: D.burc * n, uGor: D.gokGor, uCizgi: yer.slice(1).flatMap((b, i) => [...yer[i], ...b]) }); gl.drawArraysInstanced(SERIT, 0, 4, n)
    }
    kullan('nokta', G); gl.drawArraysInstanced(SERIT, 0, 4, 24)
    if (D.kucuk > 0) { // küçük Dünya yıldızların önünden geçer; Ay kendi yolundan gelir, yollar birleşince onun çevresinde döner
      const [yx, yy] = govde(D.tur, D.yol, -1), y = [mer[0] + (yx - gez) * U, mer[1] + yy * U], z = izdusum(.11 * (1 - D.pasta), .09 * (1 - D.pasta), ustZ + .20 + .24 * D.pasta + .40 * D.mum), q = D.zirve
      const yer = [kar(y[0], z[0], q) + D.ex * U, kar(y[1], z[1], q) + D.ey * U + Math.sin(q * Math.PI) * U * .12 + Math.sin(sn * 1.4) * U * .006 * D.havada]
      dunyaYeri = [(yer[0] - mer[0]) / U, (yer[1] - mer[1]) / U]
      const cisim = ([x, y], r, uAy) => { Object.assign(G, { uKure: [x, y, D.kucuk * U * r, 1], uAy, uBak: [D.aci - D.tur * 2 * Math.PI * 1.5 - sn * .5, .35], uAnadolu: 0, uDalga: 0 }); kullan('kucuk', G); gl.drawArrays(SERIT, 0, 4) }
      const [ax, ay, on] = kolda(D.kolUc, D.yol), w = (sn - D.carpma) * 1.7, k = Math.max(0, D.patla - .09), onde = D.patla ? Math.sin(w) < 0 : on > 0
      const b = U * (1 - .42 * Math.exp(-7 * k) + 5 * k * Math.exp(-4.5 * k)) // tokuşunca geri seker, sonra Dünya'nın çevresinde yörüngeye oturur
      const ayda = () => { if (D.kolUc > 0) cisim(D.patla ? [yer[0] + Math.cos(w) * b * .088, yer[1] + Math.sin(w) * b * .050] : [mer[0] + (ax - gez) * U, mer[1] + ay * U], .018 * (1 - .4 * Math.max(0, 1 - D.kolUc / .35)), 1) } // uzaktan küçük görünür
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
      if (D.kgor > 0) { kullan('kucuk', { ...G, uAy: 0, uKure: [kure[0], kure[1], kure[2], D.kucuk / .8] }); gl.drawArrays(SERIT, 0, 4) } // büyük Dünya küçülürken harfleri yavaş yavaş gerçeğe döner
      else { if (!onde) ayda(); cisim(yer, .046, 0); if (onde) ayda() }
    }
    gl.blendFunc(gl.ONE, gl.ONE)
    if (D.mum > 0) { kullan('alev', G); gl.drawArraysInstanced(SERIT, 0, 4, 19) }
  }

  return {
    ciz,
    // metinler: fotoğraf adı -> onu yazan cümle; '' ötekilerin hepsi. b: 19 yıldız [x, y, parlaklık] ve onları birleştiren sıra
    icerik(metinler, b, kutlu) {
      tKutlu = doku(kutlu, true); kutluOran = kutlu.width / kutlu.height
      for (const ad in metinler) { const m = [...metinler[ad]].slice(0, NM - METIN.length); metinYer[ad] = [METIN.length, m.length]; METIN.push(...m) }
      METIN.forEach((h, i) => { metinOran[i] = murekkep(h) })
      burc = b; dokular.forEach(t => gl.deleteTexture(t)); dokular = [] // harf dokusu yeni harflerle baştan kurulur
    },
    // kal: fotoğrafın neresi gerçek kalsın; koyu yer kişinin üstü, açık yer kenar
    foto(ad, resim, kal) { gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); fotolar[ad] = { no: Object.keys(fotolar).length * 5, t: doku(resim, true), kal: doku(kal), oran: resim.width / resim.height, px: [resim.width, resim.height] }; gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false) },
    yolX, yolda, birim: () => U / dpr, kayma: () => S / dpr,
    // parmakla silinen yer; u, v: fotoğrafın içinde, sol alttan
    sil(u, v) { const g = silinen.createRadialGradient(u * 64, v * 64, 0, u * 64, v * 64, 13); g.addColorStop(0, '#fff'); g.addColorStop(1, '#fff0'); silinen.fillStyle = g; silinen.fillRect(0, 0, 64, 64); silineniYukle() },
    silinmesin() { silinen.clearRect(0, 0, 64, 64); silineniYukle() },
    dunyaYeri: () => dunyaYeri, // küçük Dünya'nın ortaya uzaklığı, ekran birimiyle
    alevler: () => pasta.map(([x, y]) => [x / dpr, (boy - y) / dpr]),
    // i. eğrinin en alt noktası (gölgelendiricideki tepe() ile aynı formül), CSS pikseli
    egriDibi(i) {
      const a = Math.PI * 1.5, u = i / 18, sin = Math.sin
      const dis = .86 * (1 + .10 * sin(2 * a + .6) + .06 * sin(3 * a + 2.1) + .035 * sin(5 * a + .9) + .02 * sin(7 * a + 4)), ic = .085 * (1 + .25 * sin(2 * a + 1.7))
      return this.yer(.11 * u, .09 * u - (kar(dis, ic, u ** .92) + .035 * sin(3 * a + u * 5) * sin(Math.PI * u)) * 1.22)
    },
    burcAdi: () => { const p = burcYeri([.10, -.17]); return [p[0] / dpr, (boy - p[1]) / dpr] },
    // haritadaki noktanın CSS pikseli olarak yeri
    yer: (x, y, z = 0) => { const p = izdusum(x, y, z); return [p[0] / dpr, (boy - p[1]) / dpr] },
  }
}
