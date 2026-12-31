// Los programas de la tarjeta gráfica. Lo que se repite va primero.
// Ruido por celdas con enteros: da lo mismo en un celular que en una computadora.
export const RUIDO = `
uvec3 rev(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v;}
vec3 h33(ivec3 p){return vec3(rev(uvec3(p+ivec3(9000))))*(1./4294967295.);}
float h13(ivec3 p){uvec3 v=uvec3(p+ivec3(9000));uint n=v.x*1597334677u^v.y*3812015801u^v.z*2798796415u;n=(n^(n>>15u))*2246822519u;n=(n^(n>>13u))*3266489917u;return float(n^(n>>16u))*(1./4294967295.);}
float rd(vec3 x){ivec3 i=ivec3(floor(x));vec3 f=fract(x);f=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(mix(h13(i),h13(i+ivec3(1,0,0)),f.x),mix(h13(i+ivec3(0,1,0)),h13(i+ivec3(1,1,0)),f.x),f.y),mix(mix(h13(i+ivec3(0,0,1)),h13(i+ivec3(1,0,1)),f.x),mix(h13(i+ivec3(0,1,1)),h13(i+ivec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p,int n){float s=0.,a=.5;for(int i=0;i<n;i++){s+=a*rd(p);p=p*2.03+vec3(17.3,9.1,4.7);a*=.5;}return s;}
float cresta(vec3 p,int n){float s=0.,a=.5;for(int i=0;i<n;i++){float r=1.-abs(rd(p)*2.-1.);s+=a*r*r;p=p*2.07+vec3(3.1,11.7,7.3);a*=.5;}return s;}
`
// Profundidad en escala logarítmica: con ella caben en la misma escena una sonda y la galaxia.
export const HONDO = `
uniform mat3 vista;uniform vec2 lente,corre;
vec4 pantalla(vec3 d){vec3 v=d*vista;float w=v.z;return vec4(v.x*lente.x+corre.x*w,v.y*lente.y+corre.y*w,(log2(1.+max(w,0.)*1e8)/72.*2.-1.)*w,w);}
`
const CARA = 'uniform int cara;in vec2 uv;out vec4 sale;vec3 rumbo(){vec2 c=uv*2.-1.;return normalize(cara==0?vec3(1.,-c.y,-c.x):cara==1?vec3(-1.,-c.y,c.x):cara==2?vec3(c.x,1.,c.y):cara==3?vec3(c.x,-1.,-c.y):cara==4?vec3(c.x,-c.y,1.):vec3(-c.x,-c.y,-1.));}\n'

// ---------- Mapas de cada mundo ----------
const CRATER = `uniform float semilla;
// Cráteres: cada celda puede tener uno, con su borde levantado y su fondo hundido.
void crateres(vec3 p,float f,float k,inout float h,inout float luz){vec3 q=p*f;ivec3 c=ivec3(floor(q));
 for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){ivec3 i=c+ivec3(x,y,z);vec3 r=h33(i+int(semilla)*31);vec3 o=(vec3(i)+r)/f;float R=(.12+.36*r.y*r.y)/f;float l=length(o);if(abs(l-1.)>R*.9)continue;
  float d=distance(p,o/l)/R;if(d>2.4)continue;float s=k*R;h+=s*(d<1.?(d*d-.9)*.75:.10*exp(-(d-1.)*3.2)*1.);h+=s*.18*exp(-cuad((d-1.)*6.));luz+=step(.93,r.x)*exp(-d*1.6)*.5;}}
`
// Piedra y hielo: dos tonos, manchas grandes, cráteres de varios tamaños y los rasgos con nombre en su lugar verdadero.
export const ROCA = CARA + RUIDO + CRATER + `
uniform vec3 claro,oscuro,mancha;uniform vec4 forma;uniform vec4 rasgo[48];uniform vec4 tinte[48];uniform int cuantos;uniform float grietas;
void main(){vec3 p=rumbo();float g=fb(p*forma.x+semilla,6),m=fb(p*forma.x*2.7+semilla*2.+g*1.5,5),d=fb(p*31.+semilla,4);
 float h=(g-.5)*.05+(d-.5)*.012,luz=0.;
 // Terrenos de distinta edad y composición: unos más tibios, otros más grises.
 float te=fb(p*forma.x*1.4+semilla*3.7+m,5),ve=cresta(p*forma.x*3.1+g*2.+semilla,5);
 vec3 c=mix(oscuro,claro,smoothstep(.30,.66,g*.45+m*.35+te*.2));c*=mix(vec3(1.05,1.,.92),vec3(.96,1.,1.05),smoothstep(.34,.60,te));c*=.80+.42*ve;h+=(ve-.45)*.030*(.35+forma.y);
 if(forma.y>0.){crateres(p,3.2,forma.y,h,luz);crateres(p,7.,forma.y,h,luz);crateres(p,15.,forma.y,h,luz);crateres(p,33.,forma.y,h,luz);crateres(p,71.,forma.y,h,luz);}
 if(grietas<0.)for(int o=0;o<2;o++){float f=o==0?4.5:9.;vec3 q=p*f;ivec3 ci=ivec3(floor(q));for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){ivec3 i=ci+ivec3(x,y,z);vec3 w=h33(i+91+o*17);if(w.z>.42)continue;vec3 u=(vec3(i)+w)/f;float l=length(u);if(abs(l-1.)>.12/f)continue;float R=(.05+.13*w.x*w.x)/f,e2=distance(p,u/l)/R+(d-.47)*1.6;
  c=mix(c,mix(vec3(.62,.24,.05),vec3(.95,.86,.55),step(.5,w.y)),exp(-e2*e2*.10)*.45);float k=1.-smoothstep(.8,1.15,e2);c=mix(c,vec3(.035,.022,.018),k*.9);h-=k*.012;h+=.008*exp(-cuad((e2-1.3)*3.));}}
 if(grietas>0.){vec3 q=p+.10*(vec3(fb(p*2.2+3.,4),fb(p*2.2+8.,4),fb(p*2.2+13.,4))-.47)+.012*(vec3(d,m,g)-.5);float a=0.;
  for(int i=0;i<34;i++){vec3 z=h33(ivec3(i,int(semilla),7)),n=normalize(z*2.-1.),w=h33(ivec3(i,int(semilla),19));float e=abs(dot(q,n)-(w.x-.5)*.9);float an=(.0035+.011*w.y*w.y);vec3 t=normalize(cross(n,vec3(.3,.5,.8)));float hasta=smoothstep(-.9+w.z*1.1,-.5+w.z*1.1,dot(p,t));
   float l=exp(-e*e/(an*an));a=max(a,l*hasta*(.35+.65*w.y));a=max(a,exp(-cuad((e-an*1.9)/(an*.5)))*.5*hasta*step(.6,w.y));}
  a*=.55+.75*m;c=mix(c,mancha,clamp(a,0.,1.)*grietas);h+=a*.010*grietas;}
 for(int i=0;i<cuantos;i++){vec4 r=rasgo[i],t=tinte[i];float e=distance(p,r.xyz)/r.w;if(e>7.)continue;float w=(fb(p*9./max(r.w,.12)*.35+float(i)*3.,4)-.47)*1.5;
  if(t.w<.5){float k=1.-smoothstep(.72,1.12,e+w);c=mix(c,t.rgb*(.86+.28*m),k*.92);h=mix(h,h*.25-.012,k);}
  else if(t.w<1.5){float an=atan(dot(p,normalize(cross(r.xyz,vec3(.1,.2,1.)))),dot(p,normalize(cross(cross(r.xyz,vec3(.1,.2,1.)),r.xyz))));float ra=smoothstep(.45,.95,rd(vec3(cos(an)*7.,sin(an)*7.,float(i)*5.)))*exp(-e*.42)*smoothstep(.9,1.6,e);c=mix(c,t.rgb,clamp(ra*.75+smoothstep(1.25,.6,e)*.55,0.,1.));h+=r.w*.10*(e<1.?(e*e-.8):.2*exp(-(e-1.)*3.));}
  else if(t.w<2.5){float k=exp(-e*e*1.6);h+=r.w*.16*k-r.w*.05*exp(-e*e*70.);c=mix(c,t.rgb,k*.55);}
  else{float k=smoothstep(1.1,.7,e+w*1.3);c=mix(c,t.rgb*(.94+.1*m),k);h=mix(h,h*.3+.008,k);}}
 c=mix(c,claro*1.25,clamp(luz,0.,.6));c*=.70+.62*d+.10*fb(p*83.+m*3.,3);h+=(fb(p*58.+semilla,4)-.47)*.010;
 sale=vec4(clamp(c,0.,1.),clamp(h*4.+.5,0.,1.));}`
// Gas: bandas por latitud, viento que las retuerce y óvalos en su lugar.
export const GAS = CARA + RUIDO + `
uniform sampler2D bandas;uniform vec4 forma;uniform vec4 rasgo[48];uniform vec4 tinte[48];uniform int cuantos;uniform float semilla;
vec3 gira(vec3 p,vec3 c,float a){float s=sin(a),k=cos(a);return p*k+cross(c,p)*s+c*dot(c,p)*(1.-k);}
void main(){vec3 p=rumbo(),q=p;float lat=asin(clamp(p.z,-1.,1.));vec3 suma=vec3(0.);float cub=0.,alto=0.;
 for(int i=0;i<cuantos;i++){vec4 r=rasgo[i];vec3 d=p-r.xyz;d.z*=1.7;float e=length(d)/r.w;q=gira(q,r.xyz,(r.z>0.?-1.:1.)*3.4*exp(-e*e*.9));float k=smoothstep(1.02,.62,e);
  // Los óvalos son espirales: anillos de nube que se enroscan hacia el centro.
  float an=atan(d.z,dot(d,normalize(cross(r.xyz,vec3(0.,0.,1.)))));float es=.5+.5*sin(e*17.+an*2.+fb(p*30.,3)*5.);suma+=tinte[i].rgb*(.80+.34*es)*k*tinte[i].w;cub=max(cub,k*tinte[i].w);alto+=k*(.10+.10*es)-.16*exp(-cuad((e-1.12)/.16));}
 vec3 z=q*vec3(forma.x,forma.x,forma.x*5.);float w1=fb(z+semilla,6)-.48,w2=fb(z*2.9+w1*3.+semilla,6)-.48,w3=fb(q*vec3(forma.x*5.,forma.x*5.,forma.x*16.)+w2*5.+semilla,5)-.48;
 // Los remolinos crecen donde dos bandas vecinas corren en sentidos opuestos.
 float corte=elev(abs(sin(lat*forma.w)),.7)*.75+.25;float l=asin(clamp(q.z,-1.,1.))+(w1*.10+w2*.060+w3*.026)*forma.y*corte;
 vec3 c=texture(bandas,vec2(l/3.14159+.5,.5)).rgb,c2=texture(bandas,vec2((l+.045*forma.y)/3.14159+.5,.5)).rgb;
 float hilos=fb(vec3(q.xy*forma.x*2.2,q.z*forma.x*30.)+w2*5.,5)-.48,riz=cresta(q*vec3(forma.x*4.,forma.x*4.,forma.x*13.)+w1*4.+semilla*2.,5);
 c=mix(c,c2,smoothstep(.45,.8,riz)*.35);c*=1.+hilos*forma.z*1.5+w2*forma.z*1.3+w3*forma.z*1.6;c=mix(c,c*vec3(1.16,.97,.80),clamp((riz-.45)*forma.z*2.2,0.,1.));c+=max(w3-.10,0.)*forma.z*.75*vec3(1.,.98,.93)*corte;
 c=mix(c,suma/max(cub,.001)*(1.+w2*.6+w3*.5),cub*.88);
 float h=.5+w2*.34+w3*.42+hilos*.22+(riz-.45)*.16+alto;sale=vec4(clamp(c,0.,1.),clamp(h,0.,1.));}`
// Un mapa rectangular (foto) pasado a las seis caras. Lo que las fotos no alcanzan a ver se completa con cráteres y grano dibujados.
export const FOTO = CARA + RUIDO + CRATER + `uniform sampler2D foto,alto;uniform float conAlto,corre;uniform vec4 modo;
// Ampliar con una curva suave: con líneas rectas se notarían los cuadros de la foto.
vec4 curva(sampler2D t,vec2 u){vec2 n=vec2(textureSize(t,0)),q=u*n-.5,f=fract(q);q-=f;vec2 a=f*f*f,b=1.+3.*f+3.*f*f-3.*a,c=4.-6.*f*f+3.*a,d=1.-3.*f+3.*f*f-a,s0=d+c,s1=b+a;vec2 p0=(q-.5+c/s0)/n,p1=(q+1.5+a/s1)/n;s0/=6.;s1/=6.;
 return (textureLod(t,vec2(p0.x,p0.y),0.)*s0.x+textureLod(t,vec2(p1.x,p0.y),0.)*s1.x)*s0.y+(textureLod(t,vec2(p0.x,p1.y),0.)*s0.x+textureLod(t,vec2(p1.x,p1.y),0.)*s1.x)*s1.y;}
// Cerca de los polos cada cuadro de la foto es una rebanada muy delgada: se juntan varias para que no salgan rayos.
vec4 pareja(sampler2D t,vec2 u,float c){if(c>.8)return curva(t,u);vec4 s=vec4(0.);float a=min(1./max(c,.001),64.)/float(textureSize(t,0).x);for(int i=0;i<9;i++)s+=curva(t,u+vec2((float(i)-4.)/9.*a,0.));return s/9.;}
// Lo claro no siempre es alto: puede ser sal o hielo. Se levanta poco, y lo oscuro sí se hunde.
float baja(float x){return x<0.?x:.06*(1.-exp(-x/.06));}
void main(){vec3 p=rumbo();float co=length(p.xy);vec2 u=vec2(atan(p.y,p.x)/6.2831853+.5+corre,.5-asin(clamp(p.z,-1.,1.))/3.14159265);u.x=fract(u.x);
 if(modo.w<=0.){sale=vec4(textureLod(foto,u,0.).rgb,conAlto>0.?textureLod(alto,u,0.).r:.5);return;}
 vec3 c=pareja(foto,u,co).rgb,L=vec3(.3,.59,.11);float h=conAlto>0.?pareja(alto,u,co).r:.5+baja(sqrt(dot(c,L))-sqrt(dot(textureLod(foto,u,5.).rgb,L)))*modo.x,r=0.,luz=0.;
 if(modo.y>0.){crateres(p,33.,modo.y,r,luz);crateres(p,71.,modo.y,r,luz);crateres(p,139.,modo.y,r,luz);c*=clamp(1.+r*22.,.8,1.18);h+=r*4.;}
 if(modo.z>0.){float a=fb(p*58.+semilla,4)-.47,b=fb(p*171.+semilla,3)-.44;c*=1.+(a*.34+b*.42)*modo.z;h+=(a*.05+b*.03)*modo.z;}
 sale=vec4(clamp(c,0.,1.),clamp(h,0.,1.));}`
// Nubes de la Tierra: las mismas que cubren la esfera de la portada.
export const NUBES = CARA + RUIDO + `
vec3 pt(float la,float lo){la*=.0174533;lo*=.0174533;return vec3(cos(la)*cos(lo),cos(la)*sin(lo),sin(la));}
vec3 gira(vec3 p,vec3 c,float a){float s=sin(a),k=cos(a);return p*k+cross(c,p)*s+c*dot(c,p)*(1.-k);}
void main(){vec3 p=rumbo();float l=degrees(asin(clamp(p.z,-1.,1.))),ex=0.;vec3 q=p;
 for(int i=0;i<8;i++){vec4 c=i==0?vec4(21.,-54.,.11,1.):i==1?vec4(55.,-29.,.17,1.):i==2?vec4(-47.,-18.,.22,-1.):i==3?vec4(17.,133.,.12,1.):i==4?vec4(49.,-168.,.24,1.):i==5?vec4(-50.,78.,.24,-1.):i==6?vec4(-44.,-122.,.22,-1.):vec4(-16.,72.,.10,-1.);
  vec3 o=pt(c.x,c.y);float d=distance(p,o)/c.z;q=gira(q,o,c.w*3.4*exp(-d*d*.8));ex+=(.16*exp(-d*d*.9)-.30*exp(-d*d*90.))*step(d,4.);}
 float k=abs(l),cov=.43+.10*exp(-cuad((k-5.)/6.))-.13*exp(-cuad((k-24.)/10.))+.11*exp(-cuad((k-56.)/13.));
 vec3 w=vec3(fb(q*2.2+1.7,4),fb(q*2.2+9.2,4),fb(q*2.2+17.3,4))-.47;vec3 r=q*vec3(3.4,3.4,5.2)+w*2.1;
 float g=fb(r,5),d=fb(r*3.1+w*4.,5),e=fb(q*34.+w*9.+d*2.,4),h=fb(q*96.+e*2.,3);
 float c=g*.52+d*.27+e*.17+h*.09+ex,a=smoothstep(1.-cov-.02,1.-cov+.23,c);a*=mix(.62,1.,smoothstep(.36,.62,e*.6+h*.4+a*.2));sale=vec4(vec3(a),a);}`

// ---------- Un mundo ----------
// Un cuadro que mira a la cámara; en cada punto se calcula dónde toca el rayo a la esfera. El borde siempre sale perfecto.
export const CUADRO = HONDO + `uniform vec3 centro;uniform float radio,ancho;uniform vec3 cx,cy;out vec3 rayo;
void main(){vec2 q=vec2(gl_VertexID&1,(gl_VertexID>>1)&1)*2.-1.;vec3 d=centro+(cx*q.x+cy*q.y)*radio*ancho;rayo=d/radio;gl_Position=pantalla(d);}`
export const MUNDO = RUIDO + `
in vec3 rayo;out vec4 sale;
uniform samplerCube mapa,nubes,noche;uniform sampler2D aro;uniform vec3 c,sol;uniform mat3 ejes;uniform float achata,px,relieve,gas,brillo,conNubes,giroNubes,t,fino,solAng,rojo,aurora,semilla;
uniform float claro,sombreado,alza,tope,blando,luces;uniform vec4 rebote;uniform vec3 reboteC;uniform vec4 aire;uniform vec4 aire2;uniform vec4 anillo;uniform vec4 sombra[4];uniform vec3 polo;uniform vec4 golpe,golpe2;uniform vec3 golpeC;
float dens(float h){return exp(-max(h,0.)/aire2.x);}
float tapa(vec3 p){float l=1.;for(int i=0;i<4;i++){vec4 s=sombra[i];if(s.w<=0.)continue;vec3 v=s.xyz-p;float a=dot(v,sol);if(a<=0.)continue;float d=length(v-sol*a),w=a*solAng,u=s.w-w,e=s.w+w;float k=smoothstep(u,e,d);float menos=u<0.?1.-cuad(s.w/w):0.;l*=mix(menos,1.,k);}return l;}
vec4 aroEn(float r,float w){float u=(r-anillo.x)/(anillo.y-anillo.x),e=max(w/(anillo.y-anillo.x),1e-5);vec4 a=textureLod(aro,vec2(clamp(u,0.,1.),.5),log2(max(e*2048.,1.)));a.a*=smoothstep(-e,e,u)*smoothstep(1.+e,1.-e,u);return a;}
void main(){
 vec3 d0=normalize(rayo),k=vec3(1.,1.,1./(1.-achata));vec3 o=-c*k,dd=(d0*ejes)*k;float ld=length(dd);vec3 d=dd/ld;
 float tm=-dot(o,d);vec3 p0=o+d*tm;float r0=length(p0),hz=1.-r0*r0;
 float borde=px*max(1.,tm)*.75;float cubre=clamp((1.-r0)/borde+.5,0.,1.);
 float th=tm-sqrt(max(hz,0.));vec3 p=normalize(o+d*th);if(hz<0.)p=normalize(p0);
 // En la orilla el disco se acaba de golpe y la tarjeta leería el mapa de más lejos: se le pone un tope y no salen puntos claros.
 vec3 gx=dFdx(p),gy=dFdy(p);float gm=px*max(th,0.)*8.;gx*=min(1.,gm/max(length(gx),1e-9));gy*=min(1.,gm/max(length(gy),1e-9));
 vec4 suma=vec4(0.);float rA=length((p-sol*(p.z/(abs(sol.z)<1e-4?1e-4:sol.z))).xy),finoA=clamp(fwidth(rA)*1.2,.002,.12);
 vec3 luz=vec3(1.,.97,.93)*1.9,tinte=aire.rgb/max(max(aire.r,aire.g),max(aire.b,.001));
 if(cubre>0.){
  vec3 n=normalize(p*k);float mu0=dot(n,sol),mu=max(dot(n,-d0*ejes),0.);
  vec4 m=textureGrad(mapa,p,gx,gy);vec3 alb=m.rgb*claro;vec3 nn=n;
  float som=1.;
  if(relieve>0.){vec3 a=normalize(cross(abs(p.z)>.95?vec3(1,0,0):vec3(0,0,1),p)),b=cross(p,a);float N=float(textureSize(mapa,0).x),an=length(fwidth(p)),e=max(1.6/N,an*.8),lo=max(0.,log2(an*N*.5));if(blando>.5){e=max(e,3.4/N);lo=max(lo,.9);}
   float hx=textureLod(mapa,p+a*e,lo).a-textureLod(mapa,p-a*e,lo).a,hy=textureLod(mapa,p+b*e,lo).a-textureLod(mapa,p-b*e,lo).a;
   // Los huecos reciben menos luz del cielo y guardan polvo: se ven un poco más oscuros que los bordes.
   float hu=m.a-textureLod(mapa,p,max(lo,log2(N/42.))).a;alb*=clamp(1.+hu*(blando>.5?.7:gas>.5?.7*smoothstep(-.05,.45,mu0):1.9),.62,1.35);
   if(fino>0.){float z0,f=95.,am=.030;for(int i=0;i<3;i++){vec3 q=p*f;float z=rd(q)+.5*rd(q*2.3);hx+=((rd((p+a*.12/f)*f)+.5*rd((p+a*.12/f)*f*2.3))-z)*am*fino;hy+=((rd((p+b*.12/f)*f)+.5*rd((p+b*.12/f)*f*2.3))-z)*am*fino;alb*=1.+(z-.75)*.13*fino;f*=3.3;am*=.62;}}
   vec3 gr=(a*hx+b*hy)*relieve/e*(blando>.5?.022:.05);nn=normalize(n-gr/(1.+tope*length(gr)));
   // Cada monte tapa el Sol a lo que tiene detrás: se camina hacia la luz y se ve si algo estorba.
   if(gas>.5)nn=normalize(mix(n,nn,smoothstep(-.02,.40,mu0)));
   if(gas<.5&&sombreado>0.&&mu0>-.12&&mu0<.80){vec3 ts=normalize(sol-n*mu0);float tn=max(mu0,0.)/sqrt(max(1.-mu0*mu0,.001)),K=alza,suave=blando>.5?1.2:0.,h0=textureLod(mapa,p,lo+suave).a*K,d=max(.0035,an)*(.8+.4*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))));
    for(int i=0;i<10;i++){float hh=textureLod(mapa,normalize(p+ts*d),lo+suave).a*K-d*d*.5;som=min(som,clamp(1.+(h0+d*tn-hh)/(d*(blando>.5?.42:.16)+.0005),0.,1.));d*=1.42;}som=mix(1.,som,sombreado);}}
  float l0=dot(nn,sol);
  float dia=gas>.5?smoothstep(-.10,.26,mu0)*max(mix(mu0,l0,.85)+.04,0.)*mix(.55,1.,som):max(l0,0.)*smoothstep(-.05,.10,mu0)*som;
  // Sin aire, el borde del disco brilla casi igual que el centro: por eso la Luna llena se ve plana.
  if(aire.w<=0.&&gas<.5)dia*=mix(1.,1.35/(max(mu,.0)+max(mu0,0.)+.42),.45);
  if(gas>.5){dia*=mix(.34,1.08,elev(mu,.55));alb=elev(alb,vec3(1.+.35*(1.-mu)));}
  float s=tapa(p);
  if(anillo.y>0.&&abs(sol.z)>1e-4){float ta=-p.z/sol.z;if(ta>0.)s*=1.-aroEn(rA,finoA).a*.86;}
  float nu=0.;vec3 rb=reboteC*mix(rebote.w*elev(max(dot(nn,rebote.xyz)*.8+.2,0.),1.4),1.1,clamp((rebote.w-2.)*2.,0.,1.));
  if(conNubes>0.){float cg=cos(giroNubes),sg=sin(giroNubes);mat3 g=mat3(cg,sg,0.,-sg,cg,0.,0.,0.,1.);nu=texture(nubes,g*p).r;float al2=min(.030,.007/max(mu0,.12));float so=max(texture(nubes,g*normalize(p+sol*al2)).r,.8*texture(nubes,g*normalize(p+sol*al2*2.)).r);
   float mar=smoothstep(1.12,1.45,alb.b/(max(alb.r,alb.g)+.0015));alb=mix(alb*1.55,vec3(.004,.018,.050)+alb*.42,mar);
   vec3 hh=normalize(sol-d0*ejes);float gl=max(dot(n,hh),0.),es=(elev(gl,70.)*.15+elev(gl,12.)*.045)*(.7+.6*fb(p*60.,3));
   vec3 ocaso=mix(vec3(1.18,.60,.30),vec3(1.),smoothstep(-.02,.34,mu0));vec3 col=alb*luz*ocaso*dia*(1.-.62*so*(1.-nu))+luz*es*mar*(1.-nu)*s*smoothstep(0.,.1,mu0)*vec3(1.,.9,.75);
   col=mix(col,vec3(.96,.98,1.)*ocaso*luz*.62*(smoothstep(-.06,.35,mu0)*(.22+max(mu0,0.)*.9)*clamp(1.+(nu-so)*2.8,.32,1.4)),nu*.93);
   col*=mix(.03,1.,s);float nc=smoothstep(.06,-.14,mu0);vec3 lu=texture(noche,p).rgb;col+=lu*luces*vec3(1.,.74,.42)*1.7*nc*(1.-nu*.75)+alb*vec3(.42,.62,1.)*.016*nc;suma.rgb=col+mix(alb,vec3(.55),nu*.9)*rb;
  }else{
   if(rojo>0.)s=1.-exp(-60.*elev(s,.75));vec3 col=alb*luz*dia*s;if(rojo>0.)col+=alb*vec3(.55,.13,.035)*rojo*(1.-s)*max(mu0,0.)*.75;
   suma.rgb=col+alb*brillo+alb*rb;}
  float pol=0.;if(golpe.w>0.){float a=acos(clamp(dot(p,golpe.xyz),-1.,1.)),z=fb(p*(1.6/golpe.w)+3.,5)-.47,z2=fb(p*5.+7.,5)-.47,e=a/golpe.w+z*mix(1.5,.3,gas),lu=max(mu0,0.)*smoothstep(-.05,.10,mu0)*s;
   float q=smoothstep(1.25,.55,e)*golpe2.z;suma.rgb=mix(suma.rgb,golpeC*luz*lu*(1.+z*1.8),clamp(q,0.,1.));
   float v=smoothstep(.45,-.25,a+z2*1.1-golpe2.y)*golpe2.w;suma.rgb=mix(suma.rgb,vec3(.200,.098,.036)*luz*lu*(.70+z2*1.9),clamp(v,0.,1.));pol=clamp(v,0.,1.);
   vec3 gb=p*(2.6/golpe.w);gb+=2.2*(vec3(fb(gb*1.3,3),fb(gb*1.3+9.,3),fb(gb*1.3+23.,3))-.47);float br=cresta(gb,4);suma.rgb+=vec3(1.,.33,.07)*golpe2.x*(exp(-cuad((e-1.05)/.30))*1.5+smoothstep(1.1,.3,e)*elev(br,2.5)*2.6)*(1.-v*.8);}
  suma.a=1.;
  if(aire.w>0.){float x=1./max(mu,.06);float tau=aire.w*min(x,9.);float cre=smoothstep(-.18,.20,mu0);vec3 atar=mix(vec3(1.),vec3(1.5,.62,.28),smoothstep(.22,-.06,mu0)*aire2.y);
   vec3 v=(1.-exp(-aire.rgb*tau))*mix(vec3(1.),tinte,min(1.,aire.w*1.2))*(1.-pol*.78);suma.rgb=suma.rgb*(1.-v*.55)+v*luz*.24*cre*atar*mix(.12,1.,s);}
 }
 // El aire que asoma por el borde.
 if(aire.w>0.&&cubre<1.){float h=max(r0-1.,0.);vec3 b=normalize(p0);float mu0=dot(b,sol);float tau=aire.w*dens(h)*11.;float cre=smoothstep(-.30,.22,mu0);float ade=elev(max(dot(-sol,-d),0.),18.);vec3 atar=mix(vec3(1.),vec3(1.6,.60,.26),smoothstep(.24,-.10,mu0)*aire2.y);
  vec3 v=(1.-exp(-aire.rgb*tau))*mix(vec3(1.),tinte,min(1.,aire.w*1.2))*luz*(.26*cre*atar+ade*vec3(1.5,.8,.4)*smoothstep(-.5,.1,mu0+.35));float a=1.-exp(-dot(aire.rgb,vec3(.33))*tau);suma=mix(vec4(v,a*.8),suma,cubre);}
 else suma*=cubre;
 // Auroras: una corona alrededor de cada polo magnético, más ancha cuando la tormenta es fuerte.
 if(aurora>0.){float ro=1.022;float h2=ro*ro-r0*r0;if(h2>0.){for(int i=0;i<2;i++){float ta=tm+(i==0?-1.:1.)*sqrt(h2);if(i==1&&hz>0.)break;vec3 q=normalize(o+d*ta);float la=dot(q,polo);float an=acos(clamp(abs(la),0.,1.));float an0=.33+.19*aurora;vec3 w=vec3(q.xy*7.,t*.18+q.z*2.);float nz=fb(w,4)-.47;float f=exp(-cuad((an-an0-nz*.12)/(.035+.05*aurora)));float ray=.55+.9*rd(vec3(q.xy*46.+nz*4.,t*.35));float osc=smoothstep(.10,-.16,dot(q,sol));suma.rgb+=mix(vec3(.10,1.,.42),vec3(.85,.16,.42),smoothstep(.0,.09,an0-an+nz*.12))*f*ray*osc*(.28+aurora*1.2);}}}
 // Anillos: la parte de atrás queda detrás del planeta y la de adelante, encima.
 if(anillo.y>0.&&abs(d.z)>1e-5){float ta=-o.z/d.z;if(ta>0.){vec3 q=o+d*ta;float r=length(q.xy);vec4 a=aroEn(r,px*ta/max(abs(d.z),.04)*.8);if(a.a>0.){
  float som=1.;{float b=dot(q,sol);vec3 w=q-sol*b;if(b<0.)som=smoothstep(.985,1.02,length(w));}som=min(som,tapa(q));
  float mismo=step(0.,sol.z*-d.z);float ang=max(abs(sol.z),.05);float con=mismo>.5?(.55+.45*min(1.,ang*4.)):(.10+.5*(1.-a.a)*a.a*3.);
  vec3 col=a.rgb*luz*.60*con*(som*.985+.015);float al=a.a;bool atras=hz>0.&&ta>th;
  if(atras){suma.rgb+=col*al*(1.-suma.a);suma.a+=al*(1.-suma.a);}else{suma.rgb=mix(suma.rgb,col,al);suma.a=mix(suma.a,1.,al);}}}}
 if(suma.a<.002&&dot(suma.rgb,vec3(1.))<.002)discard;
 // Solo lo sólido marca profundidad; lo demás deja ver las órbitas.
 gl_FragDepth=cubre>.5?gl_FragCoord.z:1.;sale=suma;}`

// ---------- El Sol ----------
export const SOL = RUIDO + `
in vec3 rayo;out vec4 sale;uniform vec3 c;uniform mat3 ejes;uniform float t,px,corona,cerca,estallido;uniform vec4 region[8];uniform vec3 donde;
vec3 calor(float k){return mix(mix(vec3(.55,.06,.0),vec3(1.,.34,.04),smoothstep(0.,.45,k)),mix(vec3(1.,.62,.20),vec3(1.,.93,.74),smoothstep(.6,1.,k)),smoothstep(.35,.75,k));}
void main(){vec3 d=normalize(rayo);float tm=dot(c,d);vec3 p0=d*tm-c;float r0=length(p0);float borde=px*tm*.8;vec3 col=vec3(0.);float cu=clamp((1.-r0)/borde+.5,0.,1.);
 vec3 b=normalize(p0*ejes);
 if(cu>0.){float h=sqrt(max(1.-r0*r0,0.));vec3 p=normalize((p0-d*h)*ejes);float mu=h;
  // Granos que hierven: el gas sube por el centro y baja por las orillas.
  float T=t*.05;vec3 w=vec3(fb(p*5.+T,4),fb(p*5.+7.3-T,4),fb(p*5.+13.1+T*.7,4))-.47;
  float g=fb(p*17.+w*3.5+T*1.7,5),f=1.-abs(rd(p*42.+w*9.+T*3.)*2.-1.),gr=mix(.5,rd(p*150.+w*14.+T*8.),cerca)*.6+mix(.5,rd(p*310.-T*9.),cerca)*.4;
  float k=.56+(g-.47)*.62+(f-.5)*.16+(gr-.5)*.46*cerca;float fac=0.,som=0.;
  for(int i=0;i<8;i++){vec4 r=region[i];if(r.w<=0.)continue;float e=distance(p,r.xyz)/r.w;if(e>3.)continue;float z=(fb(p*26.+float(i)*4.,4)-.47);fac+=exp(-e*e*.7)*(.5+z*2.2);som=max(som,smoothstep(.62,.30,e+z*1.5)+.45*smoothstep(.95,.62,e+z*1.5));}
  k+=max(fac,0.)*.55*(1.-som);float osc=mix(.22,1.,elev(mu,.6));k*=osc;k=mix(k,.10+gr*.05,clamp(som,0.,1.)*.86);
  col=calor(clamp(k,0.,1.4))*(1.05+2.3*elev(max(k,0.),2.2));
  float e=distance(p,donde);col+=vec3(1.,.95,.85)*estallido*(9.*exp(-e*e*900.)+1.6*exp(-e*e*60.));}
 // Cromosfera, protuberancias y corona.
 float h=max(r0-1.,0.);float an=atan(b.y,b.x);vec3 q=b*3.;
 float pro=0.;{float z=fb(b*7.+vec3(0.,0.,t*.012),5),z2=cresta(b*vec3(21.)+vec3(h*22.-t*.05),4);float alto=.012+max(z-.56,0.)*.62;pro=smoothstep(alto,alto*.15,h)*(.35+z2*1.1)*step(.55,z)*smoothstep(-borde,borde,r0-1.);}
 col+=vec3(1.,.23,.10)*pro*1.5*(1.-cu)+vec3(1.,.36,.14)*exp(-h*150.)*1.5*(1.-cu);
 float hebra=cresta(vec3(b*5.5)+vec3(0.,0.,log(1.+h*3.)*.5-t*.004),4),lob=fb(b*2.1+vec3(t*.003),3);
 float co=exp(-h*3.1)*.42+.085/(1.+h*h*5.)+.018/(1.+h*.6);co*=mix(1.,.35+hebra*1.5,smoothstep(.0,.35,h))*(.55+lob*1.0);
 col+=vec3(1.,.80,.60)*co*corona*(1.-cu)*smoothstep(ANCHO,ANCHO*.35,r0);
 sale=vec4(col,cu);gl_FragDepth=cu>.5?gl_FragCoord.z:1.;}`.replaceAll('ANCHO', '7.5')

// ---------- Líneas, puntos y colas ----------
// Una órbita. Cada punto se calcula a partir de dónde está el mundo, así la línea siempre pasa justo por él.
export const ORBITA_V = HONDO + `uniform vec3 donde,ea,eb;uniform float E0,e,grueso,abre,hueco;uniform vec2 pant;out float va,lado,nace;
vec3 en(float u){float s=2.*sin(u*.5);return donde-ea*sin(E0+u*.5)*s+eb*cos(E0+u*.5)*s;}
void main(){int i=gl_VertexID>>1;float N=NN.,s=float(i)/N*2.-1.;float u=s*(abre+(1.-abre)*s*s)*3.14159265;vec3 a=en(u);float s2=s+.004,u2=s2*(abre+(1.-abre)*s2*s2)*3.14159265;vec3 b=en(u2);
 vec4 A=pantalla(a),B=pantalla(b);vec2 q=(B.xy/max(B.w,1e-12)-A.xy/max(A.w,1e-12))*pant;float l=length(q);vec2 n=l>1e-5&&A.w>0.&&B.w>0.?vec2(-q.y,q.x)/l:vec2(0.,1.);lado=float(gl_VertexID&1)*2.-1.;
 A.xy+=n*lado*(grueso+1.)/pant*A.w;va=u;nace=smoothstep(hueco,hueco*2.2,distance(a,donde));gl_Position=A;}`
export const ORBITA_F = `in float va,lado,nace;out vec4 sale;uniform vec4 color;uniform float grueso,estela;
void main(){float a=1.-smoothstep(grueso/(grueso+1.)*.6,1.,abs(lado));
 // Detrás del mundo la estela brilla y se va apagando: así se ve hacia dónde va.
 float at=va<0.?-va/6.2831853:1.-va/6.2831853;a*=mix(.30,1.,elev(1.-at,estela))*nace;sale=vec4(color.rgb*color.a*a,0.);}`
// Una trayectoria cualquiera: puntos ya calculados, restada la cámara.
export const HILO_V = HONDO + `layout(location=0)in vec4 a;layout(location=1)in vec4 b;uniform vec2 pant;uniform float grueso;out float va,lado;
void main(){lado=float(gl_VertexID&1)*2.-1.;bool fin=gl_VertexID>1;vec4 A=pantalla(a.xyz),B=pantalla(b.xyz);if(A.w<=0.||B.w<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}vec2 q=(B.xy/B.w-A.xy/A.w)*pant;float l=length(q);vec2 n=l>1e-5?vec2(-q.y,q.x)/l:vec2(0.,1.);vec4 P=fin?B:A;P.xy+=n*lado*(grueso+1.)/pant*P.w;va=fin?b.w:a.w;gl_Position=P;}`
export const HILO_F = 'in float va,lado;out vec4 sale;uniform vec4 color;uniform float grueso;void main(){float a=1.-smoothstep(grueso/(grueso+1.)*.6,1.,abs(lado));sale=vec4(color.rgb*color.a*a*va,0.);}'
// Miles de asteroides verdaderos: cada uno resuelve su propia órbita en la tarjeta gráfica.
export const POLVO_V = HONDO + `layout(location=0)in vec3 a;layout(location=1)in vec3 b;uniform vec3 cam;uniform float dias,tam,luz;uniform vec2 lejos;out float br;
void main(){float ax=a.x,e=a.y;float M=b.z+dias*.01720209895/(ax*sqrt(ax));M=mod(M+3.14159265,6.2831853)-3.14159265;float E=M+e*sin(M);for(int i=0;i<4;i++)E-=(E-e*sin(E)-M)/(1.-e*cos(E));
 float x=ax*(cos(E)-e),y=ax*sqrt(1.-e*e)*sin(E),ci=cos(a.z),si=sin(a.z),cn=cos(b.x),sn=sin(b.x),cw=cos(b.y),sw=sin(b.y);
 vec3 p=vec3((cn*cw-sn*sw*ci)*x-(cn*sw+sn*cw*ci)*y,(sn*cw+cn*sw*ci)*x+(cn*cw*ci-sn*sw)*y,sw*si*x+cw*si*y)-cam;gl_Position=pantalla(p);float d=length(p);br=luz*clamp(lejos.x/d,.12,1.)*smoothstep(0.,lejos.y,d);gl_PointSize=tam;}`
export const POLVO_F = 'in float br;out vec4 sale;uniform vec3 color;void main(){vec2 q=gl_PointCoord*2.-1.;float a=smoothstep(1.,.2,length(q));sale=vec4(color*br*a,0.);}'
// Estrellas de catálogo, con su color y su brillo.
export const ESTRELLA_V = 'layout(location=0)in vec3 a;layout(location=1)in vec4 b;uniform mat3 vista;uniform vec2 lente,corre;uniform float tam,luz;out vec3 col;void main(){vec3 v=a*vista;gl_Position=vec4(v.xy*lente+corre*v.z,v.z*.99999,v.z);float k=b.w;gl_PointSize=tam*(1.4+k*4.2);col=b.rgb*luz*(.10+k*1.9);}'
export const ESTRELLA_F = 'in vec3 col;out vec4 sale;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);sale=vec4(col*max(exp(-r*5.)*1.2-.008,0.),0.);}'
// Punto de luz con halo: mundos vistos desde lejos, sondas y cometas.
export const PUNTO_V = HONDO + 'uniform vec3 centro;uniform float tam;uniform vec2 pant;out vec2 q;void main(){q=vec2(gl_VertexID&1,(gl_VertexID>>1)&1)*2.-1.;vec4 P=pantalla(centro);P.xy+=q*tam/pant*P.w;gl_Position=P;}'
export const PUNTO_F = 'in vec2 q;out vec4 sale;uniform vec4 color;uniform float nucleo;void main(){float r=length(q);if(r>1.)discard;float b=1.-r*r,a=exp(-r*r*nucleo)*b*b+.22*elev(1.-r,3.);sale=vec4(color.rgb*color.a*a,0.);}'
// Destello del Sol en la lente: discreto, solo cuando se ve el disco.
export const DESTELLO_F = `in vec2 q;out vec4 sale;uniform vec4 color;uniform float nucleo;void main(){float r=length(q);if(r>1.)discard;float a=atan(q.y,q.x);float k=.5+.5*cos(a*2.),l=elev(max(0.,1.-r),4.);float ray=elev(abs(cos(a*3.+.4)),60.)*.5+elev(abs(cos(a*2.-.2)),90.)*.35;float v=exp(-r*r*nucleo)*1.1+l*.20+ray*elev(max(0.,1.-r),5.)*.35;sale=vec4(color.rgb*color.a*v,0.);}`

// ---------- El viento del Sol ----------
// Un disco en el plano de las órbitas. El viento sale derecho, pero el Sol gira: el dibujo se enrolla (espiral de Parker).
export const VIENTO_V = HONDO + 'layout(location=0)in vec2 a;uniform vec3 cam;uniform float hasta;out vec2 q;void main(){float r=hasta*a.x*a.x;q=vec2(cos(a.y),sin(a.y))*r;gl_Position=pantalla(vec3(q,0.)-cam);}'
export const VIENTO_F = RUIDO + `in vec2 q;out vec4 sale;uniform float t,hasta,luz;uniform vec4 nube[6];uniform vec4 nube2[6];
void main(){float r=length(q),an=atan(q.y,q.x);vec3 col=vec3(0.);
 // t en días; 400 km/s son 0.231 ua por día y el Sol da una vuelta en 25.4 días.
 float fase=an+(r/.231-t)*6.2831853/25.4;vec2 u=vec2(cos(fase),sin(fase));
 float n=fb(vec3(u*1.9,r*.8-t*.10),5),h=cresta(vec3(u*3.7,r*2.6-t*.45),4);float o=smoothstep(.42,.78,n)*.55+elev(h,2.2)*.55;
 float ond=.5+.5*sin(r*34.-t*9.);o*=.72+.28*ond;
 float f=smoothstep(.02,.10,r)*smoothstep(hasta,hasta*.45,r)*(.65/(.35+r));col+=mix(vec3(1.,.56,.24),vec3(.34,.62,1.),smoothstep(.1,1.6,r))*o*f*.34*luz;
 // Nubes que el Sol lanza en una tormenta: un frente que se ensancha y arrastra lo que encuentra.
 for(int i=0;i<6;i++){vec4 b=nube[i],c=nube2[i];if(b.w<=0.)continue;float da=abs(mod(an-b.x+3.14159265,6.2831853)-3.14159265);float an2=da/b.y;float R=b.z*(1.-.22*an2*an2);float e=(r-R)/(.035+R*.05);float cu=smoothstep(1.15,.55,an2);
  // El frente es una cáscara delgada y rasgada; detrás viene el gas, más frío y con hilos.
  float hi=cresta(vec3(cos(an)*5.,sin(an)*5.,(r-R)*9.+float(i)*7.),4),dt=fb(vec3(q*7./max(R,.12),t*1.4+float(i)*7.),4);
  float fr=exp(-e*e*(e>0.?7.:1.6))*(.25+1.1*hi*hi+.5*dt),cola=smoothstep(R,R*.55,r)*smoothstep(R*.1,R*.8,r)*step(r,R)*elev(dt,1.6)*(.4+hi);
  col+=(mix(vec3(1.,.80,.52),vec3(1.,.52,.26),smoothstep(.0,-1.6,e))*fr*.62+mix(vec3(.55,.36,.95),vec3(.95,.42,.40),hi)*cola*.42)*cu*b.w*c.x*(1.-.10*R)*luz;}
 sale=vec4(col,0.);}`
// La burbuja del viento solar, que termina donde empieza el espacio entre estrellas.
export const BURBUJA_F = RUIDO + `in vec3 rayo;out vec4 sale;uniform vec3 c;uniform float luz,t;uniform vec3 nariz;
void main(){vec3 d=normalize(rayo);float tm=dot(c,d);vec3 p0=d*tm-c;float r=length(p0);if(r>1.)discard;float h=sqrt(1.-r*r);float s=0.;for(int i=0;i<2;i++){float k=i==0?-h:h;if(tm+k<0.)continue;vec3 p=p0+d*k;float n=fb(p*3.+vec3(t*.02),4);s+=(.35+n)*(.55+.45*dot(p,nariz));}
 float f=elev(1.-h,3.2)*smoothstep(0.,.16,h);sale=vec4(vec3(.24,.46,1.)*s*(f*.9+.022)*luz,0.);}`

// ---------- Cometas ----------
export const COLA_V = HONDO + 'layout(location=0)in vec4 a;layout(location=1)in vec4 b;out vec2 q;out float br;void main(){gl_Position=pantalla(a.xyz);q=b.xy;br=a.w;}'
export const COLA_F = RUIDO + `in vec2 q;in float br;out vec4 sale;uniform vec3 color;uniform float t,hilos;void main(){float l=abs(q.x);float a=exp(-l*l*3.2)*smoothstep(1.,.7,l);float n=fb(vec3(q.x*5.,q.y*3.-t*.6,hilos*3.),4),h=rd(vec3(q.x*16.*hilos+n*2.,q.y*2.-t*.9,3.));a*=mix(.65+n*.7,.25+h*1.3,min(hilos,1.));a*=smoothstep(0.,.02,q.y)*elev(1.-q.y,1.6);sale=vec4(color*a*br,0.);}`

// ---------- La Vía Láctea ----------
// Desde adentro: una franja en su dirección verdadera, con el centro en Sagitario y el polvo que la parte en dos.
export const CIELO = CARA + RUIDO + `uniform mat3 galaxia;
void main(){vec3 p=rumbo(),g=p*galaxia;float b=asin(clamp(g.z,-1.,1.)),l=atan(g.y,g.x);
 float n=fb(p*3.1,6)-.48,m=fb(p*9.+n*1.5,6)-.48,f=fb(p*34.+m*2.,5)-.48,ff=fb(p*110.,3)-.45;
 float cen=exp(-l*l*.42);float bb=b+n*.05;
 // Disco delgado, disco ancho y el abultamiento del centro.
 float d=exp(-abs(bb)/(.055+.055*cen))*(.42+.70*cen)+exp(-abs(bb)/.24)*(.13+.20*cen);float bul=exp(-sqrt(l*l*5.5+bb*bb*19.)*1.9)*.85;
 // Racimos: Sagitario, Escudo, Cisne, Carina.
 float ra=.75*exp(-cuad((l-.47)*7.)-cuad((b+.04)*16.))+.45*exp(-cuad((l-1.33)*4.)-cuad((b-.02)*12.))+.5*exp(-cuad((l+1.25)*5.)-cuad((b+.01)*15.));
 float t=(d*(1.+n*1.1+m*.55)+bul)*(1.+f*.45+ff*.35)+ra*(.5+m+f)*.55;
 float eje=.045*sin(l*1.7+.4)*smoothstep(-.9,-.3,l)*smoothstep(2.3,1.5,l);
 float an=.030+.040*smoothstep(-.2,.3,n)+.022*cen;float hilo=cresta(p*vec3(7.)+n*2.,5);
 float pol=exp(-cuad((b-eje+n*.09+m*.05)/an))*smoothstep(.10,.62,.42+m*1.5+(hilo-.4)*.8)*smoothstep(3.1,1.2,abs(l));
 pol=max(pol,exp(-cuad((b-eje-.10*sin(l*5.+1.))/.05))*smoothstep(.10,.30,m+f*.4)*.7*cen);
 vec3 col=mix(vec3(.66,.78,1.),vec3(1.,.87,.72),clamp(cen*.9+bul,0.,1.))*max(t,0.);
 col*=mix(vec3(1.),vec3(.16,.11,.085),clamp(pol*1.05,0.,1.));
 col+=vec3(1.,.30,.38)*smoothstep(.20,.36,m+f*.35)*exp(-b*b*260.)*.16*(1.-pol);
 for(int i=0;i<2;i++){vec3 q=i==0?vec3(cos(-.5737)*cos(4.8955),cos(-.5737)*sin(4.8955),sin(-.5737)):vec3(cos(-.7735)*cos(5.2857),cos(-.7735)*sin(5.2857),sin(-.7735));float e=distance(g,q)/(i==0?.072:.034);col+=vec3(.80,.86,1.)*exp(-e*e*1.5+(m+f)*2.)*.24;}
 // Estrellas tan débiles que solo se notan juntas.
 float s=0.;for(int i=0;i<2;i++){vec3 z=p*(i==0?300.:520.);ivec3 c=ivec3(floor(z));float h=h13(c+i*77);s+=smoothstep(.985-.05*min(t,1.),1.,h)*smoothstep(.5,.12,length(fract(z)-.5))*(i==0?1.:.7);}
 col+=vec3(.92,.95,1.)*s*(.05+.34*max(t,0.)*(1.-pol*.7));
 sale=vec4(clamp(col*.27,0.,1.),1.);}`
export const FONDO_F = 'in vec2 uv;out vec4 sale;uniform mat3 vista;uniform vec2 lente,corre;uniform samplerCube cielo;uniform float luz;void main(){vec3 d=vista*vec3((uv*2.-1.-corre)/lente,1.);sale=vec4(texture(cielo,d).rgb*luz,1.);}'
// Desde afuera: nadie la ha fotografiado así. Es un dibujo con la barra y los brazos que dan los mapas de estrellas.
export const DISCO_F = RUIDO + `in vec2 uv;out vec4 sale;
float brazo(float r,float t,float R,float be,float ab,float an,out float lado){float fi=3.14159265-(be-log(max(r,.2)/R)/tan(ab*.0174533)*57.29578)*.0174533;float d=mod(t-fi+3.14159265,6.2831853)-3.14159265;lado=d*r*sin(ab*.0174533);return exp(-lado*lado/(an*an));}
void main(){vec2 q=(uv*2.-1.)*16.5;float r=length(q),t=atan(q.y,q.x);vec3 e=vec3(q*.42,1.);float n=fb(e*1.3,6)-.48;vec2 w=q+vec2(fb(vec3(q*.55,3.),5)-.48,fb(vec3(q*.55,9.),5)-.48)*1.5;float rw=length(w),tw=atan(w.y,w.x);
 float g=fb(vec3(w*1.5,5.),6)-.48,h=fb(vec3(w*5.,7.),5)-.48,hi=cresta(vec3(w*1.1+n,2.),6);
 float B=0.,P=0.,K=0.;for(int i=0;i<6;i++){vec4 z=i==0?vec4(4.46,18.,13.,.70):i==1?vec4(4.91,23.,13.2,1.15):i==2?vec4(6.04,24.,12.6,.85):i==3?vec4(8.87,40.,10.6,1.1):i==4?vec4(12.24,18.,9.4,.62):vec4(8.26,9.,11.4,.42);
  float l;float an=.42+rw*.045;float b=brazo(rw,tw,z.x,z.y,z.z,an,l);if(i==5)b*=smoothstep(1.2,.5,abs(mod(t-3.0+3.14159,6.28318)-3.14159));B+=b*z.w;
  float pl=exp(-cuad((l+an*.75)/(an*.42)));P=max(P,pl*z.w*.9);K+=exp(-cuad((l+an*.15)/(an*.5)))*z.w;}
 float en=smoothstep(2.6,4.2,rw),fin=smoothstep(15.6,10.5,rw);B*=en*fin;P*=en*fin;K*=en*fin;
 // La barra, girada 28 grados respecto a la línea que nos une con el centro.
 float A=3.14159265-.4887;vec2 c=vec2(q.x*cos(A)+q.y*sin(A),-q.x*sin(A)+q.y*cos(A));float ba=exp(-elev(abs(c.x)/3.6,2.6)-elev(abs(c.y)/.95,1.6)),nu=exp(-length(c*vec2(.62,1.))/.62);
 float vi=exp(-r/3.3)*fin;vec3 vieja=vec3(1.,.80,.56),joven=vec3(.52,.70,1.);
 vec3 col=vieja*(ba*.62+nu*2.1+vi*.42)*(1.+g*.4);col+=mix(vieja,joven,smoothstep(2.5,8.,r))*B*(.24+max(g+.12,0.)*1.15+h*.35)*(.75+.5*n);
 col+=joven*fin*exp(-r/6.5)*.055*(1.+g);
 float gr=smoothstep(.16,.42,g*.6+h*.9)*K;col+=vec3(.70,.84,1.)*gr*.55;float ro=smoothstep(.20,.34,h*.75+fb(vec3(w*2.6,31.),4)-.48)*K;col+=vec3(1.,.26,.40)*ro*.55;
 float po=clamp(P*smoothstep(.30,.78,hi*.75+g*1.3+.16)*1.1+smoothstep(.50,.80,hi+g*.7)*.34*fin*smoothstep(1.,4.,r),0.,1.);
 float ca=exp(-cuad((abs(c.y)-.42-abs(c.x)*.05)/.16))*exp(-elev(abs(c.x)/3.2,4.))*step(0.,c.x*c.y)*smoothstep(.2,.6,hi+.1);po=max(po,ca*.75);
 col*=mix(vec3(1.),vec3(.20,.12,.08),po*.88);
 // Estrellas sueltas.
 vec3 z=vec3(q*17.,1.);ivec3 ce=ivec3(floor(z));float s=h13(ce);vec2 o=h33(ce).xy*.6+.2;col+=mix(vieja,vec3(.8,.9,1.),smoothstep(2.,8.,r))*smoothstep(.90-.18*min(B,1.),1.,s)*smoothstep(.32,.0,length(fract(z.xy)-o))*(.10+B*.95+vi*.4)*fin;
 float al=smoothstep(16.2,9.,r+n*3.);sale=vec4(sqrt(clamp(col*.42,0.,1.)),clamp(po*.75*al,0.,1.));}`
export const PLANO_V = HONDO + 'uniform vec3 centro,cx,cy;out vec2 q;void main(){q=vec2(gl_VertexID&1,(gl_VertexID>>1)&1)*2.-1.;vec3 v=(centro+cx*q.x+cy*q.y)*vista;gl_Position=vec4(v.xy*lente+corre*v.z,0.,v.z);}'
export const PLANO_F = 'in vec2 q;out vec4 sale;uniform sampler2D disco;uniform float luz;void main(){vec2 u=q*.5+.5;float m=max(length(dFdx(u)),length(dFdy(u)))*float(textureSize(disco,0).x);vec4 c=m<1.2?textureLod(disco,u,clamp(-log2(m/1.2)*1.1,0.,4.5)):texture(disco,u);float a=smoothstep(1.,.86,length(q));sale=vec4(c.rgb*c.rgb*2.4*luz*a,c.a*luz*a*.55);}'
export const GALAXIA_V = HONDO + `layout(location=0)in vec4 a;layout(location=1)in vec4 b;uniform vec3 centro;uniform mat3 ejes;uniform float escala,tam,luz,tope;uniform vec2 pant;out vec4 col;
void main(){vec3 p=centro+(ejes*a.xyz)*escala;gl_Position=pantalla(p);float d=length(p)/escala;float s=a.w*tam/max(d,.04);float k=clamp(s,1.,tope);gl_PointSize=k;col=vec4(b.rgb,b.a)*luz;col.rgb*=min(1.,s*s/(k*k))*smoothstep(.0,.10,d);}`
export const GALAXIA_F = 'in vec4 col;out vec4 sale;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;float a=exp(-r*3.)-.0498;if(col.a<0.){sale=vec4(0.,0.,0.,a*-col.a);}else sale=vec4(col.rgb*a,0.);}'

// ---------- Sondas y rocas: mallas pequeñas con luz de verdad ----------
// Lo mismo, visto desde el Sol, para saber qué queda a la sombra.
export const SOMBRA_V = 'layout(location=0)in vec3 a;uniform mat3 delSol;uniform float punta;void main(){vec3 p=a*delSol/punta;gl_Position=vec4(p.xy,-p.z,1.);}'
export const SOMBRA_F = 'void main(){}'
export const MALLA_V = HONDO + 'layout(location=0)in vec3 a;layout(location=1)in vec3 n;layout(location=2)in vec4 k;layout(location=3)in vec2 q;uniform vec3 centro;uniform mat3 ejes;uniform float escala,gordo;out vec3 vn,vp,vo;out vec4 vk;out vec2 vq;void main(){vo=a;vq=q;vn=ejes*n;vec3 p=ejes*(a*escala)+vn*gordo;vp=centro+p;vk=k;gl_Position=pantalla(vp);}'
export const MALLA_F = RUIDO + `in vec3 vn,vp,vo;in vec4 vk;in vec2 vq;out vec4 sale;uniform vec3 sol;uniform float roca,luz,punta,hay;uniform mat3 ejes,delSol;uniform vec4 abajo;uniform vec3 abajoC;uniform sampler2DShadow tapa;
float libre(vec3 n){if(hay<.5)return 1.;vec3 p=(vo+n*punta*.004)*delSol/punta;p=vec3(p.xy,-p.z)*.5+.5;p.z-=.0022;float s=0.;for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)s+=texture(tapa,vec3(p.xy+vec2(i,j)*hay*.9,p.z));return s/9.;}
void main(){vec3 n=normalize(vn),no=n*ejes,v=normalize(-vp),c=vk.rgb;float man=1.,met=vk.a,duro=mix(18.,90.,met);
 if(roca>.5){vec2 e=vec2(.012,0.);vec3 q=vo*7.;float z=fb(q,5);vec3 g=vec3(fb(q+e.xyy*7.,5),fb(q+e.yxy*7.,5),fb(q+e.yyx*7.,5))-z;n=normalize(n-ejes*g*2.6);man=.62+z*.8;}
 else{if(dot(n,v)<0.){n=-n;no=-no;}
  // La lámina dorada que abriga a las sondas nunca queda lisa: sus arrugas hacen los destellos.
  if(met>.9&&met<.97){vec3 q=vo*7.;float e=.05,z=cresta(q,3);vec3 g=vec3(cresta(q+vec3(e,0.,0.),3),cresta(q+vec3(0.,e,0.),3),cresta(q+vec3(0.,0.,e),3))-z;g-=no*dot(g,no);n=normalize(n-ejes*g*3.4*smoothstep(.02,.004,fwidth(vo.x)+fwidth(vo.y)+fwidth(vo.z)));man=.55+z*.75;duro=34.;}
  // Celdas de un panel solar: cada una con su tono, y entre ellas un hilo de metal.
  if(vq.x>.5){vec2 w=fwidth(vq)+1e-4,f=.5-abs(fract(vq)-.5),l=1.-smoothstep(vec2(.02),vec2(.05)+w,f);float r=max(l.x,l.y)*clamp(1.4-max(w.x,w.y)*2.2,0.,1.);man=.72+.56*h13(ivec3(floor(vq),3));c=mix(c,vec3(.36,.39,.46),r*.42);}}
 float cae=dot(n,sol),l=max(cae,0.);if(l>0.||met>.3)l*=libre(dot(no,sol*ejes)<0.?-no:no);float s=l>0.?elev(max(dot(n,normalize(sol+v)),0.),duro)*met*min(1.,l*6.):0.,am=roca>.5?.006:.07;
 vec3 r=reflect(-v,n),k=c*man*(l*mix(1.55,2.9,roca)+am+am*max(dot(n,v),0.))+mix(vec3(1.),c,.5)*s*2.4;
 if(roca<.5){k+=c*man*met*(.08+.16*smoothstep(-.2,.9,r.z)+.9*l*elev(max(dot(r,sol),0.),5.));if(abajo.w>0.)k+=abajoC*abajo.w*(c*max(dot(n,abajo.xyz)*.7+.3,0.)*.55+met*mix(c,vec3(1.),.35)*smoothstep(.05,.75,dot(r,abajo.xyz))*.42);}
 sale=vec4(k*luz,1.);}`

// ---------- Al final: brillo, contraste y color ----------
export const BAJA_F = 'in vec2 uv;out vec4 sale;uniform sampler2D de;uniform vec2 paso;uniform float primero;void main(){vec3 c=texture(de,uv).rgb*4.;vec2 o=paso;c+=texture(de,uv+vec2(-o.x,-o.y)).rgb+texture(de,uv+vec2(o.x,-o.y)).rgb+texture(de,uv+vec2(-o.x,o.y)).rgb+texture(de,uv+vec2(o.x,o.y)).rgb;c/=8.;if(primero>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(1.35,3.2,l);c=min(c,vec3(24.));}sale=vec4(c,1.);}'
export const SUBE_F = 'in vec2 uv;out vec4 sale;uniform sampler2D de;uniform vec2 paso;uniform float peso;void main(){vec2 o=paso;vec3 c=texture(de,uv+vec2(-o.x*2.,0.)).rgb+texture(de,uv+vec2(o.x*2.,0.)).rgb+texture(de,uv+vec2(0.,-o.y*2.)).rgb+texture(de,uv+vec2(0.,o.y*2.)).rgb+2.*(texture(de,uv+vec2(-o.x,o.y)).rgb+texture(de,uv+o).rgb+texture(de,uv+vec2(o.x,-o.y)).rgb+texture(de,uv-o).rgb);sale=vec4(c/12.*peso,1.);}'
export const COPIA_F = 'in vec2 uv;out vec4 sale;uniform sampler2D de;void main(){sale=texture(de,uv);}'
export const FINAL_F = `in vec2 uv;out vec4 sale;uniform sampler2D de,brillo;uniform float luz,t,velo,fuerza;uniform vec3 colorVelo;
vec3 pelicula(vec3 x){x*=.82;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec3 c=texture(de,uv).rgb+texture(brillo,uv).rgb*fuerza;c=pelicula(c*luz);c=elev(c,vec3(1./2.2));vec2 q=uv-.5;c*=1.-dot(q,q)*.32;
 // Un grano mínimo evita que el cielo oscuro se vea en franjas.
 float g=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));c+=(g-.5)/255.;sale=vec4(mix(c,colorVelo,velo),1.);}`

// ---------- El cielo visto desde el suelo ----------
// El resplandor del aire según la altura del Sol, y unos cerros en el horizonte.
export const SUELO_F = RUIDO + `in vec2 uv;out vec4 sale;uniform mat3 vista;uniform vec2 lente,corre;uniform vec3 arriba,norte,sol;uniform float tapado,aireK,cerros;
void main(){vec3 d=normalize(vista*vec3((uv*2.-1.-corre)/lente,1.));vec3 este=cross(norte,arriba);float h=dot(d,arriba),az=atan(dot(d,este),dot(d,norte)),s=dot(sol,arriba),c=max(dot(d,sol),0.);
 float dia=smoothstep(-.10,.12,s)*tapado,cre=exp(-cuad((s+.03)/.12))*tapado;float ba=exp(-max(h,0.)*3.2);
 vec3 cielo=mix(vec3(.10,.24,.62),vec3(.42,.60,.86),ba)*dia*.62+vec3(.010,.016,.034)*ba*.8;
 float lado=clamp(.5+.5*dot(normalize(d-arriba*h),normalize(sol-arriba*s+1e-4)),0.,1.);cielo+=(vec3(1.,.42,.14)*ba*ba*elev(lado,2.5)*1.0+vec3(.20,.22,.46)*ba*.28)*cre;cielo+=vec3(1.,.85,.6)*elev(c,40.)*.25*dia;
 vec3 q=vec3(cos(az),sin(az),0.);float ce=.012+.055*elev(fb(q*3.+4.,5),1.6)+.010*fb(q*22.,3);float t=smoothstep(ce-.0012,ce+.0012,h);
 float a=clamp(max(cielo.r,max(cielo.g,cielo.b))*1.9,0.,.97);vec3 col=cielo*aireK*t+vec3(.004,.006,.012)*(1.-t);sale=cerros>.5?vec4(vec3(.004,.006,.012),1.)*(1.-t):vec4(col,mix(1.,a*aireK,t));}`
