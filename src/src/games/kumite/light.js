// NEON KUMITE · The light of each place, as plain data for whoever draws the fighters. Directions are in screen space and point TO the light: x > 0 is screen right, y > 0 is up.
//   rim/rimDir/rimW   the edge light from the scene behind, its direction and its width (1 = as today)
//   key/keyDir/keyAmt the colour that tints the lit tones, where it comes from, how strongly (0..1)
//   shade/shadeAmt    the colour of the air in the shadow tones, how strongly
//   bounce/bounceAmt  what the wet ground throws back up under chins, arms and hems
//   haze              the colour things take as they recede; contact shadows are this, darkened
//   pulse             a light that comes and goes (a train, a beacon); its strength is for the painter of the fighters to take from the stage (the train of the viaduct is st.train)
export const LIGHT = {
  viaduct: { rim: '#ffb35c', rimDir: [-0.82, 0.57], rimW: 1.15, key: '#ffd9a0', keyDir: [-0.45, 0.89], keyAmt: 0.22, shade: '#3a2a6e', shadeAmt: 0.34, bounce: '#ff9a4a', bounceAmt: 0.16, haze: '#4a3a7a', pulse: { col: '#cfe8ff', dir: [0.2, 0.98], amt: 0.5 } },
  alley: { rim: '#9fd8dc', rimDir: [0.35, 0.94], rimW: 1.1, key: '#cfe9ea', keyDir: [0.2, 0.98], keyAmt: 0.12, shade: '#0c2230', shadeAmt: 0.5, bounce: '#5fa8b0', bounceAmt: 0.22, haze: '#1c4450', pulse: { col: '#ffb765', dir: [-0.9, 0.44], amt: 0.25 } },
  roof: { rim: '#9fe4ff', rimDir: [-0.6, 0.8], rimW: 1.0, key: '#dff2ff', keyDir: [-0.55, 0.83], keyAmt: 0.14, shade: '#2a1638', shadeAmt: 0.46, bounce: '#ff8a3c', bounceAmt: 0.3, haze: '#5a2f4a', pulse: { col: '#ff2a2a', dir: [0.7, 0.71], amt: 0.45 } },
};
