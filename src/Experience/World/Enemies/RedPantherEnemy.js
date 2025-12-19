import * as THREE from 'three'
import Experience from '../../Experience.js'
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js"
import HealthBar from '../../Utils/HealthBar.js'
import { angleDelta } from '../../Utils/CONSTANTS.js'

export default class RedPantherEnemy {
    constructor({ resourceName = 'redPantherModel', position = { x: 0, y: 0, z: 0 }, scale = 0.15, movePath, speed, levelData }) {
        this.experience = new Experience()
        this.scene = this.experience.scene
        this.resources = this.experience.resources
        this.time = this.experience.time
        this.debug = this.experience.debug
        this.speed = speed
        this.health = 100
        this.isDead = false
        this.isFrozen = false

        if (this.debug.active) {
            this.debugFolder = this.debug.ui.addFolder('red panther enemy')
        }

        this.resource = this.resources.items[resourceName]
        this.setModel(position, scale)
        this.setAnimation()
        this.setInstance()
        this.createHealthBar()
        this.startMoving(movePath, levelData)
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

    setInstance() {
        this.scriptInstance = this
    }

    createHealthBar() {
        this.healthBar = new HealthBar({
            maxHealth: this.health,
            camera: this.experience.camera.instance,
            scene: this.scene,
            target: this.model,
            offset: new THREE.Vector3(0, 1, 0)
        });
        this.healthBar.setHealth(this.health);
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
            this.healthBar.setHealth(this.health); // update UI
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
        this.isDead = true
    }

    dispose() {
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
        if (this.isDead) return   // ✅ prevents multiple triggers

        const deathAnimation = this.animation.actions.death
        if (!deathAnimation) {
            this.dispose()
            return
        }

        // Setup animation
        deathAnimation.setLoop(THREE.LoopOnce, 1)
        deathAnimation.clampWhenFinished = true

        const oldAction = this.animation.actions.current
        if (oldAction && oldAction !== deathAnimation) {
            oldAction.fadeOut(0.2)
        }

        // Reset and play
        deathAnimation.reset()
        deathAnimation.play()
        this.animation.actions.current = deathAnimation

        // Listen for animation finished → dispose
        const onFinish = (e) => {
            if (e.action === deathAnimation) {
                this.animation.mixer.removeEventListener('finished', onFinish)
                this.dispose()
            }
        }
        this.animation.mixer.addEventListener('finished', onFinish)
    }

    setAnimation() {
        this.animation = {}

        // Mixer
        this.animation.mixer = new THREE.AnimationMixer(this.model)

        // Actions (ordered as requested)
        this.animation.actions = {}
        this.animation.actions.attack = this.animation.mixer.clipAction(this.resource.animations[0])
        this.animation.actions.damage = this.animation.mixer.clipAction(this.resource.animations[1])
        this.animation.actions.death = this.animation.mixer.clipAction(this.resource.animations[2])
        this.animation.actions.walk = this.animation.mixer.clipAction(this.resource.animations[3])
        this.animation.actions.idle = this.animation.mixer.clipAction(this.resource.animations[4])
        this.animation.actions.roar = this.animation.mixer.clipAction(this.resource.animations[5])

        // ✅ Default action = walk
        this.animation.actions.current = this.animation.actions.walk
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
                playAttack: () => this.animation.play('attack'),
                playDamage: () => this.animation.play('damage'),
                playDeath: () => this.animation.play('death'),
                playWalk: () => this.animation.play('walk'),
                playIdle: () => this.animation.play('idle'),
                playRoar: () => this.animation.play('roar'),
            }
            this.debugFolder.add(debugObject, 'playAttack')
            this.debugFolder.add(debugObject, 'playDamage')
            this.debugFolder.add(debugObject, 'playDeath')
            this.debugFolder.add(debugObject, 'playWalk')
            this.debugFolder.add(debugObject, 'playIdle')
            this.debugFolder.add(debugObject, 'playRoar')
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
            if (!this.hasStartedAttack) {
                this.animation.play('attack');
                this.hasStartedAttack = true;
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
        if (this.isFrozen) return
        const dt = this.time.delta * 0.001;

        if (!this.isFrozen && !this.isDead) {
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
