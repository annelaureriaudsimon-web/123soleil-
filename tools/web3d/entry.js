// tools/web3d/entry.js — Le strict nécessaire de three.js (licence MIT) pour les personnages 3D de la version web
// (js/render/chars3d.js). esbuild en fait un seul fichier classique : js/vendor/three-lite.js (window.SoleilTHREE).
import { WebGLRenderer, Scene, OrthographicCamera, ShaderMaterial, Vector3, Quaternion, Matrix4, AnimationMixer,
  BackSide, FrontSide, BufferGeometry, BufferAttribute, SkinnedMesh } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as skeletonClone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
window.SoleilTHREE = { WebGLRenderer, Scene, OrthographicCamera, ShaderMaterial, Vector3, Quaternion, Matrix4, AnimationMixer,
  BackSide, FrontSide, BufferGeometry, BufferAttribute, SkinnedMesh, GLTFLoader, skeletonClone, MeshoptDecoder };
