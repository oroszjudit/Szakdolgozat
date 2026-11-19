import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useAnimations, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ITEMS, colorHex, getEquippedItems } from '../sanctuary/items';
import { furOf } from '../sanctuary/furs';
import { eyesFor } from './catAnimation';
import useInView from '../fluid/useInView';

export const MODEL_URL = '/models/cat.glb';

// set the camera framings (the model is scaled to 2 units tall and centred at 0)
// - full:     the whole cat with room around it, so lying / walking poses fit
// - close:    the whole sitting cat filling its box (Study, Sanctuary)
// - portrait: head and shoulders, for small boxes such as the onboarding card
const FRAMINGS = {
  full: { position: [0, 0.1, 6.4], fov: 30 },
  close: { position: [0, 0.1, 4.6], fov: 30 },
  portrait: { position: [0, 0.5, 3.1], fov: 30 },
};

// give the fur a soft, matte "plush" look instead of shiny plastic: high roughness and
// only a little reflection; the eyes stay glossy
const MATTE = { body: 0.82, base: 0.85 };
const FUR_REFLECTION = 0.25;
const FADE = 0.3; // seconds of cross-fade between animations
const MAX_SPEEDUP = 1.5; // maxSeconds never plays a clip faster than this (a long stretch would look hurried)
const WALK_LOOP_FROM = 0.3; // part of the Walk clip that is still standing up (skipped when it loops)
const FADE_GET_UP = 0.9; // slower blend when getting up from lying down
const BLINK_PAUSE_MIN = 2500; // ms between two blinks in Idle: 2.5–6 s, random
const BLINK_PAUSE_RANGE = 3500;

// close the eyes at the end of the sleepy eye clip only to a thin slit (1 = open), never fully
const EYE_SLIT = 0.3; // how open the eyes stay when "closed": a visible slit

// set the facing directions (rotation around the vertical axis); the model looks at the camera by default
const FACING = { front: 0, right: Math.PI / 2, left: -Math.PI / 2 };

// set how far the pupils may move when looking around (in the Mapping-location units
// of the eye shader) and how quickly they follow; flip a sign if they look the wrong way
const LOOK_RANGE = { x: 0.3, y: 0.17 }; // kept small, so the pupils never reach the edge of the eye
const LOOK_SPEED = 6; // higher = snappier

// let the pupils follow the pointer only during these clips; the others have their
// own eye work (closed, squinting, rolling…) or look where they walk, so
// there the pupils glide back to the middle
const LOOK_CLIPS = new Set(['Idle', 'Wave', 'Sad']);

// keep the last pointer position on the page, shared by every cat (one listener)
const pointer = { x: null, y: null };
if (typeof window !== 'undefined') {
  window.addEventListener('pointermove', e => {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
  });
  document.addEventListener('pointerleave', () => {
    pointer.x = null;
    pointer.y = null;
  });
}

// build the sleeping eyes from the closed frame of the Idle blink, held still: the clip
// has one keyframe per track, taken where the blink is most closed, so the
// sleeping cat looks exactly like a cat in the middle of a blink
function blinkClosedEyes(idleEyes) {
  const scaleTrack = idleEyes.tracks.find(t => t.name.endsWith('.scale'));
  let at = 0;
  if (scaleTrack) {
    let min = Infinity;
    scaleTrack.times.forEach((time, i) => {
      if (scaleTrack.values[i * 3 + 1] < min) {
        min = scaleTrack.values[i * 3 + 1];
        at = time;
      }
    });
  }
  const tracks = idleEyes.tracks.map(track => {
    const value = Array.from(track.createInterpolant().evaluate(at));
    return new track.constructor(track.name, [0], value);
  });
  return new THREE.AnimationClip('Sleeping-eyes', 0.1, tracks);
}

// copy an eye clip so its closed frames stop at a slit instead of disappearing
function withSlitEyes(clip) {
  const copy = clip.clone();
  for (const track of copy.tracks) {
    if (!track.name.endsWith('.scale')) continue;
    for (let i = 1; i < track.values.length; i += 3) track.values[i] = Math.max(track.values[i], EYE_SLIT);
  }
  return copy;
}

// list the poses the cat lies down into and keeps until something changes
const HOLD = new Set(['Sleeping', 'Laying']);

// decide how a clip plays:
// - 'loop': Idle only, repeats (with blinking eyes)
// - 'hold': plays once and stays in its last frame (sleep, faint)
// - 'once': plays once, then the cat settles into Idle
function playMode(name, reducedMotion, loopBase) {
  if (HOLD.has(name)) return 'hold';
  if (name === 'Idle' || reducedMotion || loopBase) return 'loop';
  return 'once';
}

// rebuild the pupils from the Blender material of the eyes (EyesBase):
// UV → Mapping (location −1.1 / −1, scale 2) → Gradient Texture (Spherical)
// → Color Ramp (cream at 0, black at 0.22) → Base Color;
// glTF cannot carry a node tree, so the same maths runs in the shader here;
// `pupilOffset` is Blender's Mapping location: changing it moves the pupils,
// exactly like moving them in Blender
export const PUPIL_DEFAULT = new THREE.Vector2(-1.04, -1); // x a bit off Blender's -1.1: the pupils sat slightly inwards
const MODEL_EYE_COLOR = '#ddd0a8'; // cream of the eye in the model
const PUPIL = {
  offset: { value: PUPIL_DEFAULT.clone() },
  outerGain: { value: 1.6 }, // the pupil on the pointer's side, turning towards the outer corner
  innerGain: { value: 0.6 }, // the other pupil, turning towards the nose
  look: { value: new THREE.Vector2(0, 0) }, // where the eyes look, added to the Mapping location
  scale: { value: new THREE.Vector2(2, 2) },
  edge: { value: 0.22 }, // Color Ramp position of the black stop
  white: { value: new THREE.Color(MODEL_EYE_COLOR) }, // base colour of the eye (follows the fur, see CatModel)
  black: { value: new THREE.Color('#050308') },
};

function addPupilShader(material) {
  // key the shader to this module's uniforms: after a hot reload (or a cached model)
  // it is rebuilt, so the pupils never stay bound to stale uniforms
  if (material.userData.pupilShader === PUPIL) return;
  material.userData.pupilShader = PUPIL;
  material.defines = { ...material.defines, USE_UV: '' }; // make the UVs (vUv) available
  material.onBeforeCompile = shader => {
    // find which eye a vertex belongs to (left or right of the head's middle);
    // the two eyes have mirrored UVs, so the sideways look is flipped for
    // one of them, otherwise one pupil would move the wrong way (cross-eyed)
    shader.vertexShader = 'varying float vEyeSide;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n  vEyeSide = position.x < 0.0 ? -1.0 : 1.0;',
    );
    shader.uniforms.uLook = PUPIL.look;
    shader.uniforms.uOuterGain = PUPIL.outerGain;
    shader.uniforms.uInnerGain = PUPIL.innerGain;
    shader.uniforms.uPupilOffset = PUPIL.offset;
    shader.uniforms.uPupilScale = PUPIL.scale;
    shader.uniforms.uPupilEdge = PUPIL.edge;
    shader.uniforms.uEyeWhite = PUPIL.white;
    shader.uniforms.uPupilColor = PUPIL.black;
    shader.fragmentShader =
      'varying float vEyeSide;\nuniform vec2 uLook;\nuniform float uOuterGain;\nuniform float uInnerGain;\nuniform vec2 uPupilOffset;\nuniform vec2 uPupilScale;\nuniform float uPupilEdge;\nuniform vec3 uEyeWhite;\nuniform vec3 uPupilColor;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        // flip V back: Blender UVs start at the bottom, glTF UVs at the top;
        // sideways, move the pupil a bit more towards the outer corner and a bit less
        // towards the nose, so both eyes look turned by the same amount
        float side = uLook.x * vEyeSide;
        side *= side > 0.0 ? uOuterGain : uInnerGain; // in these UVs, positive is towards the outer corner
        vec2 pupilUv = vec2(vUv.x, 1.0 - vUv.y) * uPupilScale + uPupilOffset + vec2(side, uLook.y);
        float sphere = max(1.0 - length(pupilUv), 0.0);        // Gradient Texture, Spherical
        float ramp = clamp(sphere / uPupilEdge, 0.0, 1.0);      // Color Ramp, linear
        diffuseColor.rgb = mix(uEyeWhite, uPupilColor, ramp);`,
      );
  };
  material.customProgramCacheKey = () => 'catslock-pupils-4'; // build a fresh shader after every change here
  material.needsUpdate = true;
}

// draw tabby (mackerel) stripes on the fur (the `pattern: 'tabby'` furs, see furs.js) in the shader,
// in a clean, cartoon style that suits the model:
// - a few soft-edged, tapered stripes on the sides of the body, the arms, the legs and the cheeks
// - vertical stripes on the forehead, thinning as they run down
// - the front (chest, belly, face) stays plain, a touch lighter (uBelly)
// the same shader draws white socks on a dark cat (`pattern: 'socks'`, only the arms and legs)
// and the Siamese points (`pattern: 'points'`): a darker mask round the
// face, dark ears and tail, and legs and arms that darken towards the paws (uPoints)
// each fur mesh gets its own material copy, so uPart tells which part it is (0 body, 1 head,
// 2 limb, 3 ears, 4 tail); the patterns use the position and normal before skinning, so they
// stay on the fur while the cat moves; uTabby = 0 and uPoints = 0 turn them off
const TABBY_PARTS = { body: 0, head: 1, arms: 2, legs: 2, ears: 3, tail: 4 };
const TABBY_GLSL = `
  #define STRIPE_STRENGTH 0.3 // how dark the stripes get at most (lower = more blended into the fur)
  #define STRIPE_SOFT 0.7 // how far the stripe fades out from its middle (bigger = softer, more blended)
  varying vec3 vFurPos;
  varying vec3 vFurNormal;
  uniform float uTabby;
  uniform float uPoints;
  uniform float uSocks;
  uniform vec3 uStripe;
  uniform vec3 uBelly;
  uniform float uFreq;
  uniform float uPart;
  // a smooth random value per point (value noise), so the stripes look hand-drawn
  float furHash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float furNoise(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(furHash(i), furHash(i + vec3(1, 0, 0)), f.x), mix(furHash(i + vec3(0, 1, 0)), furHash(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(furHash(i + vec3(0, 0, 1)), furHash(i + vec3(1, 0, 1)), f.x), mix(furHash(i + vec3(0, 1, 1)), furHash(i + vec3(1, 1, 1)), f.x), f.y),
      f.z);
  }
`;
function addTabbyShader(material) {
  const uniforms = {
    uTabby: { value: 0 },
    uPoints: { value: 0 },
    uSocks: { value: 0 },
    uStripe: { value: new THREE.Color('#000000') },
    uBelly: { value: new THREE.Color('#ffffff') },
    uFreq: { value: 1 },
    uPart: { value: 0 },
  };
  material.userData.tabby = uniforms;
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = 'varying vec3 vFurPos;\nvarying vec3 vFurNormal;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n  vFurPos = position;\n  vFurNormal = normal;',
    );
    shader.fragmentShader = TABBY_GLSL + shader.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
      if (uTabby > 0.0) {
        vec3 p = vFurPos * uFreq;
        vec3 n = normalize(vFurNormal);
        // bend the stripes and change their width from place to place, so they look hand-drawn, not ruler-straight
        float wobble = (furNoise(p * 1.5) - 0.5) * 2.4 + (furNoise(p * 4.0 + 3.0) - 0.5) * 0.8;
        float width = (furNoise(p * 2.2 + 11.0) - 0.5) * 0.5;
        // side stripes (body, arms, legs, cheeks): a few horizontal bands on the sides only,
        // widest where the fur faces sideways and tapering to a point towards the front and the back
        // the body's stripes reach further round, onto the sides of the belly
        float side = uPart < 0.5 ? smoothstep(0.1, 0.7, abs(n.x)) : smoothstep(0.35, 0.95, abs(n.x));
        float sideBand = sin(vFurPos.y * uFreq * 7.5 + wobble);
        float sideEdge = 1.0 - 0.55 * side + width;        // a lower edge makes a wider stripe
        float stripe = smoothstep(sideEdge - STRIPE_SOFT, 1.0, sideBand) * smoothstep(0.05, 0.6, side);
        if (uPart > 0.5 && uPart < 1.5) {
          // forehead: three vertical stripes from the top of the head, thinning as they run down
          float forehead = smoothstep(0.15, 0.6, n.y) * smoothstep(-0.2, 0.3, n.z) * (1.0 - side);
          float headBand = sin(vFurPos.x * uFreq * 8.0 + 1.5708 + wobble);
          float headEdge = 1.0 - 0.6 * forehead + width;
          // keep the middle stripe a little shorter: it has to be further up the head to show
          float middle = 1.0 - smoothstep(0.0, 3.1416 / (uFreq * 8.0), abs(vFurPos.x));
          float start = middle * 0.6;
          stripe = max(stripe, smoothstep(headEdge - STRIPE_SOFT, 1.0, headBand) * smoothstep(start, start + 0.4, forehead));
        }
        diffuseColor.rgb = mix(diffuseColor.rgb, uBelly, smoothstep(0.3, 0.9, n.z) * (1.0 - side) * 0.15 * uTabby);
        diffuseColor.rgb = mix(diffuseColor.rgb, uStripe, stripe * STRIPE_STRENGTH * uTabby);
      }
      if (uPoints > 0.0) {
        vec3 n = normalize(vFurNormal);
        float point;
        float rough = furNoise(vFurPos * 1.8) - 0.5;                  // a slightly uneven edge for the face mask
        if (uPart > 3.5) {
          point = 1.0;                                               // tail: dark all over
        } else if (uPart > 2.5) {
          point = smoothstep(1.3, 3.6, vFurPos.y);                   // ears: darkening softly towards the tips
        } else if (uPart > 1.5) {
          // arms and legs: dark "socks" over the third towards the paws, fading in as softly as the face mask;
          // the legs sit below y = -2.2 and point forwards (+z), the arms hang down
          point = vFurPos.y < -2.2
            ? smoothstep(0.5, 1.8, vFurPos.z)
            : smoothstep(-0.7, -1.7, vFurPos.y);
        } else if (uPart > 0.5) {
          // face: a mask that is widest between the eyes and narrows towards the chin, with a wavy edge
          // (like a real Siamese: covers most of the face, darkest round the nose, softly lighter towards the edges)
          vec2 f = vFurPos.xy - vec2(0.0, 1.0);
          // a little wider than tall: x is squeezed, y stretched
          float d = length(vec2(f.x * 0.88 * (1.0 - 0.12 * f.y), f.y * 1.2)) + rough * 0.15; // only a hint of unevenness
          point = smoothstep(2.7, 0.8, d) * smoothstep(-0.5, 0.5, n.z);
        } else {
          point = 0.0;                                               // body: stays light
        }
        diffuseColor.rgb = mix(diffuseColor.rgb, uStripe, point * 0.9 * uPoints);
      }
      if (uSocks > 0.0 && uPart > 1.5 && uPart < 2.5) {
        // white socks on a dark cat: soft patches like the Siamese ones, a little smaller and fainter
        // measure along the arm (from the shoulder towards the paw), so the sock runs all the way
        // round the arm, over the back of the paw too; the legs point forwards (+z)
        float alongArm = dot(vFurPos - vec3(0.0, -0.6, 0.0), normalize(vec3(0.0, -1.4, 1.3)));
        float sock = vFurPos.y < -2.2 ? smoothstep(0.3, 2.6, vFurPos.z) : smoothstep(0.8, 2.1, alongArm);
        diffuseColor.rgb = mix(diffuseColor.rgb, uStripe, sock * 0.5 * uSocks);
      }`,
    );
  };
  material.customProgramCacheKey = () => 'catslock-tabby-30';
  material.needsUpdate = true;
}

// move the camera smoothly between framings: when the cat lies down it
// pulls back to the wide framing, so the head and tail stay in view
const WALK_DROP = 0.3; // how far the camera moves down while the cat walks (its steps reach lower)

function CameraRig({ framing, lying, walking }) {
  const { camera } = useThree();
  useFrame((_, delta) => {
    const base = (lying ? FRAMINGS.full : FRAMINGS[framing] || FRAMINGS.full).position;
    const target = walking ? [base[0], base[1] - WALK_DROP, base[2]] : base;
    const k = Math.min(1, delta * 3);
    camera.position.x += (target[0] - camera.position.x) * k;
    camera.position.y += (target[1] - camera.position.y) * k;
    camera.position.z += (target[2] - camera.position.z) * k;
  });
  return null;
}

// add soft studio reflections (no download needed), so the glossy eyes and the dark fur catch light
function StudioEnvironment() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const texture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = texture;
    scene.environmentIntensity = 0.6;
    return () => {
      scene.environment = null;
      texture.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);
  return null;
}

// collect every model node that belongs to an accessory (hidden unless worn)
// (the septum ring stays in the model but is no longer an item: keep it hidden too)
const ITEM_NODES = [...new Set([...ITEMS.flatMap(item => item.nodes || []), 'septum'])];

// show the cat model itself: load cat.glb once (cached by useGLTF), clone it
// so several pages can show it, and keep only the `Root` hierarchy
// (lights, cameras or helper objects exported from Blender are ignored)
//
// `maxSeconds` (optional): speed up the clips that play once, so they never take
// longer than this – used where the cat shows its moods one after
// another (the landing page), so a long clip such as Sleeping keeps pace
function CatModel({ base, reaction, equipped, fur, reducedMotion, loopBase = false, facing = 'front', lookAtPointer = true, maxSeconds = null }) {
  const group = useRef();
  const turn = useRef();
  const { scene, animations: sourceClips } = useGLTF(MODEL_URL);
  const animations = useMemo(() => {
    const clips = sourceClips.map(c => (c.name === 'Laying-eyes' ? withSlitEyes(c) : c));
    const idleEyes = sourceClips.find(c => c.name === 'Idle-eyes');
    if (idleEyes) clips.push(blinkClosedEyes(idleEyes));
    return clips;
  }, [sourceClips]);
  const { gl } = useThree();

  // give each copy its own skeleton; centre it and scale it to a 2-unit tall box
  const { cat, offset, scale } = useMemo(() => {
    const source = scene.getObjectByName('Root') || scene;
    const copy = cloneSkinned(source);
    copy.traverse(o => {
      if (ITEM_NODES.includes(o.name)) o.visible = false;
      if (o.isMesh) o.frustumCulled = false; // skinned meshes move outside their bind-pose box
      if (o.isMesh && o.name === 'eyes') addPupilShader(o.material);
      if (o.isMesh) {
        for (const material of Array.isArray(o.material) ? o.material : [o.material]) {
          if (MATTE[material.name] !== undefined && !material.userData.matte) {
            material.userData.matte = true;
            material.roughness = MATTE[material.name];
            material.envMapIntensity = FUR_REFLECTION;
            if ('specularIntensity' in material) material.specularIntensity = 0.3;
          }
        }
      }
    });
    const box = new THREE.Box3().setFromObject(copy);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const s = 2 / Math.max(size.y, size.x, 0.001);
    return { cat: copy, scale: s, offset: [-center.x * s, -center.y * s, -center.z * s] };
  }, [scene]);

  const { actions, mixer, names } = useAnimations(animations, group);

  // show and tint the worn accessories; give each its own material copy,
  // because some items share a material in the model (necklace and tie)
  useEffect(() => {
    const tint = new Map();
    for (const { item, color } of Object.values(getEquippedItems(equipped))) {
      for (const name of item.nodes || []) tint.set(name, colorHex(color));
    }
    for (const name of ITEM_NODES) {
      const node = cat.getObjectByName(name);
      if (!node) continue;
      const color = tint.get(name);
      node.visible = Boolean(color);
      if (!color) continue;
      node.traverse(o => {
        if (!o.isMesh) return;
        if (!o.userData.ownMaterial) {
          o.material = o.material.clone();
          o.userData.ownMaterial = true;
        }
        o.material.color.set(color);
      });
    }
  }, [cat, equipped]);

  // colour the fur (body), the skin of the ears and nose (base) and the eyes to match;
  // give this copy its own materials (the loaded model is shared) and remember the
  // model's own colours for the default black
  // the height of the fur meshes in their own units (the stripes are spread over it)
  const furHeight = useMemo(() => {
    const box = new THREE.Box3();
    cat.traverse(o => {
      if (!o.isMesh || o.material?.name !== 'body') return;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      box.union(o.geometry.boundingBox);
    });
    return Math.max(box.max.y - box.min.y, 0.001);
  }, [cat]);

  useEffect(() => {
    const { hex, skin, eyes, light = 1, pattern, stripe, belly } = furOf(fur);
    const colors = { body: hex, base: skin };
    cat.traverse(o => {
      const name = o.material?.name;
      if (!o.isMesh || !(name in colors)) return;
      if (!o.userData.ownColor) {
        o.material = o.material.clone();
        o.material.userData.modelColor = o.material.color.clone();
        if (name === 'body') addTabbyShader(o.material);
        o.userData.ownColor = true;
      }
      if (colors[name]) o.material.color.set(colors[name]);
      else o.material.color.copy(o.material.userData.modelColor);
      const tabby = o.material.userData.tabby;
      if (tabby) {
        tabby.uTabby.value = pattern === 'tabby' ? 1 : 0;
        tabby.uPoints.value = pattern === 'points' ? 1 : 0;
        tabby.uSocks.value = pattern === 'socks' ? 1 : 0;
        if (stripe) tabby.uStripe.value.set(stripe);
        if (belly) tabby.uBelly.value.set(belly);
        tabby.uFreq.value = 8 / furHeight; // the noise and the limb rings scale with the cat
        // a mesh with two materials (head, ears) is split into parts under a group named after the object
        tabby.uPart.value = TABBY_PARTS[o.name] ?? TABBY_PARTS[o.parent?.name] ?? 0;
      }
      // the studio environment lights the fur from every side too: dim it with the lights
      o.material.envMapIntensity = FUR_REFLECTION * light;
    });
    PUPIL.white.value.set(eyes || MODEL_EYE_COLOR); // one cat is on screen at a time, so the shared eye colour is fine
  }, [cat, fur, furHeight]);

  // play a reaction once, then go back to the base state;
  // a reaction without a name ({ name: null, id }) stops the one playing,
  // so a new base state shows at once instead of after the old reaction
  const [active, setActive] = useState(null);
  useEffect(() => {
    if (!reaction) return;
    setActive(reaction.name && !reducedMotion ? reaction : null);
  }, [reaction?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // play a base state other than Idle once, then settle into Idle
  // (until the base state changes); holding poses (sleep, faint) stay at their end
  const [settledFor, setSettledFor] = useState(null);
  useEffect(() => setSettledFor(null), [base]); // a new base state plays again
  const settled = settledFor === base;

  let name = active?.name && actions[active.name] ? active.name : settled ? 'Idle' : base;
  if (reducedMotion) name = base === 'Sleeping' ? 'Sleeping' : 'Idle'; // less motion: only rest or sleep
  const mode = playMode(name, reducedMotion, loopBase && name === base);

  // blend slower when getting up from a lying pose, so it reads as standing up, not a jump
  const previous = useRef(name);
  const fade = HOLD.has(previous.current) && !HOLD.has(name) ? FADE_GET_UP : FADE;
  useEffect(() => {
    previous.current = name;
  }, [name]);

  // let any reaction still playing (e.g. the happy jump) give way when a walk starts
  useEffect(() => {
    if (loopBase) setActive(null);
  }, [loopBase]);

  useEffect(() => {
    const body = actions[name] || actions.Idle;
    if (!body) return undefined;
    const looping = mode === 'loop';

    // speed up long one-off clips (see maxSeconds); the eyes keep the same pace
    const duration = body.getClip().duration;
    const speed = !looping && maxSeconds && duration > maxSeconds ? Math.min(duration / maxSeconds, MAX_SPEEDUP) : 1;

    body.reset();
    body.setLoop(looping ? THREE.LoopRepeat : THREE.LoopOnce, looping ? Infinity : 1);
    body.clampWhenFinished = !looping; // once / hold: keep the last frame
    body.setEffectiveTimeScale(speed);
    body.fadeIn(fade).play();

    // let the eyes blink now and then in Idle (a random pause between blinks);
    // with every other animation play them once and keep their last frame
    // (e.g. closed while sleeping) until the pose changes
    const eyesName = eyesFor(name, names);
    const eyes = eyesName ? actions[eyesName] : null;
    if (eyes) {
      eyes.reset();
      eyes.setLoop(THREE.LoopOnce, 1);
      eyes.clampWhenFinished = !looping;
      eyes.setEffectiveTimeScale(speed);
      eyes.fadeIn(fade).play();
    }

    let blinkTimer = null;
    const onFinished = e => {
      if (e.action === eyes && looping) {
        blinkTimer = setTimeout(() => eyes.reset().play(), BLINK_PAUSE_MIN + Math.random() * BLINK_PAUSE_RANGE);
      }
      if (e.action !== body) return;
      if (active) setActive(null); // reaction done: back to the base state
      else if (mode === 'once') setSettledFor(base); // base played once: settle into Idle
      // stay in the last frame for 'hold' (sleep, faint)
    };
    mixer.addEventListener('finished', onFinished);

    // skip the standing-up start of the Walk clip on every loop after the first,
    // so it restarts mid-stride
    const onLoop = e => {
      if (e.action === body && name === 'Walk') body.time = body.getClip().duration * WALK_LOOP_FROM;
    };
    mixer.addEventListener('loop', onLoop);
    return () => {
      clearTimeout(blinkTimer);
      mixer.removeEventListener('finished', onFinished);
      mixer.removeEventListener('loop', onLoop);
      body.fadeOut(fade);
      eyes?.fadeOut(fade);
    };
  }, [name, mode, active?.id, base, actions, mixer, names, maxSeconds]); // eslint-disable-line react-hooks/exhaustive-deps

  // every frame: turn towards the walking direction, and move the pupils
  // towards the pointer (or back to the middle)
  useFrame((_, delta) => {
    if (turn.current) {
      const target = FACING[facing] ?? 0;
      turn.current.rotation.y += (target - turn.current.rotation.y) * Math.min(1, delta * 5);
    }
    let lx = 0;
    let ly = 0;
    if (lookAtPointer && LOOK_CLIPS.has(name) && !reducedMotion && pointer.x !== null) {
      const rect = gl.domElement.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height * 0.4; // about eye height
      // limit softly (tanh): far-away pointers ease towards the edge instead of hitting it
      lx = Math.tanh((1.6 * (pointer.x - cx)) / window.innerWidth);
      ly = Math.tanh((1.6 * (pointer.y - cy)) / window.innerHeight);
    }
    const k = Math.min(1, delta * LOOK_SPEED);
    const look = PUPIL.look.value;
    look.x += (lx * LOOK_RANGE.x - look.x) * k;
    look.y += (ly * LOOK_RANGE.y - look.y) * k;
  });

  return (
    <group ref={turn}>
      <group ref={group} position={offset} scale={scale}>
        <primitive object={cat} />
      </group>
    </group>
  );
}

// set up the 3D canvas: transparent background (the page shows through), soft
// three-point light, and a camera framing the whole cat
export default function CatScene({ framing = 'full', ...props }) {
  const lying = HOLD.has(props.base); // lying poses need the wide framing
  const walking = props.base === 'Walk'; // same size, but the view slides down so the feet stay in
  // dim the lights for a light fur (see furs.js): the soft fill the most, so the shading (the shape) stays
  const light = furOf(props.fur).light ?? 1;
  const keep = (1 + light) / 2; // key and rim light: dimmed only half as much
  // draw frames only while the cat is on screen (scrolled away it costs nothing)
  const boxRef = useRef(null);
  const inView = useInView(boxRef);
  return (
    <div ref={boxRef} style={{ width: '100%', height: '100%' }}>
    <Canvas
      frameloop={inView ? 'always' : 'never'}
      dpr={[1, 2]}
      camera={FRAMINGS[framing] || FRAMINGS.full}
      gl={{ alpha: true, antialias: true }}
      style={{ width: '100%', height: '100%' }}
      aria-hidden="true"
    >
      <StudioEnvironment />
      <CameraRig framing={framing} lying={lying} walking={walking} />
      {/* light the cat with a soft key light from the front, a gentle fill and a cool rim, so the dark fur reads against the background */}
      <hemisphereLight args={['#fff4ec', '#3a2440', 1.6 * light]} />
      <directionalLight position={[2, 4, 5]} intensity={1.4 * keep} />
      <directionalLight position={[-3, 3, -4]} intensity={1.2 * keep} color="#c8d4ff" />
      <Suspense fallback={null}>
        <CatModel {...props} />
      </Suspense>
    </Canvas>
    </div>
  );
}

useGLTF.preload(MODEL_URL);