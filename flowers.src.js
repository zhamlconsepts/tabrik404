import {
  Scene,
  Group,
  PerspectiveCamera,
  WebGLRenderer,
  Mesh,
  MeshStandardMaterial,
  BufferGeometry,
  BufferAttribute,
  TextureLoader,
  SRGBColorSpace,
  DoubleSide,
  HemisphereLight,
  DirectionalLight,
  Points,
  ShaderMaterial,
  Vector2,
  Vector3,
  Box3,
} from 'three';

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const mobile = matchMedia('(max-width: 720px)');
const touch = matchMedia('(any-pointer: coarse), (max-width: 800px)');
const loads = new Map();
const scrolling = () => document.documentElement.classList.contains('scrolling');
function afterPan() {
  return new Promise((resolve) =>
    document.addEventListener('charos:idle', resolve, { once: true }),
  );
}
window.charosAsset = (name, parts) => loads.get(name)?.(parts);
function readModel(name) {
  return new Promise((resolve, reject) => {
    loads.set(name, resolve);
    const script = document.createElement('script');
    script.src = 'three/' + name + '.js';
    script.onerror = reject;
    script.onload = () => {
      loads.delete(name);
      script.remove();
    };
    document.head.append(script);
  });
}
function decode(encoded, Type) {
  const raw = atob(encoded),
    bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return new Type(bytes.buffer);
}

// Sample triangles by area to keep the large petals as dense as the tiny ones.
function scatterSurface(geometry, texture, uniforms, count) {
  const positions = geometry.attributes.position.array;
  const uv = geometry.attributes.uv.array;
  const indices = geometry.index.array;
  const area = new Float32Array(indices.length / 3);
  const origin = new Vector3(),
    ab = new Vector3(),
    ac = new Vector3();
  let total = 0;
  for (let i = 0; i < area.length; i++) {
    origin.fromArray(positions, indices[i * 3] * 3);
    ab.fromArray(positions, indices[i * 3 + 1] * 3).sub(origin);
    ac.fromArray(positions, indices[i * 3 + 2] * 3).sub(origin);
    total += ab.cross(ac).length();
    area[i] = total;
  }
  const samples = new Float32Array(count * 3),
    surfaceUV = new Float32Array(count * 2);
  const seeds = new Float32Array(count);
  let face = 0;
  for (let i = 0; i < count; i++) {
    const sample = (total * (i + Math.random())) / count;
    while (face < area.length - 1 && area[face] < sample) face++;
    const u = Math.sqrt(Math.random()),
      v = Math.random();
    const weights = [1 - u, u * (1 - v), u * v];
    for (let j = 0; j < 3; j++) {
      const k = indices[face * 3 + j];
      for (let a = 0; a < 3; a++) samples[i * 3 + a] += positions[k * 3 + a] * weights[j];
      for (let a = 0; a < 2; a++) surfaceUV[i * 2 + a] += uv[k * 2 + a] * weights[j];
    }
    seeds[i] = Math.random();
  }
  const dots = new BufferGeometry();
  dots.setAttribute('position', new BufferAttribute(samples, 3));
  dots.setAttribute('uv', new BufferAttribute(surfaceUV, 2));
  dots.setAttribute('seed', new BufferAttribute(seeds, 1));
  return new Points(
    dots,
    new ShaderMaterial({
      uniforms: { ...uniforms, petalMap: { value: texture } },
      transparent: true,
      depthWrite: false,
      vertexShader: `
      attribute float seed;
      uniform vec2 pointAt;
      uniform float energy,clockTime,pixel,aspect,passing,pulse;
      varying float brightness;
      varying vec2 mapped;
      void main() {
        vec4 pos=projectionMatrix*modelViewMatrix*vec4(position,1.);
        vec2 screen=pos.xy/pos.w;
        vec2 delta=(screen-pointAt)*vec2(aspect,1.);
        float radius=length(delta);
        float influence=1.-smoothstep(.02,.385,radius);
        float ring=(1.-smoothstep(.0,.14,abs(radius-pulse)))*max(0.,1.-pulse/1.45);
        float light=max(0.,1.-smoothstep(.0,.23,abs(screen.y-passing)));
        float power=max(energy*influence,ring*.77);
        brightness=max(light*.65,power)*(.53+seed*.47);
        vec2 outward=normalize(delta+vec2(.0001));
        float twist=seed*36.+sin(clockTime+seed*27.);
        vec2 fly=(outward*(.18+.14*seed)+vec2(sin(twist),cos(twist))*.115);
        pos.xy+=pos.w*power*fly/vec2(aspect,1.);
        pos.z-=.0025*pos.w;
        gl_Position=pos;
        gl_PointSize=pixel*(1.85+seed*1.95+brightness*1.35);
        mapped=uv;
      }`,
      fragmentShader: `
      uniform sampler2D petalMap;
      varying vec2 mapped;
      varying float brightness;
      void main(){
        float r=length(gl_PointCoord-.5);
        if (r>.5||brightness<.035)discard;
        vec3 tint=texture2D(petalMap,mapped).rgb;
        gl_FragColor=vec4(tint*1.5+vec3(.13,.07,.11),brightness*(1.-smoothstep(.31,.5,r)));
        #include <colorspace_fragment>
      }`,
    }),
  );
}

function petalMaterial(texture, uniforms) {
  const material = new MeshStandardMaterial({
    map: texture,
    side: DoubleSide,
    roughness: 0.8,
    metalness: 0,
    alphaTest: 0.35,
  });
  // Reveal the dot grid only where the cursor lifts pigment from the model.
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader =
      `
      uniform vec2 pointAt,canvasSize;
      uniform float energy,aspect,pixel,pulse;
      ` +
      shader.fragmentShader.replace(
        '#include <alphatest_fragment>',
        `
        #include <alphatest_fragment>
        vec2 d=(gl_FragCoord.xy/canvasSize*2.-1.-pointAt)*vec2(aspect,1.);
        float dist=length(d);
        float impact=energy*(1.-smoothstep(.04,.36,dist));
        float dotRadius=length(fract(gl_FragCoord.xy/(pixel*4.))-vec2(.5));
        if(dotRadius>.73-impact*.56)discard;
      `,
      );
  };
  return material;
}

async function buildModel(name, uniforms) {
  const parts = await readModel(name);
  const group = new Group();
  const density = mobile.matches ? 8500 : 15500;
  for (const [index, p] of parts.entries()) {
    if (scrolling()) await afterPan();
    const encoded = decode(p.p, Uint16Array);
    const positions = new Float32Array(encoded.length);
    for (let j = 0; j < positions.length; j++)
      positions[j] = p.lo[j % 3] + (encoded[j] * p.span[j % 3]) / 65535;
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new BufferAttribute(decode(p.uv, Float32Array), 2));
    geometry.setIndex(new BufferAttribute(decode(p.idx, Uint32Array), 1));
    geometry.computeVertexNormals();
    const texture = await new TextureLoader().loadAsync(p.tex);
    if (scrolling()) await afterPan();
    texture.flipY = false;
    texture.colorSpace = SRGBColorSpace;
    const number = name === 'blue' && index !== 1 ? 1400 : density;
    const material = petalMaterial(texture, uniforms);
    if (name === 'blue' && index === 1) material.color.setRGB(0.69, 0.9, 1.29);
    group.add(new Mesh(geometry, material), scatterSurface(geometry, texture, uniforms, number));
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }
  const box = new Box3().setFromObject(group);
  const size = box.getSize(new Vector3());
  const pivot = new Group();
  pivot.add(group);
  if (name === 'blue') {
    group.position.set(0, 0.1, 0);
    pivot.scale.setScalar(0.73);
    pivot.rotation.set(1.16, 0.32, -0.13);
  } else {
    group.position.copy(box.getCenter(new Vector3())).multiplyScalar(-1);
    pivot.scale.setScalar((name === 'pink' ? 3.07 : 3.21) / Math.max(size.x, size.y, size.z));
    if (name === 'pink') pivot.rotation.set(0.91, 0.24, -0.27);
    else pivot.rotation.set(0.09, 0, 0.04);
  }
  return pivot;
}

function loadScene(host) {
  const name = host.dataset.model;
  const scene = new Scene(),
    garden = new Group(),
    camera = new PerspectiveCamera(33, 1, 0.1, 100);
  scene.add(garden);
  const uniforms = {
    pointAt: { value: new Vector2(4, 4) },
    energy: { value: 0 },
    clockTime: { value: 0 },
    pixel: { value: 1 },
    aspect: { value: 1 },
    passing: { value: -3 },
    pulse: { value: 2 },
    canvasSize: { value: new Vector2() },
  };
  let visible = false,
    ready = false,
    frame = 0,
    last = 0,
    motionTime = 0,
    lastScroll = scrollY,
    pulseStart = -2000;
  const initialYaw = name === 'pink' ? -1.03 : 0;
  let yaw = initialYaw,
    tilt = 0,
    aimYaw = initialYaw,
    aimTilt = 0,
    engaged = false,
    drag = null,
    renderer;
  function refresh() {
    if (ready && visible && !document.hidden && !frame) frame = requestAnimationFrame(draw);
  }
  function draw(now) {
    frame = 0;
    if (!visible || document.hidden || host.hidden || !ready || scrolling()) return;
    const moving =
      engaged ||
      Math.abs(yaw - aimYaw) > 0.002 ||
      Math.abs(tilt - aimTilt) > 0.002 ||
      now - pulseStart < 850;
    if (
      !moving &&
      now - last < 31 &&
      (touch.matches || lastScroll === scrollY) &&
      !reduced.matches
    ) {
      refresh();
      return;
    }
    const dt = Math.min(0.08, (now - last) / 1000);
    last = now;
    const k = 1 - Math.exp(-dt * 11);
    yaw += (aimYaw - yaw) * k;
    tilt += (aimTilt - tilt) * k;
    uniforms.energy.value += (Number(engaged) - uniforms.energy.value) * k;
    let phase = 0;
    if (!touch.matches && !reduced.matches) {
      const box = host.getBoundingClientRect();
      phase = Math.max(
        -1,
        Math.min(1, (innerHeight - box.top * 2 - box.height) / (2 * innerHeight)),
      );
    }
    // A suspended flower should resume at the pose the visitor last saw.
    if (!reduced.matches) motionTime += dt;
    const t = reduced.matches ? 0 : motionTime;
    garden.rotation.y = yaw + (reduced.matches ? 0 : Math.sin(t * 0.43) * 0.13 + phase * 0.63);
    garden.rotation.x = tilt + Math.sin(t * 0.54) * 0.035;
    garden.position.y = Math.sin(t * 0.78) * 0.035;
    uniforms.clockTime.value = t;
    uniforms.pulse.value = reduced.matches ? 2 : Math.min(2, (now - pulseStart) / 480);
    if (!touch.matches && scrollY !== lastScroll && !reduced.matches) {
      uniforms.passing.value = phase * 2.25;
      lastScroll = scrollY;
    } else uniforms.passing.value += (-3 - uniforms.passing.value) * k * 0.23;
    renderer.render(scene, camera);
    if (!host.classList.contains('ready')) host.classList.add('ready');
    if (!reduced.matches || moving || Math.abs(uniforms.energy.value - Number(engaged)) > 0.01)
      refresh();
  }
  function pointer(e) {
    const b = host.getBoundingClientRect();
    uniforms.pointAt.value.set(
      ((e.clientX - b.left) / b.width) * 2 - 1,
      1 - ((e.clientY - b.top) / b.height) * 2,
    );
    engaged = true;
    refresh();
  }
  host.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0) return release();
    const mouse = e.pointerType === 'mouse';
    drag = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      yaw: aimYaw,
      tilt: aimTilt,
      active: mouse,
    };
    if (mouse) {
      host.setPointerCapture(e.pointerId);
      pointer(e);
      pulseStart = performance.now();
    }
  });
  host.addEventListener('pointermove', (e) => {
    if (!drag) {
      if (e.pointerType === 'mouse') pointer(e);
      return;
    }
    if (drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (!drag.active) {
      if (Math.hypot(dx, dy) < 9) return;
      if (Math.abs(dx) < Math.abs(dy) * 1.3) return release();
      drag.active = true;
      pulseStart = performance.now();
    }
    pointer(e);
    aimYaw = drag.yaw + dx * 0.012;
    aimTilt = Math.max(-0.75, Math.min(0.75, drag.tilt + dy * 0.006));
  });
  function release() {
    drag = null;
    engaged = false;
    refresh();
  }
  host.addEventListener('pointerup', (e) => {
    if (
      drag?.id === e.pointerId &&
      !drag.active &&
      Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 9
    ) {
      pointer(e);
      pulseStart = performance.now();
    }
    release();
  });
  for (const event of ['pointercancel', 'lostpointercapture', 'pointerleave'])
    host.addEventListener(event, release);
  host.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault();
      aimYaw += e.key === 'ArrowRight' ? 0.4 : -0.4;
      refresh();
    }
  });
  function resize() {
    const w = host.clientWidth,
      h = host.clientHeight;
    if (!w || !h) return;
    const ratio = Math.min(devicePixelRatio || 1, mobile.matches ? 1.4 : 1.75);
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.z = Math.max(6.2, 6.55 / camera.aspect);
    camera.updateProjectionMatrix();
    uniforms.aspect.value = w / h;
    uniforms.pixel.value = ratio;
    renderer.getDrawingBufferSize(uniforms.canvasSize.value);
    refresh();
  }
  async function start() {
    try {
      garden.add(await buildModel(name, uniforms));
      if (scrolling()) await afterPan();
      renderer = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
      renderer.setClearColor(0, 0);
      scene.add(new HemisphereLight(0xfff6ef, 0xb8bded, 1.76));
      const light = new DirectionalLight(0xfff0e9, 2.15);
      light.position.set(-3, 5, 5);
      const rim = new DirectionalLight(0xffbcdc, 2.05);
      rim.position.set(3, 3, -3);
      scene.add(light, rim);
      resize();
      host.append(renderer.domElement);
      ready = true;
      new ResizeObserver(resize).observe(host);
      refresh();
      renderer.domElement.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        ready = false;
        host.classList.remove('ready');
      });
      renderer.domElement.addEventListener('webglcontextrestored', () => {
        ready = true;
        host.classList.add('ready');
        refresh();
      });
    } catch (err) {
      renderer?.dispose();
      host.classList.remove('ready');
      console.warn('Gul tasviri ko‘rsatilmoqda.', err);
    }
  }
  const loader = new IntersectionObserver(
    (entries) => {
      if (entries[0].isIntersecting) {
        loader.disconnect();
        start();
      }
    },
    { rootMargin: '85% 0px' },
  );
  loader.observe(host);
  new IntersectionObserver((entries) => {
    visible = entries[entries.length - 1].isIntersecting;
    refresh();
  }).observe(host);
  document.addEventListener('visibilitychange', refresh);
  document.addEventListener('charos:idle', refresh);
}
document.querySelectorAll('.view').forEach(loadScene);
