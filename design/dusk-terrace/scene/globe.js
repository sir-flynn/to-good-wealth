import * as THREE from 'three'
import { feature } from 'topojson-client'
import { geoEquirectangular, geoPath, geoGraticule10 } from 'd3-geo'
import { tex } from './textures.js'
import { C } from './palette.js'
import { stoneMat } from './board.js'
const PINS = [['London', 51.5, -.1], ['New York', 40.7, -74], ['Marrakech', 31.6, -8], ['Cape Town', -33.9, 18.4], ['Dubai', 25.2, 55.3], ['Rio', -22.9, -43.2], ['Reykjavik', 64.1, -21.9], ['Zanzibar', -6.2, 39.3], ['Amalfi', 40.6, 14.6], ['Maldives', 3.2, 73.2]]
export async function buildGlobe(R = 1.22) {
  const topo = await (await fetch('/nm/world-atlas/land-110m.json')).json(), land = feature(topo, topo.objects.land)
  const draw = (sea, ground, line) => {
    const c = document.createElement('canvas'); c.width = 4096; c.height = 2048
    const x = c.getContext('2d'), p = geoPath(geoEquirectangular().translate([2048, 1024]).scale(4096 / (2 * Math.PI)).precision(.1), x)
    x.fillStyle = sea; x.fillRect(0, 0, 4096, 2048)
    if (line) { x.strokeStyle = line; x.lineWidth = 2.5; x.beginPath(); p(geoGraticule10()); x.stroke() }
    x.fillStyle = ground; x.beginPath(); p(land); x.fill()
    return c
  }
  const g = new THREE.Group(), ball = new THREE.Group()
  const m = new THREE.Mesh(new THREE.SphereGeometry(R, 128, 96), new THREE.MeshPhysicalMaterial({
    map: tex(draw('#3b274e', '#b7a0b6', '#5d4571'), { srgb: true, repeat: false }), bumpMap: tex(draw('#000', '#fff'), { repeat: false }), bumpScale: 1.2,
    roughnessMap: tex(draw('#555', '#bbb'), { repeat: false }), roughness: .8, clearcoat: .25, clearcoatRoughness: .3,
  }))
  m.castShadow = m.receiveShadow = true; ball.add(m)
  const metal = new THREE.MeshPhysicalMaterial({ color: '#f1e6ec', roughness: .3, metalness: .1 })
  const lamp = new THREE.MeshStandardMaterial({ color: C.lamp, emissive: C.lamp, emissiveIntensity: 2.4 })
  for (const [name, la, lo] of PINS) {
    const a = la * Math.PI / 180, o = lo * Math.PI / 180, on = name === 'London'
    const d = new THREE.Vector3(Math.cos(a) * Math.cos(o), Math.sin(a), -Math.cos(a) * Math.sin(o)), h = on ? .36 : .2, r = on ? .075 : .046
    const pin = new THREE.Group()
    const s = new THREE.Mesh(new THREE.CylinderGeometry(.009, .006, h, 10), on ? lamp : metal); s.position.y = h / 2
    const b = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 18), on ? lamp : metal); b.position.y = h
    pin.add(s, b)
    pin.position.copy(d).multiplyScalar(R); pin.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); ball.add(pin)
  }
  ball.rotation.set(.5, -2.0, 0, 'XYZ'); ball.position.y = 1.36; g.add(ball)
  const metalM = new THREE.MeshPhysicalMaterial({ color: '#a48ba6', roughness: .3, metalness: .7 })
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(.5, .62, .2, 96), metalM); collar.position.y = .2; collar.castShadow = collar.receiveShadow = true; g.add(collar)
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, .3, 128), stoneMat('#74607f', { roughness: .45 })); plinth.position.y = .02; plinth.receiveShadow = plinth.castShadow = true; g.add(plinth)
  return g
}
