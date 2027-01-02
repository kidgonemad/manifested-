// What each feeling does to the face, head, eyes and breath, written with the anatomical controls. Names without _l/_r move both sides.
// Every feeling is slightly lopsided, as real ones are.  head = [nod, turn, tilt] radians, look = [right-left, up-down] radians, lean = upper body, sh = raised shoulders.
export const FEELINGS = {
  // not slack: the slight tension of somebody who listens. It goes with "Alive"; without it the face is exactly the one that was measured
  Neutral: { face: { lid_tightener_l: .07, lid_tightener_r: .06, cheek_raiser: .05, inner_brow_raiser: .06, outer_brow_raiser_l: .05, outer_brow_raiser_r: .03, lip_corner_puller_l: .06, lip_corner_puller_r: .045 }, head: [0, 0, 0], calm: 1 },
  Smile: { face: { lip_corner_puller_l: .74, lip_corner_puller_r: .66, cheek_raiser_l: .66, cheek_raiser_r: .6, lid_tightener_l: .42, lid_tightener_r: .39, dimpler_l: .12, dimpler_r: .08, upper_lip_raiser: .27, lower_lip_depressor: .02, jaw_drop: .05, outer_brow_raiser: .1, inner_brow_raiser: .06 }, head: [-.02, .02, .045], sh: .1, blink: 1 },
  Laugh: { face: { lip_corner_puller_l: .97, lip_corner_puller_r: .93, cheek_raiser: 1, lid_tightener: .5, upper_lip_raiser: .36, lower_lip_depressor: .26, jaw_drop: .36, nose_wrinkler: .14, eyes_closed: .18, inner_brow_raiser: .14, outer_brow_raiser: .1 }, head: [-.1, .03, .05], lean: -.03, sh: .45, breath: 1.5, laugh: 1 },
  // one corner of the mouth, the eye above it a little narrower
  Smirk: { face: { lip_corner_puller_l: .62, lip_corner_puller_r: .1, dimpler_l: .42, cheek_raiser_l: .34, lid_tightener_l: .32, lid_tightener_r: .2, mouth_left: .14, outer_brow_raiser_r: .2, lip_pressor: .1 }, head: [.01, .05, -.05], blink: .9 },
  /** wink: every few seconds the left eye goes to, see acting.js. */
  Wink: { face: { lip_corner_puller_l: .7, lip_corner_puller_r: .36, dimpler_l: .36, cheek_raiser_l: .4, cheek_raiser_r: .16, lid_tightener: .2, outer_brow_raiser_r: .22 }, head: [.01, .04, .06], blink: .5, wink: 1 },
  Serious: { face: { brow_lowerer_l: .58, brow_lowerer_r: .52, lid_tightener_l: .42, lid_tightener_r: .38, lip_pressor: .2, chin_raiser_b: .14, chin_raiser_t: .12, jaw_thrust: .1 }, head: [.055, 0, 0], sh: -.05, blink: .5 },
  Surprise: { face: { inner_brow_raiser_l: .92, inner_brow_raiser_r: .86, outer_brow_raiser_l: .95, outer_brow_raiser_r: .88, upper_lid_raiser: .72, jaw_drop: .34, lip_funneler: .1, lips_toward: .02 }, head: [-.055, 0, 0], lean: -.035, sh: .3, blink: .35, breath: 1.25 },
  Sad: { face: { inner_brow_raiser_l: .98, inner_brow_raiser_r: .92, brow_lowerer_l: .42, brow_lowerer_r: .38, lip_corner_depressor_l: .56, lip_corner_depressor_r: .5, chin_raiser_b: .36, chin_raiser_t: .34, eyes_closed: .14, lid_tightener: .1, lip_stretcher: .08, cheek_raiser: .12 }, head: [.13, -.03, .07], look: [0, .1], lean: .035, sh: -.25, blink: 1.2, breath: .85 },
  Angry: { face: { brow_lowerer_l: 1, brow_lowerer_r: .95, lid_tightener_l: .56, lid_tightener_r: .5, upper_lid_raiser: .55, nose_wrinkler_l: .3, nose_wrinkler_r: .24, lip_pressor: .62, lip_tightener: .5, jaw_thrust: .22, lip_corner_depressor_l: .2, lip_corner_depressor_r: .26, chin_raiser_b: .22, chin_raiser_t: .2 }, head: [.1, 0, 0], lean: .03, sh: .22, blink: .45, breath: 1.35 },
  Disgust: { face: { nose_wrinkler_l: .9, nose_wrinkler_r: .8, upper_lip_raiser_l: .5, upper_lip_raiser_r: .36, brow_lowerer: .52, lip_corner_depressor: .4, cheek_raiser: .4, lid_tightener_l: .5, lid_tightener_r: .44, chin_raiser_b: .4, chin_raiser_t: .25, lip_stretcher_l: .1 }, head: [-.05, -.13, -.05], look: [.06, .03], lean: -.03, sh: .15, blink: .8 },
  Doubt: { face: { outer_brow_raiser_l: .95, inner_brow_raiser_l: .5, brow_lowerer_r: .62, inner_brow_raiser_r: .05, lid_tightener_r: .42, lid_tightener_l: .12, mouth_left: .24, dimpler_l: .5, lip_corner_depressor_r: .34, lip_pressor: .3, chin_raiser_b: .32, chin_raiser_t: .3, cheek_raiser_r: .15 }, head: [.02, .1, -.1], look: [-.04, 0], blink: .8 },
  // ---- three of his own, after photos of him. gaze: where the eyes go in this one, whatever is set for the rest
  // head bowed and turned a little to his left, eyes on the floor, the mouth at rest
  Down: { face: { eyes_closed: .2, brow_lowerer_l: .12, brow_lowerer_r: .08, lip_corner_depressor_l: .1, lip_corner_depressor_r: .06, lips_toward: .05, chin_raiser_b: .08, chin_raiser_t: .08 }, head: [.68, .27, .04], look: [.02, .5], gaze: 'ahead', blink: .6 },
  // chin forward, upper lip drawn up and lower lip down: both rows of teeth, slightly apart
  Teeth: { face: { upper_lip_raiser_l: .48, upper_lip_raiser_r: .62, lower_lip_depressor_l: .7, lower_lip_depressor_r: .56, lip_stretcher: .12, lip_funneler: .14, jaw_drop: .015, eyes_closed: .1, lid_tightener_l: .08, lid_tightener_r: .12, outer_brow_raiser_r: .06 }, head: [-.24, .03, .02], blink: .7 },
  // head back, he looks down at you, lids half down, lips closed and full
  ChinUp: { face: { eyes_closed_l: .13, eyes_closed_r: .1, inner_brow_raiser: .1, outer_brow_raiser_l: .1, outer_brow_raiser_r: .04, chin_raiser_b: .06, chin_raiser_t: .08, lips_toward: .1 }, head: [-.44, -.02, -.03], blink: .6 },
};
/** Which part of the face a control belongs to: brows and lids lead an expression, the mouth follows. */
export const zone = n => /brow/.test(n) ? 'brow' : /eyes|lid/.test(n) ? 'lid' : /tongue/.test(n) ? 'tongue' : /cheek_raiser|nose/.test(n) ? 'cheek' : 'mouth';
