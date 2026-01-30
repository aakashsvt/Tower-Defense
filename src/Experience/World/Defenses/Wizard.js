import * as THREE from 'three'
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js"
import Experience from '../../Experience.js'
import { DefenderLevelDataConfig } from '../../../../static/Configs/DefenderLevelDataConfig.js'

export default class Wizard {
    static enemies = []

    constructor({ resourceName = 'wizard', position = { x: 0, y: 0, z: 0 } }) {
        this.experience = new Experience()
        this.scene = this.experience.scene
        this.resources = this.experience.resources
        this.time = this.experience.time
        this.type = 'wizard'

        this.position = position
        this.scale = 0.25
        this.level = 0
        
        this.upgrade(1)

        this.lastShot = 0

        this.fireballSpeed = 20 * this.scale
        this.maxFireballLife = 4

        this.fireballs = []

        this.resource = this.resources.items[resourceName]

        this.setModel()
        this.setAnimation()

        Wizard.enemies = this.experience.world.enemySpawner.getEnemies();
    }

    getRangeData() {
        const config = DefenderLevelDataConfig[this.type]
        if (!config) return { current: this.range, next: null }

        const currentStats = config[this.level]
        const nextStats = config[this.level + 1]

        return {
            current: currentStats ? currentStats.range : this.range,
            next: nextStats ? nextStats.range : null
        }
    }

    upgrade(level) {
        this.level = level
        const stats = DefenderLevelDataConfig[this.type][level]
        if (stats) {
            const oldRange = this.range
            const oldDamage = this.damage
            const oldCooldown = this.cooldown 

            this.range = stats.range
            this.damage = stats.damage
            this.cooldown = stats.cooldown * 1000

            // console.log(`[Wizard] Upgraded to level ${level}`)
            // console.log(`Range: ${oldRange} -> ${this.range}`)
            // console.log(`Damage: ${oldDamage} -> ${this.damage}`)
            // console.log(`Cooldown: ${oldCooldown} -> ${this.cooldown}`)
        }
    }

    setModel() {
        this.model = clone(this.resource.scene)
        this.model.position.set(this.position.x, this.position.y, this.position.z)
        this.model.rotation.set(0, Math.random() * Math.PI * 2, 0)
        this.model.scale.setScalar(this.scale)
        this.scene.add(this.model)

        this.model.traverse(child => {
            if (child.isMesh) child.castShadow = true
        })
    }

    setAnimation() {
        this.animation = {}
        this.animation.mixer = new THREE.AnimationMixer(this.model)

        this.animation.actions = {
            idle: this.animation.mixer.clipAction(this.resource.animations[0]),
            fire: this.animation.mixer.clipAction(this.resource.animations[1]),
        }

        this.animation.actions.current = this.animation.actions.idle
        this.animation.actions.current.play()

        const fireAction = this.animation.actions.fire
        fireAction.clampWhenFinished = true
        fireAction.loop = THREE.LoopOnce

        this.animation.mixer.addEventListener('finished', e => {
            if (e.action === fireAction) this.animation.play('idle')
        })

        this.animation.play = (name) => {
            const next = this.animation.actions[name]
            const current = this.animation.actions.current
            if (!next || next === current) return

            next.reset()
            next.play()
            next.crossFadeFrom(current, 0.3, true)
            this.animation.actions.current = next
        }
    }

    spawnFireball(target) {
        if (!target) return

        const fireAction = this.animation.actions.fire
        this.animation.play('fire')

        const delay = fireAction.getClip().duration * 0.5

        setTimeout(() => {
            this.createFireball(target)
        }, delay * 1000)
    }

    createFireball(target) {
        const fireball = {}

        fireball.mesh = new THREE.Mesh(
            new THREE.IcosahedronGeometry(0.5 * this.scale),
            new THREE.MeshPhysicalMaterial({
                color: "orange",
                roughness: 0,
                metalness: 0.6
            })
        )

        const forward = new THREE.Vector3(0, 0, 1)
            .applyQuaternion(this.model.quaternion)
            .normalize()

        const spawnPos = this.model.position.clone()
            .add(forward.multiplyScalar(0.5 * this.scale))
            .add(new THREE.Vector3(0, 1.5 * this.scale, 0))

        fireball.mesh.position.copy(spawnPos)
        this.scene.add(fireball.mesh)

        this.addFireballTrail(fireball, spawnPos)

        fireball.target = target
        fireball.life = 0
        fireball.update = (dt) => this.updateFireball(fireball, dt)

        this.fireballs.push(fireball)
    }

    addFireballTrail(fireball, spawnPos) {
        const canvas = document.createElement('canvas')
        canvas.width = canvas.height = 128
        const ctx = canvas.getContext('2d')
        ctx.fillStyle = 'white'
        ctx.beginPath()
        ctx.arc(64, 64, 48, 0, Math.PI * 2)
        ctx.fill()

        const texture = new THREE.CanvasTexture(canvas)

        const N = 200
        const geometry = new THREE.BufferGeometry()
        const position = new THREE.BufferAttribute(new Float32Array(3 * N), 3)
        const color = new THREE.BufferAttribute(new Float32Array(3 * N), 3)

        for (let i = 0; i < N; i++) {
            position.setXYZ(i, spawnPos.x, spawnPos.y, spawnPos.z)
            color.setXYZ(i, 1, 0.5, 0)
        }

        geometry.setAttribute('position', position)
        geometry.setAttribute('color', color)

        const material = new THREE.PointsMaterial({
            size: 0.4 * this.scale,
            vertexColors: true,
            map: texture,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        })

        fireball.cloud = new THREE.Points(geometry, material)
        this.scene.add(fireball.cloud)

        fireball._particleData = {
            N,
            position,
            color,
            v: new THREE.Vector3(),
            idx: 0
        }
    }

    updateFireballParticles(fireball, dt) {
        const { N, position, color, v } = fireball._particleData
        let idx = fireball._particleData.idx

        const emitRate = 60
        const emitCount = Math.floor(emitRate * dt)

        for (let i = 0; i < emitCount; i++) {
            v.randomDirection().divideScalar(16).add(fireball.mesh.position)
            position.setXYZ(idx, v.x, v.y, v.z)
            color.setXYZ(idx, 1, 0.5, 0)
            idx = (idx + 1) % N
        }

        let k = 1
        for (let i = idx + N; i > idx - emitCount; i--) {
            color.setXYZ(i % N, k, k * 0.5, 0)
            k *= 0.98
        }

        position.needsUpdate = true
        color.needsUpdate = true
        fireball._particleData.idx = idx
    }

    updateFireball(fireball, dt) {
        if (!fireball.mesh || !fireball.target?.model) {
            this.disposeFireball(fireball)
            return
        }

        const dir = fireball.target.model.position
            .clone()
            .sub(fireball.mesh.position)
            .normalize()

        fireball.mesh.position.addScaledVector(dir, this.fireballSpeed * dt)

        fireball.life += dt
        if (fireball.life > this.maxFireballLife) {
            this.disposeFireball(fireball)
            return
        }

        if (this.checkCollision(fireball)) return

        this.updateFireballParticles(fireball, dt)
    }

    checkCollision(fireball) {
        const d = fireball.mesh.position.distanceTo(fireball.target.model.position)
        if (d <= 0.5 * this.scale) {
            this.applyDamage(fireball)
            return true
        }
        return false
    }

    applyDamage(fireball) {
        const target = fireball.target
        if (!target.isDying) target.takeDamage(this.damage)
        this.disposeFireball(fireball)
    }

    getNearestEnemy() {
        let nearest = null
        let minDist = Infinity

        Wizard.enemies.forEach(e => {
            if (!e.model) return
            const d = this.model.position.distanceTo(e.model.position)
            if (d < minDist && d <= this.range) {
                minDist = d
                nearest = e
            }
        })
        return nearest
    }

    updateFireballs() {
        const dt = this.time.delta / 1000
        for (let i = this.fireballs.length - 1; i >= 0; i--) {
            this.fireballs[i].update(dt)
        }
    }

    update() {
        if (this.animation.mixer) {
            this.animation.mixer.update(this.time.delta * 0.001)
        }

        const target = this.getNearestEnemy()
        if (target) {
            this.model.lookAt(
                target.model.position.x,
                this.model.position.y,
                target.model.position.z
            )

            const now = performance.now()
            if (now - this.lastShot > this.cooldown) {
                this.spawnFireball(target)
                this.lastShot = now
            }
        }

        this.updateFireballs()
    }

    disposeFireball(fireball) {
        if (!fireball) return

        if (fireball.mesh) {
            this.scene.remove(fireball.mesh)
            fireball.mesh.geometry.dispose()
            fireball.mesh.material.dispose()
        }

        if (fireball.cloud) {
            this.scene.remove(fireball.cloud)
            fireball.cloud.geometry.dispose()
            fireball.cloud.material.dispose()
        }

        const i = this.fireballs.indexOf(fireball)
        if (i !== -1) this.fireballs.splice(i, 1)
    }

    dispose() {
        this.fireballs.forEach(f => this.disposeFireball(f))
        this.fireballs = []

        if (this.model) {
            this.scene.remove(this.model)
            this.model.traverse(c => {
                if (c.isMesh) {
                    c.geometry.dispose()
                    c.material.dispose()
                }
            })
        }

        if (this.animation?.mixer) {
            this.animation.mixer.stopAllAction()
            this.animation.mixer.uncacheRoot(this.model)
        }

        this.model = null
        this.animation = null
    }
}
