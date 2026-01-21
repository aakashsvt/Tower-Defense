import * as THREE from 'three'
import Experience from '../../Experience.js'

export default class RaycastManager {
    constructor() {
        this.experience = new Experience()
        this.sizes = this.experience.sizes
        this.scene = this.experience.scene
        this.canvas = this.experience.canvas
        this.camera = this.experience.camera.instance
        this.renderer = this.experience.renderer.instance
        this.time = this.experience.time
        this.debug = this.experience.debug
        this.eventEmitter = this.experience.eventEmitter
        this.raycastEnabled = true
        this.targets = []
        this.setModelsForRaycast()
        this.intializeRaycaster()
        this.setupEventListners()
    }

    setModelsForRaycast() {
        for (let i = 0; i < this.targets.length; i++) {
            this.targets[i] = this.targets[i].model
        }
    }

    intializeRaycaster() {
        this.raycaster = new THREE.Raycaster()
        this.pointer = new THREE.Vector2()
    }

    setupEventListners() {
        window.addEventListener('pointerdown', (e) => {
            this.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
            this.pointer.y = - (e.clientY / window.innerHeight) * 2 + 1;
            this.handleRaycast()
        })

        this.eventEmitter.on('pauseToggled', (isPaused) => {
            this.toggleRaycast()
        })

        this.eventEmitter.on('gameOver', () => {
            this.raycastEnabled = !this.raycastEnabled
        })
    }

    handleRaycast() {
        if (!this.raycastEnabled) return
        this.raycaster.setFromCamera(this.pointer, this.camera)
        const intersects = this.raycaster.intersectObjects(this.targets);

        if (intersects[0]) {
            if (intersects[0].object.userData.scriptInstance.type === 'foundation') {
                intersects[0].object.userData.scriptInstance.onFoundationClick(intersects[0].object)
            } else if (intersects[0].object.userData.scriptInstance.type === 'tower') {
                intersects[0].object.userData.scriptInstance.onTowerClick(intersects[0].object)
            }
        }
    }

    toggleRaycast() {
        if (this.experience.isGameOver) return
        this.raycastEnabled = !this.raycastEnabled
    }

    enableRaycast() {
        this.raycastEnabled = true
    }

    disableRaycast() {
        this.raycastEnabled = false
    }

    register(object3D) {
        if (!object3D) return
        this.targets.push(object3D)
    }

    unregister(object3D) {
        const index = this.targets.indexOf(object3D)
        if (index !== -1) this.targets.splice(index, 1)
    }
    
    reset() {
        this.targets = []
    }

    setTargets(targets) {
        this.targets = [...targets]
        this.setModelsForRaycast()
    }
}