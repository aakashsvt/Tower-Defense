import { CSS2DObject } from 'three/examples/jsm/Addons.js'
import Experience from '../Experience.js'

export default class WavesManagerUI {
    constructor(position) {
        this.experience = new Experience()
        this.scene = this.experience.scene
        this.eventEmitter = this.experience.eventEmitter

        this.position = position

        this.labelObject = null       // CSS2DObject
        this.container = null         // root DOM
        this.textLabel = null         // text DOM
        this.onWaveStarted = null     // event reference

        this.init()
        this.registerEvents()
    }

    init() {
        const wavesManager = this.experience.world?.wavesManager
        const totalWaves = wavesManager?.waves?.length || 3
        const currentWave = (wavesManager?.currentWaveIndex ?? -1) + 1

        this.createIndicator(currentWave, totalWaves)
    }

    registerEvents() {
        this.onWaveStarted = (data) => {
            this.update(data.current, data.total)
        }

        this.eventEmitter.on('waveStarted', this.onWaveStarted)
    }

    unregisterEvents() {
        if (!this.onWaveStarted) return

        this.eventEmitter.off('waveStarted', this.onWaveStarted)
        this.onWaveStarted = null
    }

    createIndicator(current, total) {
        const container = document.createElement('div')
        container.className = 'wave-indicator'

        const text = document.createElement('div')
        text.className = 'wave-indicator-text'
        text.textContent = `Waves : ${current} / ${total}`

        const button = document.createElement('button')
        button.className = 'wave-ready-btn'
        button.textContent = 'Start Wave'

        button.addEventListener('click', () => {
            button.style.display = 'none'
            this.eventEmitter.trigger('startWave')
        })

        container.appendChild(text)
        container.appendChild(button)

        this.container = container
        this.textLabel = text

        this.labelObject = new CSS2DObject(container)
        this.labelObject.position.set(3.8, 5.8, -1)

        this.scene.add(this.labelObject)
    }

    update(current, total) {
        if (!this.textLabel) return
        this.textLabel.textContent = `Waves : ${current} / ${total}`
    }

    reset() {
        if (this.labelObject) {
            this.scene.remove(this.labelObject)
            this.labelObject = null
        }

        if (this.container) {
            this.container.remove()
            this.container = null
            this.textLabel = null
        }

        const wavesManager = this.experience.world?.wavesManager
        const totalWaves = wavesManager?.waves?.length || 3
        const currentWave = (wavesManager?.currentWaveIndex ?? -1) + 1

        this.createIndicator(currentWave, totalWaves)
    }

    destroy() {
        this.unregisterEvents()

        if (this.labelObject) {
            this.scene.remove(this.labelObject)
            this.labelObject = null
        }

        if (this.container) {
            this.container.remove()
            this.container = null
            this.textLabel = null
        }
    }
}
