import * as THREE from 'three';

const CYAN = 0x00e5ff;
const PURPLE = 0xa855f7;
const BG = 0x050810;

const SECTION_PRESETS = {
  hero: { rotX: 0.35, rotY: 0.55, rotZ: 0.1, meshX: 2.2, meshY: 0.3, scale: 1.15, camZ: 7 },
  about: { rotX: 0.9, rotY: 1.4, rotZ: 0.25, meshX: -1.8, meshY: -0.4, scale: 1.05, camZ: 7.5 },
  experience: { rotX: 1.2, rotY: 2.1, rotZ: -0.15, meshX: 2.5, meshY: 0.6, scale: 0.95, camZ: 8 },
  projects: { rotX: 0.6, rotY: 3.2, rotZ: 0.4, meshX: -2.4, meshY: 0.2, scale: 1.2, camZ: 6.8 },
  skills: { rotX: 1.6, rotY: 4.0, rotZ: 0.2, meshX: 1.6, meshY: -0.8, scale: 1.1, camZ: 7.2 },
  certifications: { rotX: 0.4, rotY: 4.8, rotZ: -0.3, meshX: -1.2, meshY: 0.5, scale: 0.9, camZ: 8.2 },
  contact: { rotX: 0.2, rotY: 5.6, rotZ: 0.05, meshX: 0, meshY: 0, scale: 0.85, camZ: 9 },
};

const canvas = document.getElementById('bg-canvas');
if (!canvas) {
  console.warn('3D background: #bg-canvas not found');
} else {
  initScene3D(canvas);
}

function initScene3D(canvas) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = window.innerWidth < 768;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: !isMobile,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.5 : 2));
  renderer.setClearColor(BG, 0);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(BG, 0.045);

  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
  camera.position.z = 7;

  scene.add(new THREE.AmbientLight(0x334466, 0.6));
  const cyanLight = new THREE.PointLight(CYAN, 1.2, 30);
  cyanLight.position.set(4, 3, 5);
  scene.add(cyanLight);
  const purpleLight = new THREE.PointLight(PURPLE, 0.9, 30);
  purpleLight.position.set(-4, -2, 4);
  scene.add(purpleLight);

  const mainGroup = new THREE.Group();
  scene.add(mainGroup);

  const wireMat = (color, opacity = 0.4) =>
    new THREE.MeshBasicMaterial({
      color,
      wireframe: true,
      transparent: true,
      opacity,
    });

  const ico = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.35, 1),
    wireMat(CYAN, 0.42)
  );
  mainGroup.add(ico);

  const torus = new THREE.Mesh(
    new THREE.TorusKnotGeometry(0.72, 0.18, 80, 12),
    wireMat(PURPLE, 0.32)
  );
  torus.scale.set(0.85, 0.85, 0.85);
  mainGroup.add(torus);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(2.1, 0.02, 8, 64),
    wireMat(CYAN, 0.22)
  );
  ring.rotation.x = Math.PI / 2;
  mainGroup.add(ring);

  const orbitGroup = new THREE.Group();
  const orbitCount = isMobile ? 4 : 6;
  for (let i = 0; i < orbitCount; i++) {
    const cube = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.18, 0.18),
      wireMat(i % 2 === 0 ? CYAN : PURPLE, 0.5)
    );
    cube.userData.orbitAngle = (i / orbitCount) * Math.PI * 2;
    cube.userData.orbitRadius = 2.6 + (i % 2) * 0.3;
    orbitGroup.add(cube);
  }
  mainGroup.add(orbitGroup);

  const grid = new THREE.GridHelper(14, 20, 0x00e5ff, 0x0d1328);
  grid.position.y = -3.2;
  grid.material.opacity = 0.12;
  grid.material.transparent = true;
  scene.add(grid);

  const particleCount = isMobile ? 400 : 900;
  const positions = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 18;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 14;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 12;
  }
  const particleGeo = new THREE.BufferGeometry();
  particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const particles = new THREE.Points(
    particleGeo,
    new THREE.PointsMaterial({
      color: CYAN,
      size: isMobile ? 0.04 : 0.055,
      transparent: true,
      opacity: 0.55,
      sizeAttenuation: true,
    })
  );
  scene.add(particles);

  let mouseX = 0;
  let mouseY = 0;
  if (!reducedMotion) {
    window.addEventListener('mousemove', (e) => {
      mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
      mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
    });
  }

  const state = {
    scroll: 0,
    targetScroll: 0,
    section: 'hero',
    target: { ...SECTION_PRESETS.hero },
    current: { ...SECTION_PRESETS.hero },
  };

  function getScrollProgress() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    return max > 0 ? window.scrollY / max : 0;
  }

  function getActiveSection() {
    const ids = Object.keys(SECTION_PRESETS);
    const mid = window.scrollY + window.innerHeight * 0.38;
    let active = ids[0];
    for (const id of ids) {
      const el = document.getElementById(id);
      if (el && el.offsetTop <= mid) active = id;
    }
    return active;
  }

  function onScroll() {
    state.targetScroll = getScrollProgress();
    const sec = getActiveSection();
    if (sec !== state.section) {
      state.section = sec;
      state.target = { ...SECTION_PRESETS[sec] };
    }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  window.addEventListener('resize', resize);
  resize();

  const clock = new THREE.Clock();

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpState(key, t) {
    state.current[key] = lerp(state.current[key], state.target[key], t);
  }

  function animate() {
    requestAnimationFrame(animate);
    const t = reducedMotion ? 1 : 0.06;
    const elapsed = clock.getElapsedTime();

    state.scroll = lerp(state.scroll, state.targetScroll, t);
    ['rotX', 'rotY', 'rotZ', 'meshX', 'meshY', 'scale', 'camZ'].forEach((k) => lerpState(k, t));

    mainGroup.rotation.x = state.current.rotX;
    mainGroup.rotation.y = state.current.rotY + (reducedMotion ? 0 : elapsed * 0.08);
    mainGroup.rotation.z = state.current.rotZ;

    mainGroup.position.x = state.current.meshX + mouseX * 0.35;
    mainGroup.position.y = state.current.meshY - mouseY * 0.25;
    mainGroup.scale.setScalar(state.current.scale);

    camera.position.z = lerp(camera.position.z, state.current.camZ, t);
    camera.position.x = lerp(camera.position.x, mouseX * 0.4, 0.04);
    camera.position.y = lerp(camera.position.y, mouseY * 0.25, 0.04);
    camera.lookAt(0, 0, 0);

    ico.rotation.x = elapsed * 0.15;
    ico.rotation.z = elapsed * 0.1;
    torus.rotation.x = elapsed * 0.25;
    torus.rotation.y = elapsed * 0.18;
    ring.rotation.z = elapsed * 0.12 + state.scroll * Math.PI * 2;

    orbitGroup.children.forEach((cube) => {
      const a = cube.userData.orbitAngle + elapsed * 0.35 + state.scroll * Math.PI;
      const r = cube.userData.orbitRadius;
      cube.position.x = Math.cos(a) * r;
      cube.position.z = Math.sin(a) * r;
      cube.position.y = Math.sin(a * 2) * 0.35;
      cube.rotation.x = a;
      cube.rotation.y = a * 0.7;
    });

    particles.rotation.y = elapsed * 0.02 + state.scroll * 0.5;
    grid.position.z = state.scroll * 2 - 1;

    cyanLight.position.x = 4 + Math.sin(elapsed) * 0.5;
    purpleLight.position.y = -2 + Math.cos(elapsed * 0.8) * 0.5;

    renderer.render(scene, camera);
  }

  animate();
}
