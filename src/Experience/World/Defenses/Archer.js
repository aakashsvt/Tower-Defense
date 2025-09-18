import * as THREE from "three"
import Experience from "../../Experience.js"
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js"

export default class Archer {
    static enemies = []

    constructor({ resourceName = "archer", position = { x: 0, y: 0, z: 0 }, scale = 0.25, attackRange = 4 }) {
        // === Experience ===
        this.experience = new Experience()
        this.scene = this.experience.scene
        this.resources = this.experience.resources
        this.time = this.experience.time
        this.debug = this.experience.debug

        // === Stats ===
        this.position = position
        this.scale = scale
        this.range = attackRange
        this.attackDamage = 5
        this.fireInterval = 2000 // ms
        this.lastShot = 0
        this.arrows = []
        this.loadedArrow = null
        this.pendingTarget = null

        // === Model ===
        this.resource = this.resources.items[resourceName]
        this.setModel()
        this.setAnimation()

        Archer.enemies = this.experience.world.getEnemies()

        if (this.debug.active) {
            this.debugFolder = this.debug.ui.addFolder("Archer")
        }
    }

    /* ----------------------- Setup ------------------------*/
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
            idle: this.animation.mixer.clipAction(this.resource.animations[1]),
            attack: this.animation.mixer.clipAction(this.resource.animations[0]),
        }

        // Default state
        this.animation.actions.current = this.animation.actions.idle
        this.animation.actions.current.play()

        // Attack once
        const attackAction = this.animation.actions.attack
        attackAction.clampWhenFinished = true
        attackAction.loop = THREE.LoopOnce
        attackAction.setDuration(this.fireInterval / 1000) // stretch to fire interval

        this.animation.mixer.addEventListener("finished", (e) => {
            if (e.action === attackAction) {
                // Ensure arrow fires if still loaded
                if (this.loadedArrow) {
                    this.loadedArrow.fired = true
                    this.loadedArrow = null
                }
                this.pendingTarget = null
                this.animation.play("idle")
            }
        })

        // Crossfade utility
        this.animation.play = (name) => {
            const newAction = this.animation.actions[name]
            const oldAction = this.animation.actions.current
            if (!newAction || newAction === oldAction) return

            newAction.reset()
            newAction.play()
            newAction.crossFadeFrom(oldAction, 0.15, true)
            this.animation.actions.current = newAction
        }
    }

    /* ----------------------- Combat ------------------------*/
    spawnArrow(target) {
        if (!target) return

        // Play attack anim
        this.animation.play("attack")

        // Spawn arrow immediately (hold in bow/hand)
        this.loadedArrow = this.createArrow(target, true)
        this.pendingTarget = target

        // Fire halfway through animation
        const delay = this.fireInterval / 2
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

        // get forward direction of archer
        const forward = new THREE.Vector3(0, 0, 1)
            .applyQuaternion(this.model.quaternion)
            .normalize()

        // spawn position: slightly forward & upward from archer
        const spawnPos = this.model.position.clone()
            .add(forward.clone().multiplyScalar(1.0 * this.scale))  // in front
            .add(new THREE.Vector3(0, 1.6 * this.scale, 0))         // above ground
        arrow.mesh.position.copy(spawnPos)

        // orientation: face the same way as archer initially
        arrow.mesh.lookAt(spawnPos.clone().add(forward))
        arrow.mesh.scale.set(1, 1, 1)

        this.scene.add(arrow.mesh)

        arrow.target = target
        arrow.fired = !hold
        arrow.forward = forward // save forward dir
        arrow.update = () => this.updateArrow(arrow)

        this.arrows.push(arrow)
        return arrow
    }

    updateArrow(arrow) {
        if (!arrow.mesh) return

        if (!arrow.fired) {
            // follow hand offset while being held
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

        // flight phase
        if (!arrow.target?.model) {
            this.disposeArrow(arrow)
            return
        }

        const dir = arrow.target.model.position.clone()
            .sub(arrow.mesh.position)
            .normalize()

        const speed = 0.25
        arrow.mesh.position.add(dir.multiplyScalar(speed))
        arrow.mesh.lookAt(arrow.mesh.position.clone().add(dir))

        const dist = arrow.mesh.position.distanceTo(arrow.target.model.position)
        if (dist < 0.5 * this.scale) {
            this.applyDamage(arrow)
        }
    }


    applyDamage(arrow) {
        const target = arrow.target
        if (!target.isDead && target.health > 0) {
            target.takeDamage(this.attackDamage)
            if (target.health <= 0) {
                this.onTargetDie(target)
            }
        }
        this.disposeArrow(arrow)
    }

    onTargetDie(target) {
        this.removeEnemyFromTarget(target)
    }

    removeEnemyFromTarget(target) {
        Archer.enemies.splice(Archer.enemies.indexOf(target), 1)
    }

    disposeArrow(arrow) {
        if (!arrow) return

        if (arrow.mesh) {
            this.scene.remove(arrow.mesh)
            arrow.mesh.traverse(child => {
                if (child.isMesh) {
                    child.geometry?.dispose()
                    if (child.material) {
                        if (Array.isArray(child.material)) {
                            child.material.forEach(m => m.dispose())
                        } else {
                            child.material.dispose()
                        }
                    }
                }
            })
        }

        this.arrows.splice(this.arrows.indexOf(arrow), 1)
    }

    updateArrows() {
        for (let i = this.arrows.length - 1; i >= 0; i--) {
            const arrow = this.arrows[i]
            if (!arrow?.mesh) {
                this.disposeArrow(arrow)
                continue
            }
            arrow.update()
        }
    }

    /* ----------------------- Targeting ------------------------*/
    getNearestEnemy() {
        if (!Archer.enemies?.length) return null

        let nearest = null
        let minDist = Infinity

        Archer.enemies.forEach(enemy => {
            if (enemy.model) {
                const dist = this.model.position.distanceTo(enemy.model.position)
                if (dist < minDist && dist <= this.range) {
                    minDist = dist
                    nearest = enemy
                }
            }
        })

        return nearest
    }

    /* ----------------------- Update Loop ------------------------*/
    update() {
        if (this.animation.mixer) {
            this.animation.mixer.update(this.time.delta * 0.001)
        }

        const nearest = this.getNearestEnemy()
        if (nearest) {
            this.model.lookAt(nearest.model.position.x, this.model.position.y, nearest.model.position.z)

            const now = performance.now()
            if (now - this.lastShot > this.fireInterval) {
                this.spawnArrow(nearest)
                this.lastShot = now
            }
        }

        this.updateArrows()
    }

    /* ----------------------- Cleanup ------------------------*/
    dispose() {
        this.arrows.forEach(a => this.disposeArrow(a))
        this.arrows = []

        if (this.model) {
            this.scene.remove(this.model)
            this.model.traverse(child => {
                if (child.isMesh) {
                    child.geometry?.dispose()
                    if (child.material) {
                        if (Array.isArray(child.material)) {
                            child.material.forEach(m => m.dispose())
                        } else {
                            child.material.dispose()
                        }
                    }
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
