import './style.css';
import * as THREE from 'three';

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.1, 100);
camera.position.set(0, 0, 8);

const wheel = new THREE.Group();
wheel.rotation.x = -0.15;
scene.add(wheel);

const projects = [
  { url: '/img/01.jpg', title: 'Work 01' },
  { url: '/img/02.jpg', title: 'Work 02' },
  { url: '/img/03.jpg', title: 'Work 03' },
  { url: '/img/04.jpg', title: 'Work 04' },
  { url: '/img/05.jpg', title: 'Work 05' },
  { url: '/img/06.jpg', title: 'Work 06' },
  { url: '/img/07.jpg', title: 'Work 07' },
  { url: '/img/08.jpg', title: 'Work 08' },
  { url: '/img/09.jpg', title: 'Work 09' },
  { url: '/img/10.jpg', title: 'Work 10' },
  { url: '/img/11.jpg', title: 'Work 11' },
  { url: '/img/12.jpg', title: 'Work 12' }
];

const RADIUS = 4, PLANE_HEIGHT = 2.0, N = projects.length;

const loader = new THREE.TextureLoader();
const textures = await Promise.all(projects.map((p) =>
  loader.loadAsync(p.url).then((tex) => {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return tex;
  })
));

const makeSoftMaterial = (tex) => new THREE.ShaderMaterial({
  transparent: true,
  side: THREE.DoubleSide,
  uniforms: {
    map: { value: tex },
    opacity: { value: 0.97 }
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D map;
    uniform float opacity;
    varying vec2 vUv;
    void main() {
      vec4 tex = texture2D(map, vUv);
      float distX = abs(vUv.x - 0.5) * 2.0;
      float distY = abs(vUv.y - 0.5) * 2.0;
      float edge = 1.0 - smoothstep(0.85, 1.0, max(distX, distY));
      gl_FragColor = vec4(tex.rgb, tex.a * opacity * edge);
    }
  `
});

textures.forEach((tex, i) => {
  const aspect = tex.image.width / tex.image.height;
  const geo = new THREE.PlaneGeometry(PLANE_HEIGHT * aspect, PLANE_HEIGHT);
  const mat = makeSoftMaterial(tex);
  const plane = new THREE.Mesh(geo, mat);
  const angle = (i / N) * Math.PI * 2;
  plane.position.set(Math.cos(angle) * RADIUS, 0, Math.sin(angle) * RADIUS);
  plane.lookAt(0, 0, 0);
  plane.rotateY(Math.PI);
  plane.userData = { index: i, ...projects[i] };
  wheel.add(plane);
});

let target = 0, current = 0;
const readScroll = () => {
  const max = document.documentElement.scrollHeight - innerHeight;
  target = max > 0 ? scrollY / max : 0;
};
addEventListener('scroll', readScroll, { passive: true });
readScroll();

const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2(-2, -2);
addEventListener('pointermove', (e) => {
  mouse.x = (e.clientX / innerWidth) * 2 - 1;
  mouse.y = -(e.clientY / innerHeight) * 2 + 1;
});
addEventListener('click', () => {
  raycaster.setFromCamera(mouse, camera);
  const hit = raycaster.intersectObjects(wheel.children, false)[0];
  if (hit) console.log('Clicked:', hit.object.userData.title);
});

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
});

let hovered = null;
const ROTATIONS = 2, SMOOTHING = 0.08;
const lerp = (a, b, t) => a + (b - a) * t;

renderer.setAnimationLoop(() => {
  current = lerp(current, target, SMOOTHING);
  wheel.rotation.y = current * Math.PI * 2 * ROTATIONS;

  raycaster.setFromCamera(mouse, camera);
  const hit = raycaster.intersectObjects(wheel.children, false)[0]?.object ?? null;
  if (hit !== hovered) hovered = hit;
  document.body.style.cursor = hovered ? 'pointer' : 'default';

  wheel.children.forEach((plane) => {
    const t = plane === hovered ? 1.08 : 1.0;
    plane.scale.setScalar(plane.scale.x + (t - plane.scale.x) * 0.15);
    if (plane.material.uniforms) {
      plane.material.uniforms.opacity.value = plane === hovered ? 1.0 : 0.97;
    }
  });

  renderer.render(scene, camera);
});
