import * as THREE from 'three'
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js"
import Experience from '../../Experience.js'
import gsap from 'gsap'
import { DefenderLevelDataConfig } from '../../../../static/Configs/DefenderLevelDataConfig.js'

export default class Freeze {
    static enemies = []
    constructor({resourceName = 'freeze1', position = { x: 0, y: 0, z: 0 }}) {
        this.experience = new Experience()
        this.scene = this.experience.scene
        this.resources = this.experience.resources
        this.time = this.experience.time
        this.type = 'freeze'
        
        this.position = position
        this.scale = 0.25
        this.level = 0
        
        this.upgrade(1)

        this.lastShot = 0

        this.iceballSpeed = 20 * this.scale
        this.maxIceballLife = 3 

        this.iceballs = []

        this.resource = this.resources.items[resourceName]
        this.setModel()

        Freeze.enemies = this.experience.world.enemySpawner.getEnemies();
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
            const oldDuration = this.duration
            const oldCooldown = this.cooldown 

            this.range = stats.range
            this.duration = stats.duration * 1000
            this.cooldown = stats.cooldown * 1000

            // console.log(`[Freeze] Upgraded to level ${level}`)
            // console.log(`Range: ${oldRange} -> ${this.range}`)
            // console.log(`Duration: ${oldDuration} -> ${this.duration}`)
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

    spawnIceball(target) {
        if (!target?.model) return

        const iceball = {}

        iceball.mesh = new THREE.Mesh(
            new THREE.IcosahedronGeometry(0.5 * this.scale),
            new THREE.MeshPhysicalMaterial({
                color: "deepskyblue",
                roughness: 0.2,
                metalness: 0.3,
                transparent: true,
                opacity: 0.9
            })
        )

        const forward = new THREE.Vector3(0, 0, 1)
            .applyQuaternion(this.model.quaternion)
            .normalize()

        const spawnPos = this.model.position.clone()
            .add(forward.multiplyScalar(0.5 * this.scale))
            .add(new THREE.Vector3(0, 1.5 * this.scale, 0))

        iceball.mesh.position.copy(spawnPos)
        this.scene.add(iceball.mesh)

        iceball.target = target
        iceball.life = 0

        iceball.update = (dt) => this.updateIceball(iceball, dt)

        this.iceballs.push(iceball)
    }

    updateIceball(iceball, dt) {
        if (!iceball.mesh || !iceball.target?.model) {
            this.disposeIceball(iceball)
            return
        }

        const dir = iceball.target.model.position
            .clone()
            .sub(iceball.mesh.position)
            .normalize()

        iceball.mesh.position.addScaledVector(dir, this.iceballSpeed * dt)

        iceball.life += dt
        if (iceball.life > this.maxIceballLife) {
            this.disposeIceball(iceball)
            return
        }

        const dist = iceball.mesh.position.distanceTo(
            iceball.target.model.position
        )

        if (dist <= 0.5 * this.scale) {
            this.applyFreeze(iceball)
            return
        }

        if (iceball.mesh.position.y <= 0.1) {
            this.createFreezeSplash(iceball.mesh.position, "ground")
            this.disposeIceball(iceball)
        }
    }

    applyFreeze(iceball) {
        const target = iceball.target

        if (!target.isDying && target.health > 0) {
            target.freeze(this.duration)
        }

        this.createFreezeSplash(iceball.mesh.position, "air")
        this.disposeIceball(iceball)
    }

    createFreezeSplash(position, type) {
        const splash = new THREE.Mesh(
            new THREE.SphereGeometry(1 * this.scale, 8, 8),
            new THREE.MeshBasicMaterial({
                color: "lightblue",
                transparent: true,
                opacity: 0.6
            })
        )

        splash.position.copy(position)

        let radius = 2 * this.scale

        if (type === "ground") {
            splash.position.y = 0.1
            splash.scale.set(1.5, 0.2, 1.5)
            radius = 3 * this.scale
        }

        this.scene.add(splash)

        Freeze.enemies.forEach(enemy => {
            if (!enemy?.model) return

            const d = splash.position.distanceTo(enemy.model.position)
            if (d <= radius) {
                enemy.freeze(this.duration)
            }
        })

        gsap.to(splash.material, {
            opacity: 0,
            duration: 0.6,
            onComplete: () => {
                this.scene.remove(splash)
                splash.geometry.dispose()
                splash.material.dispose()
            }
        })
    }

    getNearestEnemy() {
        let nearest = null
        let minDist = Infinity

        Freeze.enemies.forEach(enemy => {
            if (!enemy.model) return
            const d = this.model.position.distanceTo(enemy.model.position)
            if (d < minDist && d <= this.range) {
                minDist = d
                nearest = enemy
            }
        })

        return nearest
    }

    updateIceballs() {
        const dt = this.time.delta / 1000

        for (let i = this.iceballs.length - 1; i >= 0; i--) {
            this.iceballs[i].update(dt)
        }
    }

    update() {
        const now = performance.now()
        const target = this.getNearestEnemy()

        if (target && now - this.lastShot > this.cooldown) {
            this.spawnIceball(target)
            this.lastShot = now
        }
        this.updateIceballs()
    }

    disposeIceball(iceball) {
        if (!iceball?.mesh) return
        this.scene.remove(iceball.mesh)
        iceball.mesh.geometry.dispose()
        iceball.mesh.material.dispose()
        iceball.mesh = null

        const i = this.iceballs.indexOf(iceball)
        if (i !== -1) this.iceballs.splice(i, 1)
    }

    dispose() {
        this.iceballs.forEach(b => this.disposeIceball(b))
        this.iceballs = []

        if (this.model) {
            this.scene.remove(this.model)
            this.model.traverse(c => {
                if (c.isMesh) {
                    c.geometry?.dispose()
                    c.material?.dispose()
                }
            })
        }

        this.model = null
    }
}
