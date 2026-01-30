import { CSS2DObject } from 'three/examples/jsm/Addons.js'
import Experience from '../Experience'
import { CASTLE_HEALTH } from '../../../static/Configs/GameConfig'

export default class CastleHealthUI {
    constructor() {
        this.experience = new Experience()
        this.eventEmitter = this.experience.eventEmitter

        this.maxHealth = CASTLE_HEALTH
        this.currentHealth = CASTLE_HEALTH

        this.container = null
        this.heart = null
        this.value = null
        this.labelObject = null
        this.parentMesh = null

        this.createUI()
    }

    createUI() {
        const container = document.createElement('div')
        container.className = 'castle-health'

        const heart = document.createElement('img')
        heart.className = 'castle-heart'
        heart.src = '/images/heart.png'

        const value = document.createElement('span')
        value.className = 'castle-health-value'
        value.textContent = this.currentHealth

        container.append(heart, value)

        this.container = container
        this.heart = heart
        this.value = value

        this.labelObject = new CSS2DObject(container)
        this.labelObject.position.set(-280, 180, -100)
    }

    attachTo(mesh) {
        this.parentMesh = mesh
        mesh.add(this.labelObject)
    }

    setHealth(value) {
        this.currentHealth = Math.max(0, value)
        if (this.value) {
            this.value.textContent = this.currentHealth
        }
    }

    reset() {
        this.currentHealth = this.maxHealth
        if (this.value) {
            this.value.textContent = this.currentHealth
        }
    }

    destroy() {
        if (this.labelObject?.parent) {
            this.labelObject.parent.remove(this.labelObject)
        }

        if (this.container) {
            this.container.remove()
        }

        this.container = null
        this.heart = null
        this.value = null
        this.labelObject = null
        this.parentMesh = null
    }
}
