import { useEffect, useRef, type CSSProperties } from "react";

/**
 * מד התקדמות עם להבה חיה. שני סבבים, ומרגלית ביניהם.
 * הלהבה מצוירת ב-WebGL על canvas קטן, בלי ספריות נוספות.
 * כיוון ההתקדמות הוא מימין לשמאל.
 */
type Props = {
  /** הסבב הנוכחי */
  round: 1 | 2;
  /** הפסוק הנוכחי בסבב, מ-1 עד total */
  value: number;
  total: number;
  gemSrc: string;
  className?: string;
};

const BAR = 14; // גובה המד
const GAP = 44; // המקום של המרגלית
const UP = 40; // מקום ללהבה מעל מרכז המד
const DOWN = 34; // מקום להילה מתחת למרכז המד
const SIDE = 38; // שוליים כדי שההילה לא תיחתך

const VERT = `attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;

const FRAG = `
precision highp float;
uniform vec2 uSize; uniform float uDpr,uT,uHead,uL,uBoost;
const float BAR=${BAR}.0, GAP=${GAP}.0, DOWN=${DOWN}.0, SIDE=${SIDE}.0;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return noise(p)*.55+noise(p*2.03+7.1)*.3+noise(p*4.1+3.7)*.15;}
float capsule(vec2 p,float a,float b,float r){p.x-=clamp(p.x,a+r,max(a+r,b-r));return length(p)-r;}
vec4 over(vec4 top,vec4 under){return top+under*(1.-top.a);}
vec4 ink(vec3 c,float a){a=clamp(a,0.,1.);return vec4(c*a,a);}
const vec3 EMBER=vec3(.925,.478,.322), CORAL=vec3(.957,.604,.463), HONEY=vec3(.984,.773,.463), LIGHT=vec3(1.,.957,.835);

void main(){
  vec2 f=gl_FragCoord.xy/uDpr;
  vec2 p=vec2(uSize.x-SIDE-f.x,f.y-DOWN);           // x=0 בקצה הימני, y=0 במרכז המד
  float R=BAR*.5, s2=uL+GAP;
  float second=step(s2,uHead);
  float b1=min(uHead,uL);
  float inSecond=second*step(uL+GAP*.5,p.x);
  float a=inSecond*s2, z=a+uL;                    // תחילת המקטע וסופו
  float tip=mix(mix(uHead,z+20.,second),uHead,inSecond);
  float d=capsule(p,a,z,R);
  float back=max(uHead-p.x,0.);
  float near=exp(-back/46.);

  // הילה חמה סביב הראש
  vec2 hp=(p-vec2(uHead-R,1.))*vec2(.8,1.);
  float halo=exp(-dot(hp,hp)/(190.+170.*uBoost));
  vec4 col=ink(HONEY,halo*(.5+.1*noise(vec2(uT*3.,2.)))+0.);

  // האש נשארת בתוך המד: גל נמוך ורחב שעולה מעט מעל הקו ליד הראש
  float inSeg=step(a,p.x)*step(p.x,z);
  float edge=smoothstep(6.,16.,p.x-a)*smoothstep(6.,16.,z-p.x)*smoothstep(2.,15.,tip-p.x);
  float crest=exp(-pow((back-17.)/14.,2.));
  float wave=noise(vec2(p.x*.10+uT*1.15,uT*1.25));
  float tall=(1.6*wave+(2.+4.2*wave+3.*uBoost)*crest)*edge;
  float top=R-.6+tall;
  float ton=inSeg*step(0.,p.y)*edge*(1.-smoothstep(top-2.2,top+1.,p.y));

  // החזית: קצה רך שמלחך קדימה, לא קו ישר
  float yy=p.y/R;
  float lick=5.*(1.-yy*yy)-3.5+(noise(vec2(p.y*.30+3.,uT*1.9))-.5)*8.;
  float front=smoothstep(-2.2,3.2,tip-p.x+lick);

  // גוף המד: אש שזורמת אל הראש
  float flow=noise(vec2(p.x*.045-uT*.75,p.y*.07+uT*.2));
  float vein=smoothstep(.3,.9,noise(vec2(p.x*.06-uT*1.15,p.y*.12-uT*.22)+4.));
  vec3 body=mix(EMBER,CORAL,smoothstep(.15,.7,flow));
  body=mix(body,HONEY,clamp(vein*.6+near*.5,0.,1.));
  vec2 cp=vec2((back-9.)/13.,(p.y-.5)/5.5);
  body=mix(body,LIGHT,exp(-dot(cp,cp))*(.82+.18*noise(vec2(uT*3.,5.)))*inSeg);
  float mask=max(1.-smoothstep(-.7,.5,d),ton)*front;
  col=over(ink(body,mask),col);

  // גיצים: מעט ברגע רגיל, יותר כשמתקדמים
  for(int i=0;i<5;i++){
    float k=float(i), sp=.38+.25*hash(vec2(k,3.)), ph=uT*sp+hash(vec2(k,1.)), l=fract(ph), id=floor(ph);
    float on=step(hash(vec2(id,k)),.8*uBoost);
    vec2 sp2=vec2(uHead-R-l*(8.+16.*hash(vec2(id,k+9.)))+sin(uT*3.+k)*2., 6.+l*17.);
    float r=1.25*(1.-l)+.25;
    col=over(ink(mix(HONEY,EMBER,l),on*(1.-smoothstep(r-.5,r+.6,length(p-sp2)))*(1.-l)),col);
  }
  // דעיכה לקראת קצה ה-canvas
  col*=smoothstep(0.,14.,f.y)*smoothstep(0.,6.,uSize.y-f.y)*smoothstep(0.,14.,f.x)*smoothstep(0.,14.,uSize.x-f.x);
  gl_FragColor=col;
}`;

/** מיקום הראש בפיקסלים, מהקצה הימני */
function headAt(round: number, value: number, total: number, seg: number) {
  const k = Math.min(Math.max(value / total, 0), 1);
  const x = Math.max(k * seg, BAR);
  return round === 2 ? seg + GAP + x : x;
}

export function FlameProgress({ round, value, total, gemSrc, className }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const target = useRef({ round, value, total });
  const kick = useRef<() => void>(() => {});

  useEffect(() => {
    target.current = { round, value, total };
    kick.current();
  }, [round, value, total]);

  useEffect(() => {
    const el = wrap.current!;
    const cv = canvas.current!;
    const gl = cv.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) {
      el.dataset.fallback = "true";
      return;
    }
    const shader = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.error(gl.getProgramInfoLog(prog));
      el.dataset.fallback = "true";
      return;
    }
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.bindAttribLocation(prog, 0, "p");
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const u = (n: string) => gl.getUniformLocation(prog, n);
    const U = { size: u("uSize"), dpr: u("uDpr"), t: u("uT"), head: u("uHead"), l: u("uL"), boost: u("uBoost") };

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let seg = 0;
    let head = -1;
    let from = 0;
    let to = 0;
    let started = -1e9;
    let raf = 0;
    const DURATION = 900;

    const draw = (now: number) => {
      const still = motion.matches;
      const k = still ? 1 : Math.min((now - started) / DURATION, 1);
      head = from + (to - from) * (1 - Math.pow(1 - k, 3));
      // ההתלקחות עולה מהר ודועכת לאט
      const b = (now - started) / 1000;
      const boost = still || b > 1.8 ? 0 : Math.min(b / 0.18, 1) * Math.exp(-Math.max(b - 0.18, 0) * 2.4);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(U.t, still ? 2.4 : (now / 1000) % 1000);
      gl.uniform1f(U.head, head);
      gl.uniform1f(U.boost, boost);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const loop = (now: number) => {
      draw(now);
      raf = motion.matches || document.hidden ? 0 : requestAnimationFrame(loop);
    };
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(loop);
    };
    const resize = () => {
      const w = el.clientWidth;
      if (!w) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      const cw = w + SIDE * 2;
      const ch = UP + DOWN;
      cv.width = Math.round(cw * dpr);
      cv.height = Math.round(ch * dpr);
      gl.viewport(0, 0, cv.width, cv.height);
      seg = (w - GAP) / 2;
      gl.uniform2f(U.size, cw, ch);
      gl.uniform1f(U.dpr, dpr);
      gl.uniform1f(U.l, seg);
      const t = target.current;
      from = to = headAt(t.round, t.value, t.total, seg);
      wake();
    };
    kick.current = () => {
      const t = target.current;
      const next = headAt(t.round, t.value, t.total, seg);
      if (next === to) return;
      const forward = next > to;
      from = head < 0 ? next : head;
      to = next;
      // בחזרה אחורה הלהבה זזה בלי להתלקח
      started = forward ? performance.now() : performance.now() - 1;
      wake();
    };

    const ro = new ResizeObserver(resize);
    ro.observe(el);
    document.addEventListener("visibilitychange", wake);
    motion.addEventListener("change", wake);
    resize();
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      document.removeEventListener("visibilitychange", wake);
      motion.removeEventListener("change", wake);
      kick.current = () => {};
    };
  }, []);

  const pct = (round === 2 ? 100 : 0) + (value / total) * 100;
  const track: CSSProperties = {
    position: "relative",
    flex: 1,
    height: BAR,
    borderRadius: BAR / 2,
    overflow: "hidden",
    background: "rgb(180 185 226 / .5)",
    boxShadow: "inset 0 1px 3px rgb(58 60 102 / .16)",
  };
  const fallback = (w: number): CSSProperties => ({
    position: "absolute",
    insetBlock: 0,
    right: 0,
    width: `${w}%`,
    borderRadius: BAR / 2,
    background: "linear-gradient(to left, #EC7A52, #FBC576)",
  });

  return (
    <div
      ref={wrap}
      dir="rtl"
      role="progressbar"
      aria-label="התקדמות בלימוד"
      aria-valuemin={0}
      aria-valuemax={200}
      aria-valuenow={Math.round(pct)}
      aria-valuetext={`סבב ${round}, פסוק ${value} מתוך ${total}`}
      className={`flame-progress ${className ?? ""}`}
      style={{ position: "relative", display: "flex", alignItems: "center", height: 24 }}
    >
      <style>{`.flame-progress [data-fb]{display:none}.flame-progress[data-fallback] [data-fb]{display:block}`}</style>
      <div style={track}><i data-fb style={fallback(Math.min(pct, 100))} /></div>
      <div style={{ width: GAP }} />
      <div style={track}><i data-fb style={fallback(Math.max(pct - 100, 0))} /></div>
      <canvas
        ref={canvas}
        aria-hidden
        style={{
          position: "absolute",
          pointerEvents: "none",
          left: -SIDE,
          top: 12 - UP,
          width: `calc(100% + ${SIDE * 2}px)`,
          height: UP + DOWN,
        }}
      />
      <div style={{ position: "absolute", left: "50%", top: "50%", width: 26, transform: "translate(-50%,-50%)" }}>
        <div
          style={{
            position: "absolute",
            inset: -14,
            borderRadius: "50%",
            background: "radial-gradient(closest-side, rgb(251 197 118 / .85), rgb(251 197 118 / 0))",
            opacity: round === 2 ? 1 : 0,
            transition: "opacity .5s",
          }}
        />
        <img
          src={gemSrc}
          alt=""
          style={{
            position: "relative",
            display: "block",
            width: "100%",
            transition: "filter .5s, opacity .5s",
            filter: round === 2 ? "none" : "grayscale(1) brightness(1.1)",
            opacity: round === 2 ? 1 : 0.6,
          }}
        />
      </div>
    </div>
  );
}
