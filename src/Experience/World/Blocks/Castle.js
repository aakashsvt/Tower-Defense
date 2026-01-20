import * as THREE from 'three'
import Experience from '../../Experience.js'
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js"
import HealthBar from '../../Utils/HealthBar.js'

export default class Castle {
    constructor({ position = { x: 0, z: 0 } }) {
        this.experience = new Experience()
        this.scene = this.experience.scene
        this.resources = this.experience.resources
        this.time = this.experience.time
        this.eventEmitter = this.experience.eventEmitter
        this.position = position
        this.health = 10
        this.count = 0
        // Resource
        this.resource = this.resources.items.castle

        this.setModel()
        this.createHealthBar()
        this.registerEvents()
    }

    registerEvents() {
        this.eventEmitter.on('enemyReachedCastle', (damage, enemy) => {
            this.takeDamage(damage)
        })
    }

    setModel() {
        this.model = clone(this.resource.scene)
        this.model.position.set(this.position.x + 0.45, 0, this.position.z)
        this.model.scale.set(0.007, 0.009, 0.007)
        this.model.rotation.set(0, -Math.PI / 2, 0)
        this.scene.add(this.model)

        this.model.traverse((child) => {
            if (child instanceof THREE.Mesh) {
                child.castShadow = true
                child.receiveShadow = true
            }
        })
    }

    createHealthBar() {
        this.healthBar = new HealthBar({
            maxHealth: this.health,
            camera: this.experience.camera.instance,
            scene: this.scene,
            target: this.model,
            offset: new THREE.Vector3(-2, 4, 0),
            scale: 2
        });

        this.healthBar.setHealth(this.health);
        this.healthBar.updateHealthBarUI();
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

    die() {
        this.healthBar.setHealth(0)
        this.experience.isGameOver = true
        this.eventEmitter.trigger('gameOver')
    }

    destroy() {
        this.eventEmitter.off('enemyReachedCastle', this.onEnemyReached)

        if (this.healthBar && this.healthBar.dispose) {
            this.healthBar.dispose()
        }

        if (this.model) {
            this.scene.remove(this.model)
            this.model.traverse((child) => {
                if (child.isMesh) {
                    child.geometry.dispose()
                    if (child.material.map) child.material.map.dispose()
                    child.material.dispose()
                }
            })
            this.model = null
        }
    }
}
