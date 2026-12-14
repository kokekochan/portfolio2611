// Deliberately narrow renderer surface. All other site modules remain readable and unbundled.
export {
  WebGPURenderer, AgXToneMapping, Scene, OrthographicCamera, Vector2, Vector3, Matrix4, Color,
  EquirectangularReflectionMapping, RectAreaLight, RectAreaLightNode, RenderPipeline,
  LineSegments, LineBasicMaterial, EdgesGeometry, DoubleSide, BackSide, FrontSide, Mesh,
  MeshBasicMaterial, Group, BufferGeometry, Float32BufferAttribute, CanvasTexture,
  PlaneGeometry, ClippingGroup, Plane, IncrementWrapStencilOp, DecrementWrapStencilOp,
  AlwaysStencilFunc, NotEqualStencilFunc, ReplaceStencilOp, ZeroStencilOp,
  RepeatWrapping, DataTexture, SRGBColorSpace, LinearFilter, RGBAFormat,
  TubeGeometry, CatmullRomCurve3, SphereGeometry, InstancedMesh, REVISION
} from 'three/webgpu';
export { pass, output, attribute, vec4, uniform, mix, float } from 'three/tsl';
export { ao } from 'three/addons/tsl/display/GTAONode.js';
export { smaa } from 'three/addons/tsl/display/SMAANode.js';
export { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
export { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
export { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
export { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
export { RectAreaLightTexturesLib } from 'three/addons/lights/RectAreaLightTexturesLib.js';
