import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { TravelPlace } from '../../types/lifeos';

/**
 * Interactive Dotted & Orbital 3D Globe (inspired by MIT-licensed globestudio aesthetics)
 * Serves both as a stylized dotted globe mode and lightweight WebGL fallback.
 */
export const ThreeFallbackGlobe: React.FC<{
  places: TravelPlace[];
  selectedPlaceId?: string;
  onSelectPlace: (place: TravelPlace) => void;
}> = ({ places, selectedPlaceId, onSelectPlace }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      return;
    }

    const w = container.clientWidth || 640;
    const h = container.clientHeight || 420;
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 100);
    camera.position.z = 4.2;

    const globeGroup = new THREE.Group();
    scene.add(globeGroup);

    const sphereGeo = new THREE.SphereGeometry(1.44, 48, 48);
    const sphereMat = new THREE.MeshPhongMaterial({
      color: 0x091326,
      emissive: 0x07182e,
      specular: 0x38bdf8,
      shininess: 24,
    });
    globeGroup.add(new THREE.Mesh(sphereGeo, sphereMat));

    // Dotted Fibonacci-sphere lattice inspired by globestudio
    const dotCount = 1400;
    const dotPos = new Float32Array(dotCount * 3);
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < dotCount; i++) {
      const y = 1 - (i / (dotCount - 1)) * 2;
      const radiusAtY = Math.sqrt(1 - y * y);
      const theta = goldenAngle * i;
      const r = 1.455;
      dotPos[i * 3] = Math.cos(theta) * radiusAtY * r;
      dotPos[i * 3 + 1] = y * r;
      dotPos[i * 3 + 2] = Math.sin(theta) * radiusAtY * r;
    }
    const dotGeo = new THREE.BufferGeometry();
    dotGeo.setAttribute('position', new THREE.BufferAttribute(dotPos, 3));
    const dotMat = new THREE.PointsMaterial({ color: 0x38bdf8, size: 0.022, transparent: true, opacity: 0.48 });
    globeGroup.add(new THREE.Points(dotGeo, dotMat));

    scene.add(new THREE.AmbientLight(0xffffff, 0.95));
    const dirLight = new THREE.DirectionalLight(0x38bdf8, 1.4);
    dirLight.position.set(5, 3, 5);
    scene.add(dirLight);

    const latLngToVec3 = (lat: number, lng: number, radius = 1.49) => {
      const phi = (90 - lat) * (Math.PI / 180);
      const theta = (lng + 180) * (Math.PI / 180);
      return new THREE.Vector3(
        -radius * Math.sin(phi) * Math.cos(theta),
        radius * Math.cos(phi),
        radius * Math.sin(phi) * Math.sin(theta)
      );
    };

    const pinMeshes: Array<{ mesh: THREE.Mesh; place: TravelPlace }> = [];
    places.forEach((p) => {
      const color =
        p.category === 'VISITED' ? 0x34d399 : p.category === 'DREAM' ? 0xa3e635 : 0x38bdf8;
      const pinGeo = new THREE.SphereGeometry(p.id === selectedPlaceId ? 0.06 : 0.04, 14, 14);
      const pinMat = new THREE.MeshBasicMaterial({ color });
      const pin = new THREE.Mesh(pinGeo, pinMat);
      pin.position.copy(latLngToVec3(p.lat, p.lng));
      globeGroup.add(pin);
      pinMeshes.push({ mesh: pin, place: p });
    });

    let raf = 0;
    const animate = () => {
      globeGroup.rotation.y += 0.0025;
      renderer?.render(scene, camera);
      raf = requestAnimationFrame(animate);
    };
    animate();

    const handleClick = (e: MouseEvent) => {
      if (!container) return;
      const rect = container.getBoundingClientRect();
      const mouse = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(mouse, camera);
      const hits = raycaster.intersectObjects(pinMeshes.map((x) => x.mesh));
      if (hits.length > 0) {
        const found = pinMeshes.find((x) => x.mesh === hits[0].object);
        if (found) onSelectPlace(found.place);
      }
    };
    renderer.domElement.addEventListener('click', handleClick);

    const onResize = () => {
      if (!container || !renderer) return;
      const nw = container.clientWidth || 400;
      const nh = container.clientHeight || 350;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener('resize', onResize);

    return () => {
      window.removeEventListener('resize', onResize);
      renderer?.domElement.removeEventListener('click', handleClick);
      cancelAnimationFrame(raf);
      dotGeo.dispose();
      dotMat.dispose();
      renderer?.dispose();
      if (renderer?.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [places, selectedPlaceId, onSelectPlace]);

  return (
    <div className="relative h-full w-full overflow-hidden rounded-2xl bg-[#070B14]">
      <div ref={mountRef} className="h-full w-full" />
      <div className="pointer-events-none absolute bottom-3 left-3 rounded-lg bg-black/60 px-2.5 py-1 font-mono text-[10px] text-cyan-200 backdrop-blur">
        Dotted 3D Globe Mode · Click glowing pins or select from list
      </div>
    </div>
  );
};
