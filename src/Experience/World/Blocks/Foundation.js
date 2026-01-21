import * as THREE from 'three'
import Experience from '../../Experience.js'
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js"

export default class Foundation {
    constructor({ position = { x: 0, z: 0 } }) {
        this.experience = new Experience()
        this.scene = this.experience.scene
        this.resources = this.experience.resources
        this.time = this.experience.time
        this.debug = this.experience.debug
        this.eventEmitter = this.experience.eventEmitter
        this.position = position
        this.type = 'foundation'
        // Debug
        if (this.debug.active) {
            this.debugFolder = this.debug.ui.addFolder('Foundation')
        }

        this.resource = this.resources.items['foundation']
        this.tower = null
        this.setModel()
        this.setInstance()
    }

    setInstance() {
        this.model.userData.scriptInstance = this
    }

    onFoundationClick(object) {
        if (!object || !object.userData.scriptInstance) return

        this.eventEmitter.trigger(
            'foundationSelected',
            [object.userData.scriptInstance]
        )
    }

    getTower() {
        return this.tower
    }

    setTower(tower) {
        this.tower = tower
        this.model.visible = false
    }

    setModel() {
        this.model = clone(this.resource.scene)
        this.model.position.set(this.position.x, 0.05, this.position.z)
        this.model.scale.setScalar(0.007)
        this.scene.add(this.model)

        this.model.traverse((child) => {
            if (child instanceof THREE.Mesh) {
                child.userData.scriptInstance = this
                child.castShadow = true
                child.receiveShadow = true
            }
        })
    }

    destroy() {
        if (this.tower && this.tower.destroy) {
            this.tower.destroy()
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
