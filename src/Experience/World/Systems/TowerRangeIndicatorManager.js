import * as THREE from 'three'
import Experience from '../../Experience'

export default class TowerRangeIndicatorManager {
    constructor() {
        this.experience = new Experience()
        this.scene = this.experience.scene

        const circleGeometry = new THREE.CircleGeometry(1, 64)
        const circleMaterial = new THREE.ShaderMaterial({
            transparent: true,
            side: THREE.DoubleSide,
            uniforms: {
                color: { value: new THREE.Color('orange') },
                centerAlpha: { value: 0.1 },
                edgeAlpha: { value: 0.3 }
            },
            vertexShader: `
                varying vec2 vUv;
                void main() {
                    vUv = uv;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }
            `,
            fragmentShader: `
                varying vec2 vUv;
                uniform vec3 color;
                uniform float centerAlpha;
                uniform float edgeAlpha;

                void main() {
                    float dist = distance(vUv, vec2(0.5));
                    float alpha = mix(centerAlpha, edgeAlpha, smoothstep(0.0, 0.5, dist));
                    gl_FragColor = vec4(color, alpha);
                }
            `
        })

        this.currentMesh = new THREE.Mesh(circleGeometry, circleMaterial)
        this.currentMesh.rotation.x = -Math.PI / 2
        this.currentMesh.visible = false
        this.scene.add(this.currentMesh)

        const ringGeometry = new THREE.RingGeometry(1, 1.05, 64)
        const ringMaterial = new THREE.MeshBasicMaterial({
            color: 0x00ff00,
            transparent: true,
            opacity: 0.3,
            side: THREE.DoubleSide
        })

        this.upgradeMesh = new THREE.Mesh(ringGeometry, ringMaterial)
        this.upgradeMesh.rotation.x = -Math.PI / 2
        this.upgradeMesh.visible = false
        this.scene.add(this.upgradeMesh)

        this.hide()
    }

    show(position, currentRadius, nextRadius = null) {
        const yOffset = 0.06

        this.currentMesh.position.set(position.x, yOffset, position.z)
        this.currentMesh.scale.set(currentRadius, currentRadius, currentRadius)
        this.currentMesh.visible = true

        if (nextRadius && nextRadius > currentRadius) {
            const thickness = 0.05
            this.upgradeMesh.geometry.dispose()
            this.upgradeMesh.geometry = new THREE.RingGeometry(
                currentRadius,
                nextRadius + thickness,
                64
            )

            this.upgradeMesh.position.set(position.x, yOffset + 0.001, position.z)
            this.upgradeMesh.visible = true
        } else {
            this.upgradeMesh.visible = false
        }
    }

    hide() {
        this.currentMesh.visible = false
        this.upgradeMesh.visible = false
    }

    destroy() {
        this.currentMesh.geometry.dispose()
        this.currentMesh.material.dispose()
        this.scene.remove(this.currentMesh)

        this.upgradeMesh.geometry.dispose()
        this.upgradeMesh.material.dispose()
        this.scene.remove(this.upgradeMesh)
    }
}
