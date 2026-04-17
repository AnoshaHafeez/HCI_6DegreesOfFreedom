import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

const MOVE_SPEED = 0.04;
const ROT_SPEED = 0.03;

export default function SixDoFExplorer() {
  const canvasRef = useRef(null);
  const wrapRef = useRef(null);
  const cubeRef = useRef(null);
  const keysRef = useRef({});
  const [mode, setMode] = useState("both");
  const modeRef = useRef("both");
  const [stats, setStats] = useState({ px: 0, py: 0, pz: 0, rx: 0, ry: 0, rz: 0 });

  // keep modeRef in sync
  useEffect(() => { modeRef.current = mode; }, [mode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;

    // --- Renderer ---
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setPixelRatio(window.devicePixelRatio || 1);
    renderer.setClearColor(0x0a0a14, 1);

    // --- Scene & Camera ---
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
    camera.position.set(3, 2.5, 5);
    camera.lookAt(0, 0, 0);

    // --- Lights ---
    scene.add(new THREE.AmbientLight(0xffffff, 0.4));
    const dir = new THREE.DirectionalLight(0xffffff, 0.9);
    dir.position.set(5, 8, 5);
    scene.add(dir);
    const pt = new THREE.PointLight(0x6b9fff, 0.6, 20);
    pt.position.set(-4, 4, -4);
    scene.add(pt);

    // --- Helpers ---
    scene.add(new THREE.AxesHelper(2));
    scene.add(new THREE.GridHelper(8, 16, 0x222244, 0x111133));

    // Origin dot
    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    scene.add(dot);

    // --- Cube ---
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const mat = new THREE.MeshPhongMaterial({ color: 0x6b9fff, shininess: 80, specular: 0x334488 });
    const cube = new THREE.Mesh(geo, mat);
    const wireframe = new THREE.LineSegments(
      new THREE.EdgesGeometry(geo),
      new THREE.LineBasicMaterial({ color: 0xaaccff })
    );
    cube.add(wireframe);
    scene.add(cube);
    cubeRef.current = cube;

    // --- Resize ---
    const resize = () => {
      const w = wrap.clientWidth;
      const h = wrap.clientHeight;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);

    // --- Keyboard ---
    const onKeyDown = (e) => { keysRef.current[e.key] = true; e.preventDefault(); };
    const onKeyUp   = (e) => { keysRef.current[e.key] = false; };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    // --- Animation Loop ---
    let animId;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      const k = keysRef.current;
      const m = modeRef.current;

      if (m !== "translate") {
        if (k["x"]) cube.rotation.x += ROT_SPEED;
        if (k["X"]) cube.rotation.x -= ROT_SPEED;
        if (k["y"]) cube.rotation.y += ROT_SPEED;
        if (k["Y"]) cube.rotation.y -= ROT_SPEED;
        if (k["z"]) cube.rotation.z += ROT_SPEED;
        if (k["Z"]) cube.rotation.z -= ROT_SPEED;
      }
      if (m !== "rotate") {
        if (k["ArrowUp"]    || k["w"]) cube.position.z -= MOVE_SPEED;
        if (k["ArrowDown"]  || k["s"]) cube.position.z += MOVE_SPEED;
        if (k["ArrowLeft"]  || k["a"]) cube.position.x -= MOVE_SPEED;
        if (k["ArrowRight"] || k["d"]) cube.position.x += MOVE_SPEED;
        if (k["f"]) cube.position.y += MOVE_SPEED;
        if (k["g"]) cube.position.y -= MOVE_SPEED;
      }

      setStats({
        px: +cube.position.x.toFixed(2),
        py: +cube.position.y.toFixed(2),
        pz: +cube.position.z.toFixed(2),
        rx: Math.round(THREE.MathUtils.radToDeg(cube.rotation.x)),
        ry: Math.round(THREE.MathUtils.radToDeg(cube.rotation.y)),
        rz: Math.round(THREE.MathUtils.radToDeg(cube.rotation.z)),
      });

      renderer.render(scene, camera);
    };
    animate();

    // --- Cleanup ---
    return () => {
      cancelAnimationFrame(animId);
      ro.disconnect();
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      renderer.dispose();
    };
  }, []);

  const resetObject = () => {
    const cube = cubeRef.current;
    if (!cube) return;
    cube.position.set(0, 0, 0);
    cube.rotation.set(0, 0, 0);
  };

  const modes = ["both", "rotate", "translate"];

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100vh", fontFamily: "monospace", background: "#0a0a14", color: "#e0e0f0" }}>
      
      {/* Header */}
      <div style={{ padding: "10px 16px", background: "#111122", borderBottom: "1px solid #222244", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div>
          <h1 style={{ fontSize: 15, fontWeight: 600, margin: 0 }}>6DoF Explorer — Three.js + React</h1>
          <p style={{ fontSize: 11, color: "#6677aa", margin: 0 }}>Six Degrees of Freedom: Translation + Rotation</p>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 4 }}>
          {[
            { name: "Surge", sub: "±Z", rot: false },
            { name: "Heave", sub: "±Y", rot: false },
            { name: "Sway",  sub: "±X", rot: false },
            { name: "Pitch", sub: "rot X", rot: true },
            { name: "Yaw",   sub: "rot Y", rot: true },
            { name: "Roll",  sub: "rot Z", rot: true },
          ].map(d => (
            <div key={d.name} style={{ borderRadius: 5, padding: "4px 6px", textAlign: "center", border: `0.5px solid ${d.rot ? "#a78bfa55" : "#ff6b6b55"}`, background: d.rot ? "#a78bfa11" : "#ff6b6b11" }}>
              <div style={{ fontSize: 10, fontWeight: 600, color: d.rot ? "#a78bfa" : "#ff6b6b" }}>{d.name}</div>
              <div style={{ fontSize: 9, color: "#6677aa" }}>{d.sub}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Main */}
      <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>

        {/* Canvas */}
        <div ref={wrapRef} style={{ flex: 1, position: "relative" }}>
          <canvas ref={canvasRef} style={{ display: "block", width: "100%", height: "100%" }} />
          <div style={{ position: "absolute", top: 10, left: 10, display: "flex", gap: 6 }}>
            {[["X axis","#ff6b6b"],["Y axis","#6bff6b"],["Z axis","#6b9fff"]].map(([label, color]) => (
              <span key={label} style={{ fontSize: 11, fontWeight: 600, padding: "3px 8px", borderRadius: 4, background: color + "22", color, border: `0.5px solid ${color}55` }}>{label}</span>
            ))}
          </div>
        </div>

        {/* Sidebar */}
        <div style={{ width: 220, background: "#0d0d1e", borderLeft: "1px solid #222244", display: "flex", flexDirection: "column", overflowY: "auto" }}>

          {/* Mode */}
          <div style={{ padding: "12px 14px", borderBottom: "1px solid #222244" }}>
            <div style={{ fontSize: 10, color: "#6677aa", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 8 }}>Mode</div>
            <div style={{ display: "flex", gap: 4 }}>
              {modes.map(m => (
                <button key={m} onClick={() => setMode(m)} style={{ flex: 1, fontSize: 10, padding: "5px 2px", borderRadius: 5, border: `0.5px solid ${mode === m ? "#6b9fff88" : "#222244"}`, background: mode === m ? "#6b9fff22" : "#111133", color: mode === m ? "#6b9fff" : "#6677aa", cursor: "pointer" }}>
                  {m}
                </button>
              ))}
            </div>
          </div>

          {/* Rotation Keys */}
          <div style={{ padding: "12px 14px", borderBottom: "1px solid #222244" }}>
            <div style={{ fontSize: 10, color: "#a78bfa", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 8 }}>Rotation</div>
            {[["x / X","Pitch ± (rotate X)"],["y / Y","Yaw ± (rotate Y)"],["z / Z","Roll ± (rotate Z)"]].map(([k,d]) => (
              <div key={k} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 5 }}>
                <kbd style={{ background: "#1a1a2e", border: "0.5px solid #333366", borderRadius: 4, padding: "2px 8px", fontSize: 11, fontWeight: 600, color: "#a78bfa", minWidth: 36, textAlign: "center" }}>{k}</kbd>
                <span style={{ fontSize: 11, color: "#6677aa" }}>{d}</span>
              </div>
            ))}
          </div>

          {/* Translation Keys */}
          <div style={{ padding: "12px 14px", borderBottom: "1px solid #222244" }}>
            <div style={{ fontSize: 10, color: "#ff6b6b", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 8 }}>Translation</div>
            {[["↑ / W","Surge forward"],["↓ / S","Surge back"],["← / A","Sway left"],["→ / D","Sway right"],["F","Heave up"],["G","Heave down"]].map(([k,d]) => (
              <div key={k} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 5 }}>
                <kbd style={{ background: "#1a1a2e", border: "0.5px solid #333366", borderRadius: 4, padding: "2px 8px", fontSize: 11, fontWeight: 600, color: "#ff9999", minWidth: 36, textAlign: "center" }}>{k}</kbd>
                <span style={{ fontSize: 11, color: "#6677aa" }}>{d}</span>
              </div>
            ))}
          </div>

          {/* Stats */}
          <div style={{ padding: "12px 14px", borderBottom: "1px solid #222244" }}>
            <div style={{ fontSize: 10, color: "#6677aa", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 8 }}>Transform state</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 5 }}>
              {[["X pos", stats.px],["Y pos", stats.py],["Z pos", stats.pz],["Pitch°", stats.rx],["Yaw°", stats.ry],["Roll°", stats.rz]].map(([label, val]) => (
                <div key={label} style={{ background: "#111133", borderRadius: 6, padding: "7px 8px" }}>
                  <div style={{ fontSize: 9, color: "#6677aa", marginBottom: 2 }}>{label}</div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: "#c0ccff", fontFamily: "monospace" }}>{val}</div>
                </div>
              ))}
            </div>
            <button onClick={resetObject} style={{ width: "100%", marginTop: 8, padding: "7px", fontSize: 12, fontWeight: 500, borderRadius: 6, border: "0.5px solid #333366", background: "#111133", color: "#c0ccff", cursor: "pointer" }}>
              Reset to origin
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}
