// The glass flower, traced per pixel in a WebGL2 fragment shader.
//
// Eight convex lenses with a rounded rim are placed by the matrices in
// uLenses (columns: the lens's x, y and z axes, then its centre). A camera ray
// is marched against each lens, and on every surface it meets it splits into
// a reflected and a refracted part: the reflection is lit by a procedural
// photo studio, the refraction carries on through the glass, which absorbs
// red far more than cyan, so the thin faces stay clear while light that runs
// along a rim comes out saturated. A thin-film coating adds the rainbow at
// grazing angles and on the bevel. The backdrop is left transparent where no
// lens is hit, so the page shows through.

export const VERTEX = `#version 300 es
void main() {
  vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  gl_Position = vec4(p, 0.0, 1.0);
}
`

export const FRAGMENT = `#version 300 es
precision highp float;
precision highp int;

uniform vec2 uResolution;
uniform float uZoom;
uniform float uIridescence;
uniform float uThickness;
uniform float uDispersion;
uniform int uSamples;
uniform int uSteps;
uniform int uStepsInside;
uniform mat4 uLenses[8];
// eight slices of the study in a 4 by 2 atlas, and how strongly they show
uniform sampler2D uSlices;
uniform float uScan;

out vec4 fragColor;

const float PI = 3.14159265359;
const float EPS = 0.00045;
const float FAR = 50.0;
const float RADIUS = 1.02;
const float IOR = 1.48;
const int LENSES = 8;

struct Hit { float dist; int id; };

float fresnel(float ior, float cosine) {
  float r0 = (ior - 1.0) / (ior + 1.0);
  r0 *= r0;
  return r0 + (1.0 - r0) * pow(1.0 - clamp(cosine, 0.0, 1.0), 5.0);
}

vec3 toLocal(vec3 v, mat4 m) {
  return vec3(dot(v, m[0].xyz), dot(v, m[1].xyz), dot(v, m[2].xyz));
}

// A lens in its own space: a disc of RADIUS whose faces bulge a little
// towards the middle, with the edge rounded off.
float lensSdf(vec3 p) {
  float radial = length(p.xy);
  const float bevel = 0.058;
  float crown = 0.09 * max(0.0, 1.0 - radial * radial / (RADIUS * RADIUS));
  float halfDepth = 0.105 * uThickness + crown;
  vec2 q = vec2(radial - RADIUS + bevel, abs(p.z) - halfDepth + bevel);
  return min(max(q.x, q.y), 0.0) + length(max(q, vec2(0.0))) - bevel;
}

vec3 lensNormal(vec3 p) {
  const vec2 e = vec2(0.0008, 0.0);
  return normalize(vec3(
    lensSdf(p + e.xyy) - lensSdf(p - e.xyy),
    lensSdf(p + e.yxy) - lensSdf(p - e.yxy),
    lensSdf(p + e.yyx) - lensSdf(p - e.yyx)));
}

// Distance along the ray to lens id, or FAR. The ray is first clipped to the
// lens's bounding sphere, then marched on the distance field.
float intersectLens(vec3 origin, vec3 dir, int id, float limit, int maxSteps) {
  mat4 m = uLenses[id];
  vec3 ro = toLocal(origin - m[3].xyz, m);
  vec3 rd = toLocal(dir, m);
  float b = dot(ro, rd);
  float disc = b * b - dot(ro, ro) + 1.19;
  if (disc < 0.0) return FAR;
  float root = sqrt(disc);
  float end = min(-b + root, limit);
  float t = max(0.0, -b - root);
  if (end < t) return FAR;
  for (int step = 0; step < maxSteps; step++) {
    float d = abs(lensSdf(ro + rd * t));
    if (d < EPS) return t;
    t += max(d * 0.88, EPS * 0.6);
    if (t > end) break;
  }
  return FAR;
}

// Inside a lens only that lens can be left, and grazing paths along the rim
// need many more steps than a ray coming from outside.
Hit intersectScene(vec3 origin, vec3 dir, int insideId) {
  if (insideId >= 0) return Hit(intersectLens(origin, dir, insideId, FAR, uStepsInside), insideId);
  Hit hit = Hit(FAR, -1);
  for (int id = 0; id < LENSES; id++) {
    float d = intersectLens(origin, dir, id, hit.dist, uSteps);
    if (d < hit.dist) hit = Hit(d, id);
  }
  return hit;
}

vec3 worldNormal(vec3 p, int id) {
  mat4 m = uLenses[id];
  vec3 n = lensNormal(toLocal(p - m[3].xyz, m));
  return normalize((m * vec4(n, 0.0)).xyz);
}

// The light around the flower: a white studio that darkens towards the
// floor, two black flags, two long strip softboxes and a ring of light
// around the camera that draws the bright line along every rim.
vec3 studio(vec3 direction) {
  vec3 d = normalize(direction);
  vec3 color = mix(vec3(0.57, 0.75, 0.74), vec3(1.08, 1.12, 1.12), smoothstep(-0.65, 0.7, d.y));
  float flagA = smoothstep(0.52, 0.80, dot(d, normalize(vec3(-0.9, -0.2, -0.55))));
  float flagB = smoothstep(0.66, 0.94, dot(d, normalize(vec3(0.75, -0.65, 0.5))));
  color = mix(color, vec3(0.02, 0.05, 0.07), max(flagA, flagB) * 0.92);
  float stripA = pow(max(0.0, 1.0 - abs(dot(d, normalize(vec3(0.7, 0.15, 0.7))))), 22.0) * smoothstep(-0.3, 0.35, d.y);
  float stripB = pow(max(0.0, 1.0 - abs(dot(d, normalize(vec3(-0.35, 0.85, 0.38))))), 40.0) * smoothstep(-0.5, 0.7, d.z);
  color += vec3(0.85, 0.98, 0.95) * stripA + vec3(0.80, 0.74, 0.80) * stripB;
  float phase = atan(d.y, d.x);
  float delta = (d.z - (0.30 + 0.085 * sin(phase * 3.0))) / 0.065;
  float ring = exp(-delta * delta) * (0.3 + 0.7 * smoothstep(-0.4, 0.5, sin(phase + 0.5)));
  color += vec3(3.6, 4.4, 4.0) * ring;
  return color;
}

// Thin-film interference: a coating a few hundred nanometres thick, varying
// a little around and across each lens, so the rainbow drifts along the rim.
vec3 filmColor(float cosine, vec3 point, int id) {
  mat4 m = uLenses[id];
  vec3 p = toLocal(point - m[3].xyz, m);
  float depth = 380.0 + 48.0 * sin(atan(p.y, p.x) * 2.0 + float(id) * 0.7) + p.x * 34.0;
  float inner = sqrt(max(0.0, 1.0 - (1.0 - cosine * cosine) / (1.38 * 1.38)));
  vec3 phase = (4.0 * PI * 1.38 * depth * inner) / vec3(650.0, 510.0, 475.0);
  return pow(clamp(0.5 + 0.5 * cos(phase + vec3(0.3, 0.0, 0.4)), 0.0, 1.0), vec3(1.25));
}

// What a reflection off the first surface sees: another lens, tinted and
// rainbowed at its rim, or the studio.
vec3 reflectedLight(vec3 origin, vec3 dir, int sourceId) {
  Hit other = Hit(FAR, -1);
  for (int id = 0; id < LENSES; id++) {
    if (id == sourceId) continue;
    float d = intersectLens(origin, dir, id, other.dist, uSteps);
    if (d < other.dist) other = Hit(d, id);
  }
  if (other.id < 0) return studio(dir);
  vec3 point = origin + dir * other.dist;
  vec3 n = worldNormal(point, other.id);
  float facing = abs(dot(n, dir));
  float rim = pow(1.0 - facing, 2.0);
  vec3 tint = mix(vec3(0.46, 0.76, 0.73), vec3(0.004, 0.10, 0.12), smoothstep(0.05, 0.6, rim));
  vec3 interference = filmColor(facing, point, other.id);
  return mix(tint, interference * 1.3, smoothstep(0.45, 0.75, rim) * uIridescence) + studio(reflect(dir, n)) * 0.24;
}

// Alpha is 0 when the camera ray misses every lens.
vec4 trace(vec3 origin, vec3 dir) {
  vec3 ro = origin;
  vec3 rd = dir;
  vec3 color = vec3(0.0);
  vec3 throughput = vec3(1.0);
  int insideId = -1;
  for (int bounce = 0; bounce < 7; bounce++) {
    Hit hit = intersectScene(ro, rd, insideId);
    if (hit.id < 0 || hit.dist >= FAR) {
      if (bounce == 0) return vec4(0.0);
      return vec4(color + throughput, 1.0);
    }
    if (insideId >= 0) throughput *= exp(-vec3(0.68, 0.20, 0.16) * hit.dist);
    vec3 point = ro + rd * hit.dist;
    if (uScan > 0.0 && insideId >= 0) {
      // a slice of the study lies in the lens's mid-plane: where the path
      // inside the glass crosses it, dense tissue takes a little light
      mat4 mi = uLenses[insideId];
      vec3 a = toLocal(ro - mi[3].xyz, mi);
      vec3 b = toLocal(point - mi[3].xyz, mi);
      if (a.z * b.z < 0.0) {
        vec2 c = mix(a.xy, b.xy, a.z / (a.z - b.z)) / (RADIUS * 0.94);
        vec2 uv = vec2((c.y + 1.0) * 0.5, (1.0 - c.x) * 0.5);
        if (all(greaterThan(uv, vec2(0.0))) && all(lessThan(uv, vec2(1.0)))) {
          vec2 cell = vec2(float(insideId % 4), float(insideId / 4));
          float v = texture(uSlices, (uv + cell) / vec2(4.0, 2.0)).r;
          float dens = smoothstep(0.08, 0.95, v);
          throughput *= mix(vec3(1.0), vec3(0.42, 0.55, 0.60), dens * uScan);
        }
      }
    }
    vec3 outward = worldNormal(point, hit.id);
    bool exiting = insideId >= 0;
    vec3 n = exiting ? -outward : outward;
    float cosine = clamp(-dot(rd, n), 0.0, 1.0);
    float f = fresnel(IOR, cosine);
    vec3 film = filmColor(cosine, point, hit.id);
    mat4 m = uLenses[hit.id];
    vec3 localN = toLocal(outward, m);
    float rim = smoothstep(0.02, 0.62, 1.0 - abs(localN.z));
    vec3 localP = toLocal(point - m[3].xyz, m);
    float azimuth = atan(localP.y, localP.x);
    float blotch = pow(clamp(0.5 + 0.5 * sin(azimuth * 3.0 + float(hit.id) * 1.3), 0.0, 1.0), 4.0);
    vec3 wave = clamp(0.5 + 0.5 * cos(azimuth * 5.0 + cosine * 10.0 + float(hit.id) * 1.4 + vec3(0.0, 2.094, 4.188)), 0.0, 1.0);
    vec3 spectral = 0.008 + 0.992 * wave * wave;
    vec3 prism = mix(vec3(0.005, 0.95, 0.88), spectral, blotch);
    float coating = uIridescence * (0.07 + 0.8 * pow(1.0 - cosine, 1.6));
    vec3 reflectance = clamp(vec3(f) + film * coating + rim * 0.6, 0.0, 0.97);
    vec3 reflection = reflect(rd, n);
    vec3 lighting = studio(reflection);
    if (bounce == 0) lighting = reflectedLight(point + n * EPS * 8.0, reflection, hit.id);
    lighting = mix(lighting, studio(reflection) * 1.5 + vec3(0.12), rim);
    vec3 edge = mix(vec3(1.0), prism, rim * min(uIridescence * 1.3, 1.0) * 0.98);
    float eta = exiting ? IOR : 1.0 / IOR;
    vec3 transmission = refract(rd, n, eta);
    if (dot(transmission, transmission) < 0.001) {
      // total internal reflection keeps all of the energy
      rd = reflection;
      ro = point + n * EPS * 8.0;
      throughput *= mix(vec3(0.99), edge, 0.2);
    } else {
      color += throughput * reflectance * lighting * edge;
      throughput *= (1.0 - reflectance) * edge;
      float split = uDispersion * pow(1.0 - cosine, 3.0);
      throughput *= vec3(1.0 - split * 2.0, 1.0, 1.0 - split);
      rd = normalize(transmission);
      ro = point - n * EPS * 8.0;
      insideId = exiting ? -1 : hit.id;
    }
    if (max(throughput.r, max(throughput.g, throughput.b)) < 0.015) return vec4(color, 1.0);
  }
  return vec4(color + throughput * studio(rd), 1.0);
}

// A nearly orthographic camera at z = 9.5 looking down the axis.
void cameraRay(vec2 uv, out vec3 origin, out vec3 dir) {
  float aspect = uResolution.x / uResolution.y;
  vec2 screen = vec2((uv.x - 0.5) * aspect, 0.5 - uv.y);
  bool portrait = aspect < 0.8;
  float scale = (portrait ? 6.6 / aspect : 6.9) / uZoom;
  vec2 shifted = screen + vec2(0.0, portrait ? 0.025 : 0.0);
  origin = vec3(shifted * scale, 9.5);
  dir = normalize(vec3(shifted * 0.035, -1.0));
}

// Sub-pixel offsets: one centre sample, a pair, a rotated grid of four, or a
// k by k grid for larger counts.
vec2 sampleOffset(int i, int n) {
  if (n == 1) return vec2(0.0);
  if (n == 2) return i == 0 ? vec2(-0.25) : vec2(0.25);
  if (n == 4) {
    vec2 p = vec2(-0.125, -0.375);
    for (int k = 0; k < i; k++) p = vec2(-p.y, p.x);
    return p;
  }
  int k = int(round(sqrt(float(n))));
  return (vec2(float(i % k), float(i / k)) + 0.5) / float(k) - 0.5;
}

void main() {
  int n = uSamples;
  vec3 sum = vec3(0.0);
  float coverage = 0.0;
  for (int i = 0; i < n; i++) {
    vec2 px = gl_FragCoord.xy + sampleOffset(i, n);
    vec2 uv = vec2(px.x / uResolution.x, 1.0 - px.y / uResolution.y);
    vec3 o;
    vec3 d;
    cameraRay(uv, o, d);
    vec4 c = trace(o, d);
    // each sample is clamped before the average so one bright speck cannot flood its pixel
    sum += min(c.rgb, vec3(1.0));
    coverage += c.a;
  }
  if (coverage == 0.0) {
    fragColor = vec4(0.0);
    return;
  }
  // the glass alone is averaged, then weighted by coverage, so silhouettes
  // blend into the page instead of darkening
  vec3 mapped = sum / coverage;
  vec3 srgb = mix(mapped * 12.92, 1.055 * pow(max(mapped, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), mapped));
  float alpha = coverage / float(n);
  fragColor = vec4(srgb * alpha, alpha);
}
`
