import * as THREE from 'three'
import Experience from '../../Experience.js'
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js"
import CastleHealthUI from '../../UI/CastleHealthUI.js'
import { CASTLE_HEALTH } from '../../../../static/Configs/GameConfig.js'

export default class Castle {
    constructor({ position = { x: 0, z: 0 } }) {
        this.experience = new Experience()
        this.scene = this.experience.scene
        this.resources = this.experience.resources
        this.time = this.experience.time
        this.eventEmitter = this.experience.eventEmitter
        this.position = position
        this.health = CASTLE_HEALTH
        this.count = 0
        // Resource
        this.resource = this.resources.items.castle

        this.setModel()
        this.createHealthBar()
        this.registerEvents()
    }

    registerEvents() {
        this.eventEmitter.on('enemyReachedCastle.castle', (damage, enemy) => {
            this.takeDamage(damage)
        })
    }

    unregisterEvents() {
        this.eventEmitter.off('enemyReachedCastle.castle')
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
        this.healthUI = new CastleHealthUI()
        this.healthUI.attachTo(this.model, { x: -2, y: 4, z: 0 })
        this.healthUI.setHealth(this.health)
    }

    updateHealthBarUI() {
        if (this.healthUI) {
            this.healthUI.setHealth(this.health)
        }
    }

    takeDamage(damage) {
        this.health -= damage;
        this.health = Math.max(0, this.health);
        
        if (this.healthUI) {
            console.log('Castle took damage:', damage)
            this.healthUI.setHealth(this.health);
        }

        if (this.health <= 0) {
            this.die();
        }
    }

    die() {
        this.healthUI.setHealth(0)
        this.experience.isGameOver = true
        this.eventEmitter.trigger('gameOver')
        console.log('Castle has been destroyed!')
    }

    destroy() {
        this.unregisterEvents()
        if (this.healthUI && this.healthUI.dispose) {
            this.healthUI.destroy()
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
            this.healthUI.destroy()
        }
    }
}
