import * as THREE from 'three'
import Experience from '../../Experience.js'
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js"
import HealthBar from '../../Utils/HealthBar.js'
import { angleDelta } from '../../Utils/CONSTANTS.js'
import { ENEMY_HEALTH } from '../../../../static/Configs/GameConfig.js'

export default class GoblimonEnemy {
    constructor({ position = { x: 0, y: 0, z: 0 }, scale = 0.15, movePath, speed, levelData }) {
        this.experience = new Experience()
        this.scene = this.experience.scene
        this.resources = this.experience.resources
        this.time = this.experience.time
        this.debug = this.experience.debug
        this.eventEmitter = this.experience.eventEmitter
        this.speed = speed
        this.health = ENEMY_HEALTH.goblimon
        this.damage = 1

        this.isDead = false
        this.isDying = false
        this.isFrozen = false
        this.hasReachedCastle = false

        if (this.debug.active) {
            this.debugFolder = this.debug.ui.addFolder('goblimon enemy')
        }
        this.resourceName = 'goblimon'
        this.resource = this.resources.items[this.resourceName]
        this.setModel(position, scale)
        this.setAnimation()
        this.setInstance()
        this.createHealthBar()

        this.startMoving(movePath, levelData)
    }

    createHealthBar() {
        this.healthBar = new HealthBar({
            maxHealth: this.health,
            camera: this.experience.camera.instance,
            scene: this.scene,
            target: this.model,
            offset: new THREE.Vector3(0, 1, 0) // move bar above head
        });

        // initialize UI with full health
        this.healthBar.setHealth(this.health);
    }

    setInstance() {
        this.scriptInstance = this
    }

    updateHealthBarUI() {
        if (this.healthBar) {
            this.healthBar.setHealth(this.health)
        }
    }

    takeDamage(damage) {
        this.health -= damage;
        this.health = Math.max(0, this.health);

        if (this.healthBar) {
            this.healthBar.setHealth(this.health);
        }

        if (this.health <= 0) {
            this.die();
        }
    }

    freeze(duration = 2000) {
        if (this.isFrozen) return
        this.isFrozen = true

        setTimeout(() => {
            this.unfreeze()
        }, duration)
    }

    unfreeze() {
        if (!this.isFrozen) return
        this.isFrozen = false
    }

    die() {
        this.playDeathAnimation()
        this.isDying = true
    }

    dispose() {
        if (!this.model) return
        if (this.healthBar) {
            this.healthBar.dispose()
        }

        // ✅ Dispose geometries & materials
        this.model.traverse((child) => {
            if (child.isMesh) {
                if (child.geometry) child.geometry.dispose()
                if (child.material) {
                    // If material is an array
                    if (Array.isArray(child.material)) {
                        child.material.forEach((m) => {
                            if (m.map) m.map.dispose()
                            if (m.normalMap) m.normalMap.dispose()
                            if (m.roughnessMap) m.roughnessMap.dispose()
                            if (m.metalnessMap) m.metalnessMap.dispose()
                            m.dispose()
                        })
                    } else {
                        if (child.material.map) child.material.map.dispose()
                        if (child.material.normalMap) child.material.normalMap.dispose()
                        if (child.material.roughnessMap) child.material.roughnessMap.dispose()
                        if (child.material.metalnessMap) child.material.metalnessMap.dispose()
                        child.material.dispose()
                    }
                }
            }
        })

        // ✅ Remove from scene
        this.scene.remove(this.model)

        // ✅ Dispose animations
        if (this.animation && this.animation.mixer) {
            this.animation.mixer.stopAllAction()
            this.animation.mixer.uncacheRoot(this.model)
        }

        // ✅ Clear references
        this.model = null
        this.resource = null
        this.animation = null
    }

    playDeathAnimation() {
        if (this.isDead) {
            return
        }

        const deathAnimation = this.animation.actions.down
        if (!deathAnimation) {
            this.dispose()
            return
        }

        deathAnimation.setLoop(THREE.LoopOnce, 1)
        deathAnimation.clampWhenFinished = true

        const oldAction = this.animation.actions.current
        if (oldAction && oldAction !== deathAnimation) {
            oldAction.fadeOut(0.2)
        }

        deathAnimation.reset()
        deathAnimation.play()
        this.animation.actions.current = deathAnimation

        const onFinish = (e) => {
            if (e.action === deathAnimation) {
                this.animation.mixer.removeEventListener('finished', onFinish)
                this.isDead = true
                this.eventEmitter.trigger('enemyDied', [this])
                this.dispose()
            }
        }
        this.animation.mixer.addEventListener('finished', onFinish)
    }

    setModel(position, scale) {
        this.model = clone(this.resource.scene)

        this.model.scale.set(scale, scale, scale)
        this.model.position.set(position.x, position.y, position.z)
        this.scene.add(this.model)

        this.model.traverse((child) => {
            if (child instanceof THREE.Mesh) {
                child.castShadow = true
            }
        })
    }

    setAnimation() {
        this.animation = {}

        // Mixer
        this.animation.mixer = new THREE.AnimationMixer(this.model)

        // Actions (renamed set)
        this.animation.actions = {}
        this.animation.actions.idle = this.animation.mixer.clipAction(this.resource.animations[0])
        this.animation.actions.damage = this.animation.mixer.clipAction(this.resource.animations[1])
        this.animation.actions.win = this.animation.mixer.clipAction(this.resource.animations[2])
        this.animation.actions.move = this.animation.mixer.clipAction(this.resource.animations[3])
        this.animation.actions.down = this.animation.mixer.clipAction(this.resource.animations[4])
        this.animation.actions.getup = this.animation.mixer.clipAction(this.resource.animations[5])
        this.animation.actions.play_arrowspecial01 = this.animation.mixer.clipAction(this.resource.animations[6])

        // ✅ Default action = move
        this.animation.actions.current = this.animation.actions.move
        this.animation.actions.current.play()

        // Play method
        this.animation.play = (name) => {
            const newAction = this.animation.actions[name]
            const oldAction = this.animation.actions.current

            if (newAction && newAction !== oldAction) {
                newAction.reset()
                newAction.play()
                newAction.crossFadeFrom(oldAction, 0.4)
                this.animation.actions.current = newAction
            }
        }

        // Debug controls
        if (this.debug.active) {
            const debugObject = {
                playIdle: () => this.animation.play('idle'),
                playDamage: () => this.animation.play('damage'),
                playWin: () => this.animation.play('win'),
                playMove: () => this.animation.play('move'),
                playDown: () => this.animation.play('down'),
                playGetup: () => this.animation.play('getup'),
                playArrowSpecial: () => this.animation.play('play_arrowspecial01'),
            }
            this.debugFolder.add(debugObject, 'playIdle')
            this.debugFolder.add(debugObject, 'playDamage')
            this.debugFolder.add(debugObject, 'playWin')
            this.debugFolder.add(debugObject, 'playMove')
            this.debugFolder.add(debugObject, 'playDown')
            this.debugFolder.add(debugObject, 'playGetup')
            this.debugFolder.add(debugObject, 'playArrowSpecial')
        }
    }

    startMoving(pathPoints, levelData) {
        if (!pathPoints || pathPoints.length === 0) return;

        const offsetX = levelData.width / 2;
        const offsetZ = levelData.height / 2;

        this.path = pathPoints.map(p => ({
            x: p.x - offsetX + 0.5,
            z: p.z - offsetZ + 0.5,
            angle: THREE.MathUtils.degToRad(p.angle ?? 0),
        }));

        this.currentSegment = 0;

        this.model.position.set(
            this.path[0].x,
            this.model.position.y,
            this.path[0].z
        );
    }

    updateMovement(dt) {
        if (this.currentSegment >= this.path.length - 1) {
            if (!this.hasReachedCastle) {
                this.animation.play('play_arrowspecial01');
                this.hasReachedCastle = true;
                this.eventEmitter.trigger('enemyReachedCastle', [this.damage, this]);
                this.dispose()
            }
            return;
        }

        const current = this.path[this.currentSegment];
        const next = this.path[this.currentSegment + 1];
        const pos = this.model.position;

        const dx = next.x - pos.x;
        const dz = next.z - pos.z;
        const distance = Math.sqrt(dx * dx + dz * dz);

        const moveDist = this.speed * dt;

        if (moveDist >= distance) {
            pos.x = next.x;
            pos.z = next.z;
            this.currentSegment++;
            return;
        }

        pos.x += (dx / distance) * moveDist;
        pos.z += (dz / distance) * moveDist;

        this.updateRotation(current.angle, dt);
    }

    updateRotation(targetAngle, dt) {
        const currentY = this.model.rotation.y;

        const delta = angleDelta(currentY, targetAngle);
        const rotationSpeed = 8;

        const step = THREE.MathUtils.clamp(
            delta,
            -rotationSpeed * dt,
            rotationSpeed * dt
        );
        this.model.rotation.y += step;
    }

    update() {
        if (this.isFrozen || this.hasReachedCastle) return
        const dt = this.time.delta * 0.001;

        if (!this.isFrozen && !this.isDying) {
            this.updateMovement(dt);
        }

        if (this.animation?.mixer) {
            this.animation.mixer.update(dt);
        }

        if (this.healthBar) {
            this.healthBar.updateHealthBarUI();
        }
    }
}
