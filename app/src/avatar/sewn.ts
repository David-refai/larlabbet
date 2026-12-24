/* Jackets and coats (kind "sewn", tools/avatar/jackets.py). What is sewn on them is drawn per pixel, so it stays sharp close up.
   huv = how far a place is from the nearest seam or edge, with a sign, in two families, so that seams can cross: metres = (huv - .5) * .12.
   seam.x = how it is sewn: 1 as jeans (a seam with two rows of stitches on its positive side, the cloth puckered and rubbed light along it), 2 a seam with one row, 3 quilted (the cloth gathers on both sides of a deep seam),
            4 leather (a row of long stitches on each side), 5 pressed seams without stitches (wool)
   seam.y = the thread: 0 the cloth's own colour, darker (lighter on dark cloth), 1 the second colour, 2 lighter than the cloth, 3 the third colour
   tint.a = .22 on a whole piece: curly fleece (collars), .15 with a third colour of .5: metal, and with huv.x > 0 the teeth of a zip (huv.x = along it, 256 teeth to 1, huv.y = across it)
   seam.z = which metal: 0 the second colour, 1 silver, 2 brass, 3 dark */
export const SEWN = `{ float curl = step(.205, vTint.a) * step(vTint.a, .235) * step(fwidth(vTint.a), .0004), on = (1. - rib) * (1. - hard) * (1. - curl) * step(vTint.b, .5), A = (vUvH.x - .5) * .12, B = (vUvH.y - .5) * .12, st = 0., wy = vRest.y + abs(vRest.x) * .8 + vRest.z * .6, da = wy / (seam.x > 3.5 ? .0062 : .0042), dash = mix(.72, smoothstep(.13, .25, abs(fract(da) - .5)), clamp(1.5 - fwidth(da) * 2., 0., 1.)), near = min(abs(A), abs(B));
  if (curl > .5) { vec3 p = vRest * 170.; p += (vec3(n3(vRest * 80.), n3(vRest * 80. + 7.), n3(vRest * 80. + 13.)) - .5) * 2.6; float a = 1. - abs(2. * n3(p) - 1.), b = 1. - abs(2. * n3(p * 2.1 + 5.) - 1.), h = a * a * .62 + b * b * .38, f = n3(vRest * 1500.); diffuseColor.rgb = bare * mix(.66, 1.07, smoothstep(.08, .62, h)) * mix(.94, 1.05, f); hb = f * .00012; hc = h * .0030; }
  LINE(ink, A, .0008, on); LINE(ink, B, .0008, on);
  if (seam.x < 1.5) { LINE(st, A - .0026, .00055, on * dash); LINE(st, A - .0088, .00055, on * dash); LINE(st, B - .0026, .00055, on * dash); LINE(st, B - .0088, .00055, on * dash);
    float pk = n2(vec2(wy * 170., 1.)) * .6 + n2(vec2(wy * 420., 5.)) * .4, e = exp(-near * near / .00007) * on; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * mix(.90, 1.34, pk) + .02 * pk, e * .75); hc += e * pk * .0007; }
  else if (seam.x < 2.5) { LINE(st, A - .0030, .0005, on * dash); LINE(st, B - .0030, .0005, on * dash); }
  else if (seam.x < 3.5) { float k = n2(vec2(wuv.x * 88., wuv.y * 11.)) * .62 + n2(vec2(wuv.x * 210. + 9., wuv.y * 24.)) * .38, e = exp(-near / .012) * on; hc += (k - .5) * e * .0046; diffuseColor.rgb *= 1. + (k - .5) * e * .30; ink *= 1.25; }
  else if (seam.x < 4.5) { LINE(st, abs(A) - .0034, .0006, on * dash); LINE(st, abs(B) - .0034, .0006, on * dash); }
  vec3 own = bare; float lum = dot(own, vec3(.3, .55, .15)); vec3 thr = seam.y < .5 ? mix(own * .62, own * 1.7 + .03, step(lum, .06)) : seam.y < 1.5 ? colB : seam.y < 2.5 ? own * 1.35 + .05 : colC;
  diffuseColor.rgb *= 1. - .30 * ink; hb -= ink * .0007; diffuseColor.rgb = mix(diffuseColor.rgb, thr, st * .85); hb += st * .00022; ink = 0.;
  if (hard > .5 && abs(vTint.b - .5) < .1) { vec3 metal = seam.z < .5 ? colB : seam.z < 1.5 ? vec3(.70, .71, .74) : seam.z < 2.5 ? vec3(.74, .55, .28) : vec3(.20, .20, .22); float up = normalize(vNormal).y * .5 + .5, k = vUvH.x * 256. + step(.5, vUvH.y) * .5, w = fwidth(k), t = abs(fract(k) - .5) * 2., tooth = step(.002, vUvH.x), gap_ = tooth * smoothstep(.62 - w, .62 + w, t) * clamp(1.6 - w * 2., 0., 1.);
    diffuseColor.rgb = metal * mix(mix(.60, 1.30, smoothstep(.25, .85, up)), .24, max(gap_, tooth * smoothstep(.10, .02, abs(vUvH.y - .5)) * .6)); hb = -gap_ * .0006; } }`;
