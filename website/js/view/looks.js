// Paint box of the drawn look: flat skin and hair colours, and the light that every inked line shares.
import * as THREE from '../../vendor/three.js';
export const DRAWN_SKIN = { shades: '#e8b48f', maestro: '#e2aa82', puffer: '#efbd98', zip: '#e6b08a', baron: '#dca57f', kremsnita: '#dba27a', heki: '#e6b08c', hrc: '#e8b590', kud: '#d8a07a', vujca: '#e0a880', zula: '#e4b18e', alvir: '#e3a986', perky: '#e6b394' };
export const DRAWN_HAIR = { shades: '#5a3b2a', maestro: '#86653f', puffer: '#6d5846', zip: '#3d281e', baron: '#6d5040', kremsnita: '#2c1d16', heki: '#4f3725', hrc: '#3a2a20', kud: '#201815', vujca: '#86653f', zula: '#42301f', alvir: '#d6cfc3', perky: '#33241c' };
/** uEdge: the burning rim; uFrom: where it comes from on screen; uShade / uLit: tint of the two tones; uKey: strength of the key light; uImpact: 1 while an impact frame is on screen, everything in two tones */
export const edge = { uInk: { value: 1 }, uEdge: { value: new THREE.Color('#ff9a3c') }, uFrom: { value: new THREE.Vector2(-.62, .78).normalize() }, uShade: { value: new THREE.Color('#6d6f9a') }, uLit: { value: new THREE.Color('#ffffff') }, uKey: { value: 1 }, uImpact: { value: 0 } };
