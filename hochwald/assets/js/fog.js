export function initFog({ canvas, mobile = false, reduced = false } = {}) {
  if (!canvas) return null;
  const gl = canvas.getContext('webgl', {
    alpha: true, antialias: false, depth: false, stencil: false,
    premultipliedAlpha: false, powerPreference: 'low-power',
  });
  if (!gl) {
    canvas.style.display = 'none';
    return null;
  }

  const vertexSource = `
    attribute vec2 aPosition;
    varying vec2 vUv;
    void main() {
      vUv = aPosition * .5 + .5;
      gl_Position = vec4(aPosition, 0.0, 1.0);
    }
  `;
  const fragmentSource = `
    precision mediump float;
    varying vec2 vUv;
    uniform float uTime;
    uniform float uScroll;
    uniform float uDensity;
    uniform vec2 uResolution;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }
    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                 mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
    }
    float fbm(vec2 p) {
      float value = 0.0;
      float amplitude = .5;
      for (int i = 0; i < 5; i++) {
        value += amplitude * noise(p);
        p = p * 2.03 + vec2(17.1, 9.2);
        amplitude *= .5;
      }
      return value;
    }
    void main() {
      vec2 uv = vUv;
      vec2 aspect = vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);
      float t = uTime * .018;
      float drift = fbm(uv * aspect * 2.7 + vec2(t, uScroll * 1.35));
      float detail = fbm(uv * aspect * 5.2 + vec2(-t * .7, uScroll * .65));
      float fog = smoothstep(.28, .92, drift * .76 + detail * .24);
      float edge = smoothstep(0.0, .24, uv.y) * smoothstep(0.0, .28, 1.0 - uv.y);
      float alpha = fog * uDensity * (.66 + edge * .34) * .34;
      gl_FragColor = vec4(vec3(.94, .96, .93), alpha);
    }
  `;

  function shader(type, source) {
    const result = gl.createShader(type);
    gl.shaderSource(result, source);
    gl.compileShader(result);
    if (!gl.getShaderParameter(result, gl.COMPILE_STATUS)) {
      console.warn(gl.getShaderInfoLog(result));
      gl.deleteShader(result);
      return null;
    }
    return result;
  }
  const vertex = shader(gl.VERTEX_SHADER, vertexSource);
  const fragment = shader(gl.FRAGMENT_SHADER, fragmentSource);
  if (!vertex || !fragment) return null;
  const program = gl.createProgram();
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'aPosition');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const uniforms = Object.fromEntries(['uTime', 'uScroll', 'uDensity', 'uResolution'].map((name) => [name, gl.getUniformLocation(program, name)]));

  let density = reduced ? .16 : .45;
  let targetDensity = density;
  let raf = 0;
  let last = 0;
  let frameAccumulator = 0;
  let pageVisible = true;
  const scale = mobile ? .35 : .5;

  function resize() {
    const width = Math.max(1, Math.round(innerWidth * scale));
    const height = Math.max(1, Math.round(innerHeight * scale));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    }
  }

  function draw(time) {
    density += (targetDensity - density) * .055;
    gl.uniform1f(uniforms.uTime, time * .001);
    gl.uniform1f(uniforms.uScroll, scrollY / Math.max(innerHeight, 1));
    gl.uniform1f(uniforms.uDensity, density);
    gl.uniform2f(uniforms.uResolution, canvas.width, canvas.height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function frame(time) {
    raf = requestAnimationFrame(frame);
    if (!pageVisible) {
      last = time;
      return;
    }
    if (!last) last = time;
    frameAccumulator += Math.min(100, time - last);
    last = time;
    if (frameAccumulator < 1000 / 30) return;
    frameAccumulator %= 1000 / 30;
    draw(time);
  }

  function onVisibility() {
    pageVisible = !document.hidden;
    if (pageVisible && !reduced) draw(performance.now());
  }
  document.addEventListener('visibilitychange', onVisibility);
  addEventListener('resize', resize, { passive: true });
  resize();
  if (reduced) draw(0);
  else raf = requestAnimationFrame(frame);

  return {
    setDensity(value) {
      targetDensity = value;
      if (reduced) {
        density = value;
        draw(0);
      }
    },
    dispose() {
      cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', onVisibility);
      removeEventListener('resize', resize);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
    },
  };
}
