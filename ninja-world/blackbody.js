// The colour of hot things. Everything glows the same way when it is hot enough: dark red, orange, yellow, white (a black body). One temperature in kelvin gives one colour, in the shaders and out here.
//   blackbody(1900)     THREE.Color, its strongest part is 1        candle 1900, lamp 2700, sun 5800
//   HEAT                for shaders: heat(K) the same colour, blaze(K) also dims what is cooler: the light grows with the fourth power of the temperature
import * as THREE from 'three';
const clip = x => Math.min(1, Math.max(0, x));
export const blackbody = (K, out = new THREE.Color()) => out.setRGB(1, clip(1.16 - 1.55 * Math.exp(-K / 3400)), clip((K - 1900) / 4600) ** 1.25);
export const HEAT = `vec3 heat(float K){return vec3(1.,clamp(1.16-1.55*exp(-K/3400.),0.,1.),pow(clamp((K-1900.)/4600.,0.,1.),1.25));}
    vec3 blaze(float K){float e=K/1900.;e*=e;return heat(K)*min(e*e,1.5);}
    `;
