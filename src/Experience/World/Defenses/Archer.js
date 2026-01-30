import * as THREE from "three"
import Experience from "../../Experience.js"
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js"
import { DefenderLevelDataConfig } from '../../../../static/Configs/DefenderLevelDataConfig.js'

export default class Archer {
    static enemies = []

    constructor({ resourceName = "archer", position = { x: 0, y: 0, z: 0 }}) {
        this.experience = new Experience()
        this.scene = this.experience.scene
        this.resources = this.experience.resources
        this.time = this.experience.time
        this.debug = this.experience.debug
        this.type = 'archer'
        
        this.position = position
        this.scale = 0.25
        this.level = 0
        
        this.upgrade(1)

        this.lastShot = 0

        this.arrowSpeed = 36 * this.scale
        this.maxArrowLife = 3

        this.arrows = []
        this.loadedArrow = null
        this.pendingTarget = null

        this.resource = this.resources.items[resourceName]
        this.setModel()
        this.setAnimation()

        Archer.enemies = this.experience.world.enemySpawner.getEnemies()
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
        if (DefenderLevelDataConfig[this.type] && DefenderLevelDataConfig[this.type][level]) {
            const oldRange = this.range
            const oldDamage = this.damage
            const oldCooldown = this.cooldown 

            const data = DefenderLevelDataConfig[this.type][level]
            this.range = data.range
            this.damage = data.damage
            this.cooldown = data.cooldown * 1000

            // console.log(`[Archer] Upgraded to level ${level}`)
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
            if (child.isMesh) {
                child.castShadow = true
                child.receiveShadow = true
            }
        })
    }

    setAnimation() {
        this.animation = {}
        this.animation.mixer = new THREE.AnimationMixer(this.model)

        this.animation.actions = {
            attack: this.animation.mixer.clipAction(this.resource.animations[0]),
            idle: this.animation.mixer.clipAction(this.resource.animations[1]),
        }

        this.animation.actions.current = this.animation.actions.idle
        this.animation.actions.current.play()

        const attack = this.animation.actions.attack
        attack.clampWhenFinished = true
        attack.loop = THREE.LoopOnce
        attack.setDuration(this.cooldown / 1000)

        this.animation.mixer.addEventListener("finished", e => {
            if (e.action === attack) {
                if (this.loadedArrow) {
                    this.loadedArrow.fired = true
                    this.loadedArrow = null
                }
                this.pendingTarget = null
                this.animation.play("idle")
            }
        })

        this.animation.play = name => {
            const next = this.animation.actions[name]
            const cur = this.animation.actions.current
            if (!next || next === cur) return

            next.reset()
            next.play()
            next.crossFadeFrom(cur, 0.15, true)
            this.animation.actions.current = next
        }
    }

    spawnArrow(target) {
        if (!target) return

        this.animation.play("attack")
        this.loadedArrow = this.createArrow(target, true)
        this.pendingTarget = target

        const delay = this.cooldown * 0.5
        setTimeout(() => {
            if (this.loadedArrow) {
                this.loadedArrow.fired = true
                this.loadedArrow = null
            }
        }, delay)
    }

    createArrow(target, hold = false) {
        const arrowResource = this.resources.items["arrow"]
        if (!arrowResource) return null

        const arrow = {}
        arrow.mesh = clone(arrowResource.scene)

        const forward = new THREE.Vector3(0, 0, 1)
            .applyQuaternion(this.model.quaternion)
            .normalize()

        const spawnPos = this.model.position.clone()
            .add(forward.clone().multiplyScalar(1.0 * this.scale))
            .add(new THREE.Vector3(0, 1.6 * this.scale, 0))

        arrow.mesh.position.copy(spawnPos)
        arrow.mesh.lookAt(spawnPos.clone().add(forward))
        arrow.mesh.scale.setScalar(1)

        this.scene.add(arrow.mesh)

        arrow.target = target
        arrow.forward = forward.clone()
        arrow.fired = !hold
        arrow.life = 0
        arrow.update = dt => this.updateArrow(arrow, dt)

        this.arrows.push(arrow)
        return arrow
    }

    updateArrow(arrow, dt) {
        if (!arrow.mesh) return

        if (!arrow.fired) {
            const forward = new THREE.Vector3(0, 0, 1)
                .applyQuaternion(this.model.quaternion)
                .normalize()

            const handPos = this.model.position.clone()
                .add(forward.clone().multiplyScalar(1.0 * this.scale))
                .add(new THREE.Vector3(0, 1.6 * this.scale, 0))

            arrow.mesh.position.copy(handPos)
            arrow.mesh.lookAt(handPos.clone().add(forward))
            return
        }

        if (!arrow.target?.model) {
            this.disposeArrow(arrow)
            return
        }

        const dir = arrow.target.model.position
            .clone()
            .sub(arrow.mesh.position)
            .normalize()

        arrow.mesh.position.addScaledVector(dir, this.arrowSpeed * dt)
        arrow.mesh.lookAt(arrow.mesh.position.clone().add(dir))

        arrow.life += dt
        if (arrow.life > this.maxArrowLife) {
            this.disposeArrow(arrow)
            return
        }

        const d = arrow.mesh.position.distanceTo(arrow.target.model.position)
        if (d < 0.5 * this.scale) {
            this.applyDamage(arrow)
        }
    }

    applyDamage(arrow) {
        const target = arrow.target
        if (!target.isDying && target.health > 0) {
            target.takeDamage(this.damage)
        }
        this.disposeArrow(arrow)
    }

    disposeArrow(arrow) {
        if (!arrow) return

        if (arrow.mesh) {
            this.scene.remove(arrow.mesh)
            arrow.mesh.traverse(c => {
                if (c.isMesh) {
                    c.geometry?.dispose()
                    if (c.material) {
                        Array.isArray(c.material)
                            ? c.material.forEach(m => m.dispose())
                            : c.material.dispose()
                    }
                }
            })
        }

        const i = this.arrows.indexOf(arrow)
        if (i !== -1) this.arrows.splice(i, 1)
    }

    getNearestEnemy() {
        let nearest = null
        let minDist = Infinity

        Archer.enemies.forEach(e => {
            if (!e.model) return
            const d = this.model.position.distanceTo(e.model.position)
            if (d < minDist && d <= this.range) {
                minDist = d
                nearest = e
            }
        })
        return nearest
    }

    update() {
        const dt = this.time.delta * 0.001

        if (this.animation.mixer) {
            this.animation.mixer.update(dt)
        }

        const target = this.getNearestEnemy()
        if (target) {
            this.model.lookAt(
                target.model.position.x,
                this.model.position.y,
                target.model.position.z
            )

            const now = this.time.elapsed
            if (now - this.lastShot > this.cooldown) {
                this.spawnArrow(target)
                this.lastShot = now
            }
        }

        for (let i = this.arrows.length - 1; i >= 0; i--) {
            this.arrows[i].update(dt)
        }
    }

    dispose() {
        this.arrows.forEach(a => this.disposeArrow(a))
        this.arrows = []

        if (this.model) {
            this.scene.remove(this.model)
            this.model.traverse(child => {
                if (child.isMesh) {
                    child.geometry?.dispose()
                    child.material?.dispose()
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
